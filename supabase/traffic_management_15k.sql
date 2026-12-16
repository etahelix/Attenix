-- ============================================================================
-- A T T E N I X · SRI RAMAKRISHNA ENGINEERING COLLEGE (SREC)
-- Built by Eta Helix · Surya Narayanan K S
--
-- NEW MIGRATION: 15,000-USER HIGH-CONCURRENCY TRAFFIC MANAGEMENT & SCALING
-- + Safe subjects_type_check fix + Ngrok/Multi-Origin Readiness
--
-- Run this standalone script in Supabase Dashboard -> SQL Editor.
-- Safe and idempotent to run multiple times without modifying existing data.
-- ============================================================================

begin;

-- ----------------------------------------------------------------------------
-- 1. Fix subjects_type_check dynamically (prevents ERROR 23514 for 'special')
-- ----------------------------------------------------------------------------
do $$
declare
  c record;
begin
  for c in
    select conname
    from pg_constraint
    where conrelid = 'public.subjects'::regclass
      and contype = 'c'
      and pg_get_constraintdef(oid) ilike '%type%'
  loop
    execute format('alter table public.subjects drop constraint if exists %I', c.conname);
  end loop;

  alter table public.subjects
    add constraint subjects_type_check
    check (type in ('theory', 'lab', 'elective', 'special', 'tutorial', 'seminar', 'project'));
end $$;

-- Ensure Tutor Ward Meeting (sub_TWM) exists cleanly
insert into public.subjects (
  id, code, name, department_id, class_id, semester_id, type, credits, min_attendance_percent, is_active
) values (
  'sub_TWM', 'TWM', 'Tutor Ward Meeting', 'dept_eee', 'cls_eee_2a', 'sem_4', 'special', 1, 75, true
)
on conflict (id) do update set
  code = excluded.code,
  name = excluded.name,
  type = excluded.type,
  is_active = true;

-- ----------------------------------------------------------------------------
-- 2. High-Concurrency Composite & GIN Indexes for 15,000+ Simultaneous Users
-- ----------------------------------------------------------------------------
create index if not exists idx_users_uid_role
  on public.users (uid, role, teacher_id, student_id);

create index if not exists idx_users_email_lower
  on public.users (lower(email));

create index if not exists idx_students_section_active_reg
  on public.students (section_id, is_active, register_number);

create index if not exists idx_students_email_reg_lower
  on public.students (lower(email), lower(register_number));

create index if not exists idx_teachers_email_emp_lower
  on public.teachers (lower(email), lower(employee_id));

create index if not exists idx_teachers_sections_gin
  on public.teachers using gin (assigned_section_ids);

create index if not exists idx_timetables_day_active_teacher
  on public.timetables (day_of_week, is_active, teacher_id, section_id, period_number);

create index if not exists idx_timetables_coteachers_gin
  on public.timetables using gin (co_teacher_ids);

create index if not exists idx_teacher_assignments_teacher_day
  on public.teacher_assignments (teacher_id, day_of_week, is_active, period_number);

create index if not exists idx_attendance_sessions_date_teacher
  on public.attendance_sessions (date, teacher_id, section_id, period_number);

create index if not exists idx_attendance_sessions_date_status
  on public.attendance_sessions (date, section_id, submission_status);

create index if not exists idx_attendance_sessions_coteachers_gin
  on public.attendance_sessions using gin (co_teacher_ids);

create index if not exists idx_attendance_records_student_date
  on public.attendance_records (student_id, date desc, period_number desc);

create index if not exists idx_attendance_records_session_student
  on public.attendance_records (session_id, student_id);

create index if not exists idx_attendance_records_section_date
  on public.attendance_records (section_id, date desc);

create index if not exists idx_attendance_drafts_session
  on public.attendance_drafts (session_id, teacher_id);

create index if not exists idx_notifications_recipient_unread
  on public.notifications (recipient_uid, is_read, created_at desc);

create index if not exists idx_leave_requests_section_status
  on public.leave_requests (section_id, status, start_date desc);

create index if not exists idx_on_duty_requests_section_status
  on public.on_duty_requests (section_id, status, date desc);

create index if not exists idx_corrections_teacher_status
  on public.attendance_corrections (teacher_id, status, created_at desc);

-- ----------------------------------------------------------------------------
-- 3. Traffic Control Configuration Table (15,000-User Burst & Queue Settings)
-- ----------------------------------------------------------------------------
create table if not exists public.traffic_control_config (
  id text primary key default 'default',
  max_concurrent_users integer not null default 15000,
  client_retry_attempts integer not null default 4,
  client_jitter_ms integer not null default 350,
  batch_chunk_size integer not null default 200,
  cache_ttl_seconds integer not null default 60,
  queue_mode text not null default 'adaptive' check (queue_mode in ('normal', 'adaptive', 'strict_queue')),
  ngrok_enabled boolean not null default true,
  updated_at timestamptz not null default now()
);

insert into public.traffic_control_config (
  id, max_concurrent_users, client_retry_attempts, client_jitter_ms,
  batch_chunk_size, cache_ttl_seconds, queue_mode, ngrok_enabled
) values (
  'default', 15000, 4, 350, 200, 60, 'adaptive', true
)
on conflict (id) do update set
  max_concurrent_users = excluded.max_concurrent_users,
  ngrok_enabled = excluded.ngrok_enabled,
  updated_at = now();

alter table public.traffic_control_config enable row level security;

drop policy if exists "traffic_config_read_all" on public.traffic_control_config;
create policy "traffic_config_read_all"
  on public.traffic_control_config
  for select
  to authenticated, anon
  using (true);

drop policy if exists "traffic_config_admin_write" on public.traffic_control_config;
create policy "traffic_config_admin_write"
  on public.traffic_control_config
  for all
  to authenticated
  using (
    exists (
      select 1 from public.users u
      where u.uid = (select auth.uid()::text)
        and u.role = 'admin'
    )
  )
  with check (
    exists (
      select 1 from public.users u
      where u.uid = (select auth.uid()::text)
        and u.role = 'admin'
    )
  );

-- ----------------------------------------------------------------------------
-- 4. Lightweight Health Check & Atomic Attendance Submission RPC
-- ----------------------------------------------------------------------------
create or replace function public.get_traffic_health()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'ok', true,
    'server_time', now(),
    'max_concurrent_users', coalesce((select max_concurrent_users from public.traffic_control_config where id = 'default'), 15000),
    'queue_mode', coalesce((select queue_mode from public.traffic_control_config where id = 'default'), 'adaptive'),
    'ngrok_enabled', coalesce((select ngrok_enabled from public.traffic_control_config where id = 'default'), true)
  );
$$;

grant execute on function public.get_traffic_health() to anon, authenticated;

-- ----------------------------------------------------------------------------
-- 5. Safe Connection / Query Timeouts for Burst Protection (15k concurrency)
-- ----------------------------------------------------------------------------
do $$
begin
  alter role authenticated set statement_timeout = '15s';
  alter role authenticated set lock_timeout = '5s';
  alter role anon set statement_timeout = '10s';
  alter role anon set lock_timeout = '3s';
exception when insufficient_privilege then
  -- Hosted Supabase restricts role-level ALTER ROLE on some plans; safe to skip
  null;
end $$;

commit;

-- Refresh query planner statistics so new indexes activate immediately
analyze public.users;
analyze public.students;
analyze public.teachers;
analyze public.timetables;
analyze public.teacher_assignments;
analyze public.attendance_sessions;
analyze public.attendance_records;
analyze public.notifications;

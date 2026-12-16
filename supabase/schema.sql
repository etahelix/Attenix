-- A T T E N I X · Sri Ramakrishna Engineering College (SREC)
-- Complete PostgreSQL Schema, RLS Policies, Real SREC Institutional Data,
-- Mon-Fri Timetables (II/IV EEE A & B), 99 Students, and 23 Subject Teacher Logins
-- Run this entire script once inside Supabase Dashboard -> SQL Editor.

create extension if not exists "pgcrypto";

-- ============================================================================
-- 1. CORE IDENTITY & ACCESS TABLES
-- ============================================================================
create table if not exists public.admins (
  uid text primary key,
  email text not null,
  display_name text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.users (
  uid text primary key,
  email text not null,
  display_name text not null,
  role text not null check (role in ('admin', 'teacher', 'student')),
  teacher_id text,
  student_id text,
  employee_id text,
  register_number text,
  department_id text,
  section_id text,
  assigned_section_ids text[] not null default '{}',
  is_active boolean not null default true,
  theme text not null default 'light',
  language text not null default 'en-IN',
  notifications_enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.roles (
  id text primary key,
  name text not null,
  description text,
  permissions text[] not null default '{}',
  updated_at timestamptz not null default now()
);

-- ============================================================================
-- 2. INSTITUTIONAL STRUCTURE & TIMETABLE TABLES
-- ============================================================================
create table if not exists public.institution_settings (
  id text primary key default 'default',
  institution_name text not null,
  address text,
  timezone text not null default 'Asia/Kolkata',
  min_attendance_percent integer not null default 75,
  periods_per_day integer not null default 8,
  working_days integer[] not null default '{1,2,3,4,5}',
  submission_window_minutes integer not null default 180,
  late_counts_as_present boolean not null default true,
  late_weight numeric not null default 1,
  leave_counts_as_present boolean not null default false,
  on_duty_counts_as_present boolean not null default true,
  maintenance_mode boolean not null default false,
  admin_master_key_hash text,
  updated_at timestamptz not null default now()
);

create table if not exists public.departments (
  id text primary key,
  code text not null,
  name text not null,
  head_name text,
  description text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.academic_years (
  id text primary key,
  name text not null,
  start_date text not null,
  end_date text not null,
  is_current boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.semesters (
  id text primary key,
  academic_year_id text not null,
  name text not null,
  number integer not null,
  start_date text,
  end_date text,
  is_current boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.classes (
  id text primary key,
  code text not null,
  name text not null,
  department_id text not null,
  year_number integer not null,
  semester_id text,
  academic_year_id text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.sections (
  id text primary key,
  name text not null,
  class_id text not null,
  department_id text not null,
  capacity integer,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.subjects (
  id text primary key,
  code text not null,
  name text not null,
  department_id text not null,
  class_id text not null,
  semester_id text,
  type text not null check (type in ('theory', 'lab', 'elective', 'special', 'tutorial', 'seminar', 'project')),
  credits integer,
  min_attendance_percent integer default 75,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

do $$
begin
  alter table public.subjects drop constraint if exists subjects_type_check;
  alter table public.subjects add constraint subjects_type_check
    check (type in ('theory', 'lab', 'elective', 'special', 'tutorial', 'seminar', 'project'));
exception when others then
  null;
end $$;

create table if not exists public.students (
  id text primary key,
  register_number text not null unique,
  roll text default '01',
  roll_number text,
  name text not null,
  email text,
  department text default 'dept_eee',
  department_id text not null,
  class text default 'cls_eee_2a',
  class_id text not null,
  section text default 'sec_eee_2a',
  section_id text not null,
  year text default '2',
  year_number integer default 2,
  semester text default 'sem_4',
  semester_id text,
  academic_year text default 'ay_2026_27_even',
  academic_year_id text,
  role text default 'student',
  uid text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.teachers (
  id text primary key,
  employee_id text not null unique,
  name text not null,
  email text not null,
  department_id text not null,
  designation text,
  assigned_section_ids text[] not null default '{}',
  assigned_subject_ids text[] not null default '{}',
  uid text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.teacher_directory (
  id text primary key,
  employee_id text,
  name text not null,
  department_id text,
  designation text,
  is_active boolean not null default true
);

create table if not exists public.teacher_assignments (
  id text primary key,
  teacher_id text not null,
  teacher_name text,
  subject_id text not null,
  subject_code text,
  subject_name text,
  department_id text,
  class_id text not null,
  section_id text not null,
  semester_id text,
  day_of_week integer not null,
  period_number integer not null,
  start_time text,
  end_time text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.periods (
  id text primary key,
  period_number integer not null,
  label text not null,
  start_time text not null,
  end_time text not null,
  type text not null check (type in ('class', 'break', 'lunch', 'lab')),
  is_active boolean not null default true,
  updated_at timestamptz not null default now()
);

create table if not exists public.timetables (
  id text primary key,
  section_id text not null,
  class_id text not null,
  department_id text,
  day_of_week integer not null,
  period_number integer not null,
  subject_id text,
  subject_code text,
  subject_name text,
  teacher_id text,
  teacher_name text,
  co_teacher_ids text[] not null default '{}',
  co_teacher_names text[] not null default '{}',
  slot_type text not null check (slot_type in ('regular', 'lab', 'free', 'extra', 'cancelled', 'special', 'break', 'lunch')),
  start_time text,
  end_time text,
  room text,
  is_active boolean not null default true,
  updated_at timestamptz not null default now()
);

create table if not exists public.timetable_overrides (
  id text primary key,
  date text not null,
  section_id text not null,
  period_number integer not null,
  override_type text not null check (override_type in ('cancelled', 'extra', 'special', 'room_change')),
  subject_id text,
  teacher_id text,
  reason text,
  created_at timestamptz not null default now()
);

create table if not exists public.substitute_assignments (
  id text primary key,
  date text not null,
  section_id text not null,
  class_id text,
  period_number integer not null,
  subject_id text,
  subject_name text,
  original_teacher_id text not null,
  original_teacher_name text,
  substitute_teacher_id text not null,
  substitute_teacher_name text,
  status text not null check (status in ('assigned', 'completed', 'cancelled')),
  reason text,
  created_at timestamptz not null default now()
);

create table if not exists public.holidays (
  id text primary key,
  date text not null,
  title text not null,
  type text not null check (type in ('public', 'institutional', 'exam', 'vacation')),
  description text
);

-- ============================================================================
-- 3. ATTENDANCE TRANSACTIONS & WORKFLOW TABLES
-- ============================================================================
create table if not exists public.attendance_sessions (
  id text primary key,
  date text not null,
  period_number integer not null,
  subject_id text not null,
  subject_code text,
  subject_name text,
  teacher_id text not null,
  teacher_name text,
  co_teacher_ids text[] not null default '{}',
  substitute_teacher_id text,
  class_id text not null,
  section_id text not null,
  department_id text,
  submission_status text not null check (submission_status in ('pending', 'draft', 'submitted', 'cancelled')),
  present_count integer default 0,
  absent_count integer default 0,
  late_count integer default 0,
  on_duty_count integer default 0,
  leave_count integer default 0,
  suspended_count integer default 0,
  total_students integer default 0,
  submitted_at timestamptz,
  submitted_by_uid text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.attendance_records (
  id text primary key,
  session_id text not null,
  date text not null,
  period_number integer not null,
  subject_id text not null,
  subject_code text,
  subject_name text,
  teacher_id text not null,
  class_id text,
  section_id text not null,
  department_id text,
  student_id text not null,
  register_number text,
  student_name text,
  status text not null check (status in ('P', 'A', 'L', 'OD', 'LV', 'Sus', 'NM')),
  remarks text,
  original_status text check (original_status in ('P', 'A', 'L', 'OD', 'LV', 'Sus', 'NM')),
  recorded_by_uid text not null,
  modified_by_uid text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.attendance_drafts (
  id text primary key,
  session_id text not null,
  teacher_id text not null,
  section_id text not null,
  date text,
  period_number integer,
  entries jsonb not null default '[]'::jsonb,
  saved_by_uid text not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.attendance_corrections (
  id text primary key,
  student_id text not null,
  student_uid text not null,
  student_name text,
  register_number text,
  session_id text not null,
  record_id text,
  date text not null,
  period_number integer not null,
  subject_id text,
  subject_name text,
  teacher_id text not null,
  section_id text,
  current_status text not null check (current_status in ('P', 'A', 'L', 'OD', 'LV', 'Sus', 'NM')),
  requested_status text not null check (requested_status in ('P', 'A', 'L', 'OD', 'LV', 'Sus')),
  reason text not null,
  status text not null check (status in ('pending', 'approved', 'rejected')),
  review_reason text,
  reviewed_by_uid text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.leave_requests (
  id text primary key,
  student_id text not null,
  student_uid text not null,
  student_name text,
  register_number text,
  section_id text not null,
  class_id text,
  leave_type text not null check (leave_type in ('medical', 'personal', 'family', 'academic', 'other')),
  start_date text not null,
  end_date text not null,
  selected_periods integer[],
  reason text not null,
  attachment_name text,
  status text not null check (status in ('pending', 'approved', 'rejected', 'cancelled')),
  review_notes text,
  reviewed_by_uid text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.on_duty_requests (
  id text primary key,
  student_id text not null,
  student_uid text not null,
  student_name text,
  register_number text,
  section_id text not null,
  class_id text,
  category text not null check (category in ('college_event', 'sports', 'technical_competition', 'workshop', 'seminar', 'industrial_visit', 'other')),
  event_title text not null,
  date text not null,
  selected_periods integer[],
  reason text not null,
  document_name text,
  status text not null check (status in ('pending', 'approved', 'rejected', 'cancelled')),
  review_notes text,
  reviewed_by_uid text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id text primary key,
  recipient_uid text not null,
  recipient_role text,
  title text not null,
  message text not null,
  category text,
  link_path text,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.announcements (
  id text primary key,
  title text not null,
  body text not null,
  target_role text not null check (target_role in ('all', 'admin', 'teacher', 'student')),
  priority text not null check (priority in ('normal', 'important', 'urgent')),
  published_by_uid text not null,
  published_by_name text,
  created_at timestamptz not null default now()
);

create table if not exists public.report_exports (
  id text primary key,
  report_type text not null,
  format text not null check (format in ('pdf', 'excel', 'csv', 'print')),
  title text not null,
  date_range text,
  generated_by_uid text not null,
  generated_by_name text,
  row_count integer,
  created_at timestamptz not null default now()
);

create table if not exists public.import_history (
  id text primary key,
  file_name text not null,
  source_type text not null check (source_type in ('excel', 'csv', 'pdf', 'word', 'paste', 'manual')),
  total_rows integer not null,
  imported_count integer not null,
  skipped_count integer,
  target_section_id text,
  imported_by_uid text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.audit_logs (
  id text primary key,
  actor_uid text not null,
  actor_email text,
  actor_role text,
  action text not null,
  entity_type text not null,
  entity_id text,
  details text,
  created_at timestamptz not null default now()
);

create table if not exists public.backups (
  id text primary key,
  label text not null,
  summary text,
  created_by_uid text not null,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- 4. SAFE COLUMN BACKFILL FOR PRE-EXISTING SUPABASE DATABASES
-- ============================================================================
alter table public.admins add column if not exists uid text;
alter table public.admins add column if not exists email text;
alter table public.admins add column if not exists display_name text;
alter table public.admins add column if not exists created_at timestamptz not null default now();

alter table public.users add column if not exists uid text;
alter table public.users add column if not exists email text;
alter table public.users add column if not exists display_name text;
alter table public.users add column if not exists role text;
alter table public.users add column if not exists teacher_id text;
alter table public.users add column if not exists student_id text;
alter table public.users add column if not exists employee_id text;
alter table public.users add column if not exists register_number text;
alter table public.users add column if not exists department_id text;
alter table public.users add column if not exists section_id text;
alter table public.users add column if not exists assigned_section_ids text[] not null default '{}';
alter table public.users add column if not exists is_active boolean not null default true;
alter table public.users add column if not exists theme text not null default 'light';
alter table public.users add column if not exists language text not null default 'en-IN';
alter table public.users add column if not exists notifications_enabled boolean not null default true;
alter table public.users add column if not exists created_at timestamptz not null default now();
alter table public.users add column if not exists updated_at timestamptz not null default now();

-- Backfill uid from legacy id column on admins/users and ensure ON CONFLICT (uid) works
do $$
declare
  tbl text;
  id_type text;
  has_uid_constraint boolean;
begin
  foreach tbl in array array['admins', 'users'] loop
    select data_type into id_type
    from information_schema.columns
    where table_schema = 'public' and table_name = tbl and column_name = 'id';

    if id_type is not null then
      execute format('update public.%I set uid = id::text where uid is null and id is not null;', tbl);
      if id_type = 'uuid' then
        execute format('alter table public.%I alter column id set default gen_random_uuid();', tbl);
      else
        execute format('alter table public.%I alter column id set default gen_random_uuid()::text;', tbl);
      end if;
    end if;

    select exists (
      select 1
      from pg_constraint con
      join pg_class c on c.oid = con.conrelid
      join pg_namespace n on n.oid = c.relnamespace
      join pg_attribute a on a.attrelid = c.oid and a.attnum = any(con.conkey)
      where n.nspname = 'public'
        and c.relname = tbl
        and con.contype in ('p', 'u')
        and array_length(con.conkey, 1) = 1
        and a.attname = 'uid'
    ) into has_uid_constraint;

    if not has_uid_constraint then
      execute format('create unique index if not exists %I on public.%I(uid);', tbl || '_uid_uidx', tbl);
    end if;
  end loop;
end $$;

alter table public.roles add column if not exists id text;
alter table public.roles add column if not exists name text;
alter table public.roles add column if not exists description text;
alter table public.roles add column if not exists permissions text[] not null default '{}';
alter table public.roles add column if not exists updated_at timestamptz not null default now();

alter table public.institution_settings add column if not exists id text default 'default';
alter table public.institution_settings add column if not exists institution_name text;
alter table public.institution_settings add column if not exists address text;
alter table public.institution_settings add column if not exists timezone text default 'Asia/Kolkata';
alter table public.institution_settings add column if not exists min_attendance_percent integer default 75;
alter table public.institution_settings add column if not exists periods_per_day integer default 8;
alter table public.institution_settings add column if not exists working_days integer[] default '{1,2,3,4,5}';
alter table public.institution_settings add column if not exists submission_window_minutes integer default 180;
alter table public.institution_settings add column if not exists late_counts_as_present boolean default true;
alter table public.institution_settings add column if not exists late_weight numeric default 1;
alter table public.institution_settings add column if not exists leave_counts_as_present boolean default false;
alter table public.institution_settings add column if not exists on_duty_counts_as_present boolean default true;
alter table public.institution_settings add column if not exists maintenance_mode boolean default false;
alter table public.institution_settings add column if not exists admin_master_key_hash text;
alter table public.institution_settings add column if not exists updated_at timestamptz not null default now();

alter table public.departments add column if not exists id text;
alter table public.departments add column if not exists code text;
alter table public.departments add column if not exists name text;
alter table public.departments add column if not exists head_name text;
alter table public.departments add column if not exists hod_name text;
alter table public.departments add column if not exists description text;
alter table public.departments add column if not exists is_active boolean not null default true;

-- Drop strict not-null constraint on hod_name / head_name if pre-existing schema had them not null
alter table public.departments alter column hod_name drop not null;
alter table public.departments alter column head_name drop not null;

alter table public.academic_years add column if not exists id text;
alter table public.academic_years add column if not exists name text;
alter table public.academic_years add column if not exists start_date text;
alter table public.academic_years add column if not exists end_date text;
alter table public.academic_years add column if not exists is_current boolean not null default true;

alter table public.semesters add column if not exists id text;
alter table public.semesters add column if not exists academic_year_id text;
alter table public.semesters add column if not exists name text;
alter table public.semesters add column if not exists number integer;
alter table public.semesters add column if not exists start_date text;
alter table public.semesters add column if not exists end_date text;
alter table public.semesters add column if not exists is_current boolean not null default true;

alter table public.classes add column if not exists id text;
alter table public.classes add column if not exists code text;
alter table public.classes add column if not exists name text;
alter table public.classes add column if not exists department_id text;
alter table public.classes add column if not exists year_number integer;
alter table public.classes add column if not exists semester_id text;
alter table public.classes add column if not exists academic_year_id text;
alter table public.classes add column if not exists is_active boolean not null default true;

alter table public.sections add column if not exists id text;
alter table public.sections add column if not exists name text;
alter table public.sections add column if not exists class_id text;
alter table public.sections add column if not exists department_id text;
alter table public.sections add column if not exists capacity integer;
alter table public.sections add column if not exists is_active boolean not null default true;

alter table public.subjects add column if not exists id text;
alter table public.subjects add column if not exists code text;
alter table public.subjects add column if not exists name text;
alter table public.subjects add column if not exists department_id text;
alter table public.subjects add column if not exists class_id text;
alter table public.subjects add column if not exists semester_id text;
alter table public.subjects add column if not exists type text;
alter table public.subjects add column if not exists credits integer;
alter table public.subjects add column if not exists min_attendance_percent integer default 75;
alter table public.subjects add column if not exists is_active boolean not null default true;

alter table public.students add column if not exists id text;
alter table public.students add column if not exists register_number text;
alter table public.students add column if not exists roll text default '01';
alter table public.students add column if not exists roll_number text default '01';
alter table public.students add column if not exists name text;
alter table public.students add column if not exists email text;
alter table public.students add column if not exists department_id text default 'dept_eee';
alter table public.students add column if not exists department text default 'dept_eee';
alter table public.students add column if not exists class_id text default 'cls_eee_2a';
alter table public.students add column if not exists class text default 'cls_eee_2a';
alter table public.students add column if not exists section_id text default 'sec_eee_2a';
alter table public.students add column if not exists section text default 'sec_eee_2a';
alter table public.students add column if not exists year text default '2';
alter table public.students add column if not exists year_number integer default 2;
alter table public.students add column if not exists semester_id text default 'sem_4';
alter table public.students add column if not exists semester text default 'sem_4';
alter table public.students add column if not exists academic_year_id text default 'ay_2026_27_even';
alter table public.students add column if not exists academic_year text default 'ay_2026_27_even';
alter table public.students add column if not exists role text default 'student';
alter table public.students add column if not exists uid text;
alter table public.students add column if not exists is_active boolean not null default true;
alter table public.students add column if not exists created_at timestamptz not null default now();
alter table public.students add column if not exists updated_at timestamptz not null default now();
-- Drop legacy unique constraints on non-unique student columns (rolls repeat per section)
alter table public.students drop constraint if exists students_roll_key cascade;
alter table public.students drop constraint if exists students_roll_number_key cascade;
alter table public.students drop constraint if exists students_roll_idx cascade;
alter table public.students drop constraint if exists students_roll_number_idx cascade;
drop index if exists public.students_roll_key cascade;
drop index if exists public.students_roll_number_key cascade;
drop index if exists public.students_roll_idx cascade;
drop index if exists public.students_roll_number_idx cascade;

do $$
declare
  c record;
begin
  -- Drop any single-column UNIQUE constraints on columns that repeat across sections/periods/days
  for c in (
    select tc.table_name, tc.constraint_name
    from information_schema.table_constraints tc
    join information_schema.key_column_usage kcu
      on tc.constraint_name = kcu.constraint_name
      and tc.table_schema = kcu.table_schema
    where tc.table_schema = 'public'
      and tc.constraint_type = 'UNIQUE'
      and (
        (tc.table_name = 'students' and kcu.column_name in ('roll', 'roll_number', 'section', 'section_id', 'class', 'class_id', 'department', 'department_id', 'year', 'year_number', 'semester', 'semester_id', 'role'))
        or (tc.table_name = 'timetables' and kcu.column_name in ('section_id', 'class_id', 'day_of_week', 'period_number', 'subject_id', 'teacher_id'))
        or (tc.table_name = 'attendance_sessions' and kcu.column_name in ('date', 'period_number', 'section_id', 'class_id', 'teacher_id', 'subject_id'))
        or (tc.table_name = 'attendance_records' and kcu.column_name in ('date', 'period_number', 'section_id', 'student_id', 'session_id', 'status'))
        or (tc.table_name = 'teacher_assignments' and kcu.column_name in ('teacher_id', 'subject_id', 'section_id', 'day_of_week', 'period_number'))
        or (tc.table_name = 'teacher_directory' and kcu.column_name in ('department_id', 'designation'))
      )
  ) loop
    begin
      execute format('alter table public.%I drop constraint if exists %I cascade;', c.table_name, c.constraint_name);
    exception when others then
      null;
    end;
  end loop;

  -- Drop standalone unique indexes on non-unique columns
  for c in (
    select t.relname as table_name, i.relname as index_name
    from pg_class t
    join pg_index x on t.oid = x.indrelid
    join pg_class i on i.oid = x.indexrelid
    join pg_attribute a on a.attrelid = t.oid and a.attnum = any(x.indkey)
    join pg_namespace n on n.oid = t.relnamespace
    where n.nspname = 'public'
      and x.indisunique = true
      and not x.indisprimary
      and (
        (t.relname = 'students' and a.attname in ('roll', 'roll_number', 'section', 'section_id', 'class', 'class_id', 'department', 'department_id', 'year', 'year_number', 'semester', 'semester_id', 'role'))
        or (t.relname = 'timetables' and a.attname in ('section_id', 'class_id', 'day_of_week', 'period_number', 'subject_id', 'teacher_id'))
        or (t.relname = 'attendance_sessions' and a.attname in ('date', 'period_number', 'section_id', 'class_id', 'teacher_id', 'subject_id'))
        or (t.relname = 'attendance_records' and a.attname in ('date', 'period_number', 'section_id', 'student_id', 'session_id', 'status'))
      )
  ) loop
    begin
      execute format('drop index if exists public.%I cascade;', c.index_name);
    exception when others then
      null;
    end;
  end loop;
end $$;

update public.students set roll = coalesce(roll, roll_number, right(register_number, 2), '01') where roll is null;
update public.students set roll_number = coalesce(roll_number, roll, right(register_number, 2), '01') where roll_number is null;
update public.students set year_number = coalesce(year_number, 2) where year_number is null;
update public.students set section = coalesce(section, section_id, 'sec_eee_2a') where section is null;
update public.students set department = coalesce(department, department_id, 'dept_eee') where department is null;
update public.students set class = coalesce(class, class_id, 'cls_eee_2a') where class is null;
update public.students set semester = coalesce(semester, semester_id, 'sem_4') where semester is null;
update public.students set academic_year = coalesce(academic_year, academic_year_id, 'ay_2026_27_even') where academic_year is null;

do $$
declare
  col_type text;
begin
  select data_type into col_type
  from information_schema.columns
  where table_schema = 'public' and table_name = 'students' and column_name = 'year';

  if col_type in ('integer', 'smallint', 'bigint', 'numeric') then
    execute 'update public.students set year = coalesce(year, year_number, 2) where year is null;';
  else
    execute 'update public.students set year = coalesce(year, year_number::text, ''2'') where year is null;';
  end if;
exception when others then
  null;
end $$;

alter table public.students alter column roll drop not null;
alter table public.students alter column roll set default '01';
alter table public.students alter column roll_number drop not null;
alter table public.students alter column roll_number set default '01';
alter table public.students alter column year drop not null;
alter table public.students alter column year_number drop not null;
alter table public.students alter column year_number set default 2;
alter table public.students alter column section drop not null;
alter table public.students alter column section set default 'sec_eee_2a';
alter table public.students alter column department drop not null;
alter table public.students alter column department set default 'dept_eee';
alter table public.students alter column class drop not null;
alter table public.students alter column class set default 'cls_eee_2a';
alter table public.students alter column semester drop not null;
alter table public.students alter column semester set default 'sem_4';
alter table public.students alter column academic_year drop not null;
alter table public.students alter column academic_year set default 'ay_2026_27_even';
alter table public.students alter column email drop not null;

alter table public.teachers add column if not exists id text;
alter table public.teachers add column if not exists employee_id text;
alter table public.teachers add column if not exists name text;
alter table public.teachers add column if not exists email text;
alter table public.teachers add column if not exists department_id text;
alter table public.teachers add column if not exists designation text;
alter table public.teachers add column if not exists assigned_section_ids text[] not null default '{}';
alter table public.teachers add column if not exists assigned_subject_ids text[] not null default '{}';
alter table public.teachers add column if not exists uid text;
alter table public.teachers add column if not exists password text;
alter table public.teachers add column if not exists is_active boolean not null default true;
alter table public.teachers add column if not exists created_at timestamptz not null default now();
alter table public.teachers add column if not exists updated_at timestamptz not null default now();
alter table public.teachers add column if not exists department text default 'dept_eee';
update public.teachers set department = coalesce(department, department_id, 'dept_eee') where department is null;
alter table public.teachers alter column department drop not null;
alter table public.teachers alter column department set default 'dept_eee';
alter table public.teachers alter column password drop not null;
alter table public.teachers alter column designation drop not null;
alter table public.teachers alter column email drop not null;

alter table public.teacher_directory add column if not exists id text;
alter table public.teacher_directory add column if not exists employee_id text;
alter table public.teacher_directory add column if not exists name text;
alter table public.teacher_directory add column if not exists department_id text;
alter table public.teacher_directory add column if not exists designation text;
alter table public.teacher_directory add column if not exists is_active boolean not null default true;
update public.teacher_directory set department_id = coalesce(department_id, 'dept_eee') where department_id is null;
update public.teacher_directory set employee_id = coalesce(employee_id, 'FAC-' || id) where employee_id is null;
alter table public.teacher_directory alter column department_id drop not null;
alter table public.teacher_directory alter column employee_id drop not null;

alter table public.teacher_assignments add column if not exists id text;
alter table public.teacher_assignments add column if not exists teacher_id text;
alter table public.teacher_assignments add column if not exists teacher_name text;
alter table public.teacher_assignments add column if not exists subject_id text;
alter table public.teacher_assignments add column if not exists subject_code text;
alter table public.teacher_assignments add column if not exists subject_name text;
alter table public.teacher_assignments add column if not exists department_id text;
alter table public.teacher_assignments add column if not exists class_id text;
alter table public.teacher_assignments add column if not exists section_id text;
alter table public.teacher_assignments add column if not exists semester_id text;
alter table public.teacher_assignments add column if not exists day_of_week integer;
alter table public.teacher_assignments add column if not exists period_number integer;
alter table public.teacher_assignments add column if not exists start_time text;
alter table public.teacher_assignments add column if not exists end_time text;
alter table public.teacher_assignments add column if not exists is_active boolean not null default true;

alter table public.periods add column if not exists id text;
alter table public.periods add column if not exists period_number integer;
alter table public.periods add column if not exists label text;
alter table public.periods add column if not exists start_time text;
alter table public.periods add column if not exists end_time text;
alter table public.periods add column if not exists type text;
alter table public.periods add column if not exists is_active boolean not null default true;

alter table public.timetables add column if not exists id text;
alter table public.timetables add column if not exists section_id text;
alter table public.timetables add column if not exists class_id text;
alter table public.timetables add column if not exists department_id text;
alter table public.timetables add column if not exists day_of_week integer;
alter table public.timetables add column if not exists period_number integer;
alter table public.timetables add column if not exists subject_id text;
alter table public.timetables add column if not exists subject_code text;
alter table public.timetables add column if not exists subject_name text;
alter table public.timetables add column if not exists teacher_id text;
alter table public.timetables add column if not exists teacher_name text;
alter table public.timetables add column if not exists co_teacher_ids text[] not null default '{}';
alter table public.timetables add column if not exists co_teacher_names text[] not null default '{}';
alter table public.timetables add column if not exists slot_type text;
alter table public.timetables add column if not exists start_time text;
alter table public.timetables add column if not exists end_time text;
alter table public.timetables add column if not exists room text;
alter table public.timetables add column if not exists is_active boolean not null default true;

alter table public.timetable_overrides add column if not exists id text;
alter table public.timetable_overrides add column if not exists section_id text;

alter table public.substitute_assignments add column if not exists id text;
alter table public.substitute_assignments add column if not exists section_id text;
alter table public.substitute_assignments add column if not exists substitute_teacher_id text;
alter table public.substitute_assignments add column if not exists original_teacher_id text;

alter table public.holidays add column if not exists id text;
alter table public.holidays add column if not exists date text;
alter table public.holidays add column if not exists title text;
alter table public.holidays add column if not exists type text;
alter table public.holidays add column if not exists description text;

alter table public.attendance_sessions add column if not exists id text;
alter table public.attendance_sessions add column if not exists section_id text;
alter table public.attendance_sessions add column if not exists class_id text;
alter table public.attendance_sessions add column if not exists department_id text;
alter table public.attendance_sessions add column if not exists teacher_id text;
alter table public.attendance_sessions add column if not exists co_teacher_ids text[] not null default '{}';
alter table public.attendance_sessions add column if not exists substitute_teacher_id text;
alter table public.attendance_sessions add column if not exists suspended_count integer default 0;

alter table public.attendance_records add column if not exists id text;
alter table public.attendance_records add column if not exists session_id text;
alter table public.attendance_records add column if not exists date text;
alter table public.attendance_records add column if not exists section_id text;
alter table public.attendance_records add column if not exists class_id text;
alter table public.attendance_records add column if not exists department_id text;
alter table public.attendance_records add column if not exists student_id text;
alter table public.attendance_records add column if not exists teacher_id text;

alter table public.attendance_drafts add column if not exists id text;
alter table public.attendance_drafts add column if not exists section_id text;
alter table public.attendance_drafts add column if not exists teacher_id text;

alter table public.attendance_corrections add column if not exists id text;
alter table public.attendance_corrections add column if not exists section_id text;
alter table public.attendance_corrections add column if not exists teacher_id text;
alter table public.attendance_corrections add column if not exists student_uid text;
alter table public.attendance_corrections add column if not exists status text;

alter table public.leave_requests add column if not exists id text;
alter table public.leave_requests add column if not exists section_id text;
alter table public.leave_requests add column if not exists student_uid text;
alter table public.leave_requests add column if not exists status text;

alter table public.on_duty_requests add column if not exists id text;
alter table public.on_duty_requests add column if not exists section_id text;
alter table public.on_duty_requests add column if not exists student_uid text;
alter table public.on_duty_requests add column if not exists status text;

alter table public.notifications add column if not exists id text;
alter table public.notifications add column if not exists recipient_uid text;

alter table public.announcements add column if not exists id text;
alter table public.announcements add column if not exists title text;
alter table public.announcements add column if not exists body text;
alter table public.announcements add column if not exists target_role text;
alter table public.announcements add column if not exists priority text;
alter table public.announcements add column if not exists published_by_uid text;
alter table public.announcements add column if not exists published_by_name text;

alter table public.report_exports add column if not exists id text;
alter table public.report_exports add column if not exists generated_by_uid text;

alter table public.import_history add column if not exists id text;
alter table public.import_history add column if not exists imported_by_uid text;

alter table public.audit_logs add column if not exists id text;
alter table public.audit_logs add column if not exists actor_uid text;

alter table public.backups add column if not exists id text;
alter table public.backups add column if not exists created_by_uid text;

-- Dynamic guard: Drop NOT NULL on all non-primary-key columns in all application tables.
-- This guarantees that pre-existing custom columns or legacy schema definitions will never trigger ERROR 23502.
do $$
declare
  r record;
begin
  for r in (
    select c.table_name, c.column_name
    from information_schema.columns c
    left join (
      select kcu.table_schema, kcu.table_name, kcu.column_name
      from information_schema.table_constraints tc
      join information_schema.key_column_usage kcu
        on tc.constraint_name = kcu.constraint_name
        and tc.table_schema = kcu.table_schema
      where tc.constraint_type = 'PRIMARY KEY'
    ) pk on c.table_schema = pk.table_schema 
        and c.table_name = pk.table_name 
        and c.column_name = pk.column_name
    where c.table_schema = 'public'
      and c.is_nullable = 'NO'
      and pk.column_name is null
      and c.table_name in (
        'admins', 'users', 'institution_settings', 'departments', 'academic_years',
        'semesters', 'classes', 'sections', 'subjects', 'students', 'teachers',
        'teacher_directory', 'teacher_assignments', 'timetables', 'timetable_overrides',
        'substitute_assignments', 'holidays', 'attendance_sessions', 'attendance_records',
        'attendance_drafts', 'attendance_corrections', 'leave_requests', 'on_duty_requests',
        'notifications', 'announcements', 'report_exports', 'import_history', 'audit_logs', 'backups'
      )
  ) loop
    begin
      execute format('alter table public.%I alter column %I drop not null;', r.table_name, r.column_name);
    exception when others then
      null;
    end;
  end loop;
end $$;

-- ============================================================================
-- 5. INDEXES & SECURITY HELPER FUNCTIONS
-- ============================================================================
create index if not exists idx_students_section on public.students(section_id);
create index if not exists idx_sessions_date_sec on public.attendance_sessions(date, section_id);
create index if not exists idx_records_student on public.attendance_records(student_id);
create index if not exists idx_records_session on public.attendance_records(session_id);
create index if not exists idx_records_date on public.attendance_records(date);

create or replace function public.is_signed_in()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select auth.uid() is not null;
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select auth.uid() is not null and (
    lower(coalesce(auth.jwt()->>'email', '')) = 'suryanarayananks2007@gmail.com'
    or exists (select 1 from public.admins where uid = auth.uid()::text)
  );
$$;

create or replace function public.is_teacher()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.users
    where uid = auth.uid()::text and role = 'teacher' and is_active = true
  );
$$;

create or replace function public.is_student()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.users
    where uid = auth.uid()::text and role = 'student' and is_active = true
  );
$$;

create or replace function public.my_teacher_id()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select teacher_id from public.users where uid = auth.uid()::text limit 1;
$$;

create or replace function public.my_student_id()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select student_id from public.users where uid = auth.uid()::text limit 1;
$$;

create or replace function public.my_section_id()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select section_id from public.users where uid = auth.uid()::text limit 1;
$$;

create or replace function public.my_user_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role from public.users where uid = auth.uid()::text limit 1;
$$;

create or replace function public.is_assigned_section(sec_id text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.users
    where uid = auth.uid()::text
      and role = 'teacher'
      and is_active = true
      and (
        sec_id = any(coalesce(assigned_section_ids, '{}'))
        or exists (
          select 1 from public.teachers t
          where t.id = teacher_id and sec_id = any(coalesce(t.assigned_section_ids, '{}'))
        )
      )
  );
$$;

-- Allows unauthenticated teacher sign-in form to resolve Employee ID / Name / Username -> login email
create or replace function public.resolve_teacher_login_email(identifier text)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select lower(t.email)
  from public.teachers t
  where t.is_active = true
    and (
      lower(t.email) = lower(trim(identifier))
      or regexp_replace(lower(t.employee_id), '[^a-z0-9]', '', 'g') = regexp_replace(lower(trim(identifier)), '[^a-z0-9]', '', 'g')
      or regexp_replace(lower(split_part(t.email, '@', 1)), '[^a-z0-9]', '', 'g') = regexp_replace(lower(trim(identifier)), '[^a-z0-9]', '', 'g')
      or regexp_replace(lower(t.name), '[^a-z0-9]', '', 'g') = regexp_replace(lower(trim(identifier)), '[^a-z0-9]', '', 'g')
      or (
        length(regexp_replace(lower(trim(identifier)), '[^a-z0-9]', '', 'g')) >= 4
        and regexp_replace(lower(t.name), '[^a-z0-9]', '', 'g') like '%' || regexp_replace(lower(trim(identifier)), '[^a-z0-9]', '', 'g') || '%'
      )
    )
  order by
    case
      when lower(t.email) = lower(trim(identifier)) then 1
      when regexp_replace(lower(t.employee_id), '[^a-z0-9]', '', 'g') = regexp_replace(lower(trim(identifier)), '[^a-z0-9]', '', 'g') then 2
      else 3
    end
  limit 1;
$$;
grant execute on function public.resolve_teacher_login_email(text) to anon, authenticated;

-- ============================================================================
-- 6. ROW LEVEL SECURITY (RLS) POLICIES ACROSS ALL 31 TABLES
-- ============================================================================
do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'admins','users','roles','institution_settings','departments','academic_years',
    'semesters','classes','sections','subjects','students','teachers','teacher_directory',
    'teacher_assignments','periods','timetables','timetable_overrides','substitute_assignments',
    'holidays','attendance_sessions','attendance_records','attendance_drafts',
    'attendance_corrections','leave_requests','on_duty_requests','notifications',
    'announcements','report_exports','import_history','audit_logs','backups'
  ] loop
    execute format('alter table public.%I enable row level security;', tbl);
  end loop;
end $$;

-- Admins
drop policy if exists admins_select on public.admins;
create policy admins_select on public.admins for select using (public.is_signed_in() and (uid = auth.uid()::text or public.is_admin()));
drop policy if exists admins_write on public.admins;
create policy admins_write on public.admins for all using (public.is_admin()) with check (public.is_admin());

-- Users
drop policy if exists users_select on public.users;
create policy users_select on public.users for select using (public.is_signed_in() and (uid = auth.uid()::text or public.is_admin()));
drop policy if exists users_insert on public.users;
create policy users_insert on public.users for insert with check (
  public.is_admin()
  or (
    public.is_signed_in()
    and uid = auth.uid()::text
    and is_active = true
    and (
      (role = 'student' and teacher_id is null and cardinality(coalesce(assigned_section_ids, '{}')) = 0)
      or (
        role = 'teacher'
        and exists (
          select 1 from public.teachers t
          where t.id = teacher_id and lower(t.email) = lower(coalesce(auth.jwt()->>'email', ''))
        )
      )
    )
  )
);
drop policy if exists users_update on public.users;
create policy users_update on public.users for update using (
  public.is_admin() or (public.is_signed_in() and uid = auth.uid()::text)
) with check (
  public.is_admin() or (public.is_signed_in() and uid = auth.uid()::text and role = public.my_user_role())
);
drop policy if exists users_delete on public.users;
create policy users_delete on public.users for delete using (public.is_admin());

-- Reference Metadata Tables (Readable by signed-in users, writable by admins)
do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'roles','institution_settings','departments','academic_years',
    'semesters','classes','sections','subjects','periods','holidays','teacher_directory'
  ] loop
    execute format('drop policy if exists %I_select on public.%I;', tbl, tbl);
    execute format('create policy %I_select on public.%I for select using (public.is_signed_in());', tbl, tbl);
    execute format('drop policy if exists %I_write on public.%I;', tbl, tbl);
    execute format('create policy %I_write on public.%I for all using (public.is_admin()) with check (public.is_admin());', tbl, tbl);
  end loop;
end $$;

-- Students
drop policy if exists students_select on public.students;
create policy students_select on public.students for select using (
  public.is_admin()
  or public.is_assigned_section(section_id)
  or (public.is_student() and (id = public.my_student_id() or uid = auth.uid()::text))
  or (public.is_signed_in() and lower(coalesce(email, '')) = lower(coalesce(auth.jwt()->>'email', '')))
);
drop policy if exists students_write on public.students;
create policy students_write on public.students for all using (public.is_admin()) with check (public.is_admin());

-- Teachers (Email/PII protected from students)
drop policy if exists teachers_select on public.teachers;
create policy teachers_select on public.teachers for select using (
  public.is_admin() or (public.is_teacher() and id = public.my_teacher_id())
);
drop policy if exists teachers_write on public.teachers;
create policy teachers_write on public.teachers for all using (public.is_admin()) with check (public.is_admin());

-- Teacher Assignments & Timetables
drop policy if exists ta_select on public.teacher_assignments;
create policy ta_select on public.teacher_assignments for select using (
  public.is_admin()
  or (public.is_teacher() and teacher_id = public.my_teacher_id())
  or (public.is_student() and section_id = public.my_section_id())
);
drop policy if exists ta_write on public.teacher_assignments;
create policy ta_write on public.teacher_assignments for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists tt_select on public.timetables;
create policy tt_select on public.timetables for select using (
  public.is_admin()
  or (public.is_teacher() and (teacher_id = public.my_teacher_id() or public.my_teacher_id() = any(coalesce(co_teacher_ids, '{}'))))
  or (public.is_student() and section_id = public.my_section_id())
);
drop policy if exists tt_write on public.timetables;
create policy tt_write on public.timetables for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists tto_select on public.timetable_overrides;
create policy tto_select on public.timetable_overrides for select using (public.is_signed_in());
drop policy if exists tto_write on public.timetable_overrides;
create policy tto_write on public.timetable_overrides for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists sub_select on public.substitute_assignments;
create policy sub_select on public.substitute_assignments for select using (
  public.is_admin() or (public.is_teacher() and (substitute_teacher_id = public.my_teacher_id() or original_teacher_id = public.my_teacher_id()))
);
drop policy if exists sub_write on public.substitute_assignments;
create policy sub_write on public.substitute_assignments for all using (public.is_admin()) with check (public.is_admin());

-- Attendance Sessions, Records, Drafts
drop policy if exists sess_select on public.attendance_sessions;
create policy sess_select on public.attendance_sessions for select using (
  public.is_admin()
  or (public.is_teacher() and (teacher_id = public.my_teacher_id() or substitute_teacher_id = public.my_teacher_id() or public.my_teacher_id() = any(coalesce(co_teacher_ids, '{}')) or public.is_assigned_section(section_id)))
  or (public.is_student() and section_id = public.my_section_id())
);
drop policy if exists sess_write on public.attendance_sessions;
create policy sess_write on public.attendance_sessions for all using (
  public.is_admin()
  or (public.is_teacher() and (teacher_id = public.my_teacher_id() or substitute_teacher_id = public.my_teacher_id() or public.is_assigned_section(section_id)))
) with check (
  public.is_admin()
  or (public.is_teacher() and (teacher_id = public.my_teacher_id() or substitute_teacher_id = public.my_teacher_id() or public.is_assigned_section(section_id)))
);

drop policy if exists rec_select on public.attendance_records;
create policy rec_select on public.attendance_records for select using (
  public.is_admin()
  or (public.is_teacher() and (teacher_id = public.my_teacher_id() or public.is_assigned_section(section_id)))
  or (public.is_student() and student_id = public.my_student_id())
);
drop policy if exists rec_insert_update on public.attendance_records;
create policy rec_insert_update on public.attendance_records for insert with check (
  public.is_admin() or (public.is_teacher() and public.is_assigned_section(section_id))
);
drop policy if exists rec_update on public.attendance_records;
create policy rec_update on public.attendance_records for update using (
  public.is_admin() or (public.is_teacher() and public.is_assigned_section(section_id))
) with check (
  public.is_admin() or (public.is_teacher() and public.is_assigned_section(section_id))
);
drop policy if exists rec_delete on public.attendance_records;
create policy rec_delete on public.attendance_records for delete using (public.is_admin());

drop policy if exists drafts_all on public.attendance_drafts;
create policy drafts_all on public.attendance_drafts for all using (
  public.is_admin() or (public.is_teacher() and (teacher_id = public.my_teacher_id() or public.is_assigned_section(section_id)))
) with check (
  public.is_admin() or (public.is_teacher() and (teacher_id = public.my_teacher_id() or public.is_assigned_section(section_id)))
);

-- Student Workflows: Corrections, Leave, On-Duty
drop policy if exists cor_select on public.attendance_corrections;
create policy cor_select on public.attendance_corrections for select using (
  public.is_admin() or (public.is_teacher() and teacher_id = public.my_teacher_id()) or student_uid = auth.uid()::text
);
drop policy if exists cor_insert on public.attendance_corrections;
create policy cor_insert on public.attendance_corrections for insert with check (
  public.is_admin() or (public.is_student() and student_uid = auth.uid()::text and status = 'pending')
);
drop policy if exists cor_update on public.attendance_corrections;
create policy cor_update on public.attendance_corrections for update using (
  public.is_admin() or (public.is_teacher() and teacher_id = public.my_teacher_id())
);
drop policy if exists cor_delete on public.attendance_corrections;
create policy cor_delete on public.attendance_corrections for delete using (public.is_admin());

drop policy if exists lv_select on public.leave_requests;
create policy lv_select on public.leave_requests for select using (
  public.is_admin() or public.is_assigned_section(section_id) or student_uid = auth.uid()::text
);
drop policy if exists lv_insert on public.leave_requests;
create policy lv_insert on public.leave_requests for insert with check (
  public.is_admin() or (public.is_student() and student_uid = auth.uid()::text and status = 'pending')
);
drop policy if exists lv_update on public.leave_requests;
create policy lv_update on public.leave_requests for update using (
  public.is_admin() or public.is_assigned_section(section_id) or (public.is_student() and student_uid = auth.uid()::text and status = 'cancelled')
);
drop policy if exists lv_delete on public.leave_requests;
create policy lv_delete on public.leave_requests for delete using (public.is_admin());

drop policy if exists od_select on public.on_duty_requests;
create policy od_select on public.on_duty_requests for select using (
  public.is_admin() or public.is_assigned_section(section_id) or student_uid = auth.uid()::text
);
drop policy if exists od_insert on public.on_duty_requests;
create policy od_insert on public.on_duty_requests for insert with check (
  public.is_admin() or (public.is_student() and student_uid = auth.uid()::text and status = 'pending')
);
drop policy if exists od_update on public.on_duty_requests;
create policy od_update on public.on_duty_requests for update using (
  public.is_admin() or public.is_assigned_section(section_id) or (public.is_student() and student_uid = auth.uid()::text and status = 'cancelled')
);
drop policy if exists od_delete on public.on_duty_requests;
create policy od_delete on public.on_duty_requests for delete using (public.is_admin());

-- Notifications, Announcements, Exports, Imports, Audit Logs, Backups
drop policy if exists notif_select on public.notifications;
create policy notif_select on public.notifications for select using (public.is_admin() or recipient_uid = auth.uid()::text);
drop policy if exists notif_insert on public.notifications;
create policy notif_insert on public.notifications for insert with check (public.is_admin() or public.is_teacher());
drop policy if exists notif_update on public.notifications;
create policy notif_update on public.notifications for update using (public.is_admin() or recipient_uid = auth.uid()::text);

drop policy if exists ann_select on public.announcements;
create policy ann_select on public.announcements for select using (public.is_signed_in());
drop policy if exists ann_write on public.announcements;
create policy ann_write on public.announcements for all using (public.is_admin() or public.is_teacher()) with check (public.is_admin() or public.is_teacher());

drop policy if exists exp_select on public.report_exports;
create policy exp_select on public.report_exports for select using (public.is_admin() or generated_by_uid = auth.uid()::text);
drop policy if exists exp_insert on public.report_exports;
create policy exp_insert on public.report_exports for insert with check (public.is_signed_in() and generated_by_uid = auth.uid()::text);

drop policy if exists imp_all on public.import_history;
create policy imp_all on public.import_history for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists audit_select on public.audit_logs;
create policy audit_select on public.audit_logs for select using (public.is_admin());
drop policy if exists audit_insert on public.audit_logs;
create policy audit_insert on public.audit_logs for insert with check (public.is_signed_in() and actor_uid = auth.uid()::text);
-- Audit logs are append-only: no update or delete policy

drop policy if exists bak_all on public.backups;
create policy bak_all on public.backups for all using (public.is_admin()) with check (public.is_admin());

-- ============================================================================
-- 7. INSERT REAL SREC INSTITUTIONAL DATA, TEACHERS, STUDENTS & TIMETABLE
-- ============================================================================

-- 7.1 Institution Settings
insert into public.institution_settings (
  id, institution_name, address, timezone, min_attendance_percent, periods_per_day,
  working_days, submission_window_minutes, late_counts_as_present, late_weight,
  leave_counts_as_present, on_duty_counts_as_present, maintenance_mode, updated_at
) values (
  'default',
  'Sri Ramakrishna Engineering College',
  'Vattamalaipalayam, N.G.G.O. Colony Post, Coimbatore – 641022 · www.srec.ac.in · +917530089996',
  'Asia/Kolkata',
  75,
  8,
  '{1,2,3,4,5}',
  180,
  true,
  1,
  false,
  true,
  false,
  now()
) on conflict (id) do update set
  institution_name = excluded.institution_name,
  address = excluded.address,
  timezone = excluded.timezone,
  min_attendance_percent = excluded.min_attendance_percent,
  periods_per_day = excluded.periods_per_day,
  working_days = excluded.working_days,
  submission_window_minutes = excluded.submission_window_minutes,
  late_counts_as_present = excluded.late_counts_as_present,
  late_weight = excluded.late_weight,
  leave_counts_as_present = excluded.leave_counts_as_present,
  on_duty_counts_as_present = excluded.on_duty_counts_as_present,
  updated_at = now();

-- 7.2 Roles
insert into public.roles (id, name, description, permissions, updated_at) values
  ('admin', 'Main Administrator', 'Full institutional, timetable, faculty, student, and policy control.', '{manage_institution,manage_users,manage_timetable,mark_attendance,export_reports,view_audit}', now()),
  ('teacher', 'Subject Teacher', 'Independent period attendance marking, corrections review, leave & on-duty review.', '{mark_attendance,review_corrections,review_leave,review_od,export_reports}', now()),
  ('student', 'Student', 'Read-only personal attendance records, timetable, leave/on-duty/correction requests.', '{view_self_attendance,submit_leave,submit_od,submit_correction}', now())
on conflict (id) do update set
  name = excluded.name,
  description = excluded.description,
  permissions = excluded.permissions,
  updated_at = now();

-- 7.3 Departments
insert into public.departments (id, code, name, head_name, hod_name, description, is_active) values
  ('dept_eee', 'EEE', 'Electrical and Electronics Engineering', 'Dr.S.Allirani', 'Dr.S.Allirani', 'Department of Electrical and Electronics Engineering — Academic Year 2026-2027 (Even Sem)', true),
  ('dept_maths', 'MATHS', 'Mathematics', 'Dr.P.Vasanthi', 'Dr.P.Vasanthi', null, true),
  ('dept_cse', 'CSE', 'Computer Science and Engineering', 'CSE Faculty', 'CSE Faculty', null, true),
  ('dept_cdpd', 'CDPD', 'Career Development & Placement Division', 'CDPD Training Team', 'CDPD Training Team', null, true)
on conflict (id) do update set
  code = excluded.code,
  name = excluded.name,
  head_name = excluded.head_name,
  hod_name = excluded.hod_name,
  description = excluded.description,
  is_active = excluded.is_active;

-- 7.4 Academic Year & Semester
insert into public.academic_years (id, name, start_date, end_date, is_current) values
  ('ay_2026_27_even', '2026-2027 (Even Sem)', '2026-12-14', '2027-05-31', true)
on conflict (id) do update set
  name = excluded.name,
  start_date = excluded.start_date,
  end_date = excluded.end_date,
  is_current = excluded.is_current;

insert into public.semesters (id, academic_year_id, name, number, start_date, end_date, is_current) values
  ('sem_4', 'ay_2026_27_even', 'Semester IV (Batch 2025)', 4, '2026-12-14', '2027-05-15', true)
on conflict (id) do update set
  academic_year_id = excluded.academic_year_id,
  name = excluded.name,
  number = excluded.number,
  start_date = excluded.start_date,
  end_date = excluded.end_date,
  is_current = excluded.is_current;

-- 7.5 Classes & Sections
insert into public.classes (id, code, name, department_id, year_number, semester_id, academic_year_id, is_active) values
  ('cls_eee_2a', 'II-EEE-A', 'II/IV EEE A (Hall C202)', 'dept_eee', 2, 'sem_4', 'ay_2026_27_even', true),
  ('cls_eee_2b', 'II-EEE-B', 'II/IV EEE B (Hall C203)', 'dept_eee', 2, 'sem_4', 'ay_2026_27_even', true)
on conflict (id) do update set
  code = excluded.code,
  name = excluded.name,
  department_id = excluded.department_id,
  year_number = excluded.year_number,
  semester_id = excluded.semester_id,
  academic_year_id = excluded.academic_year_id,
  is_active = excluded.is_active;

insert into public.sections (id, name, class_id, department_id, capacity, is_active) values
  ('sec_eee_2a', 'II/IV EEE A (C202)', 'cls_eee_2a', 'dept_eee', 50, true),
  ('sec_eee_2b', 'II/IV EEE B (C203)', 'cls_eee_2b', 'dept_eee', 49, true)
on conflict (id) do update set
  name = excluded.name,
  class_id = excluded.class_id,
  department_id = excluded.department_id,
  capacity = excluded.capacity,
  is_active = excluded.is_active;

-- 7.6 Bell Schedule Periods (Periods 1..8)
insert into public.periods (id, period_number, label, start_time, end_time, type, is_active) values
  ('p1', 1, 'Period 1', '08:45', '09:35', 'class', true),
  ('p2', 2, 'Period 2', '09:35', '10:25', 'class', true),
  ('p3', 3, 'Period 3', '10:45', '11:35', 'class', true),
  ('p4', 4, 'Period 4', '11:35', '12:25', 'class', true),
  ('p5', 5, 'Period 5', '13:10', '14:00', 'class', true),
  ('p6', 6, 'Period 6', '14:00', '14:50', 'class', true),
  ('p7', 7, 'Period 7', '15:00', '15:50', 'class', true),
  ('p8', 8, 'Period 8', '15:50', '16:40', 'class', true)
on conflict (id) do update set
  period_number = excluded.period_number,
  label = excluded.label,
  start_time = excluded.start_time,
  end_time = excluded.end_time,
  type = excluded.type,
  is_active = excluded.is_active;

-- 7.7 Subjects (15 Courses)
insert into public.subjects (id, code, name, department_id, class_id, semester_id, type, credits, min_attendance_percent, is_active) values
  ('sub_25MA2120', '25MA2120', 'Data Analysis and Probability Models', 'dept_maths', 'cls_eee_2a', 'sem_4', 'theory', 4, 75, true),
  ('sub_25EE2203', '25EE2203', 'Linear Integrated Circuits and Applications', 'dept_eee', 'cls_eee_2a', 'sem_4', 'theory', 3, 75, true),
  ('sub_25EE2204', '25EE2204', 'Induction and Synchronous Machines', 'dept_eee', 'cls_eee_2a', 'sem_4', 'theory', 4, 75, true),
  ('sub_25EE2204T', '25EE2204(T)', 'Induction and Synchronous Machines (Tutorial)', 'dept_eee', 'cls_eee_2a', 'sem_4', 'theory', 1, 75, true),
  ('sub_25EE2339', '25EE2339', 'Electronics Product Design', 'dept_eee', 'cls_eee_2a', 'sem_4', 'elective', 3, 75, true),
  ('sub_25EE2328_2339', '25EE2339', 'Electronics Product Design (PE)', 'dept_eee', 'cls_eee_2a', 'sem_4', 'elective', 3, 75, true),
  ('sub_OE', 'OE', 'Open Elective (25EE2241 / 25EE2242 / 25EE2240)', 'dept_eee', 'cls_eee_2a', 'sem_4', 'elective', 3, 75, true),
  ('sub_25AE2100', '25AE2100', 'Aptitude for Employability', 'dept_cdpd', 'cls_eee_2a', 'sem_4', 'theory', 2, 75, true),
  ('sub_25CS2231', '25CS2231', 'UI/UX', 'dept_cse', 'cls_eee_2a', 'sem_4', 'theory', 3, 75, true),
  ('sub_25EE2271_2272', '25EE2271/25EE2272', 'Practical Course (LIC Lab / Induction & Synchronous Machines Lab)', 'dept_eee', 'cls_eee_2a', 'sem_4', 'lab', 3, 75, true),
  ('sub_25EE2273', '25EE2273', 'Mini Project', 'dept_eee', 'cls_eee_2b', 'sem_4', 'lab', 2, 75, true),
  ('sub_25UH2001', '25UH2001', 'Universal Human Values', 'dept_maths', 'cls_eee_2a', 'sem_4', 'theory', 2, 75, true),
  ('sub_LIB', 'LIB', 'Library', 'dept_eee', 'cls_eee_2a', 'sem_4', 'theory', 0, 75, true),
  ('sub_TWM', 'TWM', 'Tutor Ward Meeting', 'dept_eee', 'cls_eee_2a', 'sem_4', 'theory', 0, 75, true),
  ('sub_BYOD', 'BYOD', 'Bring Your Own Device', 'dept_eee', 'cls_eee_2a', 'sem_4', 'lab', 0, 75, true),
  ('sub_GATE', 'GATE', 'Gate Question Solving', 'dept_eee', 'cls_eee_2a', 'sem_4', 'theory', 0, 75, true)
on conflict (id) do update set
  code = excluded.code,
  name = excluded.name,
  department_id = excluded.department_id,
  class_id = excluded.class_id,
  semester_id = excluded.semester_id,
  type = excluded.type,
  credits = excluded.credits,
  min_attendance_percent = excluded.min_attendance_percent,
  is_active = excluded.is_active;

-- 7.8 Faculty / Subject Teachers (23 Teachers)
insert into public.teachers (
  id, employee_id, name, email, department_id, designation, assigned_section_ids, assigned_subject_ids, password, is_active
) values
  ('tch_vasanthi', 'FAC-MA01', 'Dr.P.Vasanthi', 'vasanthi.p@srec.ac.in', 'dept_maths', 'AsP/Maths', '{sec_eee_2a,sec_eee_2b}', '{sub_25MA2120,sub_25UH2001}', 'Srec@FAC-MA01', true),
  ('tch_maheswarinaik', 'FAC-MA02', 'Dr.P.MaheswariNaik', 'maheswarinaik.p@srec.ac.in', 'dept_maths', 'AP(Sr.G)/Maths', '{sec_eee_2b}', '{sub_25MA2120}', 'Srec@FAC-MA02', true),
  ('tch_balamurugan', 'FAC-EEE01', 'Dr.K.Balamurugan', 'balamurugan.k@srec.ac.in', 'dept_eee', 'AsP/EEE (Academic Coordinator)', '{sec_eee_2a,sec_eee_2b}', '{sub_25EE2203,sub_25EE2339,sub_25EE2328_2339,sub_25EE2273,sub_TWM}', 'Srec@FAC-EEE01', true),
  ('tch_ezhilarasi', 'FAC-EEE02', 'Dr.M.Ezhilarasi', 'ezhilarasi.m@srec.ac.in', 'dept_eee', 'AP(Sl.G)/EEE', '{sec_eee_2b}', '{sub_25EE2203,sub_25EE2271_2272}', 'Srec@FAC-EEE02', true),
  ('tch_allirani', 'FAC-EEE03', 'Dr.S.Allirani', 'allirani.s@srec.ac.in', 'dept_eee', 'Professor & HOD/EEE', '{sec_eee_2a}', '{sub_25EE2204,sub_25EE2204T}', 'Srec@FAC-EEE03', true),
  ('tch_sakthivel', 'FAC-EEE04', 'Dr.A.Sakthivel', 'sakthivel.a@srec.ac.in', 'dept_eee', 'Professor/EEE', '{sec_eee_2b}', '{sub_25EE2204,sub_25EE2204T}', 'Srec@FAC-EEE04', true),
  ('tch_sebastian', 'FAC-EEE05', 'Dr.P.Sebastian Vindro Jude', 'sebastian.p@srec.ac.in', 'dept_eee', 'AP(Sl.G)/EEE', '{sec_eee_2a,sec_eee_2b}', '{sub_25EE2328_2339,sub_25EE2271_2272}', 'Srec@FAC-EEE05', true),
  ('tch_soundarrajan', 'FAC-EEE06', 'Dr.A.Soundarrajan', 'soundarrajan.a@srec.ac.in', 'dept_eee', 'Professor/EEE', '{sec_eee_2a,sec_eee_2b}', '{sub_25EE2328_2339}', 'Srec@FAC-EEE06', true),
  ('tch_sridhar', 'FAC-EEE07', 'Mr.B.Sridhar', 'sridhar.b@srec.ac.in', 'dept_eee', 'AP(Sl.G)/EEE', '{sec_eee_2a,sec_eee_2b}', '{sub_OE,sub_25EE2271_2272}', 'Srec@FAC-EEE07', true),
  ('tch_balachander', 'FAC-EEE08', 'Dr.K.Balachander', 'balachander.k@srec.ac.in', 'dept_eee', 'AP(Sl.G)/EEE', '{sec_eee_2a,sec_eee_2b}', '{sub_OE,sub_25EE2271_2272,sub_LIB,sub_TWM}', 'Srec@FAC-EEE08', true),
  ('tch_krishnakumar', 'FAC-EEE09', 'Dr.R.KrishnaKumar', 'krishnakumar.r@srec.ac.in', 'dept_eee', 'AP(Sl.G)/EEE', '{sec_eee_2a,sec_eee_2b}', '{sub_OE}', 'Srec@FAC-EEE09', true),
  ('tch_adiina', 'FAC-CDPD01', 'M.Adiina', 'adiina.m@srec.ac.in', 'dept_cdpd', 'Trainer/CDPD', '{sec_eee_2a}', '{sub_25AE2100}', 'Srec@FAC-CDPD01', true),
  ('tch_yogesh', 'FAC-CDPD02', 'G.Yogesh', 'yogesh.g@srec.ac.in', 'dept_cdpd', 'Trainer/CDPD', '{sec_eee_2b}', '{sub_25AE2100}', 'Srec@FAC-CDPD02', true),
  ('tch_anusha', 'FAC-CSE01', 'Mrs.G.Anusha', 'anusha.g@srec.ac.in', 'dept_cse', 'AP/CSE', '{sec_eee_2a}', '{sub_25CS2231}', 'Srec@FAC-CSE01', true),
  ('tch_ishwarya', 'FAC-CSE02', 'Ms.A.Ishwarya', 'ishwarya.a@srec.ac.in', 'dept_cse', 'AP/CSE', '{sec_eee_2b}', '{sub_25CS2231}', 'Srec@FAC-CSE02', true),
  ('tch_chindamani', 'FAC-EEE10', 'Dr.M.Chindamani', 'chindamani.m@srec.ac.in', 'dept_eee', 'AP(Sl.G)/EEE', '{sec_eee_2a,sec_eee_2b}', '{sub_25EE2271_2272,sub_TWM}', 'Srec@FAC-EEE10', true),
  ('tch_rubiagandhi', 'FAC-EEE11', 'Dr.R.R.Rubiagandhi', 'rubiagandhi.rr@srec.ac.in', 'dept_eee', 'AP(Sl.G)/EEE', '{sec_eee_2a,sec_eee_2b}', '{sub_25EE2271_2272}', 'Srec@FAC-EEE11', true),
  ('tch_vidhya', 'FAC-EEE12', 'Dr.H.Vidhya', 'vidhya.h@srec.ac.in', 'dept_eee', 'AP(Sr.G)/EEE (Timetable Incharge)', '{sec_eee_2b}', '{sub_25EE2271_2272}', 'Srec@FAC-EEE12', true),
  ('tch_sebasthirani', 'FAC-EEE13', 'Dr.K.Sebasthirani', 'sebasthirani.k@srec.ac.in', 'dept_eee', 'AsP/EEE', '{sec_eee_2a}', '{sub_25EE2273,sub_GATE}', 'Srec@FAC-EEE13', true),
  ('tch_ranganayaki', 'FAC-MA03', 'Dr.S.Ranganayaki', 'ranganayaki.s@srec.ac.in', 'dept_maths', 'AsP/Maths', '{sec_eee_2a}', '{sub_25UH2001}', 'Srec@FAC-MA03', true),
  ('tch_ragavapriya', 'FAC-EEE14', 'Mrs.R.K.Ragavapriya', 'ragavapriya.rk@srec.ac.in', 'dept_eee', 'AP(Sl.G)/EEE', '{sec_eee_2a}', '{sub_LIB,sub_BYOD,sub_TWM}', 'Srec@FAC-EEE14', true),
  ('tch_divya', 'FAC-EEE15', 'Dr.N.Divya', 'divya.n@srec.ac.in', 'dept_eee', 'AP(Sl.G)/EEE', '{sec_eee_2b}', '{sub_BYOD}', 'Srec@FAC-EEE15', true),
  ('tch_gopu', 'FAC-EEE16', 'Mr.V.Gopu', 'gopu.v@srec.ac.in', 'dept_eee', 'AP(Sl.G)/EEE', '{sec_eee_2b}', '{sub_GATE}', 'Srec@FAC-EEE16', true)
on conflict (id) do update set
  employee_id = excluded.employee_id,
  name = excluded.name,
  email = excluded.email,
  department_id = excluded.department_id,
  designation = excluded.designation,
  assigned_section_ids = excluded.assigned_section_ids,
  assigned_subject_ids = excluded.assigned_subject_ids,
  password = excluded.password,
  is_active = excluded.is_active,
  updated_at = now();

insert into public.teacher_directory (id, employee_id, name, department_id, designation, is_active)
select id, employee_id, name, department_id, designation, is_active
from public.teachers
on conflict (id) do update set
  employee_id = excluded.employee_id,
  name = excluded.name,
  department_id = excluded.department_id,
  designation = excluded.designation,
  is_active = excluded.is_active;

-- ============================================================================
-- 7.9 PROVISION LOGIN ID & PASSWORD FOR ALL 23 SUBJECT TEACHERS
-- ============================================================================
-- Every teacher can sign in at /login/teacher using:
--   * Email (e.g. balamurugan.k@srec.ac.in), OR Employee ID (e.g. FAC-EEE01), OR Name (e.g. Balamurugan)
--   * Default Password: Srec@<EMPLOYEE_ID>
--       tch_vasanthi      -> vasanthi.p@srec.ac.in      / FAC-MA01   | Password: Srec@FAC-MA01
--       tch_maheswarinaik -> maheswarinaik.p@srec.ac.in / FAC-MA02   | Password: Srec@FAC-MA02
--       tch_balamurugan   -> balamurugan.k@srec.ac.in   / FAC-EEE01  | Password: Srec@FAC-EEE01
--       tch_ezhilarasi    -> ezhilarasi.m@srec.ac.in    / FAC-EEE02  | Password: Srec@FAC-EEE02
--       tch_allirani      -> allirani.s@srec.ac.in      / FAC-EEE03  | Password: Srec@FAC-EEE03
--       tch_sakthivel     -> sakthivel.a@srec.ac.in     / FAC-EEE04  | Password: Srec@FAC-EEE04
--       tch_sebastian     -> sebastian.p@srec.ac.in     / FAC-EEE05  | Password: Srec@FAC-EEE05
--       tch_soundarrajan  -> soundarrajan.a@srec.ac.in  / FAC-EEE06  | Password: Srec@FAC-EEE06
--       tch_sridhar       -> sridhar.b@srec.ac.in       / FAC-EEE07  | Password: Srec@FAC-EEE07
--       tch_balachander   -> balachander.k@srec.ac.in   / FAC-EEE08  | Password: Srec@FAC-EEE08
--       tch_krishnakumar  -> krishnakumar.r@srec.ac.in  / FAC-EEE09  | Password: Srec@FAC-EEE09
--       tch_adiina        -> adiina.m@srec.ac.in        / FAC-CDPD01 | Password: Srec@FAC-CDPD01
--       tch_yogesh        -> yogesh.g@srec.ac.in        / FAC-CDPD02 | Password: Srec@FAC-CDPD02
--       tch_anusha        -> anusha.g@srec.ac.in        / FAC-CSE01  | Password: Srec@FAC-CSE01
--       tch_ishwarya      -> ishwarya.a@srec.ac.in      / FAC-CSE02  | Password: Srec@FAC-CSE02
--       tch_chindamani    -> chindamani.m@srec.ac.in    / FAC-EEE10  | Password: Srec@FAC-EEE10
--       tch_rubiagandhi   -> rubiagandhi.rr@srec.ac.in  / FAC-EEE11  | Password: Srec@FAC-EEE11
--       tch_vidhya        -> vidhya.h@srec.ac.in        / FAC-EEE12  | Password: Srec@FAC-EEE12
--       tch_sebasthirani  -> sebasthirani.k@srec.ac.in  / FAC-EEE13  | Password: Srec@FAC-EEE13
--       tch_ranganayaki   -> ranganayaki.s@srec.ac.in   / FAC-MA03   | Password: Srec@FAC-MA03
--       tch_ragavapriya   -> ragavapriya.rk@srec.ac.in  / FAC-EEE14  | Password: Srec@FAC-EEE14
--       tch_divya         -> divya.n@srec.ac.in         / FAC-EEE15  | Password: Srec@FAC-EEE15
--       tch_gopu          -> gopu.v@srec.ac.in          / FAC-EEE16  | Password: Srec@FAC-EEE16

do $$
declare
  t record;
  v_uid uuid;
  v_pwd text;
begin
  perform set_config('search_path', 'public, extensions, auth', true);

  for t in
    select id, employee_id, name, email, department_id, assigned_section_ids
    from public.teachers
    where is_active = true
  loop
    v_pwd := 'Srec@' || t.employee_id;

    select id into v_uid
    from auth.users
    where lower(email) = lower(t.email)
    limit 1;

    if v_uid is null then
      v_uid := gen_random_uuid();
      insert into auth.users (
        instance_id,
        id,
        aud,
        role,
        email,
        encrypted_password,
        email_confirmed_at,
        raw_app_meta_data,
        raw_user_meta_data,
        created_at,
        updated_at,
        confirmation_token,
        email_change,
        email_change_token_new,
        recovery_token
      ) values (
        '00000000-0000-0000-0000-000000000000',
        v_uid,
        'authenticated',
        'authenticated',
        lower(t.email),
        crypt(v_pwd, gen_salt('bf')),
        now(),
        jsonb_build_object('provider', 'email', 'providers', jsonb_build_array('email')),
        jsonb_build_object('role', 'teacher', 'teacher_id', t.id, 'employee_id', t.employee_id, 'full_name', t.name),
        now(),
        now(),
        '',
        '',
        '',
        ''
      );
    else
      update auth.users set
        encrypted_password = crypt(v_pwd, gen_salt('bf')),
        email_confirmed_at = coalesce(email_confirmed_at, now()),
        raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || jsonb_build_object('provider', 'email', 'providers', jsonb_build_array('email')),
        raw_user_meta_data = coalesce(raw_user_meta_data, '{}'::jsonb) || jsonb_build_object('role', 'teacher', 'teacher_id', t.id, 'employee_id', t.employee_id, 'full_name', t.name),
        updated_at = now()
      where id = v_uid;
    end if;

    if not exists (
      select 1 from auth.identities where user_id = v_uid and provider = 'email'
    ) then
      insert into auth.identities (
        id,
        user_id,
        identity_data,
        provider,
        provider_id,
        last_sign_in_at,
        created_at,
        updated_at
      ) values (
        gen_random_uuid(),
        v_uid,
        jsonb_build_object('sub', v_uid::text, 'email', lower(t.email), 'email_verified', true, 'phone_verified', false),
        'email',
        v_uid::text,
        now(),
        now(),
        now()
      );
    end if;

    update public.teachers
    set uid = v_uid::text, updated_at = now()
    where id = t.id;

    insert into public.users (
      uid, email, display_name, role, teacher_id, employee_id,
      department_id, section_id, assigned_section_ids,
      is_active, theme, language, notifications_enabled, created_at, updated_at
    ) values (
      v_uid::text,
      lower(t.email),
      t.name,
      'teacher',
      t.id,
      t.employee_id,
      t.department_id,
      coalesce(t.assigned_section_ids[1], ''),
      coalesce(t.assigned_section_ids, '{}'),
      true,
      'light',
      'en-IN',
      true,
      now(),
      now()
    ) on conflict (uid) do update set
      email = excluded.email,
      display_name = excluded.display_name,
      role = 'teacher',
      teacher_id = excluded.teacher_id,
      employee_id = excluded.employee_id,
      department_id = excluded.department_id,
      section_id = excluded.section_id,
      assigned_section_ids = excluded.assigned_section_ids,
      is_active = true,
      updated_at = now();
  end loop;
end $$;

-- ============================================================================
-- 7.10 STUDENTS (99 STUDENTS: 50 IN II/IV EEE A + 49 IN II/IV EEE B)
-- ============================================================================
insert into public.students (
  id, register_number, roll_number, name, email, department_id, class_id, section_id, year_number, semester_id, academic_year_id, is_active
) values
  -- II/IV EEE A (50 Students)
  ('stu_71812503001', '71812503001', '01', 'ADHEESH V', '71812503001@srec.ac.in', 'dept_eee', 'cls_eee_2a', 'sec_eee_2a', 2, 'sem_4', 'ay_2026_27_even', true),
  ('stu_71812503002', '71812503002', '02', 'AKARSHA T', '71812503002@srec.ac.in', 'dept_eee', 'cls_eee_2a', 'sec_eee_2a', 2, 'sem_4', 'ay_2026_27_even', true),
  ('stu_71812503003', '71812503003', '03', 'ALEXANDER SAMUEL R', '71812503003@srec.ac.in', 'dept_eee', 'cls_eee_2a', 'sec_eee_2a', 2, 'sem_4', 'ay_2026_27_even', true),
  ('stu_71812503004', '71812503004', '04', 'ANISH M', '71812503004@srec.ac.in', 'dept_eee', 'cls_eee_2a', 'sec_eee_2a', 2, 'sem_4', 'ay_2026_27_even', true),
  ('stu_71812503005', '71812503005', '05', 'ARAVIND K', '71812503005@srec.ac.in', 'dept_eee', 'cls_eee_2a', 'sec_eee_2a', 2, 'sem_4', 'ay_2026_27_even', true),
  ('stu_71812503006', '71812503006', '06', 'ARAVINDH S I', '71812503006@srec.ac.in', 'dept_eee', 'cls_eee_2a', 'sec_eee_2a', 2, 'sem_4', 'ay_2026_27_even', true),
  ('stu_71812503007', '71812503007', '07', 'ARUNKUMAR M', '71812503007@srec.ac.in', 'dept_eee', 'cls_eee_2a', 'sec_eee_2a', 2, 'sem_4', 'ay_2026_27_even', true),
  ('stu_71812503008', '71812503008', '08', 'ARYA M S', '71812503008@srec.ac.in', 'dept_eee', 'cls_eee_2a', 'sec_eee_2a', 2, 'sem_4', 'ay_2026_27_even', true),
  ('stu_71812503009', '71812503009', '09', 'ASHWANTH M P', '71812503009@srec.ac.in', 'dept_eee', 'cls_eee_2a', 'sec_eee_2a', 2, 'sem_4', 'ay_2026_27_even', true),
  ('stu_71812503010', '71812503010', '10', 'ASWIN RAAGHAV R', '71812503010@srec.ac.in', 'dept_eee', 'cls_eee_2a', 'sec_eee_2a', 2, 'sem_4', 'ay_2026_27_even', true),
  ('stu_71812503011', '71812503011', '11', 'BARATH M', '71812503011@srec.ac.in', 'dept_eee', 'cls_eee_2a', 'sec_eee_2a', 2, 'sem_4', 'ay_2026_27_even', true),
  ('stu_71812503012', '71812503012', '12', 'BHARGAVAN BALAJI', '71812503012@srec.ac.in', 'dept_eee', 'cls_eee_2a', 'sec_eee_2a', 2, 'sem_4', 'ay_2026_27_even', true),
  ('stu_71812503013', '71812503013', '13', 'BOOPANA V', '71812503013@srec.ac.in', 'dept_eee', 'cls_eee_2a', 'sec_eee_2a', 2, 'sem_4', 'ay_2026_27_even', true),
  ('stu_71812503014', '71812503014', '14', 'CHIRANJEEVI B', '71812503014@srec.ac.in', 'dept_eee', 'cls_eee_2a', 'sec_eee_2a', 2, 'sem_4', 'ay_2026_27_even', true),
  ('stu_71812503016', '71812503016', '15', 'DIKSHITH PRABHAKARAN', '71812503016@srec.ac.in', 'dept_eee', 'cls_eee_2a', 'sec_eee_2a', 2, 'sem_4', 'ay_2026_27_even', true),
  ('stu_71812503017', '71812503017', '16', 'DIVYADHARSHINI N', '71812503017@srec.ac.in', 'dept_eee', 'cls_eee_2a', 'sec_eee_2a', 2, 'sem_4', 'ay_2026_27_even', true),
  ('stu_71812503018', '71812503018', '17', 'GOKUL R', '71812503018@srec.ac.in', 'dept_eee', 'cls_eee_2a', 'sec_eee_2a', 2, 'sem_4', 'ay_2026_27_even', true),
  ('stu_71812503019', '71812503019', '18', 'GOWRI PRIYA VADANA.A', '71812503019@srec.ac.in', 'dept_eee', 'cls_eee_2a', 'sec_eee_2a', 2, 'sem_4', 'ay_2026_27_even', true),
  ('stu_71812503020', '71812503020', '19', 'HARIPRASATH S P', '71812503020@srec.ac.in', 'dept_eee', 'cls_eee_2a', 'sec_eee_2a', 2, 'sem_4', 'ay_2026_27_even', true),
  ('stu_71812503021', '71812503021', '20', 'HARISARRRAN M', '71812503021@srec.ac.in', 'dept_eee', 'cls_eee_2a', 'sec_eee_2a', 2, 'sem_4', 'ay_2026_27_even', true),
  ('stu_71812503022', '71812503022', '21', 'HARSHAVARDINI D', '71812503022@srec.ac.in', 'dept_eee', 'cls_eee_2a', 'sec_eee_2a', 2, 'sem_4', 'ay_2026_27_even', true),
  ('stu_71812503023', '71812503023', '22', 'HARSHITH A', '71812503023@srec.ac.in', 'dept_eee', 'cls_eee_2a', 'sec_eee_2a', 2, 'sem_4', 'ay_2026_27_even', true),
  ('stu_71812503024', '71812503024', '23', 'ISHANI S', '71812503024@srec.ac.in', 'dept_eee', 'cls_eee_2a', 'sec_eee_2a', 2, 'sem_4', 'ay_2026_27_even', true),
  ('stu_71812503025', '71812503025', '24', 'JANANI A P', '71812503025@srec.ac.in', 'dept_eee', 'cls_eee_2a', 'sec_eee_2a', 2, 'sem_4', 'ay_2026_27_even', true),
  ('stu_71812503026', '71812503026', '25', 'KABILESH K', '71812503026@srec.ac.in', 'dept_eee', 'cls_eee_2a', 'sec_eee_2a', 2, 'sem_4', 'ay_2026_27_even', true),
  ('stu_71812503027', '71812503027', '26', 'KANISKA SRI S', '71812503027@srec.ac.in', 'dept_eee', 'cls_eee_2a', 'sec_eee_2a', 2, 'sem_4', 'ay_2026_27_even', true),
  ('stu_71812503028', '71812503028', '27', 'KARTHIK P', '71812503028@srec.ac.in', 'dept_eee', 'cls_eee_2a', 'sec_eee_2a', 2, 'sem_4', 'ay_2026_27_even', true),
  ('stu_71812503029', '71812503029', '28', 'KAVINVENKAT J', '71812503029@srec.ac.in', 'dept_eee', 'cls_eee_2a', 'sec_eee_2a', 2, 'sem_4', 'ay_2026_27_even', true),
  ('stu_71812503030', '71812503030', '29', 'KAVIPRIYA K', '71812503030@srec.ac.in', 'dept_eee', 'cls_eee_2a', 'sec_eee_2a', 2, 'sem_4', 'ay_2026_27_even', true),
  ('stu_71812503031', '71812503031', '30', 'KISHORE KUMAR J', '71812503031@srec.ac.in', 'dept_eee', 'cls_eee_2a', 'sec_eee_2a', 2, 'sem_4', 'ay_2026_27_even', true),
  ('stu_71812503032', '71812503032', '31', 'LOGESHWARAN K', '71812503032@srec.ac.in', 'dept_eee', 'cls_eee_2a', 'sec_eee_2a', 2, 'sem_4', 'ay_2026_27_even', true),
  ('stu_71812503033', '71812503033', '32', 'LOKESH KUMAR K', '71812503033@srec.ac.in', 'dept_eee', 'cls_eee_2a', 'sec_eee_2a', 2, 'sem_4', 'ay_2026_27_even', true),
  ('stu_71812503034', '71812503034', '33', 'MANIBHARATHI M', '71812503034@srec.ac.in', 'dept_eee', 'cls_eee_2a', 'sec_eee_2a', 2, 'sem_4', 'ay_2026_27_even', true),
  ('stu_71812503035', '71812503035', '34', 'MANOJ M', '71812503035@srec.ac.in', 'dept_eee', 'cls_eee_2a', 'sec_eee_2a', 2, 'sem_4', 'ay_2026_27_even', true),
  ('stu_71812503036', '71812503036', '35', 'MATHESWAR A D', '71812503036@srec.ac.in', 'dept_eee', 'cls_eee_2a', 'sec_eee_2a', 2, 'sem_4', 'ay_2026_27_even', true),
  ('stu_71812503037', '71812503037', '36', 'MEENALOCHANI N D', '71812503037@srec.ac.in', 'dept_eee', 'cls_eee_2a', 'sec_eee_2a', 2, 'sem_4', 'ay_2026_27_even', true),
  ('stu_71812503038', '71812503038', '37', 'MIRTHYASH N', '71812503038@srec.ac.in', 'dept_eee', 'cls_eee_2a', 'sec_eee_2a', 2, 'sem_4', 'ay_2026_27_even', true),
  ('stu_71812503039', '71812503039', '38', 'MITHUN P', '71812503039@srec.ac.in', 'dept_eee', 'cls_eee_2a', 'sec_eee_2a', 2, 'sem_4', 'ay_2026_27_even', true),
  ('stu_71812503040', '71812503040', '39', 'MOHAMMED AATHIF F', '71812503040@srec.ac.in', 'dept_eee', 'cls_eee_2a', 'sec_eee_2a', 2, 'sem_4', 'ay_2026_27_even', true),
  ('stu_71812503041', '71812503041', '40', 'MUHAMMED SANFARR K', '71812503041@srec.ac.in', 'dept_eee', 'cls_eee_2a', 'sec_eee_2a', 2, 'sem_4', 'ay_2026_27_even', true),
  ('stu_71812503042', '71812503042', '41', 'MUTHTAMIL K', '71812503042@srec.ac.in', 'dept_eee', 'cls_eee_2a', 'sec_eee_2a', 2, 'sem_4', 'ay_2026_27_even', true),
  ('stu_71812503043', '71812503043', '42', 'NAGASANMUGAM K', '71812503043@srec.ac.in', 'dept_eee', 'cls_eee_2a', 'sec_eee_2a', 2, 'sem_4', 'ay_2026_27_even', true),
  ('stu_71812503044', '71812503044', '43', 'NAKULAN D', '71812503044@srec.ac.in', 'dept_eee', 'cls_eee_2a', 'sec_eee_2a', 2, 'sem_4', 'ay_2026_27_even', true),
  ('stu_71812503045', '71812503045', '44', 'NANDAKUMAR R', '71812503045@srec.ac.in', 'dept_eee', 'cls_eee_2a', 'sec_eee_2a', 2, 'sem_4', 'ay_2026_27_even', true),
  ('stu_71812503046', '71812503046', '45', 'NAREN KRISHNA S', '71812503046@srec.ac.in', 'dept_eee', 'cls_eee_2a', 'sec_eee_2a', 2, 'sem_4', 'ay_2026_27_even', true),
  ('stu_71812503047', '71812503047', '46', 'NEENA S', '71812503047@srec.ac.in', 'dept_eee', 'cls_eee_2a', 'sec_eee_2a', 2, 'sem_4', 'ay_2026_27_even', true),
  ('stu_71812503048', '71812503048', '47', 'NEHA KARTHIKAYANI R S', '71812503048@srec.ac.in', 'dept_eee', 'cls_eee_2a', 'sec_eee_2a', 2, 'sem_4', 'ay_2026_27_even', true),
  ('stu_71812503049', '71812503049', '48', 'DEVAK S', '71812503049@srec.ac.in', 'dept_eee', 'cls_eee_2a', 'sec_eee_2a', 2, 'sem_4', 'ay_2026_27_even', true),
  ('stu_71812503050', '71812503050', '49', 'DEVANAND K', '71812503050@srec.ac.in', 'dept_eee', 'cls_eee_2a', 'sec_eee_2a', 2, 'sem_4', 'ay_2026_27_even', true),
  ('stu_71812503051', '71812503051', '50', 'KISHORE K', '71812503051@srec.ac.in', 'dept_eee', 'cls_eee_2a', 'sec_eee_2a', 2, 'sem_4', 'ay_2026_27_even', true),
  -- II/IV EEE B (49 Students)
  ('stu_2503101', '2503101', '01', 'NIDARSHANA R G', '2503101@srec.ac.in', 'dept_eee', 'cls_eee_2b', 'sec_eee_2b', 2, 'sem_4', 'ay_2026_27_even', true),
  ('stu_2503102', '2503102', '02', 'NIKHIL BALAJI R', '2503102@srec.ac.in', 'dept_eee', 'cls_eee_2b', 'sec_eee_2b', 2, 'sem_4', 'ay_2026_27_even', true),
  ('stu_2503103', '2503103', '03', 'NIRMAL N', '2503103@srec.ac.in', 'dept_eee', 'cls_eee_2b', 'sec_eee_2b', 2, 'sem_4', 'ay_2026_27_even', true),
  ('stu_2503104', '2503104', '04', 'NITHIN ANNAMALAI R', '2503104@srec.ac.in', 'dept_eee', 'cls_eee_2b', 'sec_eee_2b', 2, 'sem_4', 'ay_2026_27_even', true),
  ('stu_2503105', '2503105', '05', 'NITHIS SELVA S', '2503105@srec.ac.in', 'dept_eee', 'cls_eee_2b', 'sec_eee_2b', 2, 'sem_4', 'ay_2026_27_even', true),
  ('stu_2503106', '2503106', '06', 'PAVITHRA K', '2503106@srec.ac.in', 'dept_eee', 'cls_eee_2b', 'sec_eee_2b', 2, 'sem_4', 'ay_2026_27_even', true),
  ('stu_2503107', '2503107', '07', 'PRANETHA S', '2503107@srec.ac.in', 'dept_eee', 'cls_eee_2b', 'sec_eee_2b', 2, 'sem_4', 'ay_2026_27_even', true),
  ('stu_2503108', '2503108', '08', 'PRASANNA VENKATESH J V', '2503108@srec.ac.in', 'dept_eee', 'cls_eee_2b', 'sec_eee_2b', 2, 'sem_4', 'ay_2026_27_even', true),
  ('stu_2503109', '2503109', '09', 'PREETHI M', '2503109@srec.ac.in', 'dept_eee', 'cls_eee_2b', 'sec_eee_2b', 2, 'sem_4', 'ay_2026_27_even', true),
  ('stu_2503110', '2503110', '10', 'PRITHIKA D R', '2503110@srec.ac.in', 'dept_eee', 'cls_eee_2b', 'sec_eee_2b', 2, 'sem_4', 'ay_2026_27_even', true),
  ('stu_2503111', '2503111', '11', 'RAKSHANA S', '2503111@srec.ac.in', 'dept_eee', 'cls_eee_2b', 'sec_eee_2b', 2, 'sem_4', 'ay_2026_27_even', true),
  ('stu_2503112', '2503112', '12', 'RANISH SEKAR', '2503112@srec.ac.in', 'dept_eee', 'cls_eee_2b', 'sec_eee_2b', 2, 'sem_4', 'ay_2026_27_even', true),
  ('stu_2503113', '2503113', '13', 'RANJITH KUMAR R', '2503113@srec.ac.in', 'dept_eee', 'cls_eee_2b', 'sec_eee_2b', 2, 'sem_4', 'ay_2026_27_even', true),
  ('stu_2503114', '2503114', '14', 'ROHITH S', '2503114@srec.ac.in', 'dept_eee', 'cls_eee_2b', 'sec_eee_2b', 2, 'sem_4', 'ay_2026_27_even', true),
  ('stu_2503115', '2503115', '15', 'ROSAN ANAND', '2503115@srec.ac.in', 'dept_eee', 'cls_eee_2b', 'sec_eee_2b', 2, 'sem_4', 'ay_2026_27_even', true),
  ('stu_2503116', '2503116', '16', 'RUBEESH T', '2503116@srec.ac.in', 'dept_eee', 'cls_eee_2b', 'sec_eee_2b', 2, 'sem_4', 'ay_2026_27_even', true),
  ('stu_2503117', '2503117', '17', 'SABARI SIVA G', '2503117@srec.ac.in', 'dept_eee', 'cls_eee_2b', 'sec_eee_2b', 2, 'sem_4', 'ay_2026_27_even', true),
  ('stu_2503118', '2503118', '18', 'SABARINATH V S B', '2503118@srec.ac.in', 'dept_eee', 'cls_eee_2b', 'sec_eee_2b', 2, 'sem_4', 'ay_2026_27_even', true),
  ('stu_2503119', '2503119', '19', 'SANDHEYA G H', '2503119@srec.ac.in', 'dept_eee', 'cls_eee_2b', 'sec_eee_2b', 2, 'sem_4', 'ay_2026_27_even', true),
  ('stu_2503120', '2503120', '20', 'SANJAY C', '2503120@srec.ac.in', 'dept_eee', 'cls_eee_2b', 'sec_eee_2b', 2, 'sem_4', 'ay_2026_27_even', true),
  ('stu_2503121', '2503121', '21', 'SANJAY S', '2503121@srec.ac.in', 'dept_eee', 'cls_eee_2b', 'sec_eee_2b', 2, 'sem_4', 'ay_2026_27_even', true),
  ('stu_2503122', '2503122', '22', 'SANJITH S', '2503122@srec.ac.in', 'dept_eee', 'cls_eee_2b', 'sec_eee_2b', 2, 'sem_4', 'ay_2026_27_even', true),
  ('stu_2503123', '2503123', '23', 'SANTHOSH R', '2503123@srec.ac.in', 'dept_eee', 'cls_eee_2b', 'sec_eee_2b', 2, 'sem_4', 'ay_2026_27_even', true),
  ('stu_2503124', '2503124', '24', 'SASHMITHASREE S', '2503124@srec.ac.in', 'dept_eee', 'cls_eee_2b', 'sec_eee_2b', 2, 'sem_4', 'ay_2026_27_even', true),
  ('stu_2503125', '2503125', '25', 'SATHYA M', '2503125@srec.ac.in', 'dept_eee', 'cls_eee_2b', 'sec_eee_2b', 2, 'sem_4', 'ay_2026_27_even', true),
  ('stu_2503126', '2503126', '26', 'SHARULATHA K', '2503126@srec.ac.in', 'dept_eee', 'cls_eee_2b', 'sec_eee_2b', 2, 'sem_4', 'ay_2026_27_even', true),
  ('stu_2503127', '2503127', '27', 'SHYAM SUNDAAR S K', '2503127@srec.ac.in', 'dept_eee', 'cls_eee_2b', 'sec_eee_2b', 2, 'sem_4', 'ay_2026_27_even', true),
  ('stu_2503129', '2503129', '28', 'SIVANI S', '2503129@srec.ac.in', 'dept_eee', 'cls_eee_2b', 'sec_eee_2b', 2, 'sem_4', 'ay_2026_27_even', true),
  ('stu_2503130', '2503130', '29', 'SRI VATHSAN V', '2503130@srec.ac.in', 'dept_eee', 'cls_eee_2b', 'sec_eee_2b', 2, 'sem_4', 'ay_2026_27_even', true),
  ('stu_2503131', '2503131', '30', 'SUBASRI M', '2503131@srec.ac.in', 'dept_eee', 'cls_eee_2b', 'sec_eee_2b', 2, 'sem_4', 'ay_2026_27_even', true),
  ('stu_2503132', '2503132', '31', 'SURYA NARAYANAN K S', '2503132@srec.ac.in', 'dept_eee', 'cls_eee_2b', 'sec_eee_2b', 2, 'sem_4', 'ay_2026_27_even', true),
  ('stu_2503133', '2503133', '32', 'SWATHI P', '2503133@srec.ac.in', 'dept_eee', 'cls_eee_2b', 'sec_eee_2b', 2, 'sem_4', 'ay_2026_27_even', true),
  ('stu_2503134', '2503134', '33', 'TANISHA N', '2503134@srec.ac.in', 'dept_eee', 'cls_eee_2b', 'sec_eee_2b', 2, 'sem_4', 'ay_2026_27_even', true),
  ('stu_2503135', '2503135', '34', 'THARANI R', '2503135@srec.ac.in', 'dept_eee', 'cls_eee_2b', 'sec_eee_2b', 2, 'sem_4', 'ay_2026_27_even', true),
  ('stu_2503136', '2503136', '35', 'TILAK S', '2503136@srec.ac.in', 'dept_eee', 'cls_eee_2b', 'sec_eee_2b', 2, 'sem_4', 'ay_2026_27_even', true),
  ('stu_2503137', '2503137', '36', 'TRILOCHAAN N', '2503137@srec.ac.in', 'dept_eee', 'cls_eee_2b', 'sec_eee_2b', 2, 'sem_4', 'ay_2026_27_even', true),
  ('stu_2503138', '2503138', '37', 'VAIBHAVI M', '2503138@srec.ac.in', 'dept_eee', 'cls_eee_2b', 'sec_eee_2b', 2, 'sem_4', 'ay_2026_27_even', true),
  ('stu_2503139', '2503139', '38', 'VARSHINI V', '2503139@srec.ac.in', 'dept_eee', 'cls_eee_2b', 'sec_eee_2b', 2, 'sem_4', 'ay_2026_27_even', true),
  ('stu_2503140', '2503140', '39', 'VIGNESH M', '2503140@srec.ac.in', 'dept_eee', 'cls_eee_2b', 'sec_eee_2b', 2, 'sem_4', 'ay_2026_27_even', true),
  ('stu_2503141', '2503141', '40', 'VIGNESHWARAN V', '2503141@srec.ac.in', 'dept_eee', 'cls_eee_2b', 'sec_eee_2b', 2, 'sem_4', 'ay_2026_27_even', true),
  ('stu_2503142', '2503142', '41', 'VIJAYARAHAVH M R', '2503142@srec.ac.in', 'dept_eee', 'cls_eee_2b', 'sec_eee_2b', 2, 'sem_4', 'ay_2026_27_even', true),
  ('stu_2503143', '2503143', '42', 'VIKAASHINI N', '2503143@srec.ac.in', 'dept_eee', 'cls_eee_2b', 'sec_eee_2b', 2, 'sem_4', 'ay_2026_27_even', true),
  ('stu_2503144', '2503144', '43', 'VISHWESHWARAN G', '2503144@srec.ac.in', 'dept_eee', 'cls_eee_2b', 'sec_eee_2b', 2, 'sem_4', 'ay_2026_27_even', true),
  ('stu_2503145', '2503145', '44', 'VITHYA SHRI R', '2503145@srec.ac.in', 'dept_eee', 'cls_eee_2b', 'sec_eee_2b', 2, 'sem_4', 'ay_2026_27_even', true),
  ('stu_2503146', '2503146', '45', 'VIZALI P', '2503146@srec.ac.in', 'dept_eee', 'cls_eee_2b', 'sec_eee_2b', 2, 'sem_4', 'ay_2026_27_even', true),
  ('stu_2503147', '2503147', '46', 'YOGESH B', '2503147@srec.ac.in', 'dept_eee', 'cls_eee_2b', 'sec_eee_2b', 2, 'sem_4', 'ay_2026_27_even', true),
  ('stu_2503148', '2503148', '47', 'JAYASURYAN P', '2503148@srec.ac.in', 'dept_eee', 'cls_eee_2b', 'sec_eee_2b', 2, 'sem_4', 'ay_2026_27_even', true),
  ('stu_2503150', '2503150', '48', 'YOKESH S', '2503150@srec.ac.in', 'dept_eee', 'cls_eee_2b', 'sec_eee_2b', 2, 'sem_4', 'ay_2026_27_even', true),
  ('stu_2503151', '2503151', '49', 'VENGADESH T', '2503151@srec.ac.in', 'dept_eee', 'cls_eee_2b', 'sec_eee_2b', 2, 'sem_4', 'ay_2026_27_even', true)
on conflict (id) do update set
  register_number = excluded.register_number,
  roll_number = excluded.roll_number,
  name = excluded.name,
  email = excluded.email,
  department_id = excluded.department_id,
  class_id = excluded.class_id,
  section_id = excluded.section_id,
  year_number = excluded.year_number,
  semester_id = excluded.semester_id,
  academic_year_id = excluded.academic_year_id,
  is_active = excluded.is_active,
  updated_at = now();

-- Synchronize legacy columns on students table
update public.students
set section = coalesce(section_id, section, 'sec_eee_2a'),
    department = coalesce(department_id, department, 'dept_eee'),
    class = coalesce(class_id, class, 'cls_eee_2a'),
    roll = coalesce(roll_number, roll, '01')
where section is null or department is null or class is null or roll is null;

do $$
declare
  col_type text;
begin
  select data_type into col_type
  from information_schema.columns
  where table_schema = 'public' and table_name = 'students' and column_name = 'year';

  if col_type in ('integer', 'smallint', 'bigint', 'numeric') then
    execute 'update public.students set year = coalesce(year, year_number, 2) where year is null;';
  else
    execute 'update public.students set year = coalesce(year, year_number::text, ''2'') where year is null;';
  end if;
exception when others then
  null;
end $$;

-- ============================================================================
-- 7.11 MON-FRI TIMETABLE (80 SLOTS: II/IV EEE A & B) + TEACHER ASSIGNMENTS
-- ============================================================================
with raw_slots (section_id, class_id, room, day_of_week, period_number, subject_id, teacher_ids, slot_type) as (
  values
    -- II/IV EEE A (Hall C202) — Monday
    ('sec_eee_2a','cls_eee_2a','Hall C202',1,1,'sub_25EE2339',array['tch_balamurugan','tch_sebastian','tch_soundarrajan'],'regular'),
    ('sec_eee_2a','cls_eee_2a','Hall C202',1,2,'sub_25EE2339',array['tch_balamurugan','tch_sebastian','tch_soundarrajan'],'regular'),
    ('sec_eee_2a','cls_eee_2a','Hall C202',1,3,'sub_25MA2120',array['tch_vasanthi'],'regular'),
    ('sec_eee_2a','cls_eee_2a','Hall C202',1,4,'sub_25MA2120',array['tch_vasanthi'],'regular'),
    ('sec_eee_2a','cls_eee_2a','Hall C202',1,5,'sub_OE',array['tch_sridhar','tch_balachander','tch_krishnakumar'],'regular'),
    ('sec_eee_2a','cls_eee_2a','Hall C202',1,6,'sub_OE',array['tch_sridhar','tch_balachander','tch_krishnakumar'],'regular'),
    ('sec_eee_2a','cls_eee_2a','Hall C202',1,7,'sub_25EE2273',array['tch_sebasthirani'],'lab'),
    ('sec_eee_2a','cls_eee_2a','Hall C202',1,8,'sub_25EE2273',array['tch_sebasthirani'],'lab'),
    -- Tuesday
    ('sec_eee_2a','cls_eee_2a','Hall C202',2,1,'sub_25MA2120',array['tch_vasanthi'],'regular'),
    ('sec_eee_2a','cls_eee_2a','Hall C202',2,2,'sub_25MA2120',array['tch_vasanthi'],'regular'),
    ('sec_eee_2a','cls_eee_2a','Hall C202',2,3,'sub_25EE2204',array['tch_allirani'],'regular'),
    ('sec_eee_2a','cls_eee_2a','Hall C202',2,4,'sub_25EE2204',array['tch_allirani'],'regular'),
    ('sec_eee_2a','cls_eee_2a','Hall C202',2,5,'sub_25UH2001',array['tch_ranganayaki'],'regular'),
    ('sec_eee_2a','cls_eee_2a','Hall C202',2,6,'sub_25UH2001',array['tch_ranganayaki'],'regular'),
    ('sec_eee_2a','cls_eee_2a','Hall C202',2,7,'sub_GATE',array['tch_sebasthirani'],'special'),
    ('sec_eee_2a','cls_eee_2a','Hall C202',2,8,'sub_TWM',array['tch_balamurugan','tch_ragavapriya'],'special'),
    -- Wednesday
    ('sec_eee_2a','cls_eee_2a','Hall C202',3,1,'sub_25EE2203',array['tch_balamurugan'],'regular'),
    ('sec_eee_2a','cls_eee_2a','Hall C202',3,2,'sub_25EE2271_2272',array['tch_sridhar','tch_chindamani','tch_rubiagandhi','tch_sebastian'],'lab'),
    ('sec_eee_2a','cls_eee_2a','Hall C202',3,3,'sub_25EE2271_2272',array['tch_sridhar','tch_chindamani','tch_rubiagandhi','tch_sebastian'],'lab'),
    ('sec_eee_2a','cls_eee_2a','Hall C202',3,4,'sub_25EE2271_2272',array['tch_sridhar','tch_chindamani','tch_rubiagandhi','tch_sebastian'],'lab'),
    ('sec_eee_2a','cls_eee_2a','Hall C202',3,5,'sub_25CS2231',array['tch_anusha'],'regular'),
    ('sec_eee_2a','cls_eee_2a','Hall C202',3,6,'sub_LIB',array['tch_ragavapriya'],'special'),
    ('sec_eee_2a','cls_eee_2a','Hall C202',3,7,'sub_OE',array['tch_sridhar','tch_balachander','tch_krishnakumar'],'regular'),
    ('sec_eee_2a','cls_eee_2a','Hall C202',3,8,'sub_BYOD',array['tch_ragavapriya'],'lab'),
    -- Thursday
    ('sec_eee_2a','cls_eee_2a','Hall C202',4,1,'sub_25CS2231',array['tch_anusha'],'regular'),
    ('sec_eee_2a','cls_eee_2a','Hall C202',4,2,'sub_25CS2231',array['tch_anusha'],'regular'),
    ('sec_eee_2a','cls_eee_2a','Hall C202',4,3,'sub_25AE2100',array['tch_adiina'],'regular'),
    ('sec_eee_2a','cls_eee_2a','Hall C202',4,4,'sub_25AE2100',array['tch_adiina'],'regular'),
    ('sec_eee_2a','cls_eee_2a','Hall C202',4,5,'sub_25EE2339',array['tch_balamurugan','tch_sebastian','tch_soundarrajan'],'regular'),
    ('sec_eee_2a','cls_eee_2a','Hall C202',4,6,'sub_25EE2339',array['tch_balamurugan','tch_sebastian','tch_soundarrajan'],'regular'),
    ('sec_eee_2a','cls_eee_2a','Hall C202',4,7,'sub_25EE2273',array['tch_sebasthirani'],'lab'),
    ('sec_eee_2a','cls_eee_2a','Hall C202',4,8,'sub_25EE2273',array['tch_sebasthirani'],'lab'),
    -- Friday
    ('sec_eee_2a','cls_eee_2a','Hall C202',5,1,'sub_25EE2203',array['tch_balamurugan'],'regular'),
    ('sec_eee_2a','cls_eee_2a','Hall C202',5,2,'sub_25EE2203',array['tch_balamurugan'],'regular'),
    ('sec_eee_2a','cls_eee_2a','Hall C202',5,3,'sub_25EE2204',array['tch_allirani'],'regular'),
    ('sec_eee_2a','cls_eee_2a','Hall C202',5,4,'sub_25EE2204T',array['tch_allirani'],'regular'),
    ('sec_eee_2a','cls_eee_2a','Hall C202',5,5,'sub_25EE2271_2272',array['tch_sridhar','tch_chindamani','tch_rubiagandhi','tch_sebastian'],'lab'),
    ('sec_eee_2a','cls_eee_2a','Hall C202',5,6,'sub_25EE2271_2272',array['tch_sridhar','tch_chindamani','tch_rubiagandhi','tch_sebastian'],'lab'),
    ('sec_eee_2a','cls_eee_2a','Hall C202',5,7,'sub_25EE2271_2272',array['tch_sridhar','tch_chindamani','tch_rubiagandhi','tch_sebastian'],'lab'),
    ('sec_eee_2a','cls_eee_2a','Hall C202',5,8,'sub_BYOD',array['tch_ragavapriya'],'lab'),

    -- II/IV EEE B (Hall C203) — Monday
    ('sec_eee_2b','cls_eee_2b','Hall C203',1,1,'sub_25EE2339',array['tch_balamurugan','tch_sebastian','tch_soundarrajan'],'regular'),
    ('sec_eee_2b','cls_eee_2b','Hall C203',1,2,'sub_25EE2339',array['tch_balamurugan','tch_sebastian','tch_soundarrajan'],'regular'),
    ('sec_eee_2b','cls_eee_2b','Hall C203',1,3,'sub_25MA2120',array['tch_maheswarinaik'],'regular'),
    ('sec_eee_2b','cls_eee_2b','Hall C203',1,4,'sub_25MA2120',array['tch_maheswarinaik'],'regular'),
    ('sec_eee_2b','cls_eee_2b','Hall C203',1,5,'sub_OE',array['tch_sridhar','tch_balachander','tch_krishnakumar'],'regular'),
    ('sec_eee_2b','cls_eee_2b','Hall C203',1,6,'sub_OE',array['tch_sridhar','tch_balachander','tch_krishnakumar'],'regular'),
    ('sec_eee_2b','cls_eee_2b','Hall C203',1,7,'sub_25EE2273',array['tch_balamurugan'],'lab'),
    ('sec_eee_2b','cls_eee_2b','Hall C203',1,8,'sub_25EE2273',array['tch_balamurugan'],'lab'),
    -- Tuesday
    ('sec_eee_2b','cls_eee_2b','Hall C203',2,1,'sub_25MA2120',array['tch_maheswarinaik'],'regular'),
    ('sec_eee_2b','cls_eee_2b','Hall C203',2,2,'sub_25MA2120',array['tch_maheswarinaik'],'regular'),
    ('sec_eee_2b','cls_eee_2b','Hall C203',2,3,'sub_25EE2204',array['tch_sakthivel'],'regular'),
    ('sec_eee_2b','cls_eee_2b','Hall C203',2,4,'sub_25EE2204',array['tch_sakthivel'],'regular'),
    ('sec_eee_2b','cls_eee_2b','Hall C203',2,5,'sub_25EE2271_2272',array['tch_ezhilarasi','tch_balachander','tch_vidhya','tch_rubiagandhi'],'lab'),
    ('sec_eee_2b','cls_eee_2b','Hall C203',2,6,'sub_25EE2271_2272',array['tch_ezhilarasi','tch_balachander','tch_vidhya','tch_rubiagandhi'],'lab'),
    ('sec_eee_2b','cls_eee_2b','Hall C203',2,7,'sub_25EE2271_2272',array['tch_ezhilarasi','tch_balachander','tch_vidhya','tch_rubiagandhi'],'lab'),
    ('sec_eee_2b','cls_eee_2b','Hall C203',2,8,'sub_TWM',array['tch_balachander','tch_chindamani'],'special'),
    -- Wednesday
    ('sec_eee_2b','cls_eee_2b','Hall C203',3,1,'sub_25EE2203',array['tch_ezhilarasi'],'regular'),
    ('sec_eee_2b','cls_eee_2b','Hall C203',3,2,'sub_25EE2203',array['tch_ezhilarasi'],'regular'),
    ('sec_eee_2b','cls_eee_2b','Hall C203',3,3,'sub_25CS2231',array['tch_ishwarya'],'regular'),
    ('sec_eee_2b','cls_eee_2b','Hall C203',3,4,'sub_25CS2231',array['tch_ishwarya'],'regular'),
    ('sec_eee_2b','cls_eee_2b','Hall C203',3,5,'sub_LIB',array['tch_balachander'],'special'),
    ('sec_eee_2b','cls_eee_2b','Hall C203',3,6,'sub_BYOD',array['tch_divya'],'lab'),
    ('sec_eee_2b','cls_eee_2b','Hall C203',3,7,'sub_OE',array['tch_sridhar','tch_balachander','tch_krishnakumar'],'regular'),
    ('sec_eee_2b','cls_eee_2b','Hall C203',3,8,'sub_BYOD',array['tch_divya'],'lab'),
    -- Thursday
    ('sec_eee_2b','cls_eee_2b','Hall C203',4,1,'sub_25CS2231',array['tch_ishwarya'],'regular'),
    ('sec_eee_2b','cls_eee_2b','Hall C203',4,2,'sub_GATE',array['tch_gopu'],'special'),
    ('sec_eee_2b','cls_eee_2b','Hall C203',4,3,'sub_25AE2100',array['tch_yogesh'],'regular'),
    ('sec_eee_2b','cls_eee_2b','Hall C203',4,4,'sub_25AE2100',array['tch_yogesh'],'regular'),
    ('sec_eee_2b','cls_eee_2b','Hall C203',4,5,'sub_25EE2339',array['tch_balamurugan','tch_sebastian','tch_soundarrajan'],'regular'),
    ('sec_eee_2b','cls_eee_2b','Hall C203',4,6,'sub_25EE2339',array['tch_balamurugan','tch_sebastian','tch_soundarrajan'],'regular'),
    ('sec_eee_2b','cls_eee_2b','Hall C203',4,7,'sub_25EE2273',array['tch_balamurugan'],'lab'),
    ('sec_eee_2b','cls_eee_2b','Hall C203',4,8,'sub_25EE2273',array['tch_balamurugan'],'lab'),
    -- Friday
    ('sec_eee_2b','cls_eee_2b','Hall C203',5,1,'sub_25EE2203',array['tch_ezhilarasi'],'regular'),
    ('sec_eee_2b','cls_eee_2b','Hall C203',5,2,'sub_25EE2271_2272',array['tch_ezhilarasi','tch_balachander','tch_vidhya','tch_rubiagandhi'],'lab'),
    ('sec_eee_2b','cls_eee_2b','Hall C203',5,3,'sub_25EE2271_2272',array['tch_ezhilarasi','tch_balachander','tch_vidhya','tch_rubiagandhi'],'lab'),
    ('sec_eee_2b','cls_eee_2b','Hall C203',5,4,'sub_25EE2271_2272',array['tch_ezhilarasi','tch_balachander','tch_vidhya','tch_rubiagandhi'],'lab'),
    ('sec_eee_2b','cls_eee_2b','Hall C203',5,5,'sub_25EE2204',array['tch_sakthivel'],'regular'),
    ('sec_eee_2b','cls_eee_2b','Hall C203',5,6,'sub_25EE2204T',array['tch_sakthivel'],'regular'),
    ('sec_eee_2b','cls_eee_2b','Hall C203',5,7,'sub_25UH2001',array['tch_vasanthi'],'regular'),
    ('sec_eee_2b','cls_eee_2b','Hall C203',5,8,'sub_25UH2001',array['tch_vasanthi'],'regular')
),
expanded_slots as (
  select
    'tt_' || rs.section_id || '_d' || rs.day_of_week || '_p' || rs.period_number as id,
    rs.section_id,
    rs.class_id,
    'dept_eee'::text as department_id,
    rs.day_of_week,
    rs.period_number,
    rs.subject_id,
    sub.code as subject_code,
    sub.name as subject_name,
    rs.teacher_ids[1] as teacher_id,
    (
      select string_agg(coalesce(tc.name, tid), ' / ' order by ord)
      from unnest(rs.teacher_ids) with ordinality as u(tid, ord)
      left join public.teachers tc on tc.id = u.tid
    ) as teacher_name,
    coalesce(rs.teacher_ids[2:], '{}') as co_teacher_ids,
    coalesce((
      select array_agg(coalesce(tc.name, tid) order by ord)
      from unnest(rs.teacher_ids[2:]) with ordinality as u(tid, ord)
      left join public.teachers tc on tc.id = u.tid
    ), '{}') as co_teacher_names,
    rs.slot_type,
    per.start_time,
    per.end_time,
    rs.room,
    true as is_active
  from raw_slots rs
  left join public.subjects sub on sub.id = rs.subject_id
  left join public.periods per on per.period_number = rs.period_number
)
insert into public.timetables (
  id, section_id, class_id, department_id, day_of_week, period_number,
  subject_id, subject_code, subject_name, teacher_id, teacher_name,
  co_teacher_ids, co_teacher_names, slot_type, start_time, end_time, room, is_active, updated_at
)
select
  id, section_id, class_id, department_id, day_of_week, period_number,
  subject_id, subject_code, subject_name, teacher_id, teacher_name,
  co_teacher_ids, co_teacher_names, slot_type, start_time, end_time, room, is_active, now()
from expanded_slots
on conflict (id) do update set
  section_id = excluded.section_id,
  class_id = excluded.class_id,
  department_id = excluded.department_id,
  day_of_week = excluded.day_of_week,
  period_number = excluded.period_number,
  subject_id = excluded.subject_id,
  subject_code = excluded.subject_code,
  subject_name = excluded.subject_name,
  teacher_id = excluded.teacher_id,
  teacher_name = excluded.teacher_name,
  co_teacher_ids = excluded.co_teacher_ids,
  co_teacher_names = excluded.co_teacher_names,
  slot_type = excluded.slot_type,
  start_time = excluded.start_time,
  end_time = excluded.end_time,
  room = excluded.room,
  is_active = excluded.is_active,
  updated_at = now();

-- Expand per-teacher assignments from timetables (primary + co-teachers)
insert into public.teacher_assignments (
  id, teacher_id, teacher_name, subject_id, subject_code, subject_name,
  department_id, class_id, section_id, semester_id, day_of_week, period_number,
  start_time, end_time, is_active, created_at, updated_at
)
select
  'asg_' || tt.section_id || '_d' || tt.day_of_week || '_p' || tt.period_number || '_' || tid as id,
  tid as teacher_id,
  coalesce(tch.name, tid) as teacher_name,
  tt.subject_id,
  tt.subject_code,
  tt.subject_name,
  tt.department_id,
  tt.class_id,
  tt.section_id,
  'sem_4'::text as semester_id,
  tt.day_of_week,
  tt.period_number,
  tt.start_time,
  tt.end_time,
  true,
  now(),
  now()
from public.timetables tt
cross join lateral unnest(array[tt.teacher_id] || coalesce(tt.co_teacher_ids, '{}')) as tid
left join public.teachers tch on tch.id = tid
where tt.is_active = true and tid is not null and tid <> ''
on conflict (id) do update set
  teacher_id = excluded.teacher_id,
  teacher_name = excluded.teacher_name,
  subject_id = excluded.subject_id,
  subject_code = excluded.subject_code,
  subject_name = excluded.subject_name,
  department_id = excluded.department_id,
  class_id = excluded.class_id,
  section_id = excluded.section_id,
  semester_id = excluded.semester_id,
  day_of_week = excluded.day_of_week,
  period_number = excluded.period_number,
  start_time = excluded.start_time,
  end_time = excluded.end_time,
  is_active = excluded.is_active,
  updated_at = now();

-- ============================================================================
-- 7.12 HOLIDAYS, ANNOUNCEMENTS & TODAY'S IST PENDING SESSIONS
-- ============================================================================
insert into public.holidays (id, date, title, type, description) values
  ('hol_pongal_2027', '2027-01-14', 'Pongal Holiday', 'public', 'Institutional public holiday — excluded from attendance calculations.')
on conflict (id) do update set
  date = excluded.date,
  title = excluded.title,
  type = excluded.type,
  description = excluded.description;

insert into public.announcements (id, title, body, target_role, priority, published_by_uid, published_by_name, created_at) values
  (
    'ann_srec_sem4',
    'II/IV EEE A & B — Even Semester Timetable (w.e.f. 14.12.2026)',
    'Academic Year 2026-2027 Even Semester timetable and 99 student roll lists for II/IV EEE A (Hall C202) and II/IV EEE B (Hall C203) are active. Minimum 75% attendance is required per course.',
    'all',
    'important',
    'system_admin',
    'Dr.K.Balamurugan · Academic Coordinator, EEE',
    now()
  )
on conflict (id) do update set
  title = excluded.title,
  body = excluded.body,
  target_role = excluded.target_role,
  priority = excluded.priority,
  published_by_name = excluded.published_by_name;

-- Seed pending attendance sessions for today's IST working day (if Mon-Fri)
do $$
declare
  ist_now timestamp := timezone('Asia/Kolkata', now());
  today_str text := to_char(ist_now, 'YYYY-MM-DD');
  dow int := extract(isodow from ist_now)::int;
  active_day int := case when dow between 1 and 5 then dow else 1 end;
begin
  insert into public.attendance_sessions (
    id, date, period_number, subject_id, subject_code, subject_name,
    teacher_id, teacher_name, co_teacher_ids, class_id, section_id, department_id,
    submission_status, present_count, absent_count, late_count, on_duty_count,
    leave_count, suspended_count, total_students, submitted_by_uid, created_at, updated_at
  )
  select
    today_str || '_' || tt.section_id || '_p' || tt.period_number,
    today_str,
    tt.period_number,
    coalesce(tt.subject_id, ''),
    coalesce(tt.subject_code, ''),
    coalesce(tt.subject_name, ''),
    coalesce(tt.teacher_id, ''),
    coalesce(tt.teacher_name, ''),
    coalesce(tt.co_teacher_ids, '{}'),
    tt.class_id,
    tt.section_id,
    coalesce(tt.department_id, 'dept_eee'),
    'pending',
    0, 0, 0, 0, 0, 0,
    (select count(*)::int from public.students s where s.section_id = tt.section_id and s.is_active = true),
    '',
    now(),
    now()
  from public.timetables tt
  where tt.day_of_week = active_day and tt.is_active = true
  on conflict (id) do nothing;
end $$;

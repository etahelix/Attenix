-- ============================================================================
-- A T T E N I X · SRI RAMAKRISHNA ENGINEERING COLLEGE (SREC)
-- Built by Eta Helix · Surya Narayanan K S
--
-- NEW MIGRATION: TIMETABLE-TIMING LECTURE HOURS & TOTAL ATTENDANCE TRACKING
-- Calculates total lecture hours and attended lecture hours using period/timetable
-- start_time and end_time from effective_from_date ('2026-12-17') onward.
--
-- Run this standalone script in Supabase Dashboard -> SQL Editor.
-- Safe and idempotent to run multiple times without modifying existing data.
-- ============================================================================

begin;

-- ----------------------------------------------------------------------------
-- 1. Add tracking configuration columns to public.institution_settings
-- ----------------------------------------------------------------------------
alter table public.institution_settings
  add column if not exists effective_from_date text not null default '2026-12-17',
  add column if not exists track_lecture_hours boolean not null default true;

update public.institution_settings
set
  effective_from_date = coalesce(nullif(effective_from_date, ''), '2026-12-17'),
  track_lecture_hours = coalesce(track_lecture_hours, true)
where id = 'default';

-- ----------------------------------------------------------------------------
-- 2. Helper function: calculate exact minutes from HH:MM timetable timing
-- ----------------------------------------------------------------------------
create or replace function public.calc_duration_minutes(p_start text, p_end text)
returns integer
language plpgsql
immutable
as $$
declare
  s_parts text[];
  e_parts text[];
  s_min integer;
  e_min integer;
begin
  if p_start is null or p_end is null or p_start !~ '^\d{1,2}:\d{2}$' or p_end !~ '^\d{1,2}:\d{2}$' then
    return 50;
  end if;
  s_parts := string_to_array(p_start, ':');
  e_parts := string_to_array(p_end, ':');
  s_min := (s_parts[1]::integer * 60) + s_parts[2]::integer;
  e_min := (e_parts[1]::integer * 60) + e_parts[2]::integer;
  if e_min > s_min then
    return e_min - s_min;
  end if;
  return 50;
exception when others then
  return 50;
end;
$$;

-- ----------------------------------------------------------------------------
-- 3. Store computed duration_minutes on periods, timetables, and sessions
-- ----------------------------------------------------------------------------
alter table public.periods
  add column if not exists duration_minutes integer not null default 50;

alter table public.timetables
  add column if not exists duration_minutes integer not null default 50;

alter table public.attendance_sessions
  add column if not exists duration_minutes integer not null default 50;

-- Backfill periods duration_minutes from start_time & end_time
update public.periods
set duration_minutes = public.calc_duration_minutes(start_time, end_time);

-- Backfill timetables duration_minutes from timetable start/end or linked period timing
update public.timetables tt
set duration_minutes = coalesce(
  nullif(public.calc_duration_minutes(tt.start_time, tt.end_time), 0),
  (select p.duration_minutes from public.periods p where p.period_number = tt.period_number limit 1),
  50
);

-- Backfill attendance_sessions duration_minutes from timetable/period timings
update public.attendance_sessions s
set duration_minutes = coalesce(
  (
    select tt.duration_minutes
    from public.timetables tt
    where tt.section_id = s.section_id
      and tt.period_number = s.period_number
      and tt.subject_id = s.subject_id
      and tt.is_active = true
    limit 1
  ),
  (select p.duration_minutes from public.periods p where p.period_number = s.period_number limit 1),
  50
);

-- Trigger to auto-populate duration_minutes on new/updated attendance sessions
create or replace function public.set_session_duration_minutes()
returns trigger
language plpgsql
as $$
begin
  if new.duration_minutes is null or new.duration_minutes <= 0 or new.duration_minutes = 50 then
    select coalesce(
      (
        select public.calc_duration_minutes(tt.start_time, tt.end_time)
        from public.timetables tt
        where tt.section_id = new.section_id
          and tt.period_number = new.period_number
          and tt.is_active = true
        limit 1
      ),
      (
        select public.calc_duration_minutes(p.start_time, p.end_time)
        from public.periods p
        where p.period_number = new.period_number
        limit 1
      ),
      50
    ) into new.duration_minutes;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_sessions_set_duration on public.attendance_sessions;
create trigger trg_sessions_set_duration
before insert or update on public.attendance_sessions
for each row
execute function public.set_session_duration_minutes();

-- ----------------------------------------------------------------------------
-- 4. Live Views: Student & Subject Lecture Hours + Total Attendance from Now
-- ----------------------------------------------------------------------------
create or replace view public.v_student_lecture_hours_summary as
with cfg as (
  select
    coalesce(effective_from_date, '2026-12-17') as from_date,
    coalesce(late_counts_as_present, true) as late_present,
    coalesce(late_weight, 1)::numeric as late_wt,
    coalesce(on_duty_counts_as_present, true) as od_present,
    coalesce(leave_counts_as_present, false) as lv_present
  from public.institution_settings
  where id = 'default'
  limit 1
),
valid_records as (
  select
    r.student_id,
    r.register_number,
    r.student_name,
    r.section_id,
    r.subject_id,
    r.status,
    r.date,
    coalesce(
      s.duration_minutes,
      (select p.duration_minutes from public.periods p where p.period_number = r.period_number limit 1),
      50
    ) as mins
  from public.attendance_records r
  left join public.attendance_sessions s on s.id = r.session_id
  cross join cfg
  where r.date >= cfg.from_date
    and r.status <> 'NM'
    and coalesce(s.submission_status, 'submitted') <> 'cancelled'
    and not exists (select 1 from public.holidays h where h.date = r.date)
)
select
  vr.student_id,
  max(vr.register_number) as register_number,
  max(vr.student_name) as student_name,
  max(vr.section_id) as section_id,
  count(*)::integer as total_periods,
  sum(vr.mins)::integer as total_lecture_minutes,
  round((sum(vr.mins)::numeric / 60.0), 2) as total_lecture_hours,
  round(sum(
    case
      when vr.status = 'P' then vr.mins::numeric
      when vr.status = 'L' and (select late_present from cfg) then vr.mins::numeric * (select late_wt from cfg)
      when vr.status = 'OD' and (select od_present from cfg) then vr.mins::numeric
      when vr.status = 'LV' and (select lv_present from cfg) then vr.mins::numeric
      else 0
    end
  ), 2) as attended_minutes,
  round((sum(
    case
      when vr.status = 'P' then vr.mins::numeric
      when vr.status = 'L' and (select late_present from cfg) then vr.mins::numeric * (select late_wt from cfg)
      when vr.status = 'OD' and (select od_present from cfg) then vr.mins::numeric
      when vr.status = 'LV' and (select lv_present from cfg) then vr.mins::numeric
      else 0
    end
  ) / 60.0), 2) as attended_lecture_hours,
  case
    when sum(vr.mins) > 0 then round((sum(
      case
        when vr.status = 'P' then vr.mins::numeric
        when vr.status = 'L' and (select late_present from cfg) then vr.mins::numeric * (select late_wt from cfg)
        when vr.status = 'OD' and (select od_present from cfg) then vr.mins::numeric
        when vr.status = 'LV' and (select lv_present from cfg) then vr.mins::numeric
        else 0
      end
    ) / sum(vr.mins)::numeric) * 100.0, 1)
    else 0.0
  end as hours_attendance_percent
from valid_records vr
group by vr.student_id;

create or replace view public.v_subject_lecture_hours_summary as
with cfg as (
  select
    coalesce(effective_from_date, '2026-12-17') as from_date,
    coalesce(late_counts_as_present, true) as late_present,
    coalesce(late_weight, 1)::numeric as late_wt,
    coalesce(on_duty_counts_as_present, true) as od_present,
    coalesce(leave_counts_as_present, false) as lv_present
  from public.institution_settings
  where id = 'default'
  limit 1
),
valid_records as (
  select
    r.student_id,
    r.subject_id,
    r.subject_code,
    r.subject_name,
    r.status,
    coalesce(
      s.duration_minutes,
      (select p.duration_minutes from public.periods p where p.period_number = r.period_number limit 1),
      50
    ) as mins
  from public.attendance_records r
  left join public.attendance_sessions s on s.id = r.session_id
  cross join cfg
  where r.date >= cfg.from_date
    and r.status <> 'NM'
    and coalesce(s.submission_status, 'submitted') <> 'cancelled'
    and not exists (select 1 from public.holidays h where h.date = r.date)
)
select
  vr.student_id,
  vr.subject_id,
  max(vr.subject_code) as subject_code,
  max(vr.subject_name) as subject_name,
  count(*)::integer as total_periods,
  round((sum(vr.mins)::numeric / 60.0), 2) as total_lecture_hours,
  round((sum(
    case
      when vr.status = 'P' then vr.mins::numeric
      when vr.status = 'L' and (select late_present from cfg) then vr.mins::numeric * (select late_wt from cfg)
      when vr.status = 'OD' and (select od_present from cfg) then vr.mins::numeric
      when vr.status = 'LV' and (select lv_present from cfg) then vr.mins::numeric
      else 0
    end
  ) / 60.0), 2) as attended_lecture_hours,
  case
    when sum(vr.mins) > 0 then round((sum(
      case
        when vr.status = 'P' then vr.mins::numeric
        when vr.status = 'L' and (select late_present from cfg) then vr.mins::numeric * (select late_wt from cfg)
        when vr.status = 'OD' and (select od_present from cfg) then vr.mins::numeric
        when vr.status = 'LV' and (select lv_present from cfg) then vr.mins::numeric
        else 0
      end
    ) / sum(vr.mins)::numeric) * 100.0, 1)
    else 0.0
  end as hours_attendance_percent
from valid_records vr
group by vr.student_id, vr.subject_id;

-- ----------------------------------------------------------------------------
-- 5. Fast RPC to query lecture hours attendance from effective date onward
-- ----------------------------------------------------------------------------
create or replace function public.get_lecture_hours_attendance(
  p_student_id text default null,
  p_from_date text default null
)
returns table (
  student_id text,
  register_number text,
  student_name text,
  section_id text,
  total_periods integer,
  total_lecture_hours numeric,
  attended_lecture_hours numeric,
  hours_attendance_percent numeric
)
language sql
stable
security definer
set search_path = public
as $$
  with cfg as (
    select
      coalesce(nullif(p_from_date, ''), effective_from_date, '2026-12-17') as from_date,
      coalesce(late_counts_as_present, true) as late_present,
      coalesce(late_weight, 1)::numeric as late_wt,
      coalesce(on_duty_counts_as_present, true) as od_present,
      coalesce(leave_counts_as_present, false) as lv_present
    from public.institution_settings
    where id = 'default'
    limit 1
  ),
  valid_records as (
    select
      r.student_id,
      r.register_number,
      r.student_name,
      r.section_id,
      r.status,
      coalesce(
        s.duration_minutes,
        (select p.duration_minutes from public.periods p where p.period_number = r.period_number limit 1),
        50
      ) as mins
    from public.attendance_records r
    left join public.attendance_sessions s on s.id = r.session_id
    cross join cfg
    where (p_student_id is null or r.student_id = p_student_id)
      and r.date >= cfg.from_date
      and r.status <> 'NM'
      and coalesce(s.submission_status, 'submitted') <> 'cancelled'
      and not exists (select 1 from public.holidays h where h.date = r.date)
  )
  select
    vr.student_id,
    max(vr.register_number),
    max(vr.student_name),
    max(vr.section_id),
    count(*)::integer,
    round((sum(vr.mins)::numeric / 60.0), 2),
    round((sum(
      case
        when vr.status = 'P' then vr.mins::numeric
        when vr.status = 'L' and (select late_present from cfg) then vr.mins::numeric * (select late_wt from cfg)
        when vr.status = 'OD' and (select od_present from cfg) then vr.mins::numeric
        when vr.status = 'LV' and (select lv_present from cfg) then vr.mins::numeric
        else 0
      end
    ) / 60.0), 2),
    case
      when sum(vr.mins) > 0 then round((sum(
        case
          when vr.status = 'P' then vr.mins::numeric
          when vr.status = 'L' and (select late_present from cfg) then vr.mins::numeric * (select late_wt from cfg)
          when vr.status = 'OD' and (select od_present from cfg) then vr.mins::numeric
          when vr.status = 'LV' and (select lv_present from cfg) then vr.mins::numeric
          else 0
        end
      ) / sum(vr.mins)::numeric) * 100.0, 1)
      else 0.0
    end
  from valid_records vr
  group by vr.student_id;
$$;

grant select on public.v_student_lecture_hours_summary to authenticated;
grant select on public.v_subject_lecture_hours_summary to authenticated;
grant execute on function public.get_lecture_hours_attendance(text, text) to authenticated;

commit;

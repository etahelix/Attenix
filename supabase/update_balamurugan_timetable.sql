-- ============================================================================
-- A T T E N I X · SRI RAMAKRISHNA ENGINEERING COLLEGE (SREC)
-- DEPARTMENT OF ELECTRICAL AND ELECTRONICS ENGINEERING
--
-- INDIVIDUAL FACULTY TIMETABLE UPDATE: Dr. K. Balamurugan, AsP/EEE
-- Academic Semester: 2026-2027 (EVEN) | w.e.f: 14.12.2026
-- QP08/26-27/EE/TT/03 · Issue 16.0 / 01.06.2026
--
-- Run this standalone script in the Supabase Dashboard -> SQL Editor
-- to synchronize Dr. K. Balamurugan's subjects, periods, timetable,
-- assigned sections (II EEE A & B), and attendance session registers.
-- ============================================================================

begin;

-- Safely drop any existing check constraint on public.subjects(type) and widen it
-- so special, tutorial, seminar, and project course types never raise ERROR 23514.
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

-- 1. Ensure subjects from the official Individual Time Table exist with valid types
insert into public.subjects (
  id, code, name, department_id, class_id, semester_id, type, credits, min_attendance_percent, is_active
) values
  ('sub_25EE2203', '25EE2203', 'Linear Integrated Circuits and Applications', 'dept_eee', 'cls_eee_2a', 'sem_4', 'theory', 3, 75, true),
  ('sub_25EE2339', '25EE2339', 'Electronics Product Design', 'dept_eee', 'cls_eee_2a', 'sem_4', 'elective', 3, 75, true),
  ('sub_25EE2328_2339', '25EE2339', 'Electronics Product Design (PE)', 'dept_eee', 'cls_eee_2a', 'sem_4', 'elective', 3, 75, true),
  ('sub_25EE2273', '25EE2273', 'Mini Project', 'dept_eee', 'cls_eee_2b', 'sem_4', 'lab', 2, 75, true),
  ('sub_TWM', 'TWM', 'Tutor Ward Meeting', 'dept_eee', 'cls_eee_2a', 'sem_4', 'theory', 1, 75, true)
on conflict (id) do update set
  code = excluded.code,
  name = excluded.name,
  department_id = excluded.department_id,
  type = excluded.type,
  credits = excluded.credits,
  min_attendance_percent = excluded.min_attendance_percent,
  is_active = excluded.is_active;

-- 2. Upsert Dr. K. Balamurugan into public.teachers
-- Assigned Sections: II EEE A (sec_eee_2a) and II EEE B (sec_eee_2b)
-- Assigned Subjects: 25EE2203, 25EE2339, 25EE2273, TWM
insert into public.teachers (
  id, employee_id, name, email, department_id, designation,
  assigned_section_ids, assigned_subject_ids, password, is_active
) values (
  'tch_balamurugan',
  'FAC-EEE01',
  'Dr.K.Balamurugan',
  'balamurugan.k@srec.ac.in',
  'dept_eee',
  'AsP/EEE (Academic Coordinator)',
  array['sec_eee_2a', 'sec_eee_2b'],
  array['sub_25EE2203', 'sub_25EE2339', 'sub_25EE2328_2339', 'sub_25EE2273', 'sub_TWM'],
  'Srec@FAC-EEE01',
  true
)
on conflict (id) do update set
  employee_id = excluded.employee_id,
  name = excluded.name,
  email = excluded.email,
  department_id = excluded.department_id,
  designation = excluded.designation,
  assigned_section_ids = excluded.assigned_section_ids,
  assigned_subject_ids = excluded.assigned_subject_ids,
  password = excluded.password,
  is_active = excluded.is_active;

-- Also update teacher_directory entry if table exists
insert into public.teacher_directory (id, employee_id, name, department_id, designation, is_active)
values ('tch_balamurugan', 'FAC-EEE01', 'Dr.K.Balamurugan', 'dept_eee', 'AsP/EEE (Academic Coordinator)', true)
on conflict (id) do update set
  employee_id = excluded.employee_id,
  name = excluded.name,
  department_id = excluded.department_id,
  designation = excluded.designation,
  is_active = excluded.is_active;

-- 3. Link or update public.users for Dr. K. Balamurugan's SCS / Faculty login
update public.users
set
  role = 'teacher',
  teacher_id = 'tch_balamurugan',
  employee_id = 'FAC-EEE01',
  department_id = 'dept_eee',
  assigned_section_ids = array['sec_eee_2a', 'sec_eee_2b'],
  display_name = 'Dr.K.Balamurugan',
  is_active = true,
  updated_at = now()
where email = 'balamurugan.k@srec.ac.in'
   or teacher_id = 'tch_balamurugan'
   or employee_id = 'FAC-EEE01';

-- 4. Update the Weekly Timetable (Monday to Friday, 11 periods total)
--
-- Monday:
--   P1 & P2: 25EE2339 (Electronics Product Design) - Class II EEE A&B (C202)
--   P7 & P8: 25EE2273 (Mini Project) - Class II EEE B (Project Hall)
-- Tuesday:
--   P8: TWM (Tutor Ward Meeting) - Class II EEE A (C202)
-- Wednesday:
--   P1: 25EE2203 (Linear Integrated Circuits and Applications) - Class II EEE A (C202)
-- Thursday:
--   P5 & P6: 25EE2339 (Electronics Product Design) - Class II EEE A&B (C202)
--   P7 & P8: 25EE2273 (Mini Project) - Class II EEE B (Project Hall)
-- Friday:
--   P1 & P2: 25EE2203 (Linear Integrated Circuits and Applications) - Class II EEE A (C202)

-- Helper CTE for Dr. K. Balamurugan's timetable slots
with balamurugan_schedule as (
  select * from (values
    -- Monday
    ('tt_sec_eee_2a_d1_p1', 'sec_eee_2a', 'cls_eee_2a', 'dept_eee', 1, 1, 'sub_25EE2339', '25EE2339', 'Electronics Product Design', 'tch_balamurugan', 'Dr.K.Balamurugan', array['tch_sebastian', 'tch_soundarrajan'], array['Dr.P.Sebastian Vindro Jude', 'Dr.A.Soundarrajan'], 'regular', '08:45', '09:35', 'Hall C202'),
    ('tt_sec_eee_2b_d1_p1', 'sec_eee_2b', 'cls_eee_2b', 'dept_eee', 1, 1, 'sub_25EE2339', '25EE2339', 'Electronics Product Design', 'tch_balamurugan', 'Dr.K.Balamurugan', array['tch_sebastian', 'tch_soundarrajan'], array['Dr.P.Sebastian Vindro Jude', 'Dr.A.Soundarrajan'], 'regular', '08:45', '09:35', 'Hall C202'),
    ('tt_sec_eee_2a_d1_p2', 'sec_eee_2a', 'cls_eee_2a', 'dept_eee', 1, 2, 'sub_25EE2339', '25EE2339', 'Electronics Product Design', 'tch_balamurugan', 'Dr.K.Balamurugan', array['tch_sebastian', 'tch_soundarrajan'], array['Dr.P.Sebastian Vindro Jude', 'Dr.A.Soundarrajan'], 'regular', '09:35', '10:25', 'Hall C202'),
    ('tt_sec_eee_2b_d1_p2', 'sec_eee_2b', 'cls_eee_2b', 'dept_eee', 1, 2, 'sub_25EE2339', '25EE2339', 'Electronics Product Design', 'tch_balamurugan', 'Dr.K.Balamurugan', array['tch_sebastian', 'tch_soundarrajan'], array['Dr.P.Sebastian Vindro Jude', 'Dr.A.Soundarrajan'], 'regular', '09:35', '10:25', 'Hall C202'),
    ('tt_sec_eee_2b_d1_p7', 'sec_eee_2b', 'cls_eee_2b', 'dept_eee', 1, 7, 'sub_25EE2273', '25EE2273', 'Mini Project', 'tch_balamurugan', 'Dr.K.Balamurugan', array[]::text[], array[]::text[], 'lab', '15:00', '15:50', 'Project Hall'),
    ('tt_sec_eee_2b_d1_p8', 'sec_eee_2b', 'cls_eee_2b', 'dept_eee', 1, 8, 'sub_25EE2273', '25EE2273', 'Mini Project', 'tch_balamurugan', 'Dr.K.Balamurugan', array[]::text[], array[]::text[], 'lab', '15:50', '16:40', 'Project Hall'),

    -- Tuesday
    ('tt_sec_eee_2a_d2_p8', 'sec_eee_2a', 'cls_eee_2a', 'dept_eee', 2, 8, 'sub_TWM', 'TWM', 'Tutor Ward Meeting', 'tch_balamurugan', 'Dr.K.Balamurugan', array['tch_ragavapriya'], array['R.Ragavapriya'], 'special', '15:50', '16:40', 'Hall C202'),

    -- Wednesday
    ('tt_sec_eee_2a_d3_p1', 'sec_eee_2a', 'cls_eee_2a', 'dept_eee', 3, 1, 'sub_25EE2203', '25EE2203', 'Linear Integrated Circuits and Applications', 'tch_balamurugan', 'Dr.K.Balamurugan', array[]::text[], array[]::text[], 'regular', '08:45', '09:35', 'Hall C202'),

    -- Thursday
    ('tt_sec_eee_2a_d4_p5', 'sec_eee_2a', 'cls_eee_2a', 'dept_eee', 4, 5, 'sub_25EE2339', '25EE2339', 'Electronics Product Design', 'tch_balamurugan', 'Dr.K.Balamurugan', array['tch_sebastian', 'tch_soundarrajan'], array['Dr.P.Sebastian Vindro Jude', 'Dr.A.Soundarrajan'], 'regular', '13:10', '14:00', 'Hall C202'),
    ('tt_sec_eee_2b_d4_p5', 'sec_eee_2b', 'cls_eee_2b', 'dept_eee', 4, 5, 'sub_25EE2339', '25EE2339', 'Electronics Product Design', 'tch_balamurugan', 'Dr.K.Balamurugan', array['tch_sebastian', 'tch_soundarrajan'], array['Dr.P.Sebastian Vindro Jude', 'Dr.A.Soundarrajan'], 'regular', '13:10', '14:00', 'Hall C202'),
    ('tt_sec_eee_2a_d4_p6', 'sec_eee_2a', 'cls_eee_2a', 'dept_eee', 4, 6, 'sub_25EE2339', '25EE2339', 'Electronics Product Design', 'tch_balamurugan', 'Dr.K.Balamurugan', array['tch_sebastian', 'tch_soundarrajan'], array['Dr.P.Sebastian Vindro Jude', 'Dr.A.Soundarrajan'], 'regular', '14:00', '14:50', 'Hall C202'),
    ('tt_sec_eee_2b_d4_p6', 'sec_eee_2b', 'cls_eee_2b', 'dept_eee', 4, 6, 'sub_25EE2339', '25EE2339', 'Electronics Product Design', 'tch_balamurugan', 'Dr.K.Balamurugan', array['tch_sebastian', 'tch_soundarrajan'], array['Dr.P.Sebastian Vindro Jude', 'Dr.A.Soundarrajan'], 'regular', '14:00', '14:50', 'Hall C202'),
    ('tt_sec_eee_2b_d4_p7', 'sec_eee_2b', 'cls_eee_2b', 'dept_eee', 4, 7, 'sub_25EE2273', '25EE2273', 'Mini Project', 'tch_balamurugan', 'Dr.K.Balamurugan', array[]::text[], array[]::text[], 'lab', '15:00', '15:50', 'Project Hall'),
    ('tt_sec_eee_2b_d4_p8', 'sec_eee_2b', 'cls_eee_2b', 'dept_eee', 4, 8, 'sub_25EE2273', '25EE2273', 'Mini Project', 'tch_balamurugan', 'Dr.K.Balamurugan', array[]::text[], array[]::text[], 'lab', '15:50', '16:40', 'Project Hall'),

    -- Friday
    ('tt_sec_eee_2a_d5_p1', 'sec_eee_2a', 'cls_eee_2a', 'dept_eee', 5, 1, 'sub_25EE2203', '25EE2203', 'Linear Integrated Circuits and Applications', 'tch_balamurugan', 'Dr.K.Balamurugan', array[]::text[], array[]::text[], 'regular', '08:45', '09:35', 'Hall C202'),
    ('tt_sec_eee_2a_d5_p2', 'sec_eee_2a', 'cls_eee_2a', 'dept_eee', 5, 2, 'sub_25EE2203', '25EE2203', 'Linear Integrated Circuits and Applications', 'tch_balamurugan', 'Dr.K.Balamurugan', array[]::text[], array[]::text[], 'regular', '09:35', '10:25', 'Hall C202')
  ) as t(id, section_id, class_id, department_id, day_of_week, period_number, subject_id, subject_code, subject_name, teacher_id, teacher_name, co_teacher_ids, co_teacher_names, slot_type, start_time, end_time, room)
)
insert into public.timetables (
  id, section_id, class_id, department_id, day_of_week, period_number,
  subject_id, subject_code, subject_name, teacher_id, teacher_name,
  co_teacher_ids, co_teacher_names, slot_type, start_time, end_time, room, is_active, updated_at
)
select
  id, section_id, class_id, department_id, day_of_week, period_number,
  subject_id, subject_code, subject_name, teacher_id, teacher_name,
  co_teacher_ids, co_teacher_names, slot_type, start_time, end_time, room, true, now()
from balamurugan_schedule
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
  is_active = true,
  updated_at = now();

-- 5. Synchronize teacher_assignments for Dr. K. Balamurugan
delete from public.teacher_assignments
where teacher_id = 'tch_balamurugan';

insert into public.teacher_assignments (
  id, teacher_id, teacher_name, subject_id, subject_code, subject_name,
  department_id, class_id, section_id, semester_id, day_of_week, period_number,
  start_time, end_time, is_active, created_at, updated_at
)
select
  'asg_' || tt.section_id || '_d' || tt.day_of_week || '_p' || tt.period_number || '_tch_balamurugan' as id,
  'tch_balamurugan' as teacher_id,
  'Dr.K.Balamurugan' as teacher_name,
  tt.subject_id,
  tt.subject_code,
  tt.subject_name,
  tt.department_id,
  tt.class_id,
  tt.section_id,
  'sem_4' as semester_id,
  tt.day_of_week,
  tt.period_number,
  tt.start_time,
  tt.end_time,
  true,
  now(),
  now()
from public.timetables tt
where tt.is_active = true
  and ('tch_balamurugan' = tt.teacher_id or 'tch_balamurugan' = any(tt.co_teacher_ids))
on conflict (id) do update set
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
  is_active = true,
  updated_at = now();

-- 6. Generate active attendance session registers for today's working day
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
    coalesce(tt.teacher_id, 'tch_balamurugan'),
    coalesce(tt.teacher_name, 'Dr.K.Balamurugan'),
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
  where tt.day_of_week = active_day
    and tt.is_active = true
    and ('tch_balamurugan' = tt.teacher_id or 'tch_balamurugan' = any(tt.co_teacher_ids))
  on conflict (id) do update set
    subject_id = excluded.subject_id,
    subject_code = excluded.subject_code,
    subject_name = excluded.subject_name,
    teacher_id = excluded.teacher_id,
    teacher_name = excluded.teacher_name,
    co_teacher_ids = excluded.co_teacher_ids,
    updated_at = now();
end $$;

commit;

-- Verification notice:
select
  'Timetable updated successfully' as status,
  count(*) as total_balamurugan_assigned_periods
from public.teacher_assignments
where teacher_id = 'tch_balamurugan';

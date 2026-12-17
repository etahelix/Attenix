-- ============================================================================
-- A T T E N I X · SRI RAMAKRISHNA ENGINEERING COLLEGE (SREC)
-- NEW MIGRATION: REMOVE LEGACY DEMO STUDENT NAMES
-- Removes legacy placeholder rows (Aarav Kumar, Ananya Ramesh, Bharath Sundar,
-- Deepika Sri, Eshwar Prasad) and any student rows with blank register numbers.
-- Run inside Supabase Dashboard -> SQL Editor. Safe & idempotent.
-- ============================================================================

begin;

create temporary table _demo_student_ids on commit drop as
select id
from public.students
where lower(trim(coalesce(name, ''))) in (
  'aarav kumar',
  'ananya ramesh',
  'bharath sundar',
  'deepika sri',
  'eshwar prasad'
)
or coalesce(trim(register_number), '') = '';

update public.users
set student_id = null,
    register_number = null,
    updated_at = now()
where student_id in (select id from _demo_student_ids);

delete from public.attendance_records
where student_id in (select id from _demo_student_ids);

delete from public.attendance_corrections
where student_id in (select id from _demo_student_ids);

delete from public.leave_requests
where student_id in (select id from _demo_student_ids);

delete from public.on_duty_requests
where student_id in (select id from _demo_student_ids);

delete from public.students
where id in (select id from _demo_student_ids);

commit;

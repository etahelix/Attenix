-- ============================================================================
-- A T T E N I X · SRI RAMAKRISHNA ENGINEERING COLLEGE (SREC)
-- NEW MIGRATION: ELECTRONICS PRODUCT DESIGN (25EE2339) ELECTIVE ROSTER (36 STUDENTS)
-- Combined Batch across II/IV EEE A (19 students) & II/IV EEE B (17 students)
--
-- Run this standalone script inside Supabase Dashboard -> SQL Editor.
-- Safe and idempotent to run multiple times.
-- ============================================================================

begin;

create table if not exists public.subject_enrollments (
  id text primary key,
  subject_id text not null references public.subjects(id) on delete cascade,
  subject_code text not null default '',
  subject_name text not null default '',
  student_id text not null references public.students(id) on delete cascade,
  register_number text not null,
  student_name text not null,
  section_id text not null default '',
  batch_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (subject_id, student_id)  
);

alter table public.subject_enrollments enable row level security;

drop policy if exists subject_enrollments_select on public.subject_enrollments;
create policy subject_enrollments_select on public.subject_enrollments
  for select using (public.is_signed_in());

drop policy if exists subject_enrollments_admin_write on public.subject_enrollments;
create policy subject_enrollments_admin_write on public.subject_enrollments
  for all using (public.is_admin()) with check (public.is_admin());

with epd_roster as (
  select * from (values
    (1,  '71812503001', 'ADHEESH V', 'sec_eee_2a'),
    (2,  '71812503007', 'ARUNKUMAR M', 'sec_eee_2a'),
    (3,  '71812503010', 'ASWIN RAAGHAV R', 'sec_eee_2a'),
    (4,  '71812503011', 'BARATH M', 'sec_eee_2a'),
    (5,  '71812503019', 'GOWRI PRIYA VADANA A', 'sec_eee_2a'),
    (6,  '71812503021', 'HARISARRRAN M', 'sec_eee_2a'),
    (7,  '71812503025', 'JANANI A P', 'sec_eee_2a'),
    (8,  '71812503028', 'KARTHIK P', 'sec_eee_2a'),
    (9,  '71812503029', 'KAVINVENKAT J', 'sec_eee_2a'),
    (10, '71812503030', 'KAVIPRIYA K', 'sec_eee_2a'),
    (11, '71812503031', 'KISHORE KUMAR J', 'sec_eee_2a'),
    (12, '71812503033', 'LOKESH KUMAR K', 'sec_eee_2a'),
    (13, '71812503034', 'MANIBHARATHI M', 'sec_eee_2a'),
    (14, '71812503035', 'MANOJ M', 'sec_eee_2a'),
    (15, '71812503040', 'MOHAMMED AATHIF F', 'sec_eee_2a'),
    (16, '71812503043', 'NAGASANMUGAM K', 'sec_eee_2a'),
    (17, '71812503044', 'NAKULAN D', 'sec_eee_2a'),
    (18, '71812503046', 'NAREN KRISHNA S', 'sec_eee_2a'),
    (19, '71812503048', 'NEHA KARTHIKAYANI R S', 'sec_eee_2a'),
    (20, '71812503101', 'NIDARSHANA R G', 'sec_eee_2b'),
    (21, '71812503102', 'NIKHIL BALAJI R', 'sec_eee_2b'),
    (22, '71812503103', 'NIRMAL N', 'sec_eee_2b'),
    (23, '71812503104', 'NITHIN ANNAMALAI R', 'sec_eee_2b'),
    (24, '71812503105', 'NITHIS SELVA S', 'sec_eee_2b'),
    (25, '71812503106', 'PAVITHRA K', 'sec_eee_2b'),
    (26, '71812503110', 'PRITHIKA D R', 'sec_eee_2b'),
    (27, '71812503115', 'ROSAN ANAND', 'sec_eee_2b'),
    (28, '71812503119', 'SANDHEYA G H', 'sec_eee_2b'),
    (29, '71812503122', 'SANJITH S', 'sec_eee_2b'),
    (30, '71812503123', 'SANTHOSH R', 'sec_eee_2b'),
    (31, '71812503124', 'SASHMITHASREE S', 'sec_eee_2b'),
    (32, '71812503131', 'SUBASRI M', 'sec_eee_2b'),
    (33, '71812503132', 'SURYA NARAYANAN K S', 'sec_eee_2b'),
    (34, '71812503134', 'TANISHA N', 'sec_eee_2b'),
    (35, '71812503138', 'VAIBHAVI M', 'sec_eee_2b'),
    (36, '71812503142', 'VIJAYARAHAVH M R', 'sec_eee_2b')
  ) as r(batch_order, reg_no, student_name, section_id)
),
matched as (
  select
    r.batch_order,
    r.reg_no,
    r.student_name,
    coalesce(st.id, 'stu_' || right(r.reg_no, 7)) as student_id,
    coalesce(st.section_id, r.section_id) as section_id,
    sub.id as subject_id,
    sub.code as subject_code,
    sub.name as subject_name
  from epd_roster r
  join public.subjects sub
    on sub.id in ('sub_25EE2339', 'sub_25EE2328_2339')
  join public.students st
    on right(regexp_replace(st.register_number, '[^0-9]', '', 'g'), 7) = right(r.reg_no, 7)
)
insert into public.subject_enrollments (
  id, subject_id, subject_code, subject_name, student_id, register_number,
  student_name, section_id, batch_order, is_active, created_at, updated_at
)
select
  'enr_' || m.subject_id || '_' || m.student_id,
  m.subject_id,
  m.subject_code,
  m.subject_name,
  m.student_id,
  m.reg_no,
  m.student_name,
  m.section_id,
  m.batch_order,
  true,
  now(),
  now()
from matched m
on conflict (subject_id, student_id) do update set
  register_number = excluded.register_number,
  student_name = excluded.student_name,
  section_id = excluded.section_id,
  batch_order = excluded.batch_order,
  is_active = true,
  updated_at = now();

commit;

import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const schemaPath = path.resolve(process.cwd(), 'supabase/schema.sql');

describe('SmartAttend Supabase PostgreSQL Schema & RLS Contract', () => {
  const sql = fs.readFileSync(schemaPath, 'utf-8');

  it('1. Enables Row Level Security across all 31 core tables', () => {
    const expectedTables = [
      'admins',
      'users',
      'roles',
      'institution_settings',
      'departments',
      'academic_years',
      'semesters',
      'classes',
      'sections',
      'subjects',
      'students',
      'teachers',
      'teacher_directory',
      'teacher_assignments',
      'periods',
      'timetables',
      'timetable_overrides',
      'substitute_assignments',
      'holidays',
      'attendance_sessions',
      'attendance_records',
      'attendance_drafts',
      'attendance_corrections',
      'leave_requests',
      'on_duty_requests',
      'notifications',
      'announcements',
      'report_exports',
      'import_history',
      'audit_logs',
      'backups',
    ];
    expect(sql).toContain('enable row level security;');
    expectedTables.forEach((tbl) => {
      expect(sql).toContain(`'${tbl}'`);
    });
  });

  it('2. Defines SECURITY DEFINER helper functions to avoid RLS recursion', () => {
    [
      'public.is_signed_in()',
      'public.is_admin()',
      'public.is_teacher()',
      'public.is_student()',
      'public.my_teacher_id()',
      'public.my_student_id()',
      'public.my_section_id()',
      'public.my_user_role()',
      'public.is_assigned_section(sec_id text)',
    ].forEach((fn) => {
      expect(sql).toContain(fn);
    });
    expect(sql).toContain('security definer');
  });

  it('3. Blocks self-role escalation on public.users insert and update policies', () => {
    expect(sql).toContain("role = 'student' and teacher_id is null");
    expect(sql).toContain('role = public.my_user_role()');
  });

  it('4. Isolates students and attendance_records to admin, assigned section teacher, or self', () => {
    expect(sql).toContain('create policy students_select on public.students');
    expect(sql).toContain('public.is_assigned_section(section_id)');
    expect(sql).toContain('id = public.my_student_id()');

    expect(sql).toContain('create policy rec_select on public.attendance_records');
    expect(sql).toContain('student_id = public.my_student_id()');
  });

  it('5. Prevents students from creating, updating, or deleting attendance_records', () => {
    const recBlock = sql.split('create policy rec_insert_update')[1].split('create policy drafts_all')[0];
    expect(recBlock).not.toContain('public.is_student()');
    expect(recBlock).toContain('create policy rec_delete on public.attendance_records for delete using (public.is_admin())');
  });

  it('6. Separates teacher PII from non-PII teacher_directory', () => {
    expect(sql).toContain('create policy teachers_select on public.teachers');
    expect(sql).toContain('public.is_teacher() and id = public.my_teacher_id()');
    expect(sql).toContain("'teacher_directory'");
  });

  it('7. Forces student leave, on-duty, and correction submissions to status = pending', () => {
    expect(sql).toContain("public.is_student() and student_uid = auth.uid()::text and status = 'pending'");
  });

  it('8. Makes audit_logs append-only (no update or delete policy)', () => {
    const auditBlock = sql.split('create policy audit_select')[1].split('create policy bak_all')[0];
    expect(auditBlock).toContain('for select');
    expect(auditBlock).toContain('for insert');
    expect(auditBlock).not.toContain('for update');
    expect(auditBlock).not.toContain('for delete');
  });

  it('9. Supports Sus (Suspended) attendance status and session suspended_count', () => {
    expect(sql).toContain("'Sus'");
    expect(sql).toContain('suspended_count integer');
  });
});

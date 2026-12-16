import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const rulesPath = path.resolve(process.cwd(), 'firestore.rules');

describe('SmartAttend Security Rules Static Contract (Dirty Dozen Guards)', () => {
  const rulesText = fs.existsSync(rulesPath)
    ? fs.readFileSync(rulesPath, 'utf-8')
    : fs.readFileSync(path.resolve(process.cwd(), 'DRAFT_firestore.rules'), 'utf-8');

  it('1. Enforces global default-deny catch-all rule', () => {
    expect(rulesText).toContain('match /{document=**}');
    expect(rulesText).toContain('allow read, write: if false;');
  });

  it('2. Requires email_verified == true in isSignedIn()', () => {
    expect(rulesText).toContain('request.auth.token.email_verified == true');
  });

  it('3. Blocks self-role escalation on /users/{uid}', () => {
    expect(rulesText).toContain("incoming().role == existing().role");
    expect(rulesText).toContain("incoming().role == 'student'");
  });

  it('4. Uses hasOnly() on schemas and affectedKeys() to block shadow fields', () => {
    expect(rulesText).toContain('keys().hasOnly(');
    expect(rulesText).toContain('affectedKeys().hasOnly(');
  });

  it('5. Isolates student PII to admin, assigned section teacher, or self', () => {
    expect(rulesText).toContain('match /students/{studentId}');
    expect(rulesText).toContain('isAssignedSection(resource.data.sectionId)');
  });

  it('6. Isolates student attendance_records list queries to studentId == myStudentId()', () => {
    expect(rulesText).toContain('resource.data.studentId == myStudentId()');
  });

  it('7. Prevents students from creating, updating, or deleting attendance_records', () => {
    const attendanceSection = rulesText.split('match /attendance_records/{recordId}')[1].split('match /attendance_drafts')[0];
    const writeBlocks = attendanceSection.split('allow create:')[1];
    expect(writeBlocks).not.toContain('isStudent()');
    expect(attendanceSection).toContain('allow delete: if isAdmin()');
  });

  it('8. Restricts teacher attendance writes to assigned teacher or substitute and assigned section', () => {
    expect(rulesText).toContain('substituteTeacherId == myTeacherId()');
    expect(rulesText).toContain('isAssignedSection(incoming().sectionId)');
  });

  it('9. Separates teacher PII from non-PII teacher_directory', () => {
    expect(rulesText).toContain('match /teachers/{teacherId}');
    expect(rulesText).toContain('match /teacher_directory/{teacherId}');
  });

  it('10. Forces student leave/OD/correction creation to status == pending', () => {
    expect(rulesText).toContain("incoming().status == 'pending'");
  });

  it('11. Enforces isValidId() path hardening and string size bounds', () => {
    expect(rulesText).toContain('function isValidId(id)');
    expect(rulesText).toContain("id.matches('^[a-zA-Z0-9_\\\\-]+$')");
  });

  it('12. Makes audit_logs append-only (no update or delete)', () => {
    const auditSection = rulesText.split('match /audit_logs/{logId}')[1];
    expect(auditSection).toContain('allow update, delete: if false;');
  });
});

# SmartAttend Security Specification (Phase 0: Payload-First Security TDD)

## 1. Data Invariants
1. **Default Deny & Verified Identity**: Every collection is denied by default. Reads and writes require `request.auth != null` and `request.auth.token.email_verified == true`.
2. **No Self-Assigned Privileges**: A user creating or updating their own `/users/{uid}` document cannot set `role`, `teacherId`, `studentId`, `assignedSectionIds`, or `isActive` to elevated values unless they are an authenticated Admin (`isAdmin()`).
3. **PII Isolation**:
   - `/students/{studentId}` contains student email/register number; students may only read their own record, and teachers may only read students in sections listed in their admin-assigned `assignedSectionIds`.
   - `/teachers/{teacherId}` contains teacher email; only admins and the owning teacher can read it. Students read non-PII `/teacher_directory/{teacherId}` instead.
4. **Teacher Period Isolation**: Teachers may create/update `/attendance_sessions/{sessionId}` and `/attendance_records/{recordId}` ONLY when `teacherId` matches their bound `teacherId` (or they are an assigned substitute on that session) AND the session's `sectionId` is in their `assignedSectionIds`.
5. **Student Read-Only Attendance**: Students can never create, update, or delete `/attendance_records/{recordId}` or `/attendance_sessions/{sessionId}`, and can only `get`/`list` their own attendance records (`resource.data.studentId == myStudentId()`).
6. **Workflow Integrity**: Students can only create `/leave_requests`, `/on_duty_requests`, and `/attendance_corrections` with `status == 'pending'` and their own `studentUid == request.auth.uid`, and can only cancel their own leave/OD requests. Approvals/rejections are restricted to Admins or authorized Teachers.
7. **Audit Log Immutability**: `/audit_logs` are append-only (`allow update, delete: if false`) and can only be read by Admins.
8. **Strict Key & Size Enforcement**: All document IDs match `^[a-zA-Z0-9_\-]+$` (<= 128 chars), all strings enforce bounded `.size()`, and `hasOnly` prevents shadow fields.

## 2. The "Dirty Dozen" Attack Payloads
1. **Unauthenticated Read**: Anonymous client attempts `getDocs(collection(db, 'students'))` -> `PERMISSION_DENIED`.
2. **Unverified Email Spoof**: User with `email: 'suryanarayananks2007@gmail.com'` and `email_verified: false` attempts admin write -> `PERMISSION_DENIED`.
3. **Self-Role Escalation**: Student attempts `setDoc(doc(db, 'users', uid), { ..., role: 'admin' })` -> `PERMISSION_DENIED`.
4. **Shadow Field Injection**: Authenticated user appends `{ isAdmin: true, shadowFlag: 'x' }` to a `users` or `leave_requests` write -> `PERMISSION_DENIED`.
5. **Cross-Student PII Read**: Student A attempts `getDoc(doc(db, 'students', 'student_b'))` -> `PERMISSION_DENIED`.
6. **Cross-Student Attendance Read**: Student A attempts `list` on `attendance_records` with `where('studentId', '==', 'student_b')` -> `PERMISSION_DENIED`.
7. **Student Direct Attendance Edit**: Student attempts `setDoc` or `updateDoc` on `attendance_records/rec_1` to change `'A'` to `'P'` -> `PERMISSION_DENIED`.
8. **Unassigned Teacher Attendance Tampering**: Teacher A attempts to submit `attendance_records` for Teacher B's `teacherId` or unassigned `sectionId` -> `PERMISSION_DENIED`.
9. **Teacher PII Scraping**: Student attempts `getDoc(doc(db, 'teachers', 'teacher_1'))` -> `PERMISSION_DENIED`.
10. **Student Self-Approval of Leave**: Student creates `leave_requests/lv_1` with `status: 'approved'` instead of `'pending'` -> `PERMISSION_DENIED`.
11. **Oversized Payload / ID Poisoning**: Client writes document with 200KB string or invalid ID containing `../` -> `PERMISSION_DENIED`.
12. **Audit Log Tampering**: Non-admin (or even admin) attempts `deleteDoc(doc(db, 'audit_logs', 'log_1'))` -> `PERMISSION_DENIED`.

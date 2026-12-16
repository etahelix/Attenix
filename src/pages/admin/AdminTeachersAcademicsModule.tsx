import React, { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Edit3, Plus, Search, Trash2 } from 'lucide-react';
import { useData } from '../../contexts/DataContext';
import { useToast } from '../../contexts/ToastContext';
import { ConfirmDialog, EmptyState, PageHeader } from '../../components/UI';
import type { Teacher } from '../../types/domain';

export const AdminTeacherListPage: React.FC = () => {
  const { teachers, departments, subjects, removeDoc, saveTeacher } = useData();
  const { showToast } = useToast();
  const [search, setSearch] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<Teacher | null>(null);

  const deptMap = useMemo(() => new Map(departments.map((d) => [d.id, d])), [departments]);
  const subMap = useMemo(() => new Map(subjects.map((s) => [s.id, s])), [subjects]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return teachers.filter(
      (t) =>
        !q ||
        t.name.toLowerCase().includes(q) ||
        t.employeeId.toLowerCase().includes(q) ||
        t.email.toLowerCase().includes(q)
    );
  }, [teachers, search]);

  const toggleActive = async (t: Teacher) => {
    await saveTeacher({ ...t, isActive: !t.isActive });
    showToast(t.isActive ? 'Teacher deactivated' : 'Teacher activated', 'info', t.name);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Teacher Management"
        subtitle={`${teachers.length} faculty accounts configured`}
        actions={
          <>
            <Link
              to="/admin/assignments"
              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-medium"
            >
              Subject Assignments
            </Link>
            <Link
              to="/admin/teachers/add"
              className="inline-flex items-center gap-2 rounded-lg bg-[#0F294A] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#173B69]"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Teacher
            </Link>
          </>
        }
      />

      <div className="relative max-w-md">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search employee ID, name, email..."
          className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 pl-9 pr-3 py-2 text-sm"
        />
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No faculty members found"
          description="Create individual subject teacher accounts and assign their classes and periods."
          action={
            <Link to="/admin/teachers/add" className="rounded-lg bg-[#0F294A] px-4 py-2 text-xs font-medium text-white">
              Add Teacher
            </Link>
          }
        />
      ) : (
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 text-left text-slate-500">
                <th className="py-3 px-4">Employee ID</th>
                <th className="py-3 px-4">Name</th>
                <th className="py-3 px-4">Department</th>
                <th className="py-3 px-4">Assigned Subjects</th>
                <th className="py-3 px-4">Email</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filtered.map((t) => (
                <tr key={t.id}>
                  <td className="py-3 px-4 font-mono font-medium">{t.employeeId}</td>
                  <td className="py-3 px-4 font-medium">
                    <Link to={`/admin/teachers/${t.id}`} className="text-[#0F294A] dark:text-blue-400 hover:underline">
                      {t.name}
                    </Link>
                  </td>
                  <td className="py-3 px-4">{deptMap.get(t.departmentId)?.code || t.departmentId}</td>
                  <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                    {(t.assignedSubjectIds || []).map((sid) => subMap.get(sid)?.code || sid).join(', ') || '—'}
                  </td>
                  <td className="py-3 px-4 text-slate-500">{t.email}</td>
                  <td className="py-3 px-4">
                    <button
                      type="button"
                      onClick={() => toggleActive(t)}
                      className={`text-xs font-medium underline ${t.isActive ? 'text-emerald-700' : 'text-slate-400'}`}
                    >
                      {t.isActive ? 'Active' : 'Inactive'}
                    </button>
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap space-x-3">
                    <Link
                      to={`/admin/attendance/teacher/${t.id}`}
                      className="inline-flex items-center gap-1 font-medium text-[#0F294A] dark:text-blue-400 hover:underline"
                    >
                      Attendance Table
                    </Link>
                    <Link to={`/admin/teachers/${t.id}/edit`} className="inline-flex items-center gap-1 hover:underline">
                      <Edit3 className="w-3.5 h-3.5" />
                      Edit
                    </Link>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(t)}
                      className="inline-flex items-center gap-1 text-red-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete Teacher Account"
        description={`Remove ${deleteTarget?.name} (${deleteTarget?.employeeId})?`}
        confirmLabel="Delete"
        destructive
        onConfirm={async () => {
          if (deleteTarget) {
            await removeDoc('teachers', deleteTarget.id);
            await removeDoc('teacher_directory', deleteTarget.id);
            showToast('Teacher removed', 'success');
            setDeleteTarget(null);
          }
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};

export const AdminTeacherFormPage: React.FC<{ mode: 'add' | 'edit' }> = ({ mode }) => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { teachers, departments, sections, subjects, saveTeacher } = useData();
  const { showToast } = useToast();

  const existing = useMemo(() => teachers.find((t) => t.id === id), [teachers, id]);
  const [employeeId, setEmployeeId] = useState(existing?.employeeId || '');
  const [name, setName] = useState(existing?.name || '');
  const [email, setEmail] = useState(existing?.email || '');
  const [departmentId, setDepartmentId] = useState(existing?.departmentId || departments[0]?.id || '');
  const [designation, setDesignation] = useState(existing?.designation || 'Assistant Professor');
  const [assignedSectionIds, setAssignedSectionIds] = useState<string[]>(existing?.assignedSectionIds || []);
  const [assignedSubjectIds, setAssignedSubjectIds] = useState<string[]>(existing?.assignedSubjectIds || []);
  const [isActive, setIsActive] = useState(existing?.isActive ?? true);

  const toggleArr = (arr: string[], val: string, setter: (v: string[]) => void) => {
    setter(arr.includes(val) ? arr.filter((x) => x !== val) : [...arr, val]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!employeeId.trim() || !name.trim() || !email.trim() || !departmentId) {
      showToast('Missing required fields', 'error');
      return;
    }
    const cleanId =
      mode === 'edit' && existing
        ? existing.id
        : `tch_${employeeId.trim().replace(/[^a-zA-Z0-9_-]/g, '_')}`;
    await saveTeacher({
      id: cleanId,
      employeeId: employeeId.trim(),
      name: name.trim(),
      email: email.trim(),
      departmentId,
      designation: designation.trim(),
      assignedSectionIds,
      assignedSubjectIds,
      isActive,
    });
    showToast(mode === 'add' ? 'Teacher account created' : 'Teacher updated', 'success');
    navigate('/admin/teachers');
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <PageHeader
        title={mode === 'add' ? 'Add Subject Teacher' : `Edit Teacher: ${existing?.name || id}`}
        subtitle="Faculty accounts authenticate independently to mark their assigned periods"
      />
      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4"
      >
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium mb-1">Employee ID *</label>
            <input
              type="text"
              required
              disabled={mode === 'edit'}
              value={employeeId}
              onChange={(e) => setEmployeeId(e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm bg-white dark:bg-slate-800"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Faculty Name *</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm bg-white dark:bg-slate-800"
            />
          </div>
        </div>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium mb-1">Registered Email *</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm bg-white dark:bg-slate-800"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Department *</label>
            <select
              value={departmentId}
              onChange={(e) => setDepartmentId(e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm bg-white dark:bg-slate-800"
            >
              <option value="">Select</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>{d.code} — {d.name}</option>
              ))}
            </select>
          </div>
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Designation</label>
          <input
            type="text"
            value={designation}
            onChange={(e) => setDesignation(e.target.value)}
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm bg-white dark:bg-slate-800"
          />
        </div>
        <div>
          <p className="text-xs font-medium mb-1.5">Authorized Sections</p>
          <div className="flex flex-wrap gap-2">
            {sections.map((s) => (
              <label key={s.id} className="inline-flex items-center gap-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded px-2.5 py-1">
                <input
                  type="checkbox"
                  checked={assignedSectionIds.includes(s.id)}
                  onChange={() => toggleArr(assignedSectionIds, s.id, setAssignedSectionIds)}
                />
                {s.name}
              </label>
            ))}
          </div>
        </div>
        <div>
          <p className="text-xs font-medium mb-1.5">Assigned Subjects</p>
          <div className="flex flex-wrap gap-2">
            {subjects.map((sub) => (
              <label key={sub.id} className="inline-flex items-center gap-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded px-2.5 py-1">
                <input
                  type="checkbox"
                  checked={assignedSubjectIds.includes(sub.id)}
                  onChange={() => toggleArr(assignedSubjectIds, sub.id, setAssignedSubjectIds)}
                />
                {sub.code} — {sub.name}
              </label>
            ))}
          </div>
        </div>
        <label className="inline-flex items-center gap-2 text-xs font-medium">
          <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
          Account Active
        </label>
        <div className="flex justify-end gap-3 pt-2">
          <Link to="/admin/teachers" className="rounded-lg border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm">
            Cancel
          </Link>
          <button type="submit" className="rounded-lg bg-[#0F294A] px-5 py-2 text-sm font-medium text-white">
            Save Teacher
          </button>
        </div>
      </form>
    </div>
  );
};

export const AdminTeacherProfilePage: React.FC = () => {
  const { id } = useParams();
  const { teachers, assignments, departments, subjects, sections } = useData();
  const teacher = teachers.find((t) => t.id === id);

  if (!teacher) {
    return (
      <EmptyState
        title="Teacher not found"
        description="The requested faculty record does not exist."
        action={<Link to="/admin/teachers" className="text-sm text-[#0F294A] underline">Back to Teachers</Link>}
      />
    );
  }

  const myAssigns = assignments.filter((a) => a.teacherId === teacher.id);

  return (
    <div className="space-y-6">
      <PageHeader
        title={teacher.name}
        subtitle={`Employee ID: ${teacher.employeeId} · ${departments.find((d) => d.id === teacher.departmentId)?.name || ''} · ${teacher.designation || 'Faculty'}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Link
              to={`/admin/attendance/teacher/${teacher.id}`}
              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              Open Attendance Table
            </Link>
            <Link to={`/admin/teachers/${teacher.id}/edit`} className="rounded-lg bg-[#0F294A] px-4 py-2 text-xs font-medium text-white">
              Edit Faculty
            </Link>
          </div>
        }
      />

      <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
        <h2 className="text-sm font-semibold mb-3">Period &amp; Subject Assignments ({myAssigns.length})</h2>
        <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
          {myAssigns.length === 0 ? (
            <p className="py-4 text-slate-500">No timetable period assignments yet.</p>
          ) : (
            myAssigns.map((a) => (
              <div key={a.id} className="py-2.5 flex items-center justify-between">
                <span>
                  Day {a.dayOfWeek} · Period {a.periodNumber} ({a.startTime}–{a.endTime})
                </span>
                <span className="font-medium">
                  {subjects.find((s) => s.id === a.subjectId)?.name || a.subjectName} ·{' '}
                  {sections.find((s) => s.id === a.sectionId)?.name || a.sectionId}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export const AdminTeacherAssignmentsPage: React.FC = () => {
  const {
    teachers,
    subjects,
    classes,
    sections,
    semesters,
    periods,
    assignments,
    upsertDoc,
    removeDoc,
    saveTeacher,
  } = useData();
  const { showToast } = useToast();

  const [teacherId, setTeacherId] = useState(teachers[0]?.id || '');
  const [subjectId, setSubjectId] = useState(subjects[0]?.id || '');
  const [classId, setClassId] = useState(classes[0]?.id || '');
  const [sectionId, setSectionId] = useState(sections[0]?.id || '');
  const [semesterId, setSemesterId] = useState(semesters[0]?.id || '');
  const [dayOfWeek, setDayOfWeek] = useState(1);
  const [periodNumber, setPeriodNumber] = useState(1);

  const handleAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    const tch = teachers.find((t) => t.id === teacherId);
    const sub = subjects.find((s) => s.id === subjectId);
    const per = periods.find((p) => p.periodNumber === periodNumber);
    if (!tch || !sub || !classId || !sectionId) {
      showToast('Select teacher, subject, class, and section', 'error');
      return;
    }

    const conflict = assignments.find(
      (a) =>
        a.isActive &&
        a.dayOfWeek === dayOfWeek &&
        a.periodNumber === periodNumber &&
        (a.teacherId === teacherId || a.sectionId === sectionId)
    );
    if (conflict) {
      showToast(
        'Assignment conflict detected',
        'error',
        `Day ${dayOfWeek} Period ${periodNumber} already assigned (${conflict.teacherName} / ${conflict.subjectName}).`
      );
      return;
    }

    const id = `asg_${sectionId}_d${dayOfWeek}_p${periodNumber}`.replace(/[^a-zA-Z0-9_-]/g, '_');
    await upsertDoc('teacher_assignments', {
      id,
      teacherId: tch.id,
      teacherName: tch.name,
      subjectId: sub.id,
      subjectCode: sub.code,
      subjectName: sub.name,
      departmentId: sub.departmentId,
      classId,
      sectionId,
      semesterId,
      dayOfWeek,
      periodNumber,
      startTime: per?.startTime || '08:45',
      endTime: per?.endTime || '09:35',
      isActive: true,
    });

    // Also update timetable slot and teacher's authorized sections
    await upsertDoc('timetables', {
      id: `tt_${sectionId}_d${dayOfWeek}_p${periodNumber}`.replace(/[^a-zA-Z0-9_-]/g, '_'),
      sectionId,
      classId,
      departmentId: sub.departmentId,
      dayOfWeek,
      periodNumber,
      subjectId: sub.id,
      subjectCode: sub.code,
      subjectName: sub.name,
      teacherId: tch.id,
      teacherName: tch.name,
      slotType: sub.type === 'lab' ? 'lab' : 'regular',
      startTime: per?.startTime || '08:45',
      endTime: per?.endTime || '09:35',
      isActive: true,
    });

    const nextSections = Array.from(new Set([...(tch.assignedSectionIds || []), sectionId]));
    const nextSubjects = Array.from(new Set([...(tch.assignedSubjectIds || []), sub.id]));
    await saveTeacher({
      ...tch,
      assignedSectionIds: nextSections,
      assignedSubjectIds: nextSubjects,
    });

    showToast('Subject & period assigned to faculty', 'success');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Teacher Subject Assignments"
        subtitle="Assign faculty members to subjects, classes, sections, days, and periods"
      />

      <form
        onSubmit={handleAssign}
        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 grid sm:grid-cols-3 lg:grid-cols-6 gap-3 items-end"
      >
        <div>
          <label className="block text-xs font-medium mb-1">Teacher</label>
          <select value={teacherId} onChange={(e) => setTeacherId(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-2 text-xs bg-white dark:bg-slate-800">
            <option value="">Select</option>
            {teachers.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Subject</label>
          <select value={subjectId} onChange={(e) => setSubjectId(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-2 text-xs bg-white dark:bg-slate-800">
            <option value="">Select</option>
            {subjects.map((s) => <option key={s.id} value={s.id}>{s.code} — {s.name}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Class</label>
          <select value={classId} onChange={(e) => setClassId(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-2 text-xs bg-white dark:bg-slate-800">
            <option value="">Select</option>
            {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Section</label>
          <select value={sectionId} onChange={(e) => setSectionId(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-2 text-xs bg-white dark:bg-slate-800">
            <option value="">Select</option>
            {sections.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-xs font-medium mb-1">Day</label>
            <select value={dayOfWeek} onChange={(e) => setDayOfWeek(Number(e.target.value))} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 px-2 py-2 text-xs bg-white dark:bg-slate-800">
              {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d, i) => (
                <option key={d} value={i + 1}>{d}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Period</label>
            <select value={periodNumber} onChange={(e) => setPeriodNumber(Number(e.target.value))} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 px-2 py-2 text-xs bg-white dark:bg-slate-800">
              {[1, 2, 3, 4, 5, 6, 7, 8].map((p) => (
                <option key={p} value={p}>P{p}</option>
              ))}
            </select>
          </div>
        </div>
        <button type="submit" className="rounded-lg bg-[#0F294A] px-4 py-2 text-xs font-medium text-white hover:bg-[#173B69]">
          Assign Period
        </button>
      </form>

      <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 text-left text-slate-500">
              <th className="py-3 px-4">Day / Period</th>
              <th className="py-3 px-4">Faculty</th>
              <th className="py-3 px-4">Subject</th>
              <th className="py-3 px-4">Section</th>
              <th className="py-3 px-4 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {assignments.map((a) => (
              <tr key={a.id}>
                <td className="py-2.5 px-4 font-mono">D{a.dayOfWeek} · P{a.periodNumber}</td>
                <td className="py-2.5 px-4 font-medium">{a.teacherName}</td>
                <td className="py-2.5 px-4">{a.subjectCode} — {a.subjectName}</td>
                <td className="py-2.5 px-4">{sections.find((s) => s.id === a.sectionId)?.name || a.sectionId}</td>
                <td className="py-2.5 px-4 text-right">
                  <button
                    type="button"
                    onClick={() => removeDoc('teacher_assignments', a.id)}
                    className="text-red-600 hover:underline"
                  >
                    Remove
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const AdminAcademicsCrudPage: React.FC<{
  entity: 'departments' | 'classes' | 'sections' | 'subjects' | 'academic_years' | 'semesters';
}> = ({ entity }) => {
  const {
    departments,
    classes,
    sections,
    subjects,
    academicYears,
    semesters,
    upsertDoc,
    removeDoc,
  } = useData();
  const { showToast } = useToast();

  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [extra, setExtra] = useState('');
  const [deptId, setDeptId] = useState(departments[0]?.id || '');
  const [classId, setClassId] = useState(classes[0]?.id || '');
  const [yearId, setYearId] = useState(academicYears[0]?.id || '');
  const [numVal, setNumVal] = useState(1);

  const titles: Record<typeof entity, string> = {
    departments: 'Department Management',
    classes: 'Class Management',
    sections: 'Section Management',
    subjects: 'Subject Management',
    academic_years: 'Academic Year Management',
    semesters: 'Semester Management',
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const id = `${entity.slice(0, 3)}_${Date.now().toString(36)}`;
    if (entity === 'departments') {
      await upsertDoc('departments', { id, code: code.trim(), name: name.trim(), headName: extra.trim(), isActive: true });
    } else if (entity === 'classes') {
      await upsertDoc('classes', { id, code: code.trim(), name: name.trim(), departmentId: deptId, yearNumber: Number(numVal), isActive: true });
    } else if (entity === 'sections') {
      await upsertDoc('sections', { id, name: name.trim(), classId, departmentId: deptId, capacity: Number(numVal) || 60, isActive: true });
    } else if (entity === 'subjects') {
      await upsertDoc('subjects', { id, code: code.trim(), name: name.trim(), departmentId: deptId, classId, type: (extra as 'theory' | 'lab' | 'elective') || 'theory', isActive: true });
    } else if (entity === 'academic_years') {
      await upsertDoc('academic_years', { id, name: name.trim(), startDate: code.trim() || '2026-07-01', endDate: extra.trim() || '2027-05-31', isCurrent: true });
    } else if (entity === 'semesters') {
      await upsertDoc('semesters', { id, academicYearId: yearId, name: name.trim(), number: Number(numVal), isCurrent: true });
    }
    setCode('');
    setName('');
    setExtra('');
    showToast('Record saved', 'success');
  };

  const rows =
    entity === 'departments'
      ? departments
      : entity === 'classes'
        ? classes
        : entity === 'sections'
          ? sections
          : entity === 'subjects'
            ? subjects
            : entity === 'academic_years'
              ? academicYears
              : semesters;

  return (
    <div className="space-y-6">
      <PageHeader title={titles[entity]} subtitle="Manage institutional academic hierarchy" />

      <form
        onSubmit={handleCreate}
        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-wrap items-end gap-3"
      >
        {(entity === 'departments' || entity === 'classes' || entity === 'subjects' || entity === 'academic_years') && (
          <div>
            <label className="block text-xs font-medium mb-1">
              {entity === 'academic_years' ? 'Start Date' : 'Code'}
            </label>
            <input
              type="text"
              required
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder={entity === 'academic_years' ? '2026-07-01' : 'CSE'}
              className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs bg-white dark:bg-slate-800"
            />
          </div>
        )}
        <div className="flex-1 min-w-[180px]">
          <label className="block text-xs font-medium mb-1">Name *</label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Enter name..."
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs bg-white dark:bg-slate-800"
          />
        </div>
        {(entity === 'classes' || entity === 'sections' || entity === 'subjects') && (
          <div>
            <label className="block text-xs font-medium mb-1">Department</label>
            <select value={deptId} onChange={(e) => setDeptId(e.target.value)} className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs bg-white dark:bg-slate-800">
              <option value="">Select</option>
              {departments.map((d) => <option key={d.id} value={d.id}>{d.code}</option>)}
            </select>
          </div>
        )}
        {(entity === 'sections' || entity === 'subjects') && (
          <div>
            <label className="block text-xs font-medium mb-1">Class</label>
            <select value={classId} onChange={(e) => setClassId(e.target.value)} className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs bg-white dark:bg-slate-800">
              <option value="">Select</option>
              {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
        )}
        {entity === 'semesters' && (
          <div>
            <label className="block text-xs font-medium mb-1">Academic Year</label>
            <select value={yearId} onChange={(e) => setYearId(e.target.value)} className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs bg-white dark:bg-slate-800">
              <option value="">Select</option>
              {academicYears.map((y) => <option key={y.id} value={y.id}>{y.name}</option>)}
            </select>
          </div>
        )}
        {(entity === 'classes' || entity === 'sections' || entity === 'semesters') && (
          <div>
            <label className="block text-xs font-medium mb-1">
              {entity === 'sections' ? 'Capacity' : entity === 'classes' ? 'Year' : 'Sem #'}
            </label>
            <input
              type="number"
              min={1}
              value={numVal}
              onChange={(e) => setNumVal(Number(e.target.value))}
              className="w-24 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs bg-white dark:bg-slate-800"
            />
          </div>
        )}
        {(entity === 'departments' || entity === 'subjects' || entity === 'academic_years') && (
          <div>
            <label className="block text-xs font-medium mb-1">
              {entity === 'departments' ? 'HOD Name' : entity === 'academic_years' ? 'End Date' : 'Type (theory/lab)'}
            </label>
            <input
              type="text"
              value={extra}
              onChange={(e) => setExtra(e.target.value)}
              placeholder={entity === 'subjects' ? 'theory' : ''}
              className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs bg-white dark:bg-slate-800"
            />
          </div>
        )}
        <button type="submit" className="rounded-lg bg-[#0F294A] px-4 py-2 text-xs font-medium text-white">
          Add Record
        </button>
      </form>

      <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 text-left text-slate-500">
              <th className="py-3 px-4">ID</th>
              <th className="py-3 px-4">Name</th>
              <th className="py-3 px-4">Details</th>
              <th className="py-3 px-4 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="py-2.5 px-4 font-mono">{r.id}</td>
                <td className="py-2.5 px-4 font-medium">{(r as { name?: string }).name || r.id}</td>
                <td className="py-2.5 px-4 text-slate-500">
                  {'code' in r ? r.code : 'startDate' in r ? `${r.startDate} – ${r.endDate}` : ''}
                </td>
                <td className="py-2.5 px-4 text-right">
                  <button type="button" onClick={() => removeDoc(entity, r.id)} className="text-red-600 hover:underline">
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

import React, { useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  Download,
  Edit3,
  FileSpreadsheet,
  Plus,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { useData } from '../../contexts/DataContext';
import { useToast } from '../../contexts/ToastContext';
import {
  type CanonicalColumn,
  type ParsedImportData,
  parseImportFile,
  parsePastedText,
  validateImportRows,
} from '../../lib/importParser';
import { computeAttendanceSummary, buildHolidayDateSet } from '../../lib/attendanceMath';
import { ConfirmDialog, EmptyState, PageHeader } from '../../components/UI';
import type { Student } from '../../types/domain';

export const AdminStudentListPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const { students, departments, classes, sections, removeDoc } = useData();
  const { showToast } = useToast();

  const [queryText, setQueryText] = useState(searchParams.get('q') || '');
  const [deptFilter, setDeptFilter] = useState('');
  const [sectionFilter, setSectionFilter] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<Student | null>(null);

  const deptMap = useMemo(() => new Map(departments.map((d) => [d.id, d])), [departments]);
  const classMap = useMemo(() => new Map(classes.map((c) => [c.id, c])), [classes]);
  const secMap = useMemo(() => new Map(sections.map((s) => [s.id, s])), [sections]);

  const filtered = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    return students.filter((s) => {
      if (deptFilter && s.departmentId !== deptFilter) return false;
      if (sectionFilter && s.sectionId !== sectionFilter) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.registerNumber.toLowerCase().includes(q) ||
        (s.email || '').toLowerCase().includes(q)
      );
    });
  }, [students, queryText, deptFilter, sectionFilter]);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    await removeDoc('students', deleteTarget.id);
    showToast('Student removed', 'success', deleteTarget.name);
    setDeleteTarget(null);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Student Management"
        subtitle={`${students.length} enrolled institutional students`}
        actions={
          <>
            <Link
              to="/admin/students/import"
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              Bulk Import
            </Link>
            <Link
              to="/admin/students/add"
              className="inline-flex items-center gap-2 rounded-lg bg-[#0F294A] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#173B69]"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Student
            </Link>
          </>
        }
      />

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="search"
            value={queryText}
            onChange={(e) => setQueryText(e.target.value)}
            placeholder="Search by student name, register number, or email..."
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 pl-9 pr-3 py-2 text-sm"
          />
        </div>
        <select
          value={deptFilter}
          onChange={(e) => setDeptFilter(e.target.value)}
          className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
        >
          <option value="">All Departments</option>
          {departments.map((d) => (
            <option key={d.id} value={d.id}>
              {d.code} — {d.name}
            </option>
          ))}
        </select>
        <select
          value={sectionFilter}
          onChange={(e) => setSectionFilter(e.target.value)}
          className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
        >
          <option value="">All Sections</option>
          {sections.map((s) => (
            <option key={s.id} value={s.id}>
              {classMap.get(s.classId)?.code || ''} · {s.name}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No matching students"
          description="Add a student manually or bulk import your existing student list from Excel, CSV, Word, or PDF."
          action={
            <Link
              to="/admin/students/import"
              className="rounded-lg bg-[#0F294A] px-4 py-2 text-xs font-medium text-white"
            >
              Import Student List
            </Link>
          }
        />
      ) : (
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 text-left text-slate-500">
                <th className="py-3 px-4">Register No.</th>
                <th className="py-3 px-4">Student Name</th>
                <th className="py-3 px-4">Department</th>
                <th className="py-3 px-4">Class / Section</th>
                <th className="py-3 px-4">Email</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filtered.map((stu) => (
                <tr key={stu.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="py-3 px-4 font-mono font-medium">{stu.registerNumber}</td>
                  <td className="py-3 px-4 font-medium">
                    <Link
                      to={`/admin/students/${stu.id}`}
                      className="text-[#0F294A] dark:text-blue-400 hover:underline"
                    >
                      {stu.name}
                    </Link>
                  </td>
                  <td className="py-3 px-4">{deptMap.get(stu.departmentId)?.code || stu.departmentId}</td>
                  <td className="py-3 px-4">
                    {classMap.get(stu.classId)?.code || stu.classId} · {secMap.get(stu.sectionId)?.name || stu.sectionId}
                  </td>
                  <td className="py-3 px-4 text-slate-500">{stu.email || '—'}</td>
                  <td className="py-3 px-4">
                    <span className={stu.isActive ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-400'}>
                      {stu.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap space-x-2">
                    <Link
                      to={`/admin/students/${stu.id}/edit`}
                      className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-300 hover:text-[#0F294A]"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      Edit
                    </Link>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(stu)}
                      className="inline-flex items-center gap-1 text-red-600 hover:text-red-700"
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
        title="Remove Student Record"
        description={`Are you sure you want to delete ${deleteTarget?.name} (${deleteTarget?.registerNumber})?`}
        confirmLabel="Remove Student"
        destructive
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};

export const AdminStudentFormPage: React.FC<{ mode: 'add' | 'edit' }> = ({ mode }) => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { students, departments, classes, sections, semesters, saveStudent } = useData();
  const { showToast } = useToast();

  const existing = useMemo(() => students.find((s) => s.id === id), [students, id]);

  const [registerNumber, setRegisterNumber] = useState(existing?.registerNumber || '');
  const [rollNumber, setRollNumber] = useState(existing?.rollNumber || '');
  const [name, setName] = useState(existing?.name || '');
  const [email, setEmail] = useState(existing?.email || '');
  const [departmentId, setDepartmentId] = useState(existing?.departmentId || departments[0]?.id || '');
  const [classId, setClassId] = useState(existing?.classId || classes[0]?.id || '');
  const [sectionId, setSectionId] = useState(existing?.sectionId || sections[0]?.id || '');
  const [yearNumber, setYearNumber] = useState(existing?.yearNumber || 1);
  const [semesterId, setSemesterId] = useState(existing?.semesterId || semesters[0]?.id || '');
  const [isActive, setIsActive] = useState(existing?.isActive ?? true);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!registerNumber.trim() || !name.trim() || !departmentId || !classId || !sectionId) {
      showToast('Missing required fields', 'error', 'Register number, name, department, class, and section are required.');
      return;
    }
    setSaving(true);
    try {
      const cleanId =
        mode === 'edit' && existing
          ? existing.id
          : `stu_${registerNumber.trim().replace(/[^a-zA-Z0-9_-]/g, '_')}`;
      await saveStudent({
        id: cleanId,
        registerNumber: registerNumber.trim(),
        rollNumber: rollNumber.trim(),
        name: name.trim(),
        email: email.trim(),
        departmentId,
        classId,
        sectionId,
        yearNumber: Number(yearNumber),
        semesterId,
        isActive,
      });
      showToast(mode === 'add' ? 'Student created' : 'Student updated', 'success');
      navigate('/admin/students');
    } catch (err) {
      showToast('Failed to save student', 'error', err instanceof Error ? err.message : '');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <PageHeader
        title={mode === 'add' ? 'Add Student' : `Edit Student: ${existing?.name || id}`}
        subtitle="Create or update institutional student enrollment"
      />
      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4"
      >
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium mb-1">Register Number *</label>
            <input
              type="text"
              required
              disabled={mode === 'edit'}
              value={registerNumber}
              onChange={(e) => setRegisterNumber(e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm bg-white dark:bg-slate-800"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Roll Number</label>
            <input
              type="text"
              value={rollNumber}
              onChange={(e) => setRollNumber(e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm bg-white dark:bg-slate-800"
            />
          </div>
        </div>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium mb-1">Full Name *</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm bg-white dark:bg-slate-800"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Institutional Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm bg-white dark:bg-slate-800"
            />
          </div>
        </div>
        <div className="grid sm:grid-cols-3 gap-4">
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
          <div>
            <label className="block text-xs font-medium mb-1">Class *</label>
            <select
              value={classId}
              onChange={(e) => setClassId(e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm bg-white dark:bg-slate-800"
            >
              <option value="">Select</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Section *</label>
            <select
              value={sectionId}
              onChange={(e) => setSectionId(e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm bg-white dark:bg-slate-800"
            >
              <option value="">Select</option>
              {sections.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </div>
        </div>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium mb-1">Study Year</label>
            <input
              type="number"
              min={1}
              max={6}
              value={yearNumber}
              onChange={(e) => setYearNumber(Number(e.target.value))}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm bg-white dark:bg-slate-800"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Semester</label>
            <select
              value={semesterId}
              onChange={(e) => setSemesterId(e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm bg-white dark:bg-slate-800"
            >
              <option value="">Select</option>
              {semesters.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </div>
        </div>
        <label className="inline-flex items-center gap-2 text-xs font-medium">
          <input
            type="checkbox"
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
          />
          Student Account Active
        </label>
        <div className="flex items-center justify-end gap-3 pt-2">
          <Link
            to="/admin/students"
            className="rounded-lg border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-medium"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-[#0F294A] px-5 py-2 text-sm font-medium text-white hover:bg-[#173B69]"
          >
            {saving ? 'Saving...' : 'Save Student'}
          </button>
        </div>
      </form>
    </div>
  );
};

export const AdminStudentProfilePage: React.FC = () => {
  const { id } = useParams();
  const { students, departments, classes, sections, records, sessions, holidays, settings } = useData();
  const student = students.find((s) => s.id === id);

  const summary = useMemo(() => {
    if (!student) return null;
    const stuRecs = records.filter((r) => r.studentId === student.id);
    const sessMap = new Map(sessions.map((s) => [s.id, s]));
    return computeAttendanceSummary(stuRecs, settings, sessMap, buildHolidayDateSet(holidays));
  }, [student, records, sessions, holidays, settings]);

  if (!student) {
    return (
      <EmptyState
        title="Student not found"
        description="The requested student profile does not exist."
        action={<Link to="/admin/students" className="text-sm text-[#0F294A] underline">Back to Students</Link>}
      />
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={student.name}
        subtitle={`Register No: ${student.registerNumber} · ${departments.find((d) => d.id === student.departmentId)?.name || ''} · ${classes.find((c) => c.id === student.classId)?.name || ''} · ${sections.find((s) => s.id === student.sectionId)?.name || ''}`}
        actions={
          <>
            <Link
              to={`/admin/attendance/student/${student.id}`}
              className="rounded-lg border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-medium"
            >
              Full Attendance Log
            </Link>
            <Link
              to={`/admin/students/${student.id}/edit`}
              className="rounded-lg bg-[#0F294A] px-3.5 py-2 text-xs font-medium text-white"
            >
              Edit Profile
            </Link>
          </>
        }
      />

      <div className="grid sm:grid-cols-4 gap-4">
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <p className="text-xs text-slate-500">Overall Attendance</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums">{summary?.percentage ?? 0}%</p>
        </div>
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <p className="text-xs text-slate-500">Conducted Periods</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums">{summary?.conducted ?? 0}</p>
        </div>
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <p className="text-xs text-slate-500">Attended Periods</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums text-emerald-700">{summary?.attended ?? 0}</p>
        </div>
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <p className="text-xs text-slate-500">Missed Periods</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums text-red-700">{summary?.missed ?? 0}</p>
        </div>
      </div>
    </div>
  );
};

export const AdminBulkImportPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    students,
    departments,
    classes,
    sections,
    semesters,
    importHistory,
    bulkImportStudents,
  } = useData();
  const { showToast } = useToast();

  const [parsed, setParsed] = useState<ParsedImportData | null>(null);
  const [fileName, setFileName] = useState('');
  const [pasteText, setPasteText] = useState('');
  const [mapping, setMapping] = useState<Record<number, CanonicalColumn>>({});
  const [targetDeptId, setTargetDeptId] = useState(departments[0]?.id || '');
  const [targetClassId, setTargetClassId] = useState(classes[0]?.id || '');
  const [targetSectionId, setTargetSectionId] = useState(sections[0]?.id || '');
  const [targetSemesterId, setTargetSemesterId] = useState(semesters[0]?.id || '');
  const [autoAssignIds, setAutoAssignIds] = useState(true);
  const [idPrefix, setIdPrefix] = useState('26STU');
  const [verifiedManual, setVerifiedManual] = useState(false);
  const [importing, setImporting] = useState(false);

  const existingRegs = useMemo(
    () => new Set(students.map((s) => s.registerNumber.toUpperCase())),
    [students]
  );

  const validatedRows = useMemo(() => {
    if (!parsed) return [];
    return validateImportRows(parsed.rows, mapping, existingRegs, autoAssignIds, idPrefix);
  }, [parsed, mapping, existingRegs, autoAssignIds, idPrefix]);

  const validRows = useMemo(
    () => validatedRows.filter((r) => r.errors.length === 0 && !r.isDuplicate),
    [validatedRows]
  );

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const res = await parseImportFile(file);
      setParsed(res);
      setMapping(res.suggestedMapping);
      setFileName(file.name);
      setVerifiedManual(!res.requiresManualVerification);
      showToast(`Parsed ${res.rows.length} rows from ${file.name}`, 'info');
    } catch (err) {
      showToast('File parse error', 'error', err instanceof Error ? err.message : '');
    }
  };

  const handleParsePaste = () => {
    if (!pasteText.trim()) return;
    const res = parsePastedText(pasteText);
    setParsed(res);
    setMapping(res.suggestedMapping);
    setFileName('Pasted Student List');
    setVerifiedManual(true);
  };

  const handleConfirmImport = async () => {
    if (!parsed || validRows.length === 0) return;
    if (!targetDeptId || !targetClassId || !targetSectionId) {
      showToast('Target cohort required', 'error', 'Please select target Department, Class, and Section.');
      return;
    }
    if (parsed.requiresManualVerification && !verifiedManual) {
      showToast('Verification required', 'warning', 'Please verify extracted PDF/Word rows before confirming import.');
      return;
    }

    setImporting(true);
    try {
      const toImport = validRows.map((r) => ({
        registerNumber: r.registerNumber,
        rollNumber: r.rollNumber,
        name: r.name,
        email: r.email,
        departmentId: targetDeptId,
        classId: targetClassId,
        sectionId: targetSectionId,
        yearNumber: Number(r.year) || 1,
        semesterId: targetSemesterId,
        isActive: true,
      }));
      const count = await bulkImportStudents(toImport, {
        fileName: fileName || 'Manual Import',
        sourceType: parsed.sourceType,
        totalRows: validatedRows.length,
        skippedCount: validatedRows.length - validRows.length,
        targetSectionId,
      });
      showToast(`Imported ${count} students into institutional roster`, 'success');
      navigate('/admin/students');
    } catch (err) {
      showToast('Import failed', 'error', err instanceof Error ? err.message : '');
    } finally {
      setImporting(false);
    }
  };

  const canonicalOptions: { value: CanonicalColumn; label: string }[] = [
    { value: 'ignore', label: 'Ignore Column' },
    { value: 'serialNumber', label: 'Serial Number' },
    { value: 'name', label: 'Student Name' },
    { value: 'registerNumber', label: 'Register Number' },
    { value: 'rollNumber', label: 'Roll Number' },
    { value: 'department', label: 'Department' },
    { value: 'year', label: 'Year' },
    { value: 'semester', label: 'Semester' },
    { value: 'section', label: 'Section' },
    { value: 'email', label: 'Email Address' },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Bulk Student Name List Import"
        subtitle="Import existing student rosters from Excel (.xlsx), CSV, Word (.docx), PDF tables, or pasted text"
        actions={
          <a
            href="/sample-student-import-template.csv"
            download
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-medium hover:bg-slate-50"
          >
            <Download className="w-3.5 h-3.5" />
            Download CSV Template
          </a>
        }
      />

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="min-w-0 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-4">
          <h2 className="text-sm font-semibold">1. Upload File (Excel, CSV, Word, PDF)</h2>
          <label className="flex flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 dark:border-slate-700 p-6 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40">
            <Upload className="w-6 h-6 text-[#0F294A] dark:text-blue-400" />
            <span className="mt-2 text-xs font-medium">
              Click to select .xlsx, .xls, .csv, .docx, or .pdf
            </span>
            <input
              type="file"
              accept=".xlsx,.xls,.csv,.docx,.pdf"
              onChange={handleFileChange}
              className="hidden"
            />
          </label>

          <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
            <label className="block text-xs font-semibold mb-1.5">Or Copy &amp; Paste Roster Rows</label>
            <textarea
              rows={4}
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              placeholder={"Register No, Student Name, Roll No, Email\n24CSE101, Aarav K, 01, aarav@edu"}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-2.5 text-xs font-mono"
            />
            <button
              type="button"
              onClick={handleParsePaste}
              className="mt-2 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium hover:bg-slate-50"
            >
              Parse Pasted Text
            </button>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <h2 className="text-sm font-semibold">2. Target Class, Section &amp; ID Policy</h2>
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Department *</label>
              <select
                value={targetDeptId}
                onChange={(e) => setTargetDeptId(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs bg-white dark:bg-slate-800"
              >
                <option value="">Select department</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>{d.code} — {d.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Class *</label>
              <select
                value={targetClassId}
                onChange={(e) => setTargetClassId(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs bg-white dark:bg-slate-800"
              >
                <option value="">Select class</option>
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Section *</label>
              <select
                value={targetSectionId}
                onChange={(e) => setTargetSectionId(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs bg-white dark:bg-slate-800"
              >
                <option value="">Select section</option>
                {sections.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Semester</label>
              <select
                value={targetSemesterId}
                onChange={(e) => setTargetSemesterId(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs bg-white dark:bg-slate-800"
              >
                <option value="">Select semester</option>
                {semesters.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
            <label className="flex items-center gap-2 text-xs">
              <input
                type="checkbox"
                checked={autoAssignIds}
                onChange={(e) => setAutoAssignIds(e.target.checked)}
              />
              Assign unique institutional Register IDs when missing
            </label>
            {autoAssignIds && (
              <input
                type="text"
                value={idPrefix}
                onChange={(e) => setIdPrefix(e.target.value)}
                placeholder="ID Prefix (e.g. 26CSE)"
                className="w-40 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs bg-white dark:bg-slate-800"
              />
            )}
          </div>
        </div>
      </div>

      {parsed && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold">3. Column Mapping &amp; Validation Preview</h2>
              <p className="text-xs text-slate-500">
                Ready to import: {validRows.length} valid · {validatedRows.length - validRows.length} skipped/invalid
              </p>
            </div>
            <div className="flex items-center gap-3">
              {parsed.requiresManualVerification && (
                <label className="flex items-center gap-2 text-xs font-medium text-amber-700 dark:text-amber-400">
                  <input
                    type="checkbox"
                    checked={verifiedManual}
                    onChange={(e) => setVerifiedManual(e.target.checked)}
                  />
                  I manually verified extracted PDF/Word names
                </label>
              )}
              <button
                type="button"
                disabled={importing || validRows.length === 0 || (parsed.requiresManualVerification && !verifiedManual)}
                onClick={handleConfirmImport}
                className="inline-flex items-center gap-2 rounded-lg bg-[#0F294A] px-4 py-2 text-xs font-medium text-white hover:bg-[#173B69] disabled:opacity-50"
              >
                <CheckCircle2 className="w-4 h-4" />
                {importing ? 'Importing...' : `Confirm & Import ${validRows.length} Students`}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2">
            {parsed.headers.map((hdr, idx) => (
              <div key={idx} className="rounded-lg border border-slate-200 dark:border-slate-700 p-2">
                <p className="text-[11px] font-medium truncate mb-1">{hdr}</p>
                <select
                  value={mapping[idx] || 'ignore'}
                  onChange={(e) =>
                    setMapping((prev) => ({ ...prev, [idx]: e.target.value as CanonicalColumn }))
                  }
                  className="w-full rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-1.5 py-1 text-xs"
                >
                  {canonicalOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </div>
            ))}
          </div>

          <div className="overflow-x-auto max-h-96">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-left text-slate-500">
                  <th className="py-2 pr-3">#</th>
                  <th className="py-2 pr-3">Register No.</th>
                  <th className="py-2 pr-3">Student Name</th>
                  <th className="py-2 pr-3">Email</th>
                  <th className="py-2">Validation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {validatedRows.slice(0, 100).map((r) => (
                  <tr key={r.rowIndex}>
                    <td className="py-2 pr-3 tabular-nums">{r.rowIndex}</td>
                    <td className="py-2 pr-3 font-mono">{r.registerNumber || '—'}</td>
                    <td className="py-2 pr-3 font-medium">{r.name || '—'}</td>
                    <td className="py-2 pr-3 text-slate-500">{r.email || '—'}</td>
                    <td className="py-2">
                      {r.errors.length === 0 ? (
                        <span className="text-emerald-700 dark:text-emerald-400">Valid</span>
                      ) : (
                        <span className="text-red-600">{r.errors.join(', ')}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {importHistory.length > 0 && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <h2 className="text-sm font-semibold mb-3">Recent Import History</h2>
          <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
            {importHistory.map((h) => (
              <div key={h.id} className="py-2 flex items-center justify-between">
                <div>
                  <p className="font-medium">{h.fileName}</p>
                  <p className="text-slate-500">Source: {h.sourceType.toUpperCase()}</p>
                </div>
                <span className="tabular-nums font-medium">
                  {h.importedCount} imported / {h.totalRows} rows
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

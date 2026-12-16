import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bell,
  Check,
  Database,
  Download,
  FileSpreadsheet,
  FileText,
  Megaphone,
  Printer,
  Search,
  ShieldCheck,
  UserPlus,
  X,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useData } from '../../contexts/DataContext';
import { useTheme } from '../../contexts/ThemeContext';
import { useToast } from '../../contexts/ToastContext';
import {
  buildHolidayDateSet,
  calculateAttendanceTarget,
  computeAttendanceSummary,
  getISTDateParts,
} from '../../lib/attendanceMath';
import { exportToCSV, exportToExcel, exportToPDF, type ExportTablePayload } from '../../lib/reportExport';
import { hashSecretSha256, provisionEmailPasswordAccount } from '../../lib/supabase';
import { SrecLetterheadBanner } from '../../components/BrandAssets';
import { EmptyState, PageHeader, StatCard, StatusLabel } from '../../components/UI';
import academicPortrait from '../../assets/images/academic_portrait_1797396224156.jpg';
import type { Announcement, AttendanceStatus, LeaveRequest, OnDutyRequest, UserRole } from '../../types/domain';

type PortalRole = 'admin' | 'teacher' | 'student';

const REPORT_TYPES = [
  { id: 'daily_section', label: 'Daily section-wise attendance' },
  { id: 'period_wise', label: 'Period-wise attendance' },
  { id: 'subject_wise', label: 'Subject-wise attendance' },
  { id: 'student_individual', label: 'Student-wise individual report' },
  { id: 'monthly_register', label: 'Monthly register' },
  { id: 'semester_register', label: 'Semester register' },
  { id: 'shortage_list', label: 'Attendance shortage list' },
  { id: 'defaulter_list', label: 'Defaulter list (< 65%)' },
  { id: 'daily_absentee', label: 'Daily absentee report' },
  { id: 'teacher_compliance', label: 'Teacher submission compliance report' },
  { id: 'substitute_report', label: 'Substitute class report' },
  { id: 'department_comparison', label: 'Department-wise comparison' },
  { id: 'class_comparison', label: 'Class-wise comparison' },
  { id: 'leave_od_summary', label: 'Leave & On-Duty summary' },
  { id: 'pending_attendance', label: 'Pending attendance report' },
] as const;

export const LeavePortalPage: React.FC<{ portal: PortalRole; mode?: 'apply' | 'history' | 'review' }> = ({
  portal,
  mode = portal === 'student' ? 'history' : 'review',
}) => {
  const { authUser, profile, effectiveStudentId, effectiveSectionId } = useAuth();
  const { students, sections, leaveRequests, submitLeave, reviewLeave, cancelLeave } = useData();
  const { showToast } = useToast();
  const { dateStr } = getISTDateParts();

  const actorUid = authUser?.id || profile?.uid || '';
  const student = students.find((s) => s.id === effectiveStudentId) || (portal === 'student' ? students[0] : undefined);
  const [leaveType, setLeaveType] = useState<LeaveRequest['leaveType']>('medical');
  const [startDate, setStartDate] = useState(dateStr);
  const [endDate, setEndDate] = useState(dateStr);
  const [reason, setReason] = useState('');
  const [attachmentName, setAttachmentName] = useState('');
  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!actorUid || !student) {
      showToast('Student profile required', 'warning', 'Link your account to a student record before applying.');
      return;
    }
    await submitLeave({
      studentId: student.id,
      studentUid: actorUid,
      studentName: student.name,
      registerNumber: student.registerNumber,
      sectionId: student.sectionId || effectiveSectionId || '',
      classId: student.classId,
      leaveType,
      startDate,
      endDate,
      reason,
      attachmentName,
    });
    setReason('');
    setAttachmentName('');
    showToast('Leave request submitted', 'success');
  };

  if (portal === 'student' && mode === 'apply') {
    return (
      <div className="space-y-5 max-w-2xl">
        <PageHeader
          title="Apply for Leave"
          subtitle="Submit planned or medical leave for faculty and admin approval."
          actions={
            <Link to="/student/leave/history" className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-medium">
              Leave History
            </Link>
          }
        />
        <form onSubmit={handleApply} className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Leave Type</label>
              <select
                value={leaveType}
                onChange={(e) => setLeaveType(e.target.value as LeaveRequest['leaveType'])}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
              >
                <option value="medical">Medical</option>
                <option value="personal">Personal</option>
                <option value="family">Family</option>
                <option value="academic">Academic</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Start Date</label>
              <input
                type="date"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">End Date</label>
              <input
                type="date"
                required
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Reason</label>
            <textarea
              required
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Explain leave dates and supporting context..."
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Supporting Document Name (optional)</label>
            <input
              type="text"
              value={attachmentName}
              onChange={(e) => setAttachmentName(e.target.value)}
              placeholder="e.g., medical_certificate.pdf"
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
            />
          </div>
          <button
            type="submit"
            className="rounded-lg bg-[#0F294A] px-4 py-2 text-sm font-medium text-white hover:bg-[#173B69]"
          >
            Submit Leave Request
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title={portal === 'student' ? 'Leave History' : 'Leave Requests Management'}
        subtitle={portal === 'student' ? 'Track pending and reviewed leave applications.' : 'Approve or reject student leave requests.'}
        actions={
          <div className="flex gap-2">
            {portal === 'student' && (
              <Link to="/student/leave/apply" className="rounded-lg bg-[#0F294A] px-4 py-2 text-xs font-medium text-white">
                Apply for Leave
              </Link>
            )}
            {portal === 'admin' && (
              <Link to="/admin/on-duty" className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-medium">
                On-Duty Requests
              </Link>
            )}
          </div>
        }
      />

      {leaveRequests.length === 0 ? (
        <EmptyState title="No leave requests" description="Submitted leave applications will appear here." />
      ) : (
        <div className="space-y-3">
          {leaveRequests.map((lv) => (
            <div key={lv.id} className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold">
                  {lv.studentName || lv.studentId} {lv.registerNumber ? `(${lv.registerNumber})` : ''} · <span className="capitalize">{lv.leaveType}</span>
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  {lv.startDate} to {lv.endDate} · {sections.find((s) => s.id === lv.sectionId)?.name || lv.sectionId} · Status:{' '}
                  <strong className="capitalize">{lv.status}</strong>
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">{lv.reason}</p>
                {lv.reviewNotes && <p className="text-xs text-slate-500 mt-1">Review note: {lv.reviewNotes}</p>}
              </div>

              {portal === 'student' && lv.status === 'pending' && (
                <button
                  type="button"
                  onClick={() => void cancelLeave(lv.id)}
                  className="rounded-lg border border-red-200 dark:border-red-800 px-3 py-1.5 text-xs font-medium text-red-600"
                >
                  Cancel Request
                </button>
              )}

              {(portal === 'admin' || portal === 'teacher') && lv.status === 'pending' && (
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    placeholder="Decision note..."
                    value={reviewNotes[lv.id] || ''}
                    onChange={(e) => setReviewNotes((p) => ({ ...p, [lv.id]: e.target.value }))}
                    className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => void reviewLeave(lv, 'approved', reviewNotes[lv.id] || 'Approved')}
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-medium text-white"
                  >
                    <Check className="w-3.5 h-3.5" /> Approve
                  </button>
                  <button
                    type="button"
                    onClick={() => void reviewLeave(lv, 'rejected', reviewNotes[lv.id] || 'Rejected')}
                    className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-medium text-white"
                  >
                    <X className="w-3.5 h-3.5" /> Reject
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export const OnDutyPortalPage: React.FC<{ portal: PortalRole; mode?: 'apply' | 'history' | 'review' }> = ({
  portal,
  mode = portal === 'student' ? 'history' : 'review',
}) => {
  const { authUser, profile, effectiveStudentId, effectiveSectionId } = useAuth();
  const { students, sections, onDutyRequests, submitOnDuty, reviewOnDuty, cancelOnDuty } = useData();
  const { showToast } = useToast();
  const { dateStr } = getISTDateParts();

  const actorUid = authUser?.id || profile?.uid || '';
  const student = students.find((s) => s.id === effectiveStudentId) || (portal === 'student' ? students[0] : undefined);
  const [category, setCategory] = useState<OnDutyRequest['category']>('college_event');
  const [eventTitle, setEventTitle] = useState('');
  const [date, setDate] = useState(dateStr);
  const [reason, setReason] = useState('');
  const [notes, setNotes] = useState<Record<string, string>>({});

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!actorUid || !student) {
      showToast('Student profile required', 'warning');
      return;
    }
    await submitOnDuty({
      studentId: student.id,
      studentUid: actorUid,
      studentName: student.name,
      registerNumber: student.registerNumber,
      sectionId: student.sectionId || effectiveSectionId || '',
      classId: student.classId,
      category,
      eventTitle,
      date,
      reason,
    });
    setEventTitle('');
    setReason('');
    showToast('On-Duty request submitted', 'success');
  };

  if (portal === 'student' && mode === 'apply') {
    return (
      <div className="space-y-5 max-w-2xl">
        <PageHeader
          title="Apply for On-Duty (OD)"
          subtitle="Submit institutional event, sports, workshop, or competition participation for OD credit."
          actions={
            <Link to="/student/on-duty/history" className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-medium">
              On-Duty History
            </Link>
          }
        />
        <form onSubmit={handleApply} className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as OnDutyRequest['category'])}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
              >
                <option value="college_event">College Event</option>
                <option value="sports">Sports</option>
                <option value="technical_competition">Technical Competition</option>
                <option value="workshop">Workshop</option>
                <option value="seminar">Seminar</option>
                <option value="industrial_visit">Industrial Visit</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Event Date</label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Event Title</label>
            <input
              type="text"
              required
              value={eventTitle}
              onChange={(e) => setEventTitle(e.target.value)}
              placeholder="e.g., Inter-College Robotics Symposium"
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Details / Coordinator</label>
            <textarea
              required
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
            />
          </div>
          <button type="submit" className="rounded-lg bg-[#0F294A] px-4 py-2 text-sm font-medium text-white">
            Submit On-Duty Request
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title={portal === 'student' ? 'On-Duty History' : 'On-Duty Requests Management'}
        subtitle="Review institutional event and academic representation requests."
        actions={
          portal === 'student' && (
            <Link to="/student/on-duty/apply" className="rounded-lg bg-[#0F294A] px-4 py-2 text-xs font-medium text-white">
              Apply On-Duty
            </Link>
          )
        }
      />
      {onDutyRequests.length === 0 ? (
        <EmptyState title="No on-duty requests" description="Submitted OD requests appear here." />
      ) : (
        <div className="space-y-3">
          {onDutyRequests.map((od) => (
            <div key={od.id} className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold">
                  {od.eventTitle} · {od.studentName || od.studentId}
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Date: {od.date} · {sections.find((s) => s.id === od.sectionId)?.name || od.sectionId} · Status:{' '}
                  <strong className="capitalize">{od.status}</strong>
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">{od.reason}</p>
              </div>
              {portal === 'student' && od.status === 'pending' && (
                <button
                  type="button"
                  onClick={() => void cancelOnDuty(od.id)}
                  className="rounded-lg border border-red-200 dark:border-red-800 px-3 py-1.5 text-xs font-medium text-red-600"
                >
                  Cancel
                </button>
              )}
              {(portal === 'admin' || portal === 'teacher') && od.status === 'pending' && (
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    placeholder="Notes..."
                    value={notes[od.id] || ''}
                    onChange={(e) => setNotes((p) => ({ ...p, [od.id]: e.target.value }))}
                    className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => void reviewOnDuty(od, 'approved', notes[od.id] || 'Approved')}
                    className="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-medium text-white"
                  >
                    Approve
                  </button>
                  <button
                    type="button"
                    onClick={() => void reviewOnDuty(od, 'rejected', notes[od.id] || 'Rejected')}
                    className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-medium text-white"
                  >
                    Reject
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export const CorrectionsPortalPage: React.FC<{ portal: PortalRole; mode?: 'new' | 'list' }> = ({
  portal,
  mode = 'list',
}) => {
  const { authUser, profile, effectiveStudentId } = useAuth();
  const { students, records, corrections, submitCorrection, reviewCorrection } = useData();
  const { showToast } = useToast();

  const actorUid = authUser?.id || profile?.uid || '';
  const student = students.find((s) => s.id === effectiveStudentId) || (portal === 'student' ? students[0] : undefined);
  const myRecords = records.filter((r) => r.studentId === student?.id);

  const [selectedRecordId, setSelectedRecordId] = useState(myRecords[0]?.id || '');
  const [requestedStatus, setRequestedStatus] = useState<Exclude<AttendanceStatus, 'NM'>>('P');
  const [reason, setReason] = useState('');
  const [decisionReason, setDecisionReason] = useState<Record<string, string>>({});

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const rec = myRecords.find((r) => r.id === selectedRecordId);
    if (!actorUid || !student || !rec) {
      showToast('Select an attendance record first', 'warning');
      return;
    }
    await submitCorrection({
      studentId: student.id,
      studentUid: actorUid,
      studentName: student.name,
      registerNumber: student.registerNumber,
      sessionId: rec.sessionId,
      recordId: rec.id,
      date: rec.date,
      periodNumber: rec.periodNumber,
      subjectId: rec.subjectId,
      subjectName: rec.subjectName,
      teacherId: rec.teacherId,
      sectionId: rec.sectionId,
      currentStatus: rec.status,
      requestedStatus,
      reason,
    });
    setReason('');
    showToast('Correction request submitted', 'success');
  };

  if (portal === 'student' && mode === 'new') {
    return (
      <div className="space-y-5 max-w-2xl">
        <PageHeader
          title="Request Attendance Correction"
          subtitle="Flag an incorrect period mark for faculty/admin verification."
          actions={
            <Link to="/student/corrections" className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-medium">
              My Requests
            </Link>
          }
        />
        {myRecords.length === 0 ? (
          <EmptyState title="No period records to dispute" description="Once teachers mark attendance for your section, you can request corrections here." />
        ) : (
          <form onSubmit={handleSubmit} className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Attendance Entry</label>
              <select
                value={selectedRecordId}
                onChange={(e) => setSelectedRecordId(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
              >
                {myRecords.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.date} · Period {r.periodNumber} · {r.subjectName} (Currently {r.status})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Requested Corrected Status</label>
              <select
                value={requestedStatus}
                onChange={(e) => setRequestedStatus(e.target.value as Exclude<AttendanceStatus, 'NM'>)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
              >
                <option value="P">Present (P)</option>
                <option value="L">Late (L)</option>
                <option value="OD">On Duty (OD)</option>
                <option value="LV">Leave (LV)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Justification</label>
              <textarea
                required
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Provide reason for correction..."
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
              />
            </div>
            <button type="submit" className="rounded-lg bg-[#0F294A] px-4 py-2 text-sm font-medium text-white">
              Submit Correction
            </button>
          </form>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Attendance Correction Requests"
        subtitle="Audit-trailed attendance change workflow preserving original marked values."
        actions={
          portal === 'student' && (
            <Link to="/student/corrections/new" className="rounded-lg bg-[#0F294A] px-4 py-2 text-xs font-medium text-white">
              New Correction Request
            </Link>
          )
        }
      />
      {corrections.length === 0 ? (
        <EmptyState title="No correction requests" description="Correction submissions appear here." />
      ) : (
        <div className="space-y-3">
          {corrections.map((c) => (
            <div key={c.id} className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold">
                  {c.studentName || c.studentId} · {c.date} Period {c.periodNumber} ({c.subjectName || 'Period'})
                </p>
                <div className="flex flex-wrap items-center gap-2 mt-1 text-xs">
                  <StatusLabel status={c.currentStatus} />
                  <span>→</span>
                  <StatusLabel status={c.requestedStatus} />
                  <span className="text-slate-500">· Status: <strong className="capitalize">{c.status}</strong></span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">{c.reason}</p>
                {c.reviewReason && <p className="text-xs text-slate-500 mt-0.5">Review: {c.reviewReason}</p>}
              </div>
              {(portal === 'admin' || portal === 'teacher') && c.status === 'pending' && (
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    placeholder="Reason..."
                    value={decisionReason[c.id] || ''}
                    onChange={(e) => setDecisionReason((p) => ({ ...p, [c.id]: e.target.value }))}
                    className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => void reviewCorrection(c, 'approved', decisionReason[c.id] || 'Verified')}
                    className="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-medium text-white"
                  >
                    Approve & Update
                  </button>
                  <button
                    type="button"
                    onClick={() => void reviewCorrection(c, 'rejected', decisionReason[c.id] || 'Insufficient proof')}
                    className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-medium text-white"
                  >
                    Reject
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export const ReportsPortalPage: React.FC<{ portal: PortalRole; mode?: 'dashboard' | 'generate' | 'history' }> = ({
  portal,
  mode = 'generate',
}) => {
  const { effectiveStudentId, effectiveTeacherId } = useAuth();
  const {
    settings,
    departments,
    classes,
    sections,
    subjects,
    students,
    teachers,
    sessions,
    records,
    holidays,
    substitutions,
    leaveRequests,
    onDutyRequests,
    reportExports,
    recordReportExport,
  } = useData();
  const { showToast } = useToast();
  const { dateStr } = getISTDateParts();

  const [reportType, setReportType] = useState<string>(REPORT_TYPES[0].id);
  const [dateFrom, setDateFrom] = useState(dateStr);
  const [sectionFilter, setSectionFilter] = useState('');
  const [rollQuery, setRollQuery] = useState('');
  const [selectedRollStudentId, setSelectedRollStudentId] = useState('');

  const sessionsById = useMemo(() => new Map(sessions.map((s) => [s.id, s])), [sessions]);
  const holidaysSet = useMemo(() => buildHolidayDateSet(holidays), [holidays]);

  const sortedActiveStudents = useMemo(
    () =>
      [...students]
        .filter((s) => s.isActive)
        .sort((a, b) => a.registerNumber.localeCompare(b.registerNumber)),
    [students]
  );

  const matchedRollStudent = useMemo(() => {
    const q = rollQuery.trim().toLowerCase();
    if (q) {
      return (
        sortedActiveStudents.find((s) => s.registerNumber.toLowerCase() === q) ||
        sortedActiveStudents.find(
          (s) =>
            s.registerNumber.toLowerCase().includes(q) ||
            s.name.toLowerCase().includes(q)
        )
      );
    }
    if (selectedRollStudentId) {
      return sortedActiveStudents.find((s) => s.id === selectedRollStudentId);
    }
    return undefined;
  }, [rollQuery, selectedRollStudentId, sortedActiveStudents]);

  const matchedStudentData = useMemo(() => {
    if (!matchedRollStudent) return null;
    const studentRecs = [...records]
      .filter((r) => r.studentId === matchedRollStudent.id)
      .sort((a, b) => {
        if (a.date !== b.date) return b.date.localeCompare(a.date);
        return a.periodNumber - b.periodNumber;
      });
    const summary = computeAttendanceSummary(studentRecs, settings, sessionsById, holidaysSet);
    const subjectBreakdown = subjects.map((sub) => {
      const subRecs = studentRecs.filter((r) => r.subjectId === sub.id);
      const subSum = computeAttendanceSummary(subRecs, settings, sessionsById, holidaysSet);
      return {
        subject: sub,
        ...subSum,
      };
    });
    const sectionName =
      sections.find((s) => s.id === matchedRollStudent.sectionId)?.name ||
      matchedRollStudent.sectionId;

    const exportPayload: ExportTablePayload = {
      institutionName: settings.institutionName,
      institutionAddress: settings.address,
      title: `Individual Student Attendance Report — ${matchedRollStudent.registerNumber} (${matchedRollStudent.name})`,
      subtitle: `Section: ${sectionName} · Generated on ${dateStr}`,
      dateRange: `Overall Conducted: ${summary.conducted} · Attended: ${summary.attended} (${summary.percentage}%)`,
      columns:
        studentRecs.length > 0
          ? ['Date', 'Period', 'Subject Code', 'Subject Name', 'Status', 'Remarks']
          : ['Course Code', 'Subject Name', 'Conducted', 'Attended', 'Missed', 'Percentage'],
      rows:
        studentRecs.length > 0
          ? studentRecs.map((r) => [
              r.date,
              `P${r.periodNumber}`,
              r.subjectCode || '',
              r.subjectName || '',
              r.status,
              r.remarks || '—',
            ])
          : subjectBreakdown.map((item) => [
              item.subject.code,
              item.subject.name,
              item.conducted,
              item.attended,
              item.missed,
              `${item.percentage}%`,
            ]),
      summaryLines: [
        `Roll Number: ${matchedRollStudent.registerNumber}`,
        `Student Name: ${matchedRollStudent.name} · Section: ${sectionName}`,
        `Conducted: ${summary.conducted} | Attended (P/OD): ${summary.attended} | Absent/Missed: ${summary.missed} | Percentage: ${summary.percentage}%`,
        `Minimum Policy Threshold: ${settings.minAttendancePercent}%`,
      ],
      filenameBase: `student-${matchedRollStudent.registerNumber}-attendance-${dateStr}`,
    };

    return {
      student: matchedRollStudent,
      sectionName,
      summary,
      studentRecs,
      subjectBreakdown,
      exportPayload,
    };
  }, [matchedRollStudent, records, settings, sessionsById, holidaysSet, subjects, sections, dateStr]);

  const scopedStudents = useMemo(() => {
    if (portal === 'student') {
      return students.filter((s) => s.id === (effectiveStudentId || students[0]?.id));
    }
    return students.filter((s) => s.isActive && (!sectionFilter || s.sectionId === sectionFilter));
  }, [portal, students, effectiveStudentId, sectionFilter]);

  const scopedRecords = useMemo(() => {
    if (portal === 'student') {
      const targetId = effectiveStudentId || students[0]?.id;
      return records.filter((r) => r.studentId === targetId);
    }
    if (portal === 'teacher' && effectiveTeacherId) {
      return records.filter((r) => r.teacherId === effectiveTeacherId);
    }
    return records;
  }, [portal, records, effectiveStudentId, effectiveTeacherId, students]);

  const previewPayload = useMemo<ExportTablePayload>(() => {
    const label = REPORT_TYPES.find((r) => r.id === reportType)?.label || 'Attendance Report';
    let columns: string[] = [];
    let rows: (string | number)[][] = [];

    if (reportType === 'period_wise' || reportType === 'pending_attendance') {
      const list = sessions.filter(
        (s) =>
          (reportType !== 'pending_attendance' || s.submissionStatus === 'pending' || s.submissionStatus === 'draft') &&
          (!sectionFilter || s.sectionId === sectionFilter)
      );
      columns = ['Date', 'Period', 'Section', 'Subject', 'Teacher', 'Status', 'P', 'A'];
      rows = list.map((s) => [
        s.date,
        `P${s.periodNumber}`,
        sections.find((x) => x.id === s.sectionId)?.name || s.sectionId,
        s.subjectName || s.subjectCode || '',
        s.teacherName || '',
        s.submissionStatus,
        s.presentCount ?? 0,
        s.absentCount ?? 0,
      ]);
    } else if (reportType === 'subject_wise') {
      columns = ['Code', 'Subject', 'Conducted Marks', 'Attended', 'Missed', 'Percentage'];
      rows = subjects.map((sub) => {
        const sum = computeAttendanceSummary(scopedRecords.filter((r) => r.subjectId === sub.id), settings, sessionsById, holidaysSet);
        return [sub.code, sub.name, sum.conducted, sum.attended, sum.missed, `${sum.percentage}%`];
      });
    } else if (reportType === 'daily_absentee') {
      const abs = scopedRecords.filter((r) => (r.status === 'A' || r.status === 'LV' || r.status === 'Sus') && (!dateFrom || r.date === dateFrom));
      columns = ['Date', 'Period', 'Register No', 'Student', 'Subject', 'Status', 'Remarks'];
      rows = abs.map((r) => [r.date, `P${r.periodNumber}`, r.registerNumber || '', r.studentName || '', r.subjectName || '', r.status, r.remarks || '']);
    } else if (reportType === 'teacher_compliance') {
      columns = ['Employee ID', 'Teacher', 'Assigned Sessions', 'Submitted', 'Pending/Draft', 'Compliance %'];
      rows = teachers.map((t) => {
        const mine = sessions.filter((s) => s.teacherId === t.id);
        const sub = mine.filter((s) => s.submissionStatus === 'submitted').length;
        const pct = mine.length > 0 ? Math.round((sub / mine.length) * 100) : 100;
        return [t.employeeId, t.name, mine.length, sub, mine.length - sub, `${pct}%`];
      });
    } else if (reportType === 'substitute_report') {
      columns = ['Date', 'Period', 'Section', 'Original Faculty', 'Substitute', 'Status'];
      rows = substitutions.map((s) => [
        s.date,
        `P${s.periodNumber}`,
        sections.find((x) => x.id === s.sectionId)?.name || s.sectionId,
        s.originalTeacherName || s.originalTeacherId,
        s.substituteTeacherName || s.substituteTeacherId,
        s.status,
      ]);
    } else if (reportType === 'department_comparison') {
      columns = ['Code', 'Department', 'Students', 'Conducted', 'Attended', 'Overall %'];
      rows = departments.map((d) => {
        const dRecs = scopedRecords.filter((r) => r.departmentId === d.id);
        const sum = computeAttendanceSummary(dRecs, settings, sessionsById, holidaysSet);
        return [d.code, d.name, students.filter((st) => st.departmentId === d.id).length, sum.conducted, sum.attended, `${sum.percentage}%`];
      });
    } else if (reportType === 'class_comparison') {
      columns = ['Code', 'Class', 'Students', 'Conducted', 'Attended', 'Overall %'];
      rows = classes.map((c) => {
        const cRecs = scopedRecords.filter((r) => r.classId === c.id);
        const sum = computeAttendanceSummary(cRecs, settings, sessionsById, holidaysSet);
        return [c.code, c.name, students.filter((st) => st.classId === c.id).length, sum.conducted, sum.attended, `${sum.percentage}%`];
      });
    } else if (reportType === 'leave_od_summary') {
      columns = ['Type', 'Student', 'Date / Range', 'Details', 'Status'];
      rows = [
        ...leaveRequests.map((l) => ['Leave', l.studentName || l.studentId, `${l.startDate} to ${l.endDate}`, l.reason, l.status]),
        ...onDutyRequests.map((o) => ['On Duty', o.studentName || o.studentId, o.date, o.eventTitle, o.status]),
      ];
    } else {
      const limitThreshold = reportType === 'defaulter_list' ? 65 : settings.minAttendancePercent;
      columns = ['Register No', 'Name', 'Section', 'Conducted', 'Attended', 'Missed', 'Percentage', 'Classes Needed'];
      rows = scopedStudents
        .map((st) => {
          const sum = computeAttendanceSummary(scopedRecords.filter((r) => r.studentId === st.id), settings, sessionsById, holidaysSet);
          const calc = calculateAttendanceTarget({
            conducted: sum.conducted,
            attended: sum.attended,
            requiredPercentage: limitThreshold,
            futureTotalClasses: 0,
            futureAttendedClasses: 0,
            provisional: sum.provisional,
          });
          return { st, sum, calc };
        })
        .filter((x) =>
          reportType === 'shortage_list' || reportType === 'defaulter_list'
            ? x.sum.conducted > 0 && x.sum.percentage < limitThreshold
            : true
        )
        .map(({ st, sum, calc }) => [
          st.registerNumber,
          st.name,
          sections.find((sec) => sec.id === st.sectionId)?.name || st.sectionId,
          sum.conducted,
          sum.attended,
          sum.missed,
          `${sum.percentage}%`,
          calc.status === 'shortage' ? calc.additionalNeeded : 0,
        ]);
    }

    return {
      institutionName: settings.institutionName,
      institutionAddress: settings.address,
      title: label,
      subtitle: `Generated on ${dateStr}`,
      dateRange: dateFrom || 'Current Academic Term',
      columns,
      rows,
      summaryLines: [`Total rows: ${rows.length}`, `Minimum Required Attendance: ${settings.minAttendancePercent}%`],
      filenameBase: `smartattend-${reportType}-${dateStr}`,
    };
  }, [
    reportType,
    dateFrom,
    dateStr,
    sectionFilter,
    sessions,
    sections,
    subjects,
    scopedRecords,
    settings,
    sessionsById,
    holidaysSet,
    teachers,
    substitutions,
    departments,
    students,
    classes,
    leaveRequests,
    onDutyRequests,
    scopedStudents,
  ]);

  const handleExport = async (fmt: 'pdf' | 'excel' | 'csv' | 'print') => {
    if (fmt === 'print') window.print();
    else if (fmt === 'pdf') exportToPDF(previewPayload);
    else if (fmt === 'excel') exportToExcel(previewPayload);
    else exportToCSV(previewPayload);
    await recordReportExport({
      reportType,
      format: fmt,
      title: previewPayload.title,
      dateRange: previewPayload.dateRange,
      rowCount: previewPayload.rows.length,
    });
    showToast(`Report exported (${fmt.toUpperCase()})`, 'success');
  };

  const handleStudentExport = async (fmt: 'pdf' | 'excel' | 'csv' | 'print') => {
    if (!matchedStudentData) return;
    const payload = matchedStudentData.exportPayload;
    if (fmt === 'print') window.print();
    else if (fmt === 'pdf') exportToPDF(payload);
    else if (fmt === 'excel') exportToExcel(payload);
    else exportToCSV(payload);
    await recordReportExport({
      reportType: 'student_individual',
      format: fmt,
      title: payload.title,
      dateRange: payload.dateRange,
      rowCount: payload.rows.length,
    });
    showToast(`Downloaded attendance for ${matchedStudentData.student.registerNumber} (${fmt.toUpperCase()})`, 'success');
  };

  if (mode === 'history') {
    return (
      <div className="space-y-5">
        <PageHeader
          title="Export History"
          subtitle="Audit log of generated PDF, Excel, CSV, and print attendance reports."
          actions={
            <Link to="/admin/reports/generate" className="rounded-lg bg-[#0F294A] px-4 py-2 text-xs font-medium text-white">
              Generate Report
            </Link>
          }
        />
        {reportExports.length === 0 ? (
          <EmptyState title="No exports yet" description="Export any report to PDF, Excel, or CSV to log it here." />
        ) : (
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-xs text-slate-500">
                <tr>
                  <th className="p-3">Title</th>
                  <th className="p-3">Format</th>
                  <th className="p-3">Date Range</th>
                  <th className="p-3">Generated By</th>
                  <th className="p-3 text-right">Rows</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {reportExports.map((ex) => (
                  <tr key={ex.id}>
                    <td className="p-3 font-medium">{ex.title}</td>
                    <td className="p-3 font-mono text-xs uppercase">{ex.format}</td>
                    <td className="p-3 text-xs">{ex.dateRange || '—'}</td>
                    <td className="p-3 text-xs">{ex.generatedByName || ex.generatedByUid}</td>
                    <td className="p-3 text-right tabular-nums">{ex.rowCount ?? 0}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <SrecLetterheadBanner subtitle="Sri Ramakrishna Engineering College · Department of EEE · Official Reports & Roll Number Export" />

      <PageHeader
        title={mode === 'dashboard' ? 'Reports Dashboard & Generator' : 'Attendance Report Generator'}
        subtitle="Download individual student reports by roll number or export institution-wide PDF, Excel, CSV, and print tables."
        actions={
          <div className="flex flex-wrap gap-2 no-print">
            {portal !== 'student' && (
              <Link
                to={portal === 'admin' ? '/admin/attendance/overall' : '/teacher/attendance/overall'}
                className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Overall Attendance Table
              </Link>
            )}
            {portal === 'admin' && (
              <Link to="/admin/reports/history" className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium">
                Export History
              </Link>
            )}
            <button type="button" onClick={() => void handleExport('excel')} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium">
              <FileSpreadsheet className="w-3.5 h-3.5" /> Excel
            </button>
            <button type="button" onClick={() => void handleExport('csv')} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium">
              <Download className="w-3.5 h-3.5" /> CSV
            </button>
            <button type="button" onClick={() => void handleExport('pdf')} className="inline-flex items-center gap-1 rounded-lg bg-[#0F294A] px-3 py-1.5 text-xs font-medium text-white">
              <FileText className="w-3.5 h-3.5" /> PDF
            </button>
            <button type="button" onClick={() => void handleExport('print')} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium">
              <Printer className="w-3.5 h-3.5" /> Print
            </button>
          </div>
        }
      />

      {portal !== 'student' && (
        <div className="rounded-xl border-2 border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-[#0F294A] dark:text-slate-100">
                Download Student Attendance by Roll Number
              </h3>
              <p className="text-xs text-slate-500">
                Enter any student roll number (e.g. <span className="font-mono">71812503001</span> or <span className="font-mono">2503132</span>) or pick from the directory to download their attendance sheet.
              </p>
            </div>
            {matchedStudentData && (
              <div className="flex flex-wrap gap-2 no-print">
                <button
                  type="button"
                  onClick={() => void handleStudentExport('pdf')}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#0F294A] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#173B69]"
                >
                  <FileText className="w-3.5 h-3.5" /> Download Student PDF
                </button>
                <button
                  type="button"
                  onClick={() => void handleStudentExport('excel')}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-medium"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" /> Student Excel
                </button>
                <button
                  type="button"
                  onClick={() => void handleStudentExport('csv')}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-medium"
                >
                  <Download className="w-3.5 h-3.5" /> Student CSV
                </button>
                <button
                  type="button"
                  onClick={() => void handleStudentExport('print')}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-medium"
                >
                  <Printer className="w-3.5 h-3.5" /> Print
                </button>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 no-print">
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Search Roll Number or Student Name</label>
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={rollQuery}
                  onChange={(e) => setRollQuery(e.target.value)}
                  placeholder="Enter Roll No (e.g. 2503132 or 71812503001)..."
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 pl-9 pr-3 py-2 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Or Select Student Directly</label>
              <select
                value={matchedRollStudent?.id || selectedRollStudentId}
                onChange={(e) => {
                  setSelectedRollStudentId(e.target.value);
                  setRollQuery('');
                }}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
              >
                <option value="">Select student by Roll No...</option>
                {sortedActiveStudents.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.registerNumber} — {st.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {matchedStudentData ? (
            <div className="space-y-3 border-t border-slate-200 dark:border-slate-800 pt-3">
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                <div className="border-2 border-slate-900 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 p-2.5">
                  <span className="text-[10px] uppercase font-bold text-slate-500 block">Roll Number</span>
                  <span className="font-mono text-xs font-bold">{matchedStudentData.student.registerNumber}</span>
                </div>
                <div className="border-2 border-slate-900 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 p-2.5 sm:col-span-2">
                  <span className="text-[10px] uppercase font-bold text-slate-500 block">Student Name & Class</span>
                  <span className="text-xs font-bold">{matchedStudentData.student.name} · {matchedStudentData.sectionName}</span>
                </div>
                <div className="border-2 border-slate-900 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 p-2.5">
                  <span className="text-[10px] uppercase font-bold text-slate-500 block">Attended / Conducted</span>
                  <span className="font-mono text-xs font-bold tabular-nums">
                    {matchedStudentData.summary.attended} / {matchedStudentData.summary.conducted}
                  </span>
                </div>
                <div
                  className={`border-2 border-slate-900 dark:border-slate-700 p-2.5 text-white ${
                    matchedStudentData.summary.conducted === 0
                      ? 'bg-slate-700'
                      : matchedStudentData.summary.percentage >= settings.minAttendancePercent
                      ? 'bg-emerald-800'
                      : 'bg-red-800'
                  }`}
                >
                  <span className="text-[10px] uppercase font-bold text-white/80 block">Overall %</span>
                  <span className="font-mono text-sm font-bold tabular-nums">{matchedStudentData.summary.percentage}%</span>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full border-collapse border-2 border-slate-900 dark:border-slate-600 text-xs">
                  <thead>
                    <tr className="bg-[#0F294A] text-white">
                      <th className="border-2 border-slate-900 px-2.5 py-1 text-left">Course Code</th>
                      <th className="border-2 border-slate-900 px-2.5 py-1 text-left">Subject Name</th>
                      <th className="border-2 border-slate-900 px-2.5 py-1 text-right">Conducted</th>
                      <th className="border-2 border-slate-900 px-2.5 py-1 text-right">Attended</th>
                      <th className="border-2 border-slate-900 px-2.5 py-1 text-right">Missed</th>
                      <th className="border-2 border-slate-900 px-2.5 py-1 text-right">%</th>
                    </tr>
                  </thead>
                  <tbody>
                    {matchedStudentData.subjectBreakdown.map((item) => (
                      <tr key={item.subject.id} className="bg-white dark:bg-slate-900">
                        <td className="border-2 border-slate-900 dark:border-slate-700 px-2.5 py-1 font-mono font-bold">
                          {item.subject.code}
                        </td>
                        <td className="border-2 border-slate-900 dark:border-slate-700 px-2.5 py-1">
                          {item.subject.name}
                        </td>
                        <td className="border-2 border-slate-900 dark:border-slate-700 px-2.5 py-1 text-right tabular-nums">
                          {item.conducted}
                        </td>
                        <td className="border-2 border-slate-900 dark:border-slate-700 px-2.5 py-1 text-right tabular-nums">
                          {item.attended}
                        </td>
                        <td className="border-2 border-slate-900 dark:border-slate-700 px-2.5 py-1 text-right tabular-nums">
                          {item.missed}
                        </td>
                        <td className="border-2 border-slate-900 dark:border-slate-700 px-2.5 py-1 text-right font-bold tabular-nums">
                          {item.percentage}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {matchedStudentData.studentRecs.length > 0 && (
                <div className="overflow-x-auto">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-slate-600 dark:text-slate-400 mb-1">
                    Period-Wise Attendance History ({matchedStudentData.studentRecs.length} entries)
                  </p>
                  <table className="w-full border-collapse border-2 border-slate-900 dark:border-slate-600 text-xs">
                    <thead>
                      <tr className="bg-slate-800 text-white">
                        <th className="border-2 border-slate-900 px-2 py-1 text-left">Date</th>
                        <th className="border-2 border-slate-900 px-2 py-1 text-center">Period</th>
                        <th className="border-2 border-slate-900 px-2 py-1 text-left">Subject</th>
                        <th className="border-2 border-slate-900 px-2 py-1 text-center">Status</th>
                        <th className="border-2 border-slate-900 px-2 py-1 text-left">Remarks</th>
                      </tr>
                    </thead>
                    <tbody>
                      {matchedStudentData.studentRecs.slice(0, 25).map((r) => (
                        <tr key={r.id}>
                          <td className="border-2 border-slate-900 dark:border-slate-700 px-2 py-1 font-mono">{r.date}</td>
                          <td className="border-2 border-slate-900 dark:border-slate-700 px-2 py-1 text-center font-mono">
                            P{r.periodNumber}
                          </td>
                          <td className="border-2 border-slate-900 dark:border-slate-700 px-2 py-1">
                            {r.subjectCode} · {r.subjectName}
                          </td>
                          <td className="border-2 border-slate-900 dark:border-slate-700 px-2 py-1 text-center">
                            <StatusLabel status={r.status} />
                          </td>
                          <td className="border-2 border-slate-900 dark:border-slate-700 px-2 py-1 text-slate-500">
                            {r.remarks || '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ) : rollQuery.trim() ? (
            <p className="text-xs text-red-600 dark:text-red-400">
              No student matched roll number or name &ldquo;{rollQuery}&rdquo;.
            </p>
          ) : null}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 no-print">
        <div>
          <label className="block text-xs font-medium text-slate-500 mb-1">Report Type</label>
          <select
            value={reportType}
            onChange={(e) => setReportType(e.target.value)}
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
          >
            {REPORT_TYPES.map((rt) => (
              <option key={rt.id} value={rt.id}>
                {rt.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-500 mb-1">Reference Date</label>
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
          />
        </div>
        {portal !== 'student' && (
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Section Scope</label>
            <select
              value={sectionFilter}
              onChange={(e) => setSectionFilter(e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
            >
              <option value="">All Sections</option>
              {sections.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
        <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold">{previewPayload.title}</p>
            <p className="text-xs text-slate-500">{settings.institutionName} · {previewPayload.dateRange}</p>
          </div>
          <span className="text-xs text-slate-500 tabular-nums">{previewPayload.rows.length} rows</span>
        </div>
        {previewPayload.rows.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">No data rows match the selected report parameters.</p>
        ) : (
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/60">
              <tr>
                {previewPayload.columns.map((c) => (
                  <th key={c} className="p-3 font-semibold">{c}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {previewPayload.rows.map((row, rIdx) => (
                <tr key={rIdx}>
                  {row.map((cell, cIdx) => (
                    <td key={cIdx} className="p-3 tabular-nums">{cell}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export const NotificationsPortalPage: React.FC<{ portal: PortalRole }> = ({ portal }) => {
  const { notifications, markNotificationRead } = useData();
  const unread = notifications.filter((n) => !n.isRead);

  const markAll = async () => {
    await Promise.all(unread.map((n) => markNotificationRead(n.id)));
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Notifications"
        subtitle={`${unread.length} unread alert(s) · Real-time updates`}
        actions={
          <div className="flex gap-2">
            <Link to={`/${portal}/announcements`} className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-medium">
              Announcements
            </Link>
            {unread.length > 0 && (
              <button type="button" onClick={() => void markAll()} className="rounded-lg bg-[#0F294A] px-3 py-2 text-xs font-medium text-white">
                Mark All Read
              </button>
            )}
          </div>
        }
      />
      {notifications.length === 0 ? (
        <EmptyState title="No notifications" description="Attendance reminders, shortage warnings, and request updates appear here." />
      ) : (
        <div className="space-y-2.5">
          {notifications.map((n) => (
            <div
              key={n.id}
              className={`rounded-lg border p-4 flex items-start justify-between gap-4 ${
                n.isRead
                  ? 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
                  : 'border-blue-200 dark:border-blue-800 bg-blue-50/50 dark:bg-blue-950/30'
              }`}
            >
              <div className="flex items-start gap-3">
                <Bell className="w-4 h-4 mt-0.5 text-[#0F294A] dark:text-blue-400 shrink-0" />
                <div>
                  <p className="text-sm font-semibold">{n.title}</p>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">{n.message}</p>
                </div>
              </div>
              {!n.isRead && (
                <button
                  type="button"
                  onClick={() => void markNotificationRead(n.id)}
                  className="text-xs font-medium text-[#0F294A] dark:text-blue-400 hover:underline whitespace-nowrap"
                >
                  Mark Read
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export const AnnouncementsPortalPage: React.FC<{ portal: PortalRole }> = ({ portal }) => {
  const { announcements, publishAnnouncement } = useData();
  const { showToast } = useToast();

  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [targetRole, setTargetRole] = useState<Announcement['targetRole']>('all');
  const [priority, setPriority] = useState<Announcement['priority']>('normal');

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    await publishAnnouncement({ title, body, targetRole, priority });
    setTitle('');
    setBody('');
    showToast('Announcement published', 'success');
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Institutional Announcements" subtitle="Official circulars, timetable updates, and attendance notices." />

      {(portal === 'admin' || portal === 'teacher') && (
        <form onSubmit={handlePublish} className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <Megaphone className="w-4 h-4" /> Publish Announcement
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <input
              type="text"
              required
              placeholder="Announcement title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="md:col-span-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
            />
            <select
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value as Announcement['targetRole'])}
              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
            >
              <option value="all">All Users</option>
              <option value="teacher">Teachers Only</option>
              <option value="student">Students Only</option>
            </select>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as Announcement['priority'])}
              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
            >
              <option value="normal">Normal Priority</option>
              <option value="important">Important</option>
              <option value="urgent">Urgent</option>
            </select>
          </div>
          <textarea
            required
            rows={2}
            placeholder="Write announcement message..."
            value={body}
            onChange={(e) => setBody(e.target.value)}
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
          />
          <button type="submit" className="rounded-lg bg-[#0F294A] px-4 py-2 text-xs font-medium text-white">
            Publish Notice
          </button>
        </form>
      )}

      {announcements.length === 0 ? (
        <EmptyState title="No announcements" description="Published institutional circulars appear here." />
      ) : (
        <div className="space-y-3">
          {announcements.map((a) => (
            <div key={a.id} className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-sm font-semibold">{a.title}</h4>
                <span className="text-xs text-slate-500 capitalize">
                  Audience: {a.targetRole} · {a.priority}
                </span>
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-300 mt-1.5">{a.body}</p>
              <p className="text-[11px] text-slate-400 mt-2">Published by {a.publishedByName || 'Administration'}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export const AdminUsersPage: React.FC = () => {
  const { users, teachers, students, sections, upsertDoc } = useData();
  const { showToast } = useToast();

  const [selectedTeacherId, setSelectedTeacherId] = useState('');
  const [teacherUsernameOrEmail, setTeacherUsernameOrEmail] = useState('');
  const [teacherDisplayName, setTeacherDisplayName] = useState('');
  const [teacherPassword, setTeacherPassword] = useState('');
  const [creatingTeacher, setCreatingTeacher] = useState(false);

  const updateUser = async (uid: string, patch: Record<string, unknown>) => {
    const existing = users.find((u) => u.uid === uid);
    if (!existing) return;
    await upsertDoc('users', { ...existing, id: uid, ...patch });
    showToast('User updated', 'success');
  };

  const handleSelectTeacherProfile = (tid: string) => {
    setSelectedTeacherId(tid);
    const t = teachers.find((x) => x.id === tid);
    if (t) {
      setTeacherUsernameOrEmail(t.email);
      setTeacherDisplayName(t.name);
    }
  };

  const handleCreateTeacherAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    const rawIdentifier = teacherUsernameOrEmail.trim();
    if (!rawIdentifier || teacherPassword.length < 8) {
      showToast('Invalid credentials', 'warning', 'Provide a username/email and password of at least 8 characters.');
      return;
    }

    const matchedTeacher =
      teachers.find((t) => t.id === selectedTeacherId) ||
      teachers.find(
        (t) =>
          t.email.toLowerCase() === rawIdentifier.toLowerCase() ||
          t.name.toLowerCase().includes(rawIdentifier.toLowerCase())
      );

    const resolvedEmail = rawIdentifier.includes('@')
      ? rawIdentifier.toLowerCase()
      : `${rawIdentifier.toLowerCase().replace(/[^a-z0-9._-]/g, '')}@srec.ac.in`;

    const resolvedName =
      teacherDisplayName.trim() || matchedTeacher?.name || rawIdentifier;

    setCreatingTeacher(true);
    try {
      const { uid, needsEmailConfirm } = await provisionEmailPasswordAccount(
        resolvedEmail,
        teacherPassword,
        {
          role: 'teacher',
          teacher_id: matchedTeacher?.id || '',
          full_name: resolvedName,
        }
      );

      await upsertDoc('users', {
        id: uid,
        uid,
        email: resolvedEmail,
        displayName: resolvedName,
        role: 'teacher',
        teacherId: matchedTeacher?.id || '',
        employeeId: matchedTeacher?.employeeId || '',
        departmentId: matchedTeacher?.departmentId || 'dept_eee',
        sectionId: matchedTeacher?.assignedSectionIds?.[0] || '',
        assignedSectionIds: matchedTeacher?.assignedSectionIds || [],
        isActive: true,
        theme: 'light',
        language: 'en-IN',
        notificationsEnabled: true,
      });

      if (matchedTeacher && matchedTeacher.email.toLowerCase() !== resolvedEmail) {
        await upsertDoc('teachers', {
          ...matchedTeacher,
          email: resolvedEmail,
        });
      }

      setTeacherPassword('');
      showToast(
        'Teacher login account created',
        needsEmailConfirm ? 'warning' : 'success',
        needsEmailConfirm
          ? `Account created for ${resolvedEmail}. Disable "Confirm email" in Supabase Auth → Providers → Email so the teacher can sign in immediately.`
          : `Teacher can now sign in at /login/teacher using "${resolvedEmail}" or their name.`
      );
    } catch (err) {
      showToast(
        'Unable to create teacher account',
        'error',
        err instanceof Error ? err.message : 'Check Supabase Email provider settings.'
      );
    } finally {
      setCreatingTeacher(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="User Account Management"
        subtitle="Create faculty login credentials, manage roles, and link accounts to Teacher or Student records."
        actions={
          <Link to="/admin/permissions" className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-medium">
            Roles & Permissions
          </Link>
        }
      />

      <form
        onSubmit={handleCreateTeacherAccount}
        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
      >
        <div className="flex items-center gap-2">
          <UserPlus className="w-4 h-4 text-[#0F294A] dark:text-blue-400" />
          <h3 className="text-sm font-semibold">Create Teacher Login Account (Username / Email & Password)</h3>
        </div>
        <p className="text-xs text-slate-500">
          Only administrators provision faculty logins. Students sign in directly via Google using their <span className="font-mono">@srec.ac.in</span> email address.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Faculty Profile</label>
            <select
              value={selectedTeacherId}
              onChange={(e) => handleSelectTeacherProfile(e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
            >
              <option value="">Select Faculty (optional)...</option>
              {teachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} ({t.employeeId})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Username or Faculty Email</label>
            <input
              type="text"
              required
              value={teacherUsernameOrEmail}
              onChange={(e) => setTeacherUsernameOrEmail(e.target.value)}
              placeholder="e.g. Balamurugan or balamurugan.k@srec.ac.in"
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Display Name</label>
            <input
              type="text"
              value={teacherDisplayName}
              onChange={(e) => setTeacherDisplayName(e.target.value)}
              placeholder="e.g. Dr. K. Balamurugan"
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Initial Password (min 8 chars)</label>
            <input
              type="password"
              required
              minLength={8}
              value={teacherPassword}
              onChange={(e) => setTeacherPassword(e.target.value)}
              placeholder="Enter password..."
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={creatingTeacher}
          className="inline-flex items-center gap-2 rounded-lg bg-[#0F294A] px-4 py-2 text-xs font-medium text-white hover:bg-[#173B69] disabled:opacity-60"
        >
          <UserPlus className="w-3.5 h-3.5" />
          {creatingTeacher ? 'Creating Account...' : 'Create Teacher Login Account'}
        </button>
      </form>

      {users.length === 0 ? (
        <EmptyState title="No user accounts found" description="Users appear automatically upon Google or Email sign-in or once provisioned above." />
      ) : (
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/60">
              <tr>
                <th className="p-3">User</th>
                <th className="p-3">Role</th>
                <th className="p-3">Linked Profile</th>
                <th className="p-3">Section</th>
                <th className="p-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {users.map((u) => (
                <tr key={u.uid}>
                  <td className="p-3">
                    <p className="font-medium text-sm">{u.displayName}</p>
                    <p className="text-slate-500">{u.email}</p>
                  </td>
                  <td className="p-3">
                    <select
                      value={u.role}
                      onChange={(e) => void updateUser(u.uid, { role: e.target.value as UserRole })}
                      className="rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1"
                    >
                      <option value="admin">Admin</option>
                      <option value="teacher">Teacher</option>
                      <option value="student">Student</option>
                    </select>
                  </td>
                  <td className="p-3">
                    {u.role === 'teacher' ? (
                      <select
                        value={u.teacherId || ''}
                        onChange={(e) => void updateUser(u.uid, { teacherId: e.target.value })}
                        className="rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1"
                      >
                        <option value="">Select Teacher</option>
                        {teachers.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.employeeId} — {t.name}
                          </option>
                        ))}
                      </select>
                    ) : u.role === 'student' ? (
                      <select
                        value={u.studentId || ''}
                        onChange={(e) => {
                          const st = students.find((x) => x.id === e.target.value);
                          void updateUser(u.uid, {
                            studentId: e.target.value,
                            sectionId: st?.sectionId || u.sectionId || '',
                          });
                        }}
                        className="rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1"
                      >
                        <option value="">Select Student</option>
                        {students.map((st) => (
                          <option key={st.id} value={st.id}>
                            {st.registerNumber} — {st.name}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <span className="text-slate-500">Full Admin Access</span>
                    )}
                  </td>
                  <td className="p-3">
                    <select
                      value={u.sectionId || ''}
                      onChange={(e) => void updateUser(u.uid, { sectionId: e.target.value })}
                      className="rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1"
                    >
                      <option value="">—</option>
                      {sections.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="p-3">
                    <button
                      type="button"
                      onClick={() => void updateUser(u.uid, { isActive: !u.isActive })}
                      className={`rounded border px-2.5 py-1 font-medium ${
                        u.isActive
                          ? 'border-emerald-200 text-emerald-700 dark:text-emerald-400'
                          : 'border-red-200 text-red-600'
                      }`}
                    >
                      {u.isActive ? 'Active' : 'Suspended'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export const AdminPermissionsPage: React.FC = () => {
  const { roles, upsertDoc } = useData();
  const { showToast } = useToast();

  const defaultRoles = [
    {
      id: 'admin',
      name: 'Institution Administrator',
      description: 'Full access to academic setup, timetable, student import, overrides, audits, and backups.',
      permissions: ['manage_users', 'manage_academics', 'manage_timetable', 'review_requests', 'export_reports', 'system_settings'],
    },
    {
      id: 'teacher',
      name: 'Subject Teacher',
      description: 'Marks period attendance for assigned classes/substitutions, saves drafts, reviews section leave/corrections.',
      permissions: ['mark_attendance', 'save_draft', 'view_assigned_students', 'review_corrections', 'export_section_reports'],
    },
    {
      id: 'student',
      name: 'Student',
      description: 'Views own period/day/subject attendance, uses eligibility calculator, applies for leave/OD/corrections.',
      permissions: ['view_own_attendance', 'use_calculator', 'apply_leave_od', 'request_correction'],
    },
  ];

  const list = roles.length > 0 ? roles : defaultRoles;

  const seedRoles = async () => {
    for (const r of defaultRoles) {
      await upsertDoc('roles', r);
    }
    showToast('Role permission definitions saved', 'success');
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Roles & Permissions Matrix"
        subtitle="Role-based access controls enforced across routes and Supabase PostgreSQL Row Level Security (RLS) policies."
        actions={
          <button type="button" onClick={() => void seedRoles()} className="rounded-lg bg-[#0F294A] px-4 py-2 text-xs font-medium text-white">
            Sync Default Role Matrix
          </button>
        }
      />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {list.map((r) => (
          <div key={r.id} className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#0F294A] dark:text-blue-400" />
              <h3 className="text-sm font-semibold">{r.name}</h3>
            </div>
            <p className="text-xs text-slate-500">{r.description}</p>
            <ul className="space-y-1 text-xs text-slate-700 dark:text-slate-300 border-t border-slate-100 dark:border-slate-800 pt-3">
              {r.permissions.map((perm) => (
                <li key={perm} className="font-mono text-[11px]">• {perm}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
};

export const AdminAuditLogsPage: React.FC = () => {
  const { auditLogs } = useData();
  const [q, setQ] = useState('');

  const filtered = auditLogs.filter(
    (l) =>
      !q ||
      l.action.toLowerCase().includes(q.toLowerCase()) ||
      (l.actorEmail || '').toLowerCase().includes(q.toLowerCase()) ||
      (l.details || '').toLowerCase().includes(q.toLowerCase())
  );

  return (
    <div className="space-y-5">
      <PageHeader title="System Audit Logs" subtitle="Immutable chronological log of attendance submissions, imports, overrides, and approvals." />
      <input
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Filter logs by action, actor email, or details..."
        className="w-full max-w-md rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
      />
      {filtered.length === 0 ? (
        <EmptyState title="No audit logs found" description="Institutional actions will be recorded automatically." />
      ) : (
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/60">
              <tr>
                <th className="p-3">Action</th>
                <th className="p-3">Actor</th>
                <th className="p-3">Role</th>
                <th className="p-3">Entity</th>
                <th className="p-3">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filtered.map((l) => (
                <tr key={l.id}>
                  <td className="p-3 font-mono font-medium">{l.action}</td>
                  <td className="p-3">{l.actorEmail || l.actorUid}</td>
                  <td className="p-3 capitalize">{l.actorRole || '—'}</td>
                  <td className="p-3 font-mono">{l.entityType}</td>
                  <td className="p-3 text-slate-500">{l.details || l.entityId || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export const AdminBackupsPage: React.FC = () => {
  const {
    backups,
    createBackupSnapshot,
    settings,
    departments,
    classes,
    sections,
    subjects,
    students,
    teachers,
    timetables,
    sessions,
    records,
  } = useData();
  const { showToast } = useToast();
  const [label, setLabel] = useState(`Snapshot ${getISTDateParts().dateStr}`);

  const handleCreate = async () => {
    await createBackupSnapshot(label);
    showToast('Backup snapshot recorded', 'success');
  };

  const handleDownloadJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      settings,
      departments,
      classes,
      sections,
      subjects,
      students,
      teachers,
      timetables,
      sessions,
      records,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `smartattend-backup-${getISTDateParts().dateStr}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('JSON backup downloaded', 'success');
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Backup & Recovery"
        subtitle="Create audit-logged recovery checkpoints and export complete JSON institutional datasets."
        actions={
          <button
            type="button"
            onClick={handleDownloadJson}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-medium"
          >
            <Download className="w-3.5 h-3.5" /> Download Full JSON Archive
          </button>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Students" value={students.length} />
        <StatCard label="Teachers" value={teachers.length} />
        <StatCard label="Attendance Sessions" value={sessions.length} />
        <StatCard label="Attendance Records" value={records.length} />
      </div>

      <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col sm:flex-row gap-3">
        <input
          type="text"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          placeholder="Backup snapshot label..."
          className="flex-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
        />
        <button
          type="button"
          onClick={() => void handleCreate()}
          className="inline-flex items-center gap-2 rounded-lg bg-[#0F294A] px-4 py-2 text-sm font-medium text-white"
        >
          <Database className="w-4 h-4" /> Record Snapshot
        </button>
      </div>

      <div className="space-y-2.5">
        {backups.map((b) => (
          <div key={b.id} className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold">{b.label}</p>
              <p className="text-xs text-slate-500 mt-0.5">{b.summary}</p>
            </div>
            <span className="font-mono text-xs text-slate-400">{b.id}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export const AdminSettingsPage: React.FC = () => {
  const { settings, saveSettings } = useData();
  const { showToast } = useToast();
  const [form, setForm] = useState(settings);
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveSettings(form);
      showToast('Institution settings saved', 'success');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <PageHeader
        title="Institution Settings & Attendance Policy"
        subtitle="Configure attendance calculation weights, working days, timezone, and maintenance mode."
      />
      <form onSubmit={handleSave} className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Institution Name</label>
            <input
              type="text"
              required
              value={form.institutionName}
              onChange={(e) => setForm({ ...form, institutionName: e.target.value })}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Timezone</label>
            <input
              type="text"
              value={form.timezone}
              onChange={(e) => setForm({ ...form, timezone: e.target.value })}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
            />
          </div>
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-500 mb-1">Institution Address</label>
          <input
            type="text"
            value={form.address || ''}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Minimum Attendance %</label>
            <input
              type="number"
              min={1}
              max={100}
              value={form.minAttendancePercent}
              onChange={(e) => setForm({ ...form, minAttendancePercent: Number(e.target.value) || 75 })}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Periods Per Day</label>
            <input
              type="number"
              min={1}
              max={12}
              value={form.periodsPerDay}
              onChange={(e) => setForm({ ...form, periodsPerDay: Number(e.target.value) || 8 })}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Late Attendance Weight</label>
            <input
              type="number"
              step="0.25"
              min={0}
              max={1}
              value={form.lateWeight ?? 1}
              onChange={(e) => setForm({ ...form, lateWeight: Number(e.target.value) })}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm tabular-nums"
            />
          </div>
        </div>

        <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-sm">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={form.lateCountsAsPresent ?? true}
              onChange={(e) => setForm({ ...form, lateCountsAsPresent: e.target.checked })}
            />
            <span>Count Late (L) as attended using weight above</span>
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={form.onDutyCountsAsPresent ?? true}
              onChange={(e) => setForm({ ...form, onDutyCountsAsPresent: e.target.checked })}
            />
            <span>Count On-Duty (OD) as attended</span>
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={form.leaveCountsAsPresent ?? false}
              onChange={(e) => setForm({ ...form, leaveCountsAsPresent: e.target.checked })}
            />
            <span>Count Approved Leave (LV) as attended</span>
          </label>
          <label className="flex items-center gap-2 text-amber-700 dark:text-amber-400 font-medium">
            <input
              type="checkbox"
              checked={form.maintenanceMode ?? false}
              onChange={(e) => setForm({ ...form, maintenanceMode: e.target.checked })}
            />
            <span>Enable Maintenance Mode (redirects non-admin users to /maintenance)</span>
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-3">
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-[#0F294A] px-5 py-2 text-sm font-medium text-white hover:bg-[#173B69]"
          >
            {saving ? 'Saving...' : 'Save Institutional Policy'}
          </button>
        </div>
      </form>
    </div>
  );
};

export const ProfileSettingsHelpPage: React.FC<{
  portal: PortalRole;
  section: 'profile' | 'settings' | 'help';
}> = ({ portal, section }) => {
  const { profile, authUser } = useAuth();
  const { theme, setTheme } = useTheme();
  const { settings, saveSettings, upsertDoc } = useData();
  const { showToast } = useToast();
  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [language, setLanguage] = useState(profile?.language || 'en-IN');
  const [newMasterKey, setNewMasterKey] = useState('');
  const [savingMasterKey, setSavingMasterKey] = useState(false);

  if (section === 'help') {
    return (
      <div className="space-y-5 max-w-3xl">
        <PageHeader title="Portal Help & Documentation" subtitle="Quick operational guides for A T T E N I X workflows." />
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4 text-sm text-slate-600 dark:text-slate-300">
          <div>
            <h3 className="font-semibold text-slate-900 dark:text-slate-100">Independent Subject Teacher Marking</h3>
            <p className="mt-1">Every scheduled period generates a session tied to its assigned subject teacher or approved substitute. Submitting locks counts atomically and updates daily, subject, monthly, and semester views immediately.</p>
          </div>
          <div>
            <h3 className="font-semibold text-slate-900 dark:text-slate-100">Attendance Status Codes</h3>
            <p className="mt-1">P (Present), A (Absent), OD (On Duty), Sus (Suspended), and NM (Not Marked / Pending submission).</p>
          </div>
          <div>
            <h3 className="font-semibold text-slate-900 dark:text-slate-100">Support Contact</h3>
            <p className="mt-1">For account linking or timetable overrides, contact your department administrator or visit the public Help Center.</p>
          </div>
        </div>
      </div>
    );
  }

  if (section === 'settings') {
    return (
      <div className="space-y-5 max-w-xl">
        <PageHeader title="Account Preferences" subtitle="Customize appearance and notification settings." />
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-2">Interface Theme</label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setTheme('light')}
                className={`rounded-lg px-4 py-2 text-xs font-medium border ${
                  theme === 'light' ? 'bg-[#0F294A] text-white border-[#0F294A]' : 'border-slate-200 dark:border-slate-700'
                }`}
              >
                Light Mode
              </button>
              <button
                type="button"
                onClick={() => setTheme('dark')}
                className={`rounded-lg px-4 py-2 text-xs font-medium border ${
                  theme === 'dark' ? 'bg-[#0F294A] text-white border-[#0F294A]' : 'border-slate-200 dark:border-slate-700'
                }`}
              >
                Dark Mode
              </button>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Locale</label>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
            >
              <option value="en-IN">English (India · IST)</option>
              <option value="en-US">English (International)</option>
            </select>
          </div>
          <button
            type="button"
            onClick={async () => {
              if (profile) {
                await upsertDoc('users', { ...profile, id: profile.uid, theme, language });
                showToast('Preferences saved', 'success');
              }
            }}
            className="rounded-lg bg-[#0F294A] px-4 py-2 text-xs font-medium text-white"
          >
            Save Preferences
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5 max-w-2xl">
      <PageHeader title="My Profile" subtitle={`Portal Role: ${portal.toUpperCase()}`} />
      <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col sm:flex-row gap-6 items-start">
        <img
          src={academicPortrait}
          alt="Academic profile avatar"
          className="w-24 h-24 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
          referrerPolicy="no-referrer"
        />
        <div className="flex-1 space-y-3 w-full">
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Display Name</label>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="rounded-lg border border-slate-100 dark:border-slate-800 p-3">
              <span className="text-slate-500 block">Email</span>
              <span className="font-medium">{authUser?.email || profile?.email}</span>
            </div>
            <div className="rounded-lg border border-slate-100 dark:border-slate-800 p-3">
              <span className="text-slate-500 block">Linked ID</span>
              <span className="font-mono font-medium">
                {profile?.teacherId || profile?.studentId || profile?.uid.slice(0, 12)}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={async () => {
              if (profile) {
                await upsertDoc('users', { ...profile, id: profile.uid, displayName });
                showToast('Profile updated', 'success');
              }
            }}
            className="rounded-lg bg-[#0F294A] px-4 py-2 text-xs font-medium text-white"
          >
            Update Profile
          </button>
        </div>
      </div>

      {portal === 'admin' && (
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
          <div className="space-y-2">
            <h3 className="text-sm font-semibold">Common Administrator Password</h3>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Attach or rotate the administrator password for your account ({authUser?.email || profile?.email}) so authorized coordinators can sign in at <span className="font-mono">/login/admin</span> using username <span className="font-mono">admin</span>.
            </p>
            <Link
              to="/change-password"
              className="inline-flex items-center rounded-lg border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              Set / Update Common Administrator Password
            </Link>
          </div>

          <div className="border-t border-slate-200 dark:border-slate-800 pt-4 space-y-3">
            <h4 className="text-sm font-semibold">Administrator Master Key</h4>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Require an institutional Master Key alongside email/username &amp; password at <span className="font-mono">/login/admin</span>. Stored securely as a SHA-256 hash in Supabase. Status:{' '}
              <strong>{settings.adminMasterKeyHash ? 'Configured' : 'Not set yet'}</strong>
            </p>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="password"
                value={newMasterKey}
                onChange={(e) => setNewMasterKey(e.target.value)}
                placeholder="Enter new Master Key (min 6 characters)..."
                className="flex-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
              />
              <button
                type="button"
                disabled={savingMasterKey}
                onClick={async () => {
                  if (newMasterKey.trim().length < 6) {
                    showToast('Master Key too short', 'warning', 'Use at least 6 characters.');
                    return;
                  }
                  setSavingMasterKey(true);
                  try {
                    const hash = await hashSecretSha256(newMasterKey);
                    await saveSettings({ ...settings, adminMasterKeyHash: hash });
                    setNewMasterKey('');
                    showToast('Administrator Master Key updated', 'success');
                  } finally {
                    setSavingMasterKey(false);
                  }
                }}
                className="rounded-lg bg-[#0F294A] px-4 py-2 text-xs font-medium text-white hover:bg-[#173B69] disabled:opacity-60"
              >
                {savingMasterKey ? 'Saving...' : 'Save Master Key'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

import React, { useMemo, useState } from 'react';
import { CalendarPlus, Trash2 } from 'lucide-react';
import { useData } from '../../contexts/DataContext';
import { useToast } from '../../contexts/ToastContext';
import { detectTimetableConflict, getISTDateParts } from '../../lib/attendanceMath';
import { PageHeader } from '../../components/UI';
import type { PeriodSlot, SlotType, TimetableSlot } from '../../types/domain';

const DAYS = [
  { id: 1, name: 'Monday' },
  { id: 2, name: 'Tuesday' },
  { id: 3, name: 'Wednesday' },
  { id: 4, name: 'Thursday' },
  { id: 5, name: 'Friday' },
  { id: 6, name: 'Saturday' },
];

export const AdminTimetableViewPage: React.FC<{ editorMode?: boolean }> = ({ editorMode = false }) => {
  const {
    settings,
    sections,
    classes,
    subjects,
    teachers,
    periods,
    timetables,
    upsertDoc,
    removeDoc,
    generateDailySessionsForDate,
  } = useData();
  const { showToast } = useToast();

  const [selectedSectionId, setSelectedSectionId] = useState(sections[0]?.id || '');
  const [selectedDay, setSelectedDay] = useState(1);
  const [selectedPeriod, setSelectedPeriod] = useState(1);
  const [subjectId, setSubjectId] = useState(subjects[0]?.id || '');
  const [teacherId, setTeacherId] = useState(teachers[0]?.id || '');
  const [slotType, setSlotType] = useState<SlotType>('regular');
  const [room, setRoom] = useState('Room 302');
  const [draggedCard, setDraggedCard] = useState<{ subjectId: string; teacherId: string } | null>(null);
  const [syncDate, setSyncDate] = useState(getISTDateParts().dateStr);

  const activeSection = sections.find((s) => s.id === selectedSectionId) || sections[0];
  const activeDays = DAYS.filter((d) => settings.workingDays.includes(d.id));
  const periodNumbers = Array.from({ length: settings.periodsPerDay || 8 }, (_, i) => i + 1);

  const slotMap = useMemo(() => {
    const map = new Map<string, TimetableSlot>();
    timetables
      .filter((t) => t.sectionId === (activeSection?.id || '') && t.isActive)
      .forEach((t) => map.set(`${t.dayOfWeek}_${t.periodNumber}`, t));
    return map;
  }, [timetables, activeSection]);

  const assignSlot = async (day: number, period: number, subId: string, tchId: string, type: SlotType) => {
    if (!activeSection) {
      showToast('Select a section first', 'error');
      return;
    }
    const sub = subjects.find((s) => s.id === subId);
    const tch = teachers.find((t) => t.id === tchId);
    const per = periods.find((p) => p.periodNumber === period);
    const slotId = `tt_${activeSection.id}_d${day}_p${period}`.replace(/[^a-zA-Z0-9_-]/g, '_');

    const candidate: TimetableSlot = {
      id: slotId,
      sectionId: activeSection.id,
      classId: activeSection.classId,
      departmentId: activeSection.departmentId,
      dayOfWeek: day,
      periodNumber: period,
      subjectId: sub?.id || '',
      subjectCode: sub?.code || '',
      subjectName: sub?.name || (type === 'free' ? 'Free Period' : type.toUpperCase()),
      teacherId: tch?.id || '',
      teacherName: tch?.name || '',
      slotType: type,
      startTime: per?.startTime || '08:45',
      endTime: per?.endTime || '09:35',
      room,
      isActive: true,
    };

    const conflict = detectTimetableConflict(
      candidate,
      timetables.filter((t) => t.id !== slotId)
    );
    if (conflict.hasConflict) {
      showToast('Timetable Conflict Prevented', 'error', conflict.reason || '');
      return;
    }

    await upsertDoc('timetables', candidate);
    showToast(`Saved Day ${day} Period ${period}`, 'success');
  };

  const handleManualAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    await assignSlot(selectedDay, selectedPeriod, subjectId, teacherId, slotType);
  };

  const handleGenerateSessions = async () => {
    const count = await generateDailySessionsForDate(syncDate);
    showToast(
      count > 0
        ? `Generated ${count} attendance sessions for ${syncDate}`
        : `No new sessions needed for ${syncDate}`,
      'info'
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={editorMode ? 'Visual Weekly Timetable Editor' : 'Timetable Management'}
        subtitle="Monday–Saturday schedule with automatic teacher conflict prevention (Asia/Kolkata)"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="date"
              value={syncDate}
              onChange={(e) => setSyncDate(e.target.value)}
              className="rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs bg-white dark:bg-slate-900"
            />
            <button
              type="button"
              onClick={handleGenerateSessions}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F294A] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#173B69]"
            >
              <CalendarPlus className="w-3.5 h-3.5" />
              Generate Daily Sessions
            </button>
          </div>
        }
      />

      <div className="flex flex-wrap items-center gap-3">
        <select
          value={activeSection?.id || ''}
          onChange={(e) => setSelectedSectionId(e.target.value)}
          className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
        >
          {sections.map((s) => (
            <option key={s.id} value={s.id}>
              {classes.find((c) => c.id === s.classId)?.name || ''} — {s.name}
            </option>
          ))}
        </select>
      </div>

      {editorMode && (
        <div className="grid lg:grid-cols-12 gap-5">
          <div className="lg:col-span-4 min-w-0 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
            <h2 className="text-sm font-semibold">Assign Slot or Drag Palette</h2>
            <form onSubmit={handleManualAssign} className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <select value={selectedDay} onChange={(e) => setSelectedDay(Number(e.target.value))} className="rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-2 text-xs bg-white dark:bg-slate-800">
                  {activeDays.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
                <select value={selectedPeriod} onChange={(e) => setSelectedPeriod(Number(e.target.value))} className="rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-2 text-xs bg-white dark:bg-slate-800">
                  {periodNumbers.map((p) => <option key={p} value={p}>Period {p}</option>)}
                </select>
              </div>
              <select value={subjectId} onChange={(e) => setSubjectId(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-2 text-xs bg-white dark:bg-slate-800">
                <option value="">Select Subject</option>
                {subjects.map((s) => <option key={s.id} value={s.id}>{s.code} — {s.name}</option>)}
              </select>
              <select value={teacherId} onChange={(e) => setTeacherId(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-2 text-xs bg-white dark:bg-slate-800">
                <option value="">Select Teacher</option>
                {teachers.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
              <div className="grid grid-cols-2 gap-2">
                <select value={slotType} onChange={(e) => setSlotType(e.target.value as SlotType)} className="rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-2 text-xs bg-white dark:bg-slate-800">
                  <option value="regular">Regular Class</option>
                  <option value="lab">Laboratory</option>
                  <option value="extra">Extra Class</option>
                  <option value="special">Special Timetable</option>
                  <option value="free">Free Period</option>
                  <option value="cancelled">Cancelled</option>
                </select>
                <input type="text" value={room} onChange={(e) => setRoom(e.target.value)} placeholder="Room" className="rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-2 text-xs bg-white dark:bg-slate-800" />
              </div>
              <button type="submit" className="w-full rounded-lg bg-[#0F294A] py-2 text-xs font-medium text-white hover:bg-[#173B69]">
                Save Timetable Slot
              </button>
            </form>

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
              <p className="text-[11px] text-slate-500 mb-2">
                Drag a subject + teacher card below onto any period cell:
              </p>
              <div className="space-y-1.5 max-h-40 overflow-y-auto">
                {subjects.map((sub) => (
                  <div
                    key={sub.id}
                    draggable
                    onDragStart={() =>
                      setDraggedCard({ subjectId: sub.id, teacherId: teacherId || teachers[0]?.id || '' })
                    }
                    className="cursor-grab rounded border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 hover:border-[#0F294A]"
                  >
                    {sub.code} — {sub.name}
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-8 min-w-0 w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
            <TimetableGrid
              activeDays={activeDays}
              periodNumbers={periodNumbers}
              slotMap={slotMap}
              periods={periods}
              editable
              onDropCell={(day, per) => {
                if (draggedCard) {
                  void assignSlot(day, per, draggedCard.subjectId, draggedCard.teacherId, 'regular');
                  setDraggedCard(null);
                }
              }}
              onSelectCell={(day, per, existing) => {
                setSelectedDay(day);
                setSelectedPeriod(per);
                if (existing?.subjectId) setSubjectId(existing.subjectId);
                if (existing?.teacherId) setTeacherId(existing.teacherId);
                if (existing?.slotType) setSlotType(existing.slotType);
              }}
              onDeleteCell={(id) => removeDoc('timetables', id)}
            />
          </div>
        </div>
      )}

      {!editorMode && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
          <TimetableGrid
            activeDays={activeDays}
            periodNumbers={periodNumbers}
            slotMap={slotMap}
            periods={periods}
            editable={false}
          />
        </div>
      )}
    </div>
  );
};

const TimetableGrid: React.FC<{
  activeDays: { id: number; name: string }[];
  periodNumbers: number[];
  slotMap: Map<string, TimetableSlot>;
  periods: PeriodSlot[];
  editable?: boolean;
  onDropCell?: (day: number, period: number) => void;
  onSelectCell?: (day: number, period: number, existing?: TimetableSlot) => void;
  onDeleteCell?: (id: string) => void;
}> = ({ activeDays, periodNumbers, slotMap, periods, editable, onDropCell, onSelectCell, onDeleteCell }) => (
  <table className="w-full text-xs border-collapse">
    <thead>
      <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60">
        <th className="py-3 px-3 text-left text-slate-500">Day</th>
        {periodNumbers.map((p) => {
          const per = periods.find((x) => x.periodNumber === p);
          return (
            <th key={p} className="py-3 px-2 text-left text-slate-500 min-w-[120px]">
              <div>P{p}</div>
              {per && <div className="text-[10px] font-normal tabular-nums">{per.startTime}–{per.endTime}</div>}
            </th>
          );
        })}
      </tr>
    </thead>
    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
      {activeDays.map((day) => (
        <tr key={day.id}>
          <td className="py-3 px-3 font-semibold whitespace-nowrap">{day.name}</td>
          {periodNumbers.map((p) => {
            const slot = slotMap.get(`${day.id}_${p}`);
            return (
              <td
                key={p}
                onDragOver={(e) => editable && e.preventDefault()}
                onDrop={() => editable && onDropCell?.(day.id, p)}
                onClick={() => editable && onSelectCell?.(day.id, p, slot)}
                className={`p-2 align-top border-l border-slate-100 dark:border-slate-800 ${editable ? 'cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40' : ''}`}
              >
                {slot ? (
                  <div className="space-y-0.5">
                    <div className="flex items-start justify-between gap-1">
                      <span className="font-semibold text-slate-900 dark:text-slate-100 leading-tight">
                        {slot.subjectCode || slot.slotType.toUpperCase()}
                      </span>
                      {editable && onDeleteCell && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteCell(slot.id);
                          }}
                          className="text-slate-400 hover:text-red-600"
                          aria-label="Clear slot"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-300 truncate">{slot.subjectName}</p>
                    <p className="text-[10px] text-slate-500 truncate">{slot.teacherName}</p>
                  </div>
                ) : (
                  <span className="text-[11px] text-slate-400">—</span>
                )}
              </td>
            );
          })}
        </tr>
      ))}
    </tbody>
  </table>
);

export const AdminPeriodConfigPage: React.FC = () => {
  const { periods, upsertDoc, removeDoc } = useData();
  const { showToast } = useToast();
  const [periodNumber, setPeriodNumber] = useState(periods.length + 1);
  const [label, setLabel] = useState(`Period ${periods.length + 1}`);
  const [startTime, setStartTime] = useState('08:45');
  const [endTime, setEndTime] = useState('09:35');
  const [type, setType] = useState<PeriodSlot['type']>('class');

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const id = `p${periodNumber}`;
    await upsertDoc('periods', {
      id,
      periodNumber: Number(periodNumber),
      label: label.trim(),
      startTime,
      endTime,
      type,
      isActive: true,
    });
    showToast('Period timing saved', 'success');
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Period Configuration" subtitle="Configure bell timings, lunch breaks, interval breaks, and laboratory slots" />
      <form onSubmit={handleSave} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-wrap gap-3 items-end">
        <div>
          <label className="block text-xs font-medium mb-1">Period #</label>
          <input type="number" min={1} max={16} value={periodNumber} onChange={(e) => setPeriodNumber(Number(e.target.value))} className="w-20 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-2 text-xs bg-white dark:bg-slate-800" />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Label</label>
          <input type="text" required value={label} onChange={(e) => setLabel(e.target.value)} className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs bg-white dark:bg-slate-800" />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Start</label>
          <input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} className="rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-2 text-xs bg-white dark:bg-slate-800" />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">End</label>
          <input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} className="rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-2 text-xs bg-white dark:bg-slate-800" />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Type</label>
          <select value={type} onChange={(e) => setType(e.target.value as PeriodSlot['type'])} className="rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-2 text-xs bg-white dark:bg-slate-800">
            <option value="class">Class</option>
            <option value="lab">Lab</option>
            <option value="break">Interval Break</option>
            <option value="lunch">Lunch Break</option>
          </select>
        </div>
        <button type="submit" className="rounded-lg bg-[#0F294A] px-4 py-2 text-xs font-medium text-white">Save Period</button>
      </form>

      <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 text-left text-slate-500">
              <th className="py-3 px-4">#</th>
              <th className="py-3 px-4">Label</th>
              <th className="py-3 px-4">Timing (IST)</th>
              <th className="py-3 px-4">Type</th>
              <th className="py-3 px-4 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {[...periods].sort((a, b) => a.periodNumber - b.periodNumber).map((p) => (
              <tr key={p.id}>
                <td className="py-2.5 px-4 font-mono">{p.periodNumber}</td>
                <td className="py-2.5 px-4 font-medium">{p.label}</td>
                <td className="py-2.5 px-4 tabular-nums">{p.startTime} – {p.endTime}</td>
                <td className="py-2.5 px-4 capitalize">{p.type}</td>
                <td className="py-2.5 px-4 text-right">
                  <button type="button" onClick={() => removeDoc('periods', p.id)} className="text-red-600 hover:underline">Remove</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const AdminHolidayPage: React.FC = () => {
  const { holidays, upsertDoc, removeDoc } = useData();
  const { showToast } = useToast();
  const [date, setDate] = useState(getISTDateParts().dateStr);
  const [title, setTitle] = useState('');
  const [type, setType] = useState<'public' | 'institutional' | 'exam' | 'vacation'>('institutional');
  const [description, setDescription] = useState('');

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const id = `hol_${date.replace(/[^0-9]/g, '')}_${Date.now().toString(36)}`;
    await upsertDoc('holidays', { id, date, title: title.trim(), type, description: description.trim() });
    setTitle('');
    setDescription('');
    showToast('Holiday added (automatically excluded from attendance)', 'success');
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Holiday Management" subtitle="Institutional holidays are excluded from conducted periods and shortage calculations" />
      <form onSubmit={handleAdd} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-wrap gap-3 items-end">
        <div>
          <label className="block text-xs font-medium mb-1">Date</label>
          <input type="date" required value={date} onChange={(e) => setDate(e.target.value)} className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs bg-white dark:bg-slate-800" />
        </div>
        <div className="flex-1 min-w-[180px]">
          <label className="block text-xs font-medium mb-1">Holiday Title</label>
          <input type="text" required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Founders Day" className="w-full rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs bg-white dark:bg-slate-800" />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Type</label>
          <select value={type} onChange={(e) => setType(e.target.value as typeof type)} className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs bg-white dark:bg-slate-800">
            <option value="institutional">Institutional</option>
            <option value="public">Public Holiday</option>
            <option value="exam">Examination Break</option>
            <option value="vacation">Vacation</option>
          </select>
        </div>
        <button type="submit" className="rounded-lg bg-[#0F294A] px-4 py-2 text-xs font-medium text-white">Add Holiday</button>
      </form>

      <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800 text-xs">
        {holidays.map((h) => (
          <div key={h.id} className="p-4 flex items-center justify-between">
            <div>
              <p className="font-semibold">{h.title}</p>
              <p className="text-slate-500 font-mono">{h.date} · {h.type}</p>
            </div>
            <button type="button" onClick={() => removeDoc('holidays', h.id)} className="text-red-600 hover:underline">Remove</button>
          </div>
        ))}
      </div>
    </div>
  );
};

export const AdminSubstitutionsPage: React.FC = () => {
  const { substitutions, sections, subjects, teachers, sessions, upsertDoc, removeDoc } = useData();
  const { showToast } = useToast();

  const [date, setDate] = useState(getISTDateParts().dateStr);
  const [sectionId, setSectionId] = useState(sections[0]?.id || '');
  const [periodNumber, setPeriodNumber] = useState(1);
  const [subjectId, setSubjectId] = useState(subjects[0]?.id || '');
  const [originalTeacherId, setOriginalTeacherId] = useState(teachers[0]?.id || '');
  const [substituteTeacherId, setSubstituteTeacherId] = useState(teachers[1]?.id || teachers[0]?.id || '');
  const [reason, setReason] = useState('');

  const handleAssignSub = async (e: React.FormEvent) => {
    e.preventDefault();
    const orig = teachers.find((t) => t.id === originalTeacherId);
    const subTch = teachers.find((t) => t.id === substituteTeacherId);
    const subj = subjects.find((s) => s.id === subjectId);
    const sec = sections.find((s) => s.id === sectionId);
    if (!orig || !subTch || !sec) return;

    const id = `sub_${date}_${sec.id}_p${periodNumber}`.replace(/[^a-zA-Z0-9_-]/g, '_');
    await upsertDoc('substitute_assignments', {
      id,
      date,
      sectionId: sec.id,
      classId: sec.classId,
      periodNumber: Number(periodNumber),
      subjectId: subj?.id || '',
      subjectName: subj?.name || '',
      originalTeacherId: orig.id,
      originalTeacherName: orig.name,
      substituteTeacherId: subTch.id,
      substituteTeacherName: subTch.name,
      status: 'assigned',
      reason: reason.trim(),
    });

    const sessId = `${date}_${sec.id}_p${periodNumber}`.replace(/[^a-zA-Z0-9_-]/g, '_');
    const existingSess = sessions.find((s) => s.id === sessId);
    if (existingSess) {
      await upsertDoc('attendance_sessions', { ...existingSess, substituteTeacherId: subTch.id });
    }
    showToast('Substitute faculty authorized', 'success');
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Substitute Teacher Management" subtitle="Authorize a substitute faculty member to mark attendance for an absent teacher's period" />
      <form onSubmit={handleAssignSub} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 grid sm:grid-cols-3 lg:grid-cols-6 gap-3 items-end">
        <div>
          <label className="block text-xs font-medium mb-1">Date</label>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-2 text-xs bg-white dark:bg-slate-800" />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Section</label>
          <select value={sectionId} onChange={(e) => setSectionId(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-2 text-xs bg-white dark:bg-slate-800">
            {sections.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Period</label>
          <select value={periodNumber} onChange={(e) => setPeriodNumber(Number(e.target.value))} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-2 text-xs bg-white dark:bg-slate-800">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((p) => <option key={p} value={p}>P{p}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Original Teacher</label>
          <select value={originalTeacherId} onChange={(e) => setOriginalTeacherId(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-2 text-xs bg-white dark:bg-slate-800">
            {teachers.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Substitute Teacher</label>
          <select value={substituteTeacherId} onChange={(e) => setSubstituteTeacherId(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-2 text-xs bg-white dark:bg-slate-800">
            {teachers.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        </div>
        <button type="submit" className="rounded-lg bg-[#0F294A] px-4 py-2 text-xs font-medium text-white">Assign Substitute</button>
      </form>

      <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 text-left text-slate-500">
              <th className="py-3 px-4">Date / Period</th>
              <th className="py-3 px-4">Original Faculty</th>
              <th className="py-3 px-4">Substitute Faculty</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {substitutions.map((s) => (
              <tr key={s.id}>
                <td className="py-2.5 px-4 font-mono">{s.date} · P{s.periodNumber}</td>
                <td className="py-2.5 px-4">{s.originalTeacherName}</td>
                <td className="py-2.5 px-4 font-medium">{s.substituteTeacherName}</td>
                <td className="py-2.5 px-4 capitalize">{s.status}</td>
                <td className="py-2.5 px-4 text-right">
                  <button type="button" onClick={() => removeDoc('substitute_assignments', s.id)} className="text-red-600 hover:underline">Revoke</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

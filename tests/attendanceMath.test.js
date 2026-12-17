import { describe, expect, it } from "vitest";
import {
  calculateAttendanceTarget,
  computeAttendanceSummary,
  computeLectureHoursSummary,
  detectCurrentPeriod,
  detectTimetableConflict,
  filterRosterForAttendanceSlot,
  getISTDateParts,
  getPeriodDurationMinutes
} from "../src/lib/attendanceMath";
describe("attendanceMath", () => {
  it("excludes holidays, cancelled sessions, and unmarked (NM) entries from conducted denominator", () => {
    const sessions = /* @__PURE__ */ new Map([
      ["s1", { id: "s1", date: "2026-09-01", periodNumber: 1, subjectId: "sub1", teacherId: "t1", classId: "c1", sectionId: "sec1", submissionStatus: "submitted" }],
      ["s2", { id: "s2", date: "2026-09-01", periodNumber: 2, subjectId: "sub1", teacherId: "t1", classId: "c1", sectionId: "sec1", submissionStatus: "cancelled" }],
      ["s3", { id: "s3", date: "2026-09-02", periodNumber: 1, subjectId: "sub1", teacherId: "t1", classId: "c1", sectionId: "sec1", submissionStatus: "submitted" }],
      ["s4", { id: "s4", date: "2026-09-03", periodNumber: 1, subjectId: "sub1", teacherId: "t1", classId: "c1", sectionId: "sec1", submissionStatus: "pending" }]
    ]);
    const holidays = /* @__PURE__ */ new Set(["2026-09-02"]);
    const records = [
      { id: "r1", sessionId: "s1", date: "2026-09-01", periodNumber: 1, subjectId: "sub1", teacherId: "t1", sectionId: "sec1", studentId: "stu1", status: "P", recordedByUid: "u1" },
      { id: "r2", sessionId: "s2", date: "2026-09-01", periodNumber: 2, subjectId: "sub1", teacherId: "t1", sectionId: "sec1", studentId: "stu1", status: "A", recordedByUid: "u1" },
      { id: "r3", sessionId: "s3", date: "2026-09-02", periodNumber: 1, subjectId: "sub1", teacherId: "t1", sectionId: "sec1", studentId: "stu1", status: "A", recordedByUid: "u1" },
      { id: "r4", sessionId: "s4", date: "2026-09-03", periodNumber: 1, subjectId: "sub1", teacherId: "t1", sectionId: "sec1", studentId: "stu1", status: "NM", recordedByUid: "u1" }
    ];
    const summary = computeAttendanceSummary(records, { minAttendancePercent: 75 }, sessions, holidays);
    expect(summary.conducted).toBe(1);
    expect(summary.attended).toBe(1);
    expect(summary.notMarked).toBe(1);
    expect(summary.percentage).toBe(100);
    expect(summary.provisional).toBe(true);
  });
  it("calculates safe skip margin, shortage recovery, zero-conducted, and unreachable targets", () => {
    const safe = calculateAttendanceTarget({
      conducted: 40,
      attended: 36,
      requiredPercentage: 75,
      futureTotalClasses: 4,
      futureAttendedClasses: 4
    });
    expect(safe.status).toBe("safe");
    expect(safe.currentPercentage).toBe(90);
    expect(safe.canSkip).toBe(8);
    const shortage = calculateAttendanceTarget({
      conducted: 20,
      attended: 12,
      requiredPercentage: 75,
      futureTotalClasses: 12,
      futureAttendedClasses: 12
    });
    expect(shortage.status).toBe("shortage");
    expect(shortage.additionalNeeded).toBe(12);
    expect(shortage.projectedPercentage).toBe(75);
    const zero = calculateAttendanceTarget({
      conducted: 0,
      attended: 0,
      requiredPercentage: 75,
      futureTotalClasses: 0,
      futureAttendedClasses: 0
    });
    expect(zero.status).toBe("provisional_zero");
    expect(zero.provisional).toBe(true);
    const unreachable = calculateAttendanceTarget({
      conducted: 10,
      attended: 9,
      requiredPercentage: 100,
      futureTotalClasses: 5,
      futureAttendedClasses: 5
    });
    expect(unreachable.status).toBe("unreachable");
  });
  it("detects section and teacher timetable clashes", () => {
    const existing = [
      {
        id: "slot_1",
        sectionId: "sec_a",
        classId: "cls_1",
        dayOfWeek: 1,
        periodNumber: 2,
        subjectId: "sub_1",
        subjectName: "Discrete Math",
        teacherId: "tch_1",
        teacherName: "Prof. Arvind",
        slotType: "regular",
        isActive: true
      }
    ];
    const sameTeacherOtherSection = detectTimetableConflict(
      { id: "slot_2", sectionId: "sec_b", teacherId: "tch_1", dayOfWeek: 1, periodNumber: 2, slotType: "regular" },
      existing
    );
    expect(sameTeacherOtherSection.hasConflict).toBe(true);
    const freeSlot = detectTimetableConflict(
      { id: "slot_3", sectionId: "sec_b", teacherId: "tch_2", dayOfWeek: 1, periodNumber: 2, slotType: "regular" },
      existing
    );
    expect(freeSlot.hasConflict).toBe(false);
  });
  it("detects IST current period accurately", () => {
    const periods = [
      { id: "p1", periodNumber: 1, label: "Period 1", startTime: "08:45", endTime: "09:35", type: "class", isActive: true },
      { id: "p2", periodNumber: 2, label: "Period 2", startTime: "09:35", endTime: "10:25", type: "class", isActive: true }
    ];
    const dt = /* @__PURE__ */ new Date("2026-09-10T03:30:00Z");
    const ist = getISTDateParts(dt);
    expect(ist.timeStr).toBe("09:00");
    const active = detectCurrentPeriod(periods, dt);
    expect(active?.periodNumber).toBe(1);
  });
  it("calculates total lecture hours and attended hours from timetable timings from effective date", () => {
    expect(getPeriodDurationMinutes("08:45", "09:35")).toBe(50);
    expect(getPeriodDurationMinutes("13:10", "14:50")).toBe(100);
    const periods = [
      { id: "p1", periodNumber: 1, label: "Period 1", startTime: "08:45", endTime: "09:35", type: "class", isActive: true },
      { id: "p2", periodNumber: 2, label: "Period 2", startTime: "09:35", endTime: "10:35", type: "class", isActive: true }
    ];
    const records = [
      { id: "r0", sessionId: "s0", date: "2026-12-16", periodNumber: 1, subjectId: "sub1", sectionId: "sec1", studentId: "stu1", status: "A" },
      { id: "r1", sessionId: "s1", date: "2026-12-17", periodNumber: 1, subjectId: "sub1", sectionId: "sec1", studentId: "stu1", status: "P" },
      { id: "r2", sessionId: "s2", date: "2026-12-17", periodNumber: 2, subjectId: "sub1", sectionId: "sec1", studentId: "stu1", status: "A" }
    ];
    const hrs = computeLectureHoursSummary({
      records,
      periods,
      settings: { effectiveFromDate: "2026-12-17" },
      fromDate: "2026-12-17"
    });
    expect(hrs.conductedPeriods).toBe(2);
    expect(hrs.conductedMinutes).toBe(110);
    expect(hrs.attendedMinutes).toBe(50);
    expect(hrs.conductedHours).toBe(1.83);
    expect(hrs.attendedHours).toBe(0.83);
    expect(hrs.hoursPercentage).toBe(45.5);
  });
  it("filters Electronics Product Design (25EE2339) to the exact 36-student elective batch across EEE A & B", () => {
    const sampleStudents = [
      { id: "stu_71812503001", registerNumber: "71812503001", name: "ADHEESH V", sectionId: "sec_eee_2a", isActive: true },
      { id: "stu_71812503002", registerNumber: "71812503002", name: "AKARSHA T", sectionId: "sec_eee_2a", isActive: true },
      { id: "stu_2503132", registerNumber: "2503132", name: "SURYA NARAYANAN K S", sectionId: "sec_eee_2b", isActive: true },
      { id: "stu_2503133", registerNumber: "2503133", name: "SWATHI P", sectionId: "sec_eee_2b", isActive: true }
    ];
    const epdRoster = filterRosterForAttendanceSlot(sampleStudents, {
      sectionId: "sec_eee_2a",
      subjectId: "sub_25EE2339",
      subjectCode: "25EE2339",
      subjectName: "Electronics Product Design"
    });
    expect(epdRoster).toHaveLength(36);
    expect(epdRoster.some((s) => s.registerNumber === "71812503002")).toBe(false);
    expect(epdRoster.some((s) => s.registerNumber === "71812503133")).toBe(false);
    expect(epdRoster[0].registerNumber).toBe("71812503001");
    expect(epdRoster.some((s) => s.registerNumber === "71812503132")).toBe(true);
    expect(epdRoster[epdRoster.length - 1].registerNumber).toBe("71812503142");
  });
});

import { useState } from 'react';
import { CheckCheck } from 'lucide-react';
import { TODAY_ISO } from '../data/seedData';
import { AttendanceStatus, Role, SchoolData } from '../types';
import { calculateAttendanceRate, formatShortDate } from '../utils/format';
import { Avatar } from './Avatar';

interface AttendanceViewProps {
  data: SchoolData;
  role: Role;
  onSetStatus: (
    date: string,
    classId: string,
    studentId: string,
    status: AttendanceStatus,
    note?: string
  ) => void;
  onMarkAllPresent: (date: string, classId: string, studentIds: string[]) => void;
}

const STATUS_OPTIONS: { value: AttendanceStatus; label: string; activeClass: string }[] = [
  {
    value: 'present',
    label: 'Present',
    activeClass: 'bg-emerald-700 text-white border-emerald-700',
  },
  {
    value: 'late',
    label: 'Late',
    activeClass: 'bg-amber-600 text-white border-amber-600',
  },
  {
    value: 'absent',
    label: 'Absent',
    activeClass: 'bg-red-700 text-white border-red-700',
  },
  {
    value: 'excused',
    label: 'Excused',
    activeClass: 'bg-slate-700 text-white border-slate-700',
  },
];

export function AttendanceView({
  data,
  role,
  onSetStatus,
  onMarkAllPresent,
}: AttendanceViewProps) {
  const [selectedDate, setSelectedDate] = useState(TODAY_ISO);
  const [selectedClassId, setSelectedClassId] = useState(data.classes[0]?.id || '');

  const activeStudent = data.students.find((s) => s.id === data.activeStudentId);
  const classMap = new Map(data.classes.map((c) => [c.id, c]));

  // Student personal attendance history view
  if (role === 'student' && activeStudent) {
    const summary = calculateAttendanceRate(data.attendance, activeStudent.id);
    const historyRows: { date: string; className: string; code: string; status: AttendanceStatus; note?: string }[] = [];

    for (const [key, map] of Object.entries(data.attendance)) {
      const [date, classId] = key.split('__');
      const rec = map[activeStudent.id];
      if (!rec) continue;
      const cls = classMap.get(classId);
      historyRows.push({
        date,
        className: cls?.name || classId,
        code: cls?.code || '',
        status: rec.status,
        note: rec.note,
      });
    }
    historyRows.sort((a, b) => b.date.localeCompare(a.date));

    return (
      <div className="space-y-6">
        <div className="bg-white rounded-xl border border-slate-200 grid grid-cols-2 md:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-slate-200">
          <div className="p-5">
            <p className="text-xs font-medium text-slate-500">Attendance Rate</p>
            <p className="mt-1.5 font-mono text-3xl font-medium text-slate-900 tabular-nums">
              {summary.rate}%
            </p>
          </div>
          <div className="p-5">
            <p className="text-xs font-medium text-slate-500">Present</p>
            <p className="mt-1.5 font-mono text-3xl font-medium text-emerald-700 tabular-nums">
              {summary.present}
            </p>
          </div>
          <div className="p-5">
            <p className="text-xs font-medium text-slate-500">Late / Excused</p>
            <p className="mt-1.5 font-mono text-3xl font-medium text-amber-700 tabular-nums">
              {summary.late + summary.excused}
            </p>
          </div>
          <div className="p-5">
            <p className="text-xs font-medium text-slate-500">Absent</p>
            <p className="mt-1.5 font-mono text-3xl font-medium text-red-700 tabular-nums">
              {summary.absent}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200">
            <h2 className="font-display text-lg font-semibold text-slate-900">
              Your Attendance Log
            </h2>
          </div>
          {historyRows.length === 0 ? (
            <div className="px-6 py-10 text-center text-sm text-slate-500">
              No attendance records recorded yet.
            </div>
          ) : (
            <table className="w-full">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-left text-xs font-semibold text-slate-600">
                  <th className="px-6 py-3">Date</th>
                  <th className="px-6 py-3">Course</th>
                  <th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3 hidden sm:table-cell">Note</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {historyRows.map((row, idx) => (
                  <tr key={`${row.date}-${row.code}-${idx}`} className="hover:bg-slate-50/60">
                    <td className="px-6 py-3.5 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                      {formatShortDate(row.date)}
                    </td>
                    <td className="px-6 py-3.5">
                      <span className="font-medium text-slate-900">{row.className}</span>
                      <span className="ml-2 font-mono text-xs text-slate-400">{row.code}</span>
                    </td>
                    <td className="px-6 py-3.5 capitalize font-medium">
                      <span
                        className={
                          row.status === 'present'
                            ? 'text-emerald-700'
                            : row.status === 'late'
                              ? 'text-amber-700'
                              : row.status === 'absent'
                                ? 'text-red-700'
                                : 'text-slate-600'
                        }
                      >
                        {row.status}
                      </span>
                    </td>
                    <td className="px-6 py-3.5 text-slate-500 text-xs hidden sm:table-cell">
                      {row.note || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    );
  }

  // Teacher / Admin register view
  const effectiveClassId = data.classes.some((c) => c.id === selectedClassId)
    ? selectedClassId
    : data.classes[0]?.id || '';
  const enrolledStudents = data.students.filter((s) =>
    s.enrolledClassIds.includes(effectiveClassId)
  );
  const key = `${selectedDate}__${effectiveClassId}`;
  const records = data.attendance[key] || {};

  let present = 0;
  let late = 0;
  let absent = 0;
  let excused = 0;
  let unmarked = 0;
  for (const stu of enrolledStudents) {
    const st = records[stu.id]?.status;
    if (st === 'present') present++;
    else if (st === 'late') late++;
    else if (st === 'absent') absent++;
    else if (st === 'excused') excused++;
    else unmarked++;
  }

  const total = enrolledStudents.length;
  const pct = (count: number) => (total === 0 ? 0 : (count / total) * 100);

  return (
    <div className="space-y-6">
      {/* Controls bar */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-wrap items-end gap-4">
          <div>
            <label htmlFor="att-course" className="block text-xs font-medium text-slate-600 mb-1.5">
              Course
            </label>
            <select
              id="att-course"
              value={effectiveClassId}
              onChange={(e) => setSelectedClassId(e.target.value)}
              className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:border-[#14532D] focus:outline-none min-w-[240px]"
            >
              {data.classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code} — {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="att-date" className="block text-xs font-medium text-slate-600 mb-1.5">
              Date
            </label>
            <input
              id="att-date"
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg text-slate-900 focus:border-[#14532D] focus:outline-none"
            />
          </div>
        </div>

        <button
          type="button"
          onClick={() =>
            onMarkAllPresent(
              selectedDate,
              effectiveClassId,
              enrolledStudents.map((s) => s.id)
            )
          }
          disabled={enrolledStudents.length === 0}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#14532D] hover:bg-[#166534] disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          <CheckCheck className="w-4 h-4" />
          Mark All Present
        </button>
      </div>

      {/* Live summary bar */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <p className="font-semibold text-slate-900">
            Session Summary · {formatShortDate(selectedDate)}
          </p>
          <p className="text-xs text-slate-600 font-mono tabular-nums">
            <span className="text-emerald-700 font-medium">{present} Present</span>
            <span className="mx-2 text-slate-300">·</span>
            <span className="text-amber-700 font-medium">{late} Late</span>
            <span className="mx-2 text-slate-300">·</span>
            <span className="text-red-700 font-medium">{absent} Absent</span>
            <span className="mx-2 text-slate-300">·</span>
            <span className="text-slate-600 font-medium">{excused} Excused</span>
            {unmarked > 0 && (
              <>
                <span className="mx-2 text-slate-300">·</span>
                <span className="text-slate-400">{unmarked} Unmarked</span>
              </>
            )}
          </p>
        </div>
        <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden flex">
          <div style={{ width: `${pct(present)}%` }} className="bg-emerald-600 transition-all" />
          <div style={{ width: `${pct(late)}%` }} className="bg-amber-500 transition-all" />
          <div style={{ width: `${pct(excused)}%` }} className="bg-slate-400 transition-all" />
          <div style={{ width: `${pct(absent)}%` }} className="bg-red-600 transition-all" />
        </div>
      </div>

      {/* Register table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        {enrolledStudents.length === 0 ? (
          <div className="px-6 py-12 text-center text-sm text-slate-500">
            No students are enrolled in this course yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[740px]">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-left text-xs font-semibold text-slate-600">
                  <th className="px-6 py-3">Student</th>
                  <th className="px-4 py-3">ID</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-6 py-3">Note</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {enrolledStudents.map((stu) => {
                  const rec = records[stu.id];
                  const currentStatus = rec?.status;
                  return (
                    <tr key={stu.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-6 py-3.5">
                        <div className="flex items-center gap-3">
                          <Avatar
                            src={stu.avatarUrl}
                            name={stu.fullName}
                            initials={stu.initials}
                            size="sm"
                          />
                          <div>
                            <p className="text-sm font-medium text-slate-900">{stu.fullName}</p>
                            <p className="text-xs text-slate-500">{stu.gradeLevel}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                        {stu.studentNumber}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="inline-flex items-center gap-1" role="group" aria-label={`Attendance status for ${stu.fullName}`}>
                          {STATUS_OPTIONS.map((opt) => {
                            const active = currentStatus === opt.value;
                            return (
                              <button
                                key={opt.value}
                                type="button"
                                onClick={() =>
                                  onSetStatus(selectedDate, effectiveClassId, stu.id, opt.value)
                                }
                                className={`px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
                                  active
                                    ? opt.activeClass
                                    : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300 hover:text-slate-900'
                                }`}
                              >
                                {opt.label}
                              </button>
                            );
                          })}
                        </div>
                      </td>
                      <td className="px-6 py-3.5">
                        <input
                          type="text"
                          value={rec?.note || ''}
                          onChange={(e) =>
                            onSetStatus(
                              selectedDate,
                              effectiveClassId,
                              stu.id,
                              currentStatus || 'present',
                              e.target.value
                            )
                          }
                          placeholder="Add optional note..."
                          className="w-full max-w-[240px] px-2.5 py-1.5 text-xs border border-transparent hover:border-slate-200 focus:border-[#14532D] focus:bg-white bg-transparent rounded-md text-slate-700 placeholder:text-slate-400 focus:outline-none transition-colors"
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

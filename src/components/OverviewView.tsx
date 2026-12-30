import { useState } from 'react';
import { ArrowRight, Clock, MapPin } from 'lucide-react';
import { CAMPUS_IMAGES, TODAY_ISO } from '../data/seedData';
import { NavSection, Role, SchoolData, Weekday } from '../types';
import { calculateAttendanceRate, formatLongDate, formatShortDate, getSubmissionCounts } from '../utils/format';

interface OverviewViewProps {
  data: SchoolData;
  role: Role;
  onNavigate: (section: NavSection) => void;
  onOpenAssignment: (assignmentId: string) => void;
}

const TODAY_WEEKDAY: Weekday = 'Tue';

export function OverviewView({ data, role, onNavigate, onOpenAssignment }: OverviewViewProps) {
  const [heroFailed, setHeroFailed] = useState(false);

  const activeStudent = data.students.find((s) => s.id === data.activeStudentId);
  const classMap = new Map(data.classes.map((c) => [c.id, c]));

  const visibleClasses =
    role === 'student' && activeStudent
      ? data.classes.filter((c) => activeStudent.enrolledClassIds.includes(c.id))
      : data.classes;

  const visibleClassIds = new Set(visibleClasses.map((c) => c.id));

  const todaySlots = data.schedule
    .filter((s) => s.day === TODAY_WEEKDAY && visibleClassIds.has(s.classId))
    .sort((a, b) => a.period - b.period);

  const attendanceSummary =
    role === 'student' && activeStudent
      ? calculateAttendanceRate(data.attendance, activeStudent.id)
      : calculateAttendanceRate(data.attendance, undefined, TODAY_ISO);

  const relevantAssignments = data.assignments.filter((a) => visibleClassIds.has(a.classId));

  const pendingGradingCount = relevantAssignments.reduce((sum, a) => {
    const counts = getSubmissionCounts(a, data.students);
    return sum + counts.submitted;
  }, 0);

  const studentOpenCount = activeStudent
    ? relevantAssignments.filter((a) => {
        const sub = a.submissions[activeStudent.id];
        return !sub || sub.status === 'open';
      }).length
    : 0;

  const upcomingAssignments = [...relevantAssignments]
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
    .slice(0, 4);

  const recentAnnouncements = [...data.announcements]
    .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.postedAt.localeCompare(a.postedAt))
    .slice(0, 3);

  const greeting =
    role === 'admin'
      ? 'Good morning, Margaret'
      : role === 'student'
        ? `Good morning, ${activeStudent?.fullName.split(' ')[0] || 'Student'}`
        : 'Good morning, David';

  const heroSubtitle =
    role === 'student'
      ? `You have ${todaySlots.length} classes today and ${studentOpenCount} open assignment${studentOpenCount === 1 ? '' : 's'}.`
      : role === 'admin'
        ? `${data.students.length} students enrolled across ${data.classes.length} active courses this term.`
        : `${todaySlots.length} scheduled periods today and ${pendingGradingCount} submission${pendingGradingCount === 1 ? '' : 's'} ready for review.`;

  return (
    <div className="space-y-8">
      {/* Editorial campus hero */}
      <section className="relative rounded-xl overflow-hidden border border-slate-200 min-h-[220px] flex items-end bg-[#14532D]">
        {!heroFailed && (
          <img
            src={CAMPUS_IMAGES.hero}
            alt="Northbrook Academy campus courtyard in morning light"
            referrerPolicy="no-referrer"
            onError={() => setHeroFailed(true)}
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
        )}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-slate-950/85 via-slate-950/55 to-slate-950/20"
        />
        <div className="relative z-10 p-7 sm:p-9 max-w-2xl text-white">
          <p className="text-xs font-medium tracking-wide text-emerald-100/95">
            Winter Term 2027 · {formatLongDate(TODAY_ISO)}
          </p>
          <h1 className="mt-2 font-display text-3xl sm:text-4xl font-semibold tracking-tight leading-tight">
            {greeting}
          </h1>
          <p className="mt-2.5 text-sm sm:text-base text-slate-100/90 leading-relaxed max-w-xl">
            {heroSubtitle}
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() =>
                onNavigate(role === 'student' ? 'assignments' : role === 'admin' ? 'students' : 'attendance')
              }
              className="px-4 py-2 text-sm font-medium bg-white text-slate-900 rounded-lg hover:bg-slate-100 transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              {role === 'student'
                ? 'Open Assignments'
                : role === 'admin'
                  ? 'View Student Directory'
                  : 'Take Attendance'}
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('classes')}
              className="px-4 py-2 text-sm font-medium text-white border border-white/40 bg-white/10 hover:bg-white/20 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              View Weekly Schedule
            </button>
          </div>
        </div>
      </section>

      {/* Full-width 4-column tabular KPI strip */}
      <section
        aria-label="Key school metrics"
        className="bg-white rounded-xl border border-slate-200 grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-slate-200"
      >
        <div className="p-5 sm:p-6">
          <p className="text-xs font-medium text-slate-500">
            {role === 'student' ? 'Your Attendance' : 'Today’s Attendance'}
          </p>
          <p className="mt-2 font-mono text-3xl font-medium text-slate-900 tabular-nums">
            {attendanceSummary.rate}%
          </p>
          <p className="mt-1.5 text-xs text-slate-500 tabular-nums">
            {attendanceSummary.present} present · {attendanceSummary.late} late · {attendanceSummary.absent} absent
          </p>
        </div>

        <div className="p-5 sm:p-6">
          <p className="text-xs font-medium text-slate-500">
            {role === 'student' ? 'Current GPA' : 'Enrolled Students'}
          </p>
          <p className="mt-2 font-mono text-3xl font-medium text-slate-900 tabular-nums">
            {role === 'student' ? (activeStudent?.gpa.toFixed(2) ?? '—') : data.students.length}
          </p>
          <p className="mt-1.5 text-xs text-slate-500">
            {role === 'student'
              ? `${activeStudent?.gradeLevel || 'Grade 11'} · Homeroom ${activeStudent?.homeroom || '—'}`
              : `${data.classes.length} active courses`}
          </p>
        </div>

        <div className="p-5 sm:p-6">
          <p className="text-xs font-medium text-slate-500">
            {role === 'student' ? 'Open Assignments' : 'Ready to Grade'}
          </p>
          <p className="mt-2 font-mono text-3xl font-medium text-slate-900 tabular-nums">
            {role === 'student' ? studentOpenCount : pendingGradingCount}
          </p>
          <p className="mt-1.5 text-xs text-slate-500">
            {role === 'student'
              ? `${relevantAssignments.length} total active tasks`
              : `Across ${relevantAssignments.length} assignments`}
          </p>
        </div>

        <div className="p-5 sm:p-6">
          <p className="text-xs font-medium text-slate-500">Today’s Periods</p>
          <p className="mt-2 font-mono text-3xl font-medium text-slate-900 tabular-nums">
            {todaySlots.length}
          </p>
          <p className="mt-1.5 text-xs text-slate-500 tabular-nums">
            {todaySlots.length > 0
              ? `${todaySlots[0].startTime} – ${todaySlots[todaySlots.length - 1].endTime}`
              : 'No classes scheduled'}
          </p>
        </div>
      </section>

      {/* Main two-column balanced grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Today's Schedule */}
        <section className="xl:col-span-7 bg-white rounded-xl border border-slate-200">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-900">
                Today’s Timetable
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">Tuesday · {formatShortDate(TODAY_ISO)}</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('classes')}
              className="text-xs font-medium text-[#14532D] hover:underline whitespace-nowrap shrink-0"
            >
              Full schedule
            </button>
          </div>
          {todaySlots.length === 0 ? (
            <div className="px-6 py-10 text-center text-sm text-slate-500">
              No classes scheduled for Tuesday.
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {todaySlots.map((slot) => {
                const cls = classMap.get(slot.classId);
                if (!cls) return null;
                return (
                  <li
                    key={slot.id}
                    className="px-6 py-4 flex items-center gap-4 hover:bg-slate-50/80 transition-colors"
                  >
                    <div className="w-20 shrink-0 font-mono text-xs text-slate-600 tabular-nums">
                      <div className="font-medium text-slate-900">{slot.startTime}</div>
                      <div className="text-slate-400">{slot.endTime}</div>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-slate-900 truncate">{cls.name}</p>
                      <p className="text-xs text-slate-500 mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span className="font-mono">{cls.code}</span>
                        <span aria-hidden="true">·</span>
                        <span>{cls.teacher}</span>
                      </p>
                    </div>
                    <div className="hidden sm:flex items-center gap-1.5 text-xs text-slate-600 font-mono shrink-0">
                      <MapPin className="w-3.5 h-3.5 text-slate-400" />
                      {slot.room}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Right column: Assignments Due + Campus Notices */}
        <div className="xl:col-span-5 space-y-6">
          <section className="bg-white rounded-xl border border-slate-200">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
              <h2 className="font-display text-lg font-semibold text-slate-900">Upcoming Work</h2>
              <button
                type="button"
                onClick={() => onNavigate('assignments')}
                className="text-xs font-medium text-[#14532D] hover:underline whitespace-nowrap shrink-0"
              >
                All assignments
              </button>
            </div>
            <ul className="divide-y divide-slate-100">
              {upcomingAssignments.map((asg) => {
                const cls = classMap.get(asg.classId);
                const counts = getSubmissionCounts(asg, data.students);
                const mySub = activeStudent ? asg.submissions[activeStudent.id] : undefined;
                return (
                  <li key={asg.id}>
                    <button
                      type="button"
                      onClick={() => onOpenAssignment(asg.id)}
                      className="w-full text-left px-6 py-4 hover:bg-slate-50/80 transition-colors"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <p className="text-sm font-semibold text-slate-900 leading-snug">
                          {asg.title}
                        </p>
                        <span className="font-mono text-xs text-slate-500 whitespace-nowrap shrink-0 tabular-nums">
                          Due {formatShortDate(asg.dueDate)}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-500 flex flex-wrap items-center gap-x-2">
                        <span>{cls?.name || 'Course'}</span>
                        <span aria-hidden="true">·</span>
                        {role === 'student' ? (
                          <span
                            className={
                              mySub?.status === 'graded'
                                ? 'text-emerald-700 font-medium'
                                : mySub?.status === 'submitted'
                                  ? 'text-sky-700 font-medium'
                                  : 'text-amber-700 font-medium'
                            }
                          >
                            {mySub?.status === 'graded'
                              ? `Graded (${mySub.score}/${asg.maxPoints})`
                              : mySub?.status === 'submitted'
                                ? 'Submitted'
                                : 'Open'}
                          </span>
                        ) : (
                          <span className="tabular-nums">
                            {counts.graded} graded · {counts.submitted} pending review
                          </span>
                        )}
                      </p>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>

          <section className="bg-white rounded-xl border border-slate-200">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
              <h2 className="font-display text-lg font-semibold text-slate-900">Campus Notices</h2>
              <button
                type="button"
                onClick={() => onNavigate('announcements')}
                className="text-xs font-medium text-[#14532D] hover:underline whitespace-nowrap shrink-0"
              >
                Noticeboard
              </button>
            </div>
            <ul className="divide-y divide-slate-100">
              {recentAnnouncements.map((ann) => (
                <li key={ann.id} className="px-6 py-4">
                  <p className="text-sm font-semibold text-slate-900 leading-snug">{ann.title}</p>
                  <p className="mt-1 text-xs text-slate-500 line-clamp-2 leading-relaxed">
                    {ann.body}
                  </p>
                  <p className="mt-2 text-xs text-slate-400 flex items-center gap-2">
                    <span className={ann.category === 'Urgent' ? 'text-red-700 font-medium' : ''}>
                      {ann.category}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Clock className="w-3 h-3" />
                      {formatShortDate(ann.postedAt)}
                    </span>
                    {ann.pinned && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#14532D] font-medium">Pinned</span>
                      </>
                    )}
                  </p>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}

import { FormEvent, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { CAMPUS_IMAGES } from '../data/seedData';
import { Role, ScheduleSlot, SchoolClass, SchoolData, Weekday } from '../types';
import { ConfirmDialog } from './ConfirmDialog';
import { Modal } from './Modal';

interface ClassesViewProps {
  data: SchoolData;
  role: Role;
  onAddClass: (cls: Omit<SchoolClass, 'id'>) => void;
  onUpdateClass: (id: string, patch: Partial<Omit<SchoolClass, 'id'>>) => void;
  onDeleteClass: (id: string) => void;
  onAddSlot: (slot: Omit<ScheduleSlot, 'id'>) => void;
  onDeleteSlot: (id: string) => void;
  triggerNewClass: number;
}

const WEEKDAYS: Weekday[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
const PERIODS = [
  { period: 1, start: '08:30', end: '09:20' },
  { period: 2, start: '09:30', end: '10:20' },
  { period: 3, start: '10:40', end: '11:30' },
  { period: 4, start: '12:30', end: '13:20' },
  { period: 5, start: '13:30', end: '14:20' },
];

const COURSE_COLORS = ['#14532D', '#1E3A5F', '#0F766E', '#7C2D12', '#334155', '#1E40AF'];

export function ClassesView({
  data,
  role,
  onAddClass,
  onUpdateClass,
  onDeleteClass,
  onAddSlot,
  onDeleteSlot,
  triggerNewClass,
}: ClassesViewProps) {
  const [tab, setTab] = useState<'schedule' | 'catalog'>('schedule');
  const [libraryFailed, setLibraryFailed] = useState(false);

  const [classModalOpen, setClassModalOpen] = useState(false);
  const [editingClass, setEditingClass] = useState<SchoolClass | null>(null);
  const [lastTrigger, setLastTrigger] = useState(triggerNewClass);

  const [slotModalOpen, setSlotModalOpen] = useState(false);
  const [slotDay, setSlotDay] = useState<Weekday>('Mon');
  const [slotPeriod, setSlotPeriod] = useState<number>(1);
  const [slotClassId, setSlotClassId] = useState<string>(data.classes[0]?.id || '');
  const [slotRoom, setSlotRoom] = useState<string>('');

  const [deleteClassTarget, setDeleteClassTarget] = useState<SchoolClass | null>(null);

  // Class form state
  const [formCode, setFormCode] = useState('');
  const [formName, setFormName] = useState('');
  const [formDept, setFormDept] = useState('Mathematics');
  const [formTeacher, setFormTeacher] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formRoom, setFormRoom] = useState('');
  const [formGrade, setFormGrade] = useState('Grade 11');
  const [formCredits, setFormCredits] = useState('1.0');
  const [formDesc, setFormDesc] = useState('');
  const [formColor, setFormColor] = useState(COURSE_COLORS[0]);

  const canManage = role === 'admin' || role === 'teacher';

  if (triggerNewClass !== lastTrigger) {
    setLastTrigger(triggerNewClass);
    setEditingClass(null);
    setFormCode('');
    setFormName('');
    setFormDept('Mathematics');
    setFormTeacher('');
    setFormEmail('');
    setFormRoom('');
    setFormGrade('Grade 11');
    setFormCredits('1.0');
    setFormDesc('');
    setFormColor(COURSE_COLORS[0]);
    setClassModalOpen(true);
  }

  const activeStudent = data.students.find((s) => s.id === data.activeStudentId);
  const visibleClasses =
    role === 'student' && activeStudent
      ? data.classes.filter((c) => activeStudent.enrolledClassIds.includes(c.id))
      : data.classes;
  const visibleClassIds = new Set(visibleClasses.map((c) => c.id));
  const classMap = new Map(data.classes.map((c) => [c.id, c]));

  const openEditClass = (cls: SchoolClass) => {
    setEditingClass(cls);
    setFormCode(cls.code);
    setFormName(cls.name);
    setFormDept(cls.department);
    setFormTeacher(cls.teacher);
    setFormEmail(cls.teacherEmail);
    setFormRoom(cls.room);
    setFormGrade(cls.gradeLevel);
    setFormCredits(String(cls.credits));
    setFormDesc(cls.description);
    setFormColor(cls.colorHex);
    setClassModalOpen(true);
  };

  const handleSaveClass = (e: FormEvent) => {
    e.preventDefault();
    if (!formName.trim() || !formCode.trim()) return;
    const payload: Omit<SchoolClass, 'id'> = {
      code: formCode.trim().toUpperCase(),
      name: formName.trim(),
      department: formDept.trim() || 'General',
      teacher: formTeacher.trim() || 'Staff Instructor',
      teacherEmail: formEmail.trim() || 'faculty@northbrook.edu',
      room: formRoom.trim() || 'TBD',
      gradeLevel: formGrade.trim() || 'Grade 11',
      credits: Number(formCredits) || 1.0,
      description: formDesc.trim(),
      colorHex: formColor,
    };
    if (editingClass) {
      onUpdateClass(editingClass.id, payload);
    } else {
      onAddClass(payload);
    }
    setClassModalOpen(false);
  };

  const openAddSlot = (day: Weekday, period: number) => {
    const defaultCls = data.classes[0];
    setSlotDay(day);
    setSlotPeriod(period);
    setSlotClassId(defaultCls?.id || '');
    setSlotRoom(defaultCls?.room || '');
    setSlotModalOpen(true);
  };

  const handleSaveSlot = (e: FormEvent) => {
    e.preventDefault();
    if (!slotClassId) return;
    const periodDef = PERIODS.find((p) => p.period === slotPeriod) || PERIODS[0];
    const cls = classMap.get(slotClassId);
    onAddSlot({
      classId: slotClassId,
      day: slotDay,
      period: slotPeriod,
      startTime: periodDef.start,
      endTime: periodDef.end,
      room: slotRoom.trim() || cls?.room || 'TBD',
    });
    setSlotModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
          <button
            type="button"
            onClick={() => setTab('schedule')}
            className={`px-3.5 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
              tab === 'schedule'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Weekly Timetable
          </button>
          <button
            type="button"
            onClick={() => setTab('catalog')}
            className={`px-3.5 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
              tab === 'catalog'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Course Catalog ({visibleClasses.length})
          </button>
        </div>

        {canManage && tab === 'schedule' && (
          <button
            type="button"
            onClick={() => openAddSlot('Mon', 1)}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            Add Period
          </button>
        )}
      </div>

      {tab === 'schedule' ? (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  <th className="w-28 px-4 py-3 text-left text-xs font-semibold text-slate-600 border-r border-slate-200">
                    Period
                  </th>
                  {WEEKDAYS.map((day) => (
                    <th
                      key={day}
                      className={`px-4 py-3 text-left text-xs font-semibold border-r last:border-r-0 border-slate-200 ${
                        day === 'Tue' ? 'text-[#14532D] bg-emerald-50/50' : 'text-slate-600'
                      }`}
                    >
                      {day === 'Tue' ? 'Tuesday (Today)' : day}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {PERIODS.map((p) => (
                  <tr key={p.period}>
                    <td className="px-4 py-3 align-top bg-slate-50/50 border-r border-slate-200">
                      <p className="text-xs font-semibold text-slate-800">Period {p.period}</p>
                      <p className="mt-0.5 font-mono text-[11px] text-slate-500 tabular-nums">
                        {p.start}–{p.end}
                      </p>
                    </td>
                    {WEEKDAYS.map((day) => {
                      const slot = data.schedule.find(
                        (s) =>
                          s.day === day && s.period === p.period && visibleClassIds.has(s.classId)
                      );
                      const cls = slot ? classMap.get(slot.classId) : undefined;
                      return (
                        <td
                          key={day}
                          className={`p-2.5 align-top border-r last:border-r-0 border-slate-200 min-h-[96px] ${
                            day === 'Tue' ? 'bg-emerald-50/20' : ''
                          }`}
                        >
                          {slot && cls ? (
                            <div className="group relative h-full rounded-lg p-3 bg-slate-50 border border-slate-200 hover:border-slate-300 transition-colors">
                              <div className="flex items-start justify-between gap-2">
                                <p className="font-mono text-[11px] text-slate-500">{cls.code}</p>
                                {canManage && (
                                  <button
                                    type="button"
                                    onClick={() => onDeleteSlot(slot.id)}
                                    aria-label={`Remove ${cls.name} from ${day} period ${p.period}`}
                                    className="opacity-0 group-hover:opacity-100 focus:opacity-100 p-1 rounded text-slate-400 hover:text-red-700 hover:bg-red-50 transition-all"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                              <p className="mt-1 text-sm font-semibold text-slate-900 leading-snug">
                                {cls.name}
                              </p>
                              <p className="mt-1.5 text-xs text-slate-500 flex items-center justify-between gap-2">
                                <span className="truncate">{cls.teacher}</span>
                                <span className="font-mono text-[11px] shrink-0">{slot.room}</span>
                              </p>
                            </div>
                          ) : canManage ? (
                            <button
                              type="button"
                              onClick={() => openAddSlot(day, p.period)}
                              className="w-full h-20 rounded-lg border border-dashed border-slate-200 text-xs text-slate-400 hover:text-[#14532D] hover:border-[#14532D]/40 hover:bg-emerald-50/30 transition-colors"
                            >
                              + Assign
                            </button>
                          ) : (
                            <div className="h-20 flex items-center justify-center text-xs text-slate-300">
                              Free
                            </div>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Editorial library feature strip */}
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden grid grid-cols-1 md:grid-cols-12 items-stretch">
            <div className="md:col-span-5 relative min-h-[180px] bg-slate-200">
              {!libraryFailed && (
                <img
                  src={CAMPUS_IMAGES.library}
                  alt="Northbrook Academy East Library reading room"
                  referrerPolicy="no-referrer"
                  onError={() => setLibraryFailed(true)}
                  className="w-full h-full object-cover"
                />
              )}
            </div>
            <div className="md:col-span-7 p-6 sm:p-8 flex flex-col justify-center">
              <p className="text-xs font-medium text-slate-500">Academic Departments · Winter Term</p>
              <h2 className="mt-1.5 font-display text-2xl font-semibold text-slate-900">
                Course Catalog & Faculty Directory
              </h2>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed max-w-xl">
                Browse active courses across humanities, sciences, mathematics, fine arts, and
                technology. Reading rooms and faculty tutoring desks are open daily after Period 5.
              </p>
            </div>
          </div>

          {/* Course grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {visibleClasses.map((cls) => {
              const enrolledCount = data.students.filter((s) =>
                s.enrolledClassIds.includes(cls.id)
              ).length;
              return (
                <article
                  key={cls.id}
                  className="bg-white rounded-xl border border-slate-200 p-6 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <p className="text-xs font-mono text-slate-500">
                        {cls.code} · {cls.department}
                      </p>
                      {canManage && (
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => openEditClass(cls)}
                            aria-label={`Edit ${cls.name}`}
                            className="p-1.5 rounded-md text-slate-400 hover:text-slate-800 hover:bg-slate-100 transition-colors"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteClassTarget(cls)}
                            aria-label={`Delete ${cls.name}`}
                            className="p-1.5 rounded-md text-slate-400 hover:text-red-700 hover:bg-red-50 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                    <h3 className="mt-2 text-lg font-semibold text-slate-900 leading-snug">
                      {cls.name}
                    </h3>
                    <p className="mt-2 text-sm text-slate-600 leading-relaxed line-clamp-3">
                      {cls.description || 'No course summary provided yet.'}
                    </p>
                  </div>

                  <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                    <span className="truncate">{cls.teacher}</span>
                    <span className="font-mono tabular-nums whitespace-nowrap shrink-0">
                      {cls.room} · {enrolledCount} students
                    </span>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* Add / Edit Class Modal */}
      <Modal
        open={classModalOpen}
        onClose={() => setClassModalOpen(false)}
        title={editingClass ? 'Edit Course' : 'Add New Course'}
        subtitle="Changes appear immediately across schedules, attendance, and assignments."
      >
        <form onSubmit={handleSaveClass} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Course Code</label>
              <input
                required
                type="text"
                placeholder="MATH 301"
                value={formCode}
                onChange={(e) => setFormCode(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:border-[#14532D] focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">Course Title</label>
              <input
                required
                type="text"
                placeholder="AP Calculus AB"
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:border-[#14532D] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Department</label>
              <input
                type="text"
                value={formDept}
                onChange={(e) => setFormDept(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:border-[#14532D] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Room</label>
              <input
                type="text"
                placeholder="B-214"
                value={formRoom}
                onChange={(e) => setFormRoom(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:border-[#14532D] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Instructor</label>
              <input
                type="text"
                placeholder="Dr. Elena Vance"
                value={formTeacher}
                onChange={(e) => setFormTeacher(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:border-[#14532D] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Grade Level</label>
              <input
                type="text"
                value={formGrade}
                onChange={(e) => setFormGrade(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:border-[#14532D] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Description</label>
            <textarea
              rows={3}
              value={formDesc}
              onChange={(e) => setFormDesc(e.target.value)}
              placeholder="Brief overview of topics covered this term..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:border-[#14532D] focus:outline-none resize-none"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setClassModalOpen(false)}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium text-white bg-[#14532D] hover:bg-[#166534] rounded-lg transition-colors"
            >
              {editingClass ? 'Save Changes' : 'Create Course'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Add Period Slot Modal */}
      <Modal
        open={slotModalOpen}
        onClose={() => setSlotModalOpen(false)}
        title="Assign Timetable Period"
        widthClass="max-w-md"
      >
        <form onSubmit={handleSaveSlot} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Day</label>
              <select
                value={slotDay}
                onChange={(e) => setSlotDay(e.target.value as Weekday)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:border-[#14532D] focus:outline-none"
              >
                {WEEKDAYS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Period</label>
              <select
                value={slotPeriod}
                onChange={(e) => setSlotPeriod(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:border-[#14532D] focus:outline-none"
              >
                {PERIODS.map((p) => (
                  <option key={p.period} value={p.period}>
                    Period {p.period} ({p.start})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Course</label>
            <select
              value={slotClassId}
              onChange={(e) => {
                const nextId = e.target.value;
                setSlotClassId(nextId);
                const found = classMap.get(nextId);
                if (found) setSlotRoom(found.room);
              }}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:border-[#14532D] focus:outline-none"
            >
              {data.classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code} — {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Room Override</label>
            <input
              type="text"
              value={slotRoom}
              onChange={(e) => setSlotRoom(e.target.value)}
              placeholder="B-214"
              className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:border-[#14532D] focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setSlotModalOpen(false)}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium text-white bg-[#14532D] hover:bg-[#166534] rounded-lg transition-colors"
            >
              Save Period
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteClassTarget)}
        title="Delete course?"
        message={`Remove ${deleteClassTarget?.name || 'this course'} along with its timetable slots and assignments?`}
        confirmLabel="Delete Course"
        destructive
        onCancel={() => setDeleteClassTarget(null)}
        onConfirm={() => {
          if (deleteClassTarget) onDeleteClass(deleteClassTarget.id);
        }}
      />
    </div>
  );
}

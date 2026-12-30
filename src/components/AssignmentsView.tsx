import { FormEvent, useState } from 'react';
import { Pencil, Search, Trash2 } from 'lucide-react';
import { TODAY_ISO } from '../data/seedData';
import { Assignment, Role, SchoolData, Submission } from '../types';
import { formatShortDate, getSubmissionCounts, scoreToLetter } from '../utils/format';
import { Avatar } from './Avatar';
import { ConfirmDialog } from './ConfirmDialog';
import { Modal } from './Modal';

interface AssignmentsViewProps {
  data: SchoolData;
  role: Role;
  onAddAssignment: (assignment: Omit<Assignment, 'id' | 'submissions'>) => void;
  onUpdateAssignment: (id: string, patch: Partial<Omit<Assignment, 'id'>>) => void;
  onDeleteAssignment: (id: string) => void;
  onUpdateSubmission: (assignmentId: string, studentId: string, patch: Partial<Submission>) => void;
  triggerNewAssignment: number;
  initialOpenAssignmentId: string | null;
  onClearInitialOpen: () => void;
}

const CATEGORIES: Assignment['category'][] = ['Homework', 'Essay', 'Lab Report', 'Quiz', 'Project'];

export function AssignmentsView({
  data,
  role,
  onAddAssignment,
  onUpdateAssignment,
  onDeleteAssignment,
  onUpdateSubmission,
  triggerNewAssignment,
  initialOpenAssignmentId,
  onClearInitialOpen,
}: AssignmentsViewProps) {
  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'open' | 'submitted' | 'graded'>('all');

  const [selectedAssignmentId, setSelectedAssignmentId] = useState<string | null>(
    initialOpenAssignmentId
  );
  const [lastInitialId, setLastInitialId] = useState<string | null>(initialOpenAssignmentId);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Assignment | null>(null);
  const [lastTrigger, setLastTrigger] = useState(triggerNewAssignment);
  const [deleteTarget, setDeleteTarget] = useState<Assignment | null>(null);

  // Assignment form fields
  const [title, setTitle] = useState('');
  const [classId, setClassId] = useState(data.classes[0]?.id || '');
  const [category, setCategory] = useState<Assignment['category']>('Homework');
  const [dueDate, setDueDate] = useState('2027-01-10');
  const [maxPoints, setMaxPoints] = useState('50');
  const [description, setDescription] = useState('');

  // Local student submission draft
  const [studentWorkNote, setStudentWorkNote] = useState('');

  // Local teacher grade drafts keyed by studentId
  const [gradeDrafts, setGradeDrafts] = useState<Record<string, { score: string; feedback: string }>>({});

  if (initialOpenAssignmentId && initialOpenAssignmentId !== lastInitialId) {
    setLastInitialId(initialOpenAssignmentId);
    setSelectedAssignmentId(initialOpenAssignmentId);
    const targetAsg = data.assignments.find((a) => a.id === initialOpenAssignmentId);
    const stu = data.students.find((s) => s.id === data.activeStudentId);
    if (targetAsg && stu) {
      setStudentWorkNote(targetAsg.submissions[stu.id]?.workNote || '');
    }
    if (targetAsg) {
      const drafts: Record<string, { score: string; feedback: string }> = {};
      for (const s of data.students) {
        const sub = targetAsg.submissions[s.id];
        drafts[s.id] = {
          score: sub?.score !== undefined ? String(sub.score) : '',
          feedback: sub?.feedback || '',
        };
      }
      setGradeDrafts(drafts);
    }
    onClearInitialOpen();
  }

  if (triggerNewAssignment !== lastTrigger) {
    setLastTrigger(triggerNewAssignment);
    setEditing(null);
    setTitle('');
    setClassId(data.classes[0]?.id || '');
    setCategory('Homework');
    setDueDate('2027-01-10');
    setMaxPoints('50');
    setDescription('');
    setFormOpen(true);
  }

  const canManage = role === 'teacher' || role === 'admin';
  const activeStudent = data.students.find((s) => s.id === data.activeStudentId);
  const classMap = new Map(data.classes.map((c) => [c.id, c]));

  const visibleAssignments = data.assignments.filter((a) => {
    if (role === 'student' && activeStudent && !activeStudent.enrolledClassIds.includes(a.classId)) {
      return false;
    }
    if (classFilter !== 'all' && a.classId !== classFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      const cls = classMap.get(a.classId);
      if (
        !a.title.toLowerCase().includes(q) &&
        !(cls?.name.toLowerCase().includes(q)) &&
        !a.category.toLowerCase().includes(q)
      ) {
        return false;
      }
    }
    if (statusFilter !== 'all') {
      if (role === 'student' && activeStudent) {
        const st = a.submissions[activeStudent.id]?.status || 'open';
        if (st !== statusFilter) return false;
      } else {
        const counts = getSubmissionCounts(a, data.students);
        if (statusFilter === 'submitted' && counts.submitted === 0) return false;
        if (statusFilter === 'open' && counts.open === 0) return false;
        if (statusFilter === 'graded' && counts.graded === 0) return false;
      }
    }
    return true;
  });

  const selectedAssignment = data.assignments.find((a) => a.id === selectedAssignmentId) || null;

  const openEdit = (asg: Assignment) => {
    setEditing(asg);
    setTitle(asg.title);
    setClassId(asg.classId);
    setCategory(asg.category);
    setDueDate(asg.dueDate);
    setMaxPoints(String(asg.maxPoints));
    setDescription(asg.description);
    setFormOpen(true);
  };

  const handleSaveAssignment = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !classId) return;
    const payload = {
      title: title.trim(),
      classId,
      category,
      dueDate,
      maxPoints: Math.max(1, Number(maxPoints) || 50),
      description: description.trim(),
    };
    if (editing) {
      onUpdateAssignment(editing.id, payload);
    } else {
      onAddAssignment(payload);
    }
    setFormOpen(false);
  };

  const openDrawer = (asg: Assignment) => {
    setSelectedAssignmentId(asg.id);
    if (activeStudent) {
      setStudentWorkNote(asg.submissions[activeStudent.id]?.workNote || '');
    }
    const drafts: Record<string, { score: string; feedback: string }> = {};
    for (const stu of data.students) {
      const sub = asg.submissions[stu.id];
      drafts[stu.id] = {
        score: sub?.score !== undefined ? String(sub.score) : '',
        feedback: sub?.feedback || '',
      };
    }
    setGradeDrafts(drafts);
  };

  return (
    <div className="space-y-6">
      {/* Filter & search bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[260px]">
          <div className="relative flex-1 max-w-xs min-w-[200px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search assignments..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:border-[#14532D] focus:outline-none"
            />
          </div>

          <select
            aria-label="Filter by course"
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
            className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-700 focus:border-[#14532D] focus:outline-none"
          >
            <option value="all">All Courses</option>
            {data.classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.code} — {c.name}
              </option>
            ))}
          </select>
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
          {(['all', 'open', 'submitted', 'graded'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize transition-colors whitespace-nowrap ${
                statusFilter === st
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {st === 'submitted' && canManage ? 'Needs Review' : st}
            </button>
          ))}
        </div>
      </div>

      {/* Assignments table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        {visibleAssignments.length === 0 ? (
          <div className="px-6 py-12 text-center text-sm text-slate-500">
            No assignments match your current filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px]">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-left text-xs font-semibold text-slate-600">
                  <th className="px-6 py-3">Assignment</th>
                  <th className="px-4 py-3">Course</th>
                  <th className="px-4 py-3">Due</th>
                  <th className="px-4 py-3 text-right">Points</th>
                  <th className="px-4 py-3">{role === 'student' ? 'Your Status' : 'Progress'}</th>
                  <th className="px-6 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {visibleAssignments.map((asg) => {
                  const cls = classMap.get(asg.classId);
                  const counts = getSubmissionCounts(asg, data.students);
                  const mySub = activeStudent ? asg.submissions[activeStudent.id] : undefined;
                  return (
                    <tr
                      key={asg.id}
                      className="hover:bg-slate-50/75 transition-colors cursor-pointer"
                      onClick={() => openDrawer(asg)}
                    >
                      <td className="px-6 py-4">
                        <p className="font-semibold text-slate-900">{asg.title}</p>
                        <p className="text-xs text-slate-500 mt-0.5">{asg.category}</p>
                      </td>
                      <td className="px-4 py-4">
                        <p className="text-slate-800">{cls?.name || 'Course'}</p>
                        <p className="text-xs font-mono text-slate-400">{cls?.code}</p>
                      </td>
                      <td className="px-4 py-4 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {formatShortDate(asg.dueDate)}
                      </td>
                      <td className="px-4 py-4 font-mono text-xs text-slate-700 text-right tabular-nums whitespace-nowrap">
                        {asg.maxPoints}
                      </td>
                      <td className="px-4 py-4 text-xs whitespace-nowrap">
                        {role === 'student' ? (
                          <span
                            className={`font-medium ${
                              mySub?.status === 'graded'
                                ? 'text-emerald-700'
                                : mySub?.status === 'submitted'
                                  ? 'text-sky-700'
                                  : 'text-amber-700'
                            }`}
                          >
                            {mySub?.status === 'graded'
                              ? `Graded · ${mySub.score}/${asg.maxPoints} (${scoreToLetter(mySub.score ?? 0, asg.maxPoints)})`
                              : mySub?.status === 'submitted'
                                ? 'Submitted'
                                : 'Open'}
                          </span>
                        ) : (
                          <span className="text-slate-600 tabular-nums">
                            {counts.graded}/{counts.total} graded
                            {counts.submitted > 0 && (
                              <span className="text-amber-700 font-medium">
                                {' '}
                                · {counts.submitted} to review
                              </span>
                            )}
                          </span>
                        )}
                      </td>
                      <td
                        className="px-6 py-4 text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openDrawer(asg)}
                            className="text-xs font-medium text-[#14532D] hover:underline"
                          >
                            {role === 'student' ? 'Open' : 'Grade'}
                          </button>
                          {canManage && (
                            <>
                              <button
                                type="button"
                                onClick={() => openEdit(asg)}
                                aria-label={`Edit ${asg.title}`}
                                className="p-1.5 rounded text-slate-400 hover:text-slate-800 hover:bg-slate-100"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(asg)}
                                aria-label={`Delete ${asg.title}`}
                                className="p-1.5 rounded text-slate-400 hover:text-red-700 hover:bg-red-50"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Submission / Grading Drawer */}
      <Modal
        open={Boolean(selectedAssignment)}
        onClose={() => setSelectedAssignmentId(null)}
        title={selectedAssignment?.title || ''}
        subtitle={
          selectedAssignment
            ? `${classMap.get(selectedAssignment.classId)?.name || ''} · Due ${formatShortDate(selectedAssignment.dueDate)} · ${selectedAssignment.maxPoints} pts`
            : undefined
        }
        variant="drawer"
        widthClass="max-w-xl"
      >
        {selectedAssignment && (
          <div className="space-y-6">
            <div>
              <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1.5">
                Instructions
              </h3>
              <p className="text-sm text-slate-700 leading-relaxed">
                {selectedAssignment.description || 'No additional instructions provided.'}
              </p>
            </div>

            {role === 'student' && activeStudent ? (
              (() => {
                const sub = selectedAssignment.submissions[activeStudent.id] || {
                  studentId: activeStudent.id,
                  status: 'open' as const,
                };
                return (
                  <div className="pt-5 border-t border-slate-200 space-y-5">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-semibold text-slate-900">Your Submission</h3>
                      <span
                        className={`text-xs font-medium capitalize ${
                          sub.status === 'graded'
                            ? 'text-emerald-700'
                            : sub.status === 'submitted'
                              ? 'text-sky-700'
                              : 'text-amber-700'
                        }`}
                      >
                        {sub.status}
                        {sub.submittedAt ? ` · ${formatShortDate(sub.submittedAt)}` : ''}
                      </span>
                    </div>

                    {sub.status === 'graded' && (
                      <div className="p-4 rounded-lg bg-emerald-50 border border-emerald-200 space-y-1.5">
                        <p className="font-mono text-lg font-semibold text-emerald-900 tabular-nums">
                          {sub.score} / {selectedAssignment.maxPoints} (
                          {scoreToLetter(sub.score ?? 0, selectedAssignment.maxPoints)})
                        </p>
                        {sub.feedback && (
                          <p className="text-sm text-emerald-900/90 leading-relaxed">
                            Teacher feedback: {sub.feedback}
                          </p>
                        )}
                      </div>
                    )}

                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1.5">
                        Work Summary / Submission Notes
                      </label>
                      <textarea
                        rows={4}
                        disabled={sub.status === 'graded'}
                        value={studentWorkNote}
                        onChange={(e) => setStudentWorkNote(e.target.value)}
                        placeholder="Summarize your completed work, link notes, or leave a question for your teacher..."
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:border-[#14532D] focus:outline-none disabled:bg-slate-50 resize-none"
                      />
                    </div>

                    {sub.status !== 'graded' && (
                      <div className="flex items-center justify-end">
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateSubmission(selectedAssignment.id, activeStudent.id, {
                              status: 'submitted',
                              submittedAt: TODAY_ISO,
                              workNote: studentWorkNote.trim(),
                            })
                          }
                          className="px-4 py-2 text-sm font-medium text-white bg-[#14532D] hover:bg-[#166534] rounded-lg transition-colors"
                        >
                          {sub.status === 'submitted' ? 'Update Submission' : 'Turn In Assignment'}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })()
            ) : (
              <div className="pt-5 border-t border-slate-200 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-slate-900">Student Submissions</h3>
                  {(() => {
                    const counts = getSubmissionCounts(selectedAssignment, data.students);
                    return (
                      <span className="text-xs font-mono text-slate-500 tabular-nums">
                        {counts.averageScore !== null
                          ? `Avg: ${counts.averageScore}/${selectedAssignment.maxPoints}`
                          : 'No grades yet'}
                      </span>
                    );
                  })()}
                </div>

                <ul className="divide-y divide-slate-200 border border-slate-200 rounded-xl overflow-hidden">
                  {data.students
                    .filter((s) => s.enrolledClassIds.includes(selectedAssignment.classId))
                    .map((stu) => {
                      const sub = selectedAssignment.submissions[stu.id];
                      const draft = gradeDrafts[stu.id] || {
                        score: sub?.score !== undefined ? String(sub.score) : '',
                        feedback: sub?.feedback || '',
                      };
                      return (
                        <li key={stu.id} className="p-4 bg-white space-y-3">
                          <div className="flex items-center justify-between gap-3">
                            <div className="flex items-center gap-3 min-w-0">
                              <Avatar
                                src={stu.avatarUrl}
                                name={stu.fullName}
                                initials={stu.initials}
                                size="sm"
                              />
                              <div className="min-w-0">
                                <p className="text-sm font-medium text-slate-900 truncate">
                                  {stu.fullName}
                                </p>
                                <p className="text-xs text-slate-500">
                                  <span
                                    className={
                                      sub?.status === 'graded'
                                        ? 'text-emerald-700 font-medium'
                                        : sub?.status === 'submitted'
                                          ? 'text-sky-700 font-medium'
                                          : 'text-slate-400'
                                    }
                                  >
                                    {sub?.status === 'graded'
                                      ? `Graded (${scoreToLetter(sub.score ?? 0, selectedAssignment.maxPoints)})`
                                      : sub?.status === 'submitted'
                                        ? 'Submitted — ready to grade'
                                        : 'Not turned in'}
                                  </span>
                                  {sub?.submittedAt && ` · ${formatShortDate(sub.submittedAt)}`}
                                </p>
                              </div>
                            </div>
                          </div>

                          {sub?.workNote && (
                            <p className="text-xs text-slate-600 bg-slate-50 px-3 py-2 rounded-md border border-slate-100">
                              Student note: {sub.workNote}
                            </p>
                          )}

                          <div className="flex flex-wrap sm:flex-nowrap items-end gap-2">
                            <div className="w-24 shrink-0">
                              <label className="block text-[11px] font-medium text-slate-500 mb-1">
                                Score / {selectedAssignment.maxPoints}
                              </label>
                              <input
                                type="number"
                                min={0}
                                max={selectedAssignment.maxPoints}
                                value={draft.score}
                                onChange={(e) =>
                                  setGradeDrafts((prev) => ({
                                    ...prev,
                                    [stu.id]: { ...draft, score: e.target.value },
                                  }))
                                }
                                placeholder="—"
                                className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums border border-slate-300 rounded-md focus:border-[#14532D] focus:outline-none"
                              />
                            </div>
                            <div className="flex-1 min-w-[160px]">
                              <label className="block text-[11px] font-medium text-slate-500 mb-1">
                                Feedback
                              </label>
                              <input
                                type="text"
                                value={draft.feedback}
                                onChange={(e) =>
                                  setGradeDrafts((prev) => ({
                                    ...prev,
                                    [stu.id]: { ...draft, feedback: e.target.value },
                                  }))
                                }
                                placeholder="Optional feedback..."
                                className="w-full px-2.5 py-1.5 text-sm border border-slate-300 rounded-md focus:border-[#14532D] focus:outline-none"
                              />
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                const parsed = Number(draft.score);
                                if (Number.isNaN(parsed) || draft.score.trim() === '') return;
                                onUpdateSubmission(selectedAssignment.id, stu.id, {
                                  status: 'graded',
                                  score: Math.min(selectedAssignment.maxPoints, Math.max(0, parsed)),
                                  feedback: draft.feedback.trim(),
                                  submittedAt: sub?.submittedAt || TODAY_ISO,
                                });
                              }}
                              className="px-3 py-1.5 text-xs font-medium text-white bg-[#14532D] hover:bg-[#166534] rounded-md transition-colors whitespace-nowrap shrink-0 h-[34px]"
                            >
                              Save Grade
                            </button>
                          </div>
                        </li>
                      );
                    })}
                </ul>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Create / Edit Assignment Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? 'Edit Assignment' : 'New Assignment'}
      >
        <form onSubmit={handleSaveAssignment} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Title</label>
            <input
              required
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Chapter 5 Reading Response"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:border-[#14532D] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Course</label>
              <select
                value={classId}
                onChange={(e) => setClassId(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:border-[#14532D] focus:outline-none"
              >
                {data.classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code} — {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as Assignment['category'])}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:border-[#14532D] focus:outline-none"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Due Date</label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:border-[#14532D] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Max Points</label>
              <input
                type="number"
                min={1}
                value={maxPoints}
                onChange={(e) => setMaxPoints(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:border-[#14532D] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Instructions</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Outline requirements and grading criteria..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:border-[#14532D] focus:outline-none resize-none"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium text-white bg-[#14532D] hover:bg-[#166534] rounded-lg"
            >
              {editing ? 'Save Changes' : 'Publish Assignment'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete assignment?"
        message={`Delete "${deleteTarget?.title || ''}" and all student submissions for this task?`}
        confirmLabel="Delete Assignment"
        destructive
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            onDeleteAssignment(deleteTarget.id);
            if (selectedAssignmentId === deleteTarget.id) setSelectedAssignmentId(null);
          }
        }}
      />
    </div>
  );
}

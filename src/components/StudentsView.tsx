import { FormEvent, useState } from 'react';
import { ArrowUpDown, Mail, Pencil, Phone, Search, Trash2 } from 'lucide-react';
import { Role, SchoolData, Student } from '../types';
import { calculateAttendanceRate, scoreToLetter } from '../utils/format';
import { Avatar } from './Avatar';
import { ConfirmDialog } from './ConfirmDialog';
import { Modal } from './Modal';

interface StudentsViewProps {
  data: SchoolData;
  role: Role;
  onAddStudent: (stu: Omit<Student, 'id' | 'initials'>) => void;
  onUpdateStudent: (id: string, patch: Partial<Omit<Student, 'id'>>) => void;
  onDeleteStudent: (id: string) => void;
  triggerNewStudent: number;
}

type SortKey = 'name' | 'gpa' | 'attendance';

export function StudentsView({
  data,
  role,
  onAddStudent,
  onUpdateStudent,
  onDeleteStudent,
  triggerNewStudent,
}: StudentsViewProps) {
  const [search, setSearch] = useState('');
  const [gradeFilter, setGradeFilter] = useState('all');
  const [sortKey, setSortKey] = useState<SortKey>('name');
  const [sortAsc, setSortAsc] = useState(true);

  const [profileStudentId, setProfileStudentId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Student | null>(null);
  const [lastTrigger, setLastTrigger] = useState(triggerNewStudent);
  const [deleteTarget, setDeleteTarget] = useState<Student | null>(null);

  // Student form fields
  const [fullName, setFullName] = useState('');
  const [studentNumber, setStudentNumber] = useState('');
  const [gradeLevel, setGradeLevel] = useState('Grade 11');
  const [homeroom, setHomeroom] = useState('B-214');
  const [email, setEmail] = useState('');
  const [guardianName, setGuardianName] = useState('');
  const [guardianPhone, setGuardianPhone] = useState('');
  const [advisor, setAdvisor] = useState('Mr. David Chen');
  const [gpa, setGpa] = useState('3.50');
  const [enrolledClassIds, setEnrolledClassIds] = useState<string[]>(
    data.classes.slice(0, 4).map((c) => c.id)
  );
  const [notes, setNotes] = useState('');

  const canManage = role === 'admin' || role === 'teacher';

  if (triggerNewStudent !== lastTrigger) {
    setLastTrigger(triggerNewStudent);
    setEditing(null);
    setFullName('');
    setStudentNumber(`NB-26${String(data.students.length + 10).padStart(2, '0')}`);
    setGradeLevel('Grade 11');
    setHomeroom('B-214');
    setEmail('');
    setGuardianName('');
    setGuardianPhone('');
    setAdvisor('Mr. David Chen');
    setGpa('3.50');
    setEnrolledClassIds(data.classes.slice(0, 4).map((c) => c.id));
    setNotes('');
    setFormOpen(true);
  }

  const classMap = new Map(data.classes.map((c) => [c.id, c]));

  // Student role sees their own profile & academic transcript
  if (role === 'student') {
    const activeStudent = data.students.find((s) => s.id === data.activeStudentId);
    if (!activeStudent) {
      return <div className="p-8 text-center text-sm text-slate-500">No student selected.</div>;
    }
    const att = calculateAttendanceRate(data.attendance, activeStudent.id);
    return (
      <div className="space-y-6">
        <section className="bg-white rounded-xl border border-slate-200 p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center gap-6">
          <Avatar
            src={activeStudent.avatarUrl}
            name={activeStudent.fullName}
            initials={activeStudent.initials}
            size="xl"
          />
          <div className="flex-1 min-w-0">
            <h2 className="font-display text-2xl font-semibold text-slate-900">
              {activeStudent.fullName}
            </h2>
            <p className="mt-1 text-sm text-slate-500 font-mono">
              {activeStudent.studentNumber} · {activeStudent.gradeLevel} · Homeroom{' '}
              {activeStudent.homeroom}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-slate-400" />
                {activeStudent.email}
              </span>
              <span>Advisor: {activeStudent.advisor}</span>
            </div>
          </div>
          <div className="flex items-center gap-6 shrink-0 border-t sm:border-t-0 sm:border-l border-slate-200 pt-4 sm:pt-0 sm:pl-6 w-full sm:w-auto">
            <div>
              <p className="text-xs text-slate-500">GPA</p>
              <p className="font-mono text-2xl font-medium text-slate-900 tabular-nums">
                {activeStudent.gpa.toFixed(2)}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Attendance</p>
              <p className="font-mono text-2xl font-medium text-slate-900 tabular-nums">
                {att.rate}%
              </p>
            </div>
          </div>
        </section>

        <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200">
            <h3 className="font-display text-lg font-semibold text-slate-900">
              Academic Transcript
            </h3>
          </div>
          <table className="w-full">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-left text-xs font-semibold text-slate-600">
                <th className="px-6 py-3">Course</th>
                <th className="px-4 py-3 hidden sm:table-cell">Instructor</th>
                <th className="px-4 py-3 text-right">Graded Work</th>
                <th className="px-6 py-3 text-right">Average</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {activeStudent.enrolledClassIds.map((cid) => {
                const cls = classMap.get(cid);
                if (!cls) return null;
                const graded = data.assignments.filter(
                  (a) => a.classId === cid && a.submissions[activeStudent.id]?.status === 'graded'
                );
                const earned = graded.reduce(
                  (sum, a) => sum + (a.submissions[activeStudent.id]?.score ?? 0),
                  0
                );
                const max = graded.reduce((sum, a) => sum + a.maxPoints, 0);
                return (
                  <tr key={cid} className="hover:bg-slate-50/70">
                    <td className="px-6 py-3.5">
                      <p className="font-medium text-slate-900">{cls.name}</p>
                      <p className="font-mono text-xs text-slate-400">{cls.code}</p>
                    </td>
                    <td className="px-4 py-3.5 text-slate-600 hidden sm:table-cell">
                      {cls.teacher}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-xs text-slate-500 tabular-nums">
                      {graded.length} item{graded.length === 1 ? '' : 's'}
                    </td>
                    <td className="px-6 py-3.5 text-right font-mono text-xs font-medium text-slate-900 tabular-nums">
                      {max > 0 ? `${Math.round((earned / max) * 100)}% (${scoreToLetter(earned, max)})` : '—'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
      </div>
    );
  }

  const gradeLevels = Array.from(new Set(data.students.map((s) => s.gradeLevel))).sort();

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortAsc(!sortAsc);
    else {
      setSortKey(key);
      setSortAsc(key === 'name');
    }
  };

  const filteredStudents = data.students
    .filter((s) => {
      if (gradeFilter !== 'all' && s.gradeLevel !== gradeFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          s.fullName.toLowerCase().includes(q) ||
          s.studentNumber.toLowerCase().includes(q) ||
          s.email.toLowerCase().includes(q) ||
          s.homeroom.toLowerCase().includes(q)
        );
      }
      return true;
    })
    .map((s) => ({
      student: s,
      attendance: calculateAttendanceRate(data.attendance, s.id),
    }))
    .sort((a, b) => {
      const dir = sortAsc ? 1 : -1;
      if (sortKey === 'gpa') return (a.student.gpa - b.student.gpa) * dir;
      if (sortKey === 'attendance') return (a.attendance.rate - b.attendance.rate) * dir;
      return a.student.fullName.localeCompare(b.student.fullName) * dir;
    });

  const openEditStudent = (stu: Student) => {
    setEditing(stu);
    setFullName(stu.fullName);
    setStudentNumber(stu.studentNumber);
    setGradeLevel(stu.gradeLevel);
    setHomeroom(stu.homeroom);
    setEmail(stu.email);
    setGuardianName(stu.guardianName);
    setGuardianPhone(stu.guardianPhone);
    setAdvisor(stu.advisor);
    setGpa(stu.gpa.toFixed(2));
    setEnrolledClassIds(stu.enrolledClassIds);
    setNotes(stu.notes || '');
    setFormOpen(true);
  };

  const handleSaveStudent = (e: FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) return;
    const payload: Omit<Student, 'id' | 'initials'> = {
      fullName: fullName.trim(),
      studentNumber: studentNumber.trim() || `NB-${Math.floor(2600 + Math.random() * 99)}`,
      gradeLevel: gradeLevel.trim() || 'Grade 11',
      homeroom: homeroom.trim() || 'TBD',
      email:
        email.trim() ||
        `${fullName.trim().toLowerCase().replace(/\s+/g, '.')}@northbrook.edu`,
      guardianName: guardianName.trim() || 'Parent / Guardian',
      guardianPhone: guardianPhone.trim() || '(503) 555-0100',
      advisor: advisor.trim() || 'Faculty Advisor',
      gpa: Math.min(4.0, Math.max(0, Number(gpa) || 3.5)),
      enrolledClassIds,
      notes: notes.trim(),
      avatarUrl: editing?.avatarUrl,
    };
    if (editing) {
      onUpdateStudent(editing.id, payload);
    } else {
      onAddStudent(payload);
    }
    setFormOpen(false);
  };

  const toggleClassEnrollment = (cid: string) => {
    setEnrolledClassIds((prev) =>
      prev.includes(cid) ? prev.filter((id) => id !== cid) : [...prev, cid]
    );
  };

  const profileStudent = data.students.find((s) => s.id === profileStudentId) || null;

  return (
    <div className="space-y-6">
      {/* Search & Filter */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, ID, email, or room..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:border-[#14532D] focus:outline-none"
          />
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
          <button
            type="button"
            onClick={() => setGradeFilter('all')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              gradeFilter === 'all'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            All Grades ({data.students.length})
          </button>
          {gradeLevels.map((gl) => (
            <button
              key={gl}
              type="button"
              onClick={() => setGradeFilter(gl)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                gradeFilter === gl
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {gl}
            </button>
          ))}
        </div>
      </div>

      {/* Roster table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        {filteredStudents.length === 0 ? (
          <div className="px-6 py-12 text-center text-sm text-slate-500">
            No students match your search criteria.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px]">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-left text-xs font-semibold text-slate-600">
                  <th className="px-6 py-3">
                    <button
                      type="button"
                      onClick={() => toggleSort('name')}
                      className="inline-flex items-center gap-1 hover:text-slate-900"
                    >
                      Student <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3">ID</th>
                  <th className="px-4 py-3">Grade · Room</th>
                  <th className="px-4 py-3">Advisor</th>
                  <th className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => toggleSort('gpa')}
                      className="inline-flex items-center gap-1 hover:text-slate-900"
                    >
                      GPA <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => toggleSort('attendance')}
                      className="inline-flex items-center gap-1 hover:text-slate-900"
                    >
                      Attendance <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="px-6 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredStudents.map(({ student: stu, attendance: att }) => (
                  <tr
                    key={stu.id}
                    onClick={() => setProfileStudentId(stu.id)}
                    className="hover:bg-slate-50/75 transition-colors cursor-pointer"
                  >
                    <td className="px-6 py-3.5">
                      <div className="flex items-center gap-3">
                        <Avatar
                          src={stu.avatarUrl}
                          name={stu.fullName}
                          initials={stu.initials}
                          size="sm"
                        />
                        <div>
                          <p className="font-medium text-slate-900">{stu.fullName}</p>
                          <p className="text-xs text-slate-500">{stu.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                      {stu.studentNumber}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600 whitespace-nowrap">
                      {stu.gradeLevel} · <span className="font-mono">{stu.homeroom}</span>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600 whitespace-nowrap">
                      {stu.advisor}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-xs font-medium text-slate-900 tabular-nums">
                      {stu.gpa.toFixed(2)}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-xs tabular-nums">
                      <span
                        className={
                          att.rate >= 90
                            ? 'text-emerald-700 font-medium'
                            : att.rate >= 80
                              ? 'text-amber-700 font-medium'
                              : 'text-red-700 font-medium'
                        }
                      >
                        {att.rate}%
                      </span>
                    </td>
                    <td
                      className="px-6 py-3.5 text-right whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="inline-flex items-center gap-1">
                        {canManage && (
                          <>
                            <button
                              type="button"
                              onClick={() => openEditStudent(stu)}
                              aria-label={`Edit ${stu.fullName}`}
                              className="p-1.5 rounded text-slate-400 hover:text-slate-800 hover:bg-slate-100"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(stu)}
                              aria-label={`Remove ${stu.fullName}`}
                              className="p-1.5 rounded text-slate-400 hover:text-red-700 hover:bg-red-50"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Student Profile Drawer */}
      <Modal
        open={Boolean(profileStudent)}
        onClose={() => setProfileStudentId(null)}
        title={profileStudent?.fullName || ''}
        subtitle={
          profileStudent
            ? `${profileStudent.studentNumber} · ${profileStudent.gradeLevel} · Homeroom ${profileStudent.homeroom}`
            : undefined
        }
        variant="drawer"
        widthClass="max-w-lg"
      >
        {profileStudent && (() => {
          const att = calculateAttendanceRate(data.attendance, profileStudent.id);
          return (
            <div className="space-y-6">
              <div className="flex items-center gap-4">
                <Avatar
                  src={profileStudent.avatarUrl}
                  name={profileStudent.fullName}
                  initials={profileStudent.initials}
                  size="xl"
                />
                <div className="space-y-1 text-sm">
                  <p className="inline-flex items-center gap-2 text-slate-700">
                    <Mail className="w-4 h-4 text-slate-400" />
                    {profileStudent.email}
                  </p>
                  <p className="text-slate-500 text-xs">Advisor: {profileStudent.advisor}</p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4 py-4 border-y border-slate-200">
                <div>
                  <p className="text-xs text-slate-500">GPA</p>
                  <p className="mt-1 font-mono text-2xl font-medium text-slate-900 tabular-nums">
                    {profileStudent.gpa.toFixed(2)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Attendance</p>
                  <p className="mt-1 font-mono text-2xl font-medium text-slate-900 tabular-nums">
                    {att.rate}%
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Courses</p>
                  <p className="mt-1 font-mono text-2xl font-medium text-slate-900 tabular-nums">
                    {profileStudent.enrolledClassIds.length}
                  </p>
                </div>
              </div>

              <div>
                <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">
                  Guardian Contact
                </h3>
                <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-1 text-sm">
                  <p className="font-medium text-slate-900">{profileStudent.guardianName}</p>
                  <p className="inline-flex items-center gap-2 text-slate-600 font-mono text-xs">
                    <Phone className="w-3.5 h-3.5 text-slate-400" />
                    {profileStudent.guardianPhone}
                  </p>
                </div>
              </div>

              <div>
                <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">
                  Enrolled Courses
                </h3>
                <ul className="divide-y divide-slate-100 border border-slate-200 rounded-lg overflow-hidden">
                  {profileStudent.enrolledClassIds.map((cid) => {
                    const cls = classMap.get(cid);
                    if (!cls) return null;
                    const graded = data.assignments.filter(
                      (a) =>
                        a.classId === cid && a.submissions[profileStudent.id]?.status === 'graded'
                    );
                    const earned = graded.reduce(
                      (s, a) => s + (a.submissions[profileStudent.id]?.score ?? 0),
                      0
                    );
                    const max = graded.reduce((s, a) => s + a.maxPoints, 0);
                    return (
                      <li
                        key={cid}
                        className="px-4 py-3 flex items-center justify-between gap-3 bg-white text-sm"
                      >
                        <div className="min-w-0">
                          <p className="font-medium text-slate-900 truncate">{cls.name}</p>
                          <p className="text-xs text-slate-500">{cls.teacher}</p>
                        </div>
                        <span className="font-mono text-xs text-slate-700 shrink-0 tabular-nums">
                          {max > 0 ? `${Math.round((earned / max) * 100)}%` : '—'}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>

              {profileStudent.notes && (
                <div>
                  <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1.5">
                    Advisor Notes
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{profileStudent.notes}</p>
                </div>
              )}

              {canManage && (
                <div className="pt-2 flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      setProfileStudentId(null);
                      openEditStudent(profileStudent);
                    }}
                    className="px-4 py-2 text-sm font-medium text-white bg-[#14532D] hover:bg-[#166534] rounded-lg transition-colors"
                  >
                    Edit Profile
                  </button>
                </div>
              )}
            </div>
          );
        })()}
      </Modal>

      {/* Add / Edit Student Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? 'Edit Student Record' : 'Enroll New Student'}
        widthClass="max-w-xl"
      >
        <form onSubmit={handleSaveStudent} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">Full Name</label>
              <input
                required
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Jordan Ellis"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:border-[#14532D] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Student ID</label>
              <input
                type="text"
                value={studentNumber}
                onChange={(e) => setStudentNumber(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:border-[#14532D] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Grade Level</label>
              <select
                value={gradeLevel}
                onChange={(e) => setGradeLevel(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:border-[#14532D] focus:outline-none"
              >
                <option value="Grade 9">Grade 9</option>
                <option value="Grade 10">Grade 10</option>
                <option value="Grade 11">Grade 11</option>
                <option value="Grade 12">Grade 12</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Homeroom</label>
              <input
                type="text"
                value={homeroom}
                onChange={(e) => setHomeroom(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:border-[#14532D] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">GPA</label>
              <input
                type="number"
                step="0.01"
                min="0"
                max="4"
                value={gpa}
                onChange={(e) => setGpa(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:border-[#14532D] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Student Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@northbrook.edu"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:border-[#14532D] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Faculty Advisor</label>
              <input
                type="text"
                value={advisor}
                onChange={(e) => setAdvisor(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:border-[#14532D] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Guardian Name</label>
              <input
                type="text"
                value={guardianName}
                onChange={(e) => setGuardianName(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:border-[#14532D] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Guardian Phone</label>
              <input
                type="text"
                value={guardianPhone}
                onChange={(e) => setGuardianPhone(e.target.value)}
                placeholder="(503) 555-0100"
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:border-[#14532D] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <p className="text-xs font-medium text-slate-700 mb-2">Enrolled Courses</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {data.classes.map((c) => {
                const checked = enrolledClassIds.includes(c.id);
                return (
                  <label
                    key={c.id}
                    className={`flex items-center gap-2.5 px-3 py-2 rounded-lg border text-xs cursor-pointer transition-colors ${
                      checked
                        ? 'bg-emerald-50/70 border-[#14532D]/40 text-slate-900'
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleClassEnrollment(c.id)}
                      className="accent-[#14532D]"
                    />
                    <span className="truncate font-medium">{c.name}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Advisor Notes</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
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
              {editing ? 'Save Record' : 'Enroll Student'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Remove student?"
        message={`Remove ${deleteTarget?.fullName || 'this student'} from the Northbrook directory?`}
        confirmLabel="Remove Student"
        destructive
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            onDeleteStudent(deleteTarget.id);
            if (profileStudentId === deleteTarget.id) setProfileStudentId(null);
          }
        }}
      />
    </div>
  );
}

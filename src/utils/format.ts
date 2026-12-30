import { Assignment, AttendanceStore, Student } from '../types';

export function formatShortDate(iso: string): string {
  if (!iso) return '—';
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return iso;
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function formatLongDate(iso: string): string {
  if (!iso) return '—';
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return iso;
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

export function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');
}

export function calculateAttendanceRate(
  attendance: AttendanceStore,
  filterStudentId?: string,
  filterDate?: string,
  filterClassId?: string
): { rate: number; present: number; late: number; absent: number; excused: number; total: number } {
  let present = 0;
  let late = 0;
  let absent = 0;
  let excused = 0;

  for (const [key, classMap] of Object.entries(attendance)) {
    const [date, classId] = key.split('__');
    if (filterDate && date !== filterDate) continue;
    if (filterClassId && classId !== filterClassId) continue;

    for (const [studentId, rec] of Object.entries(classMap)) {
      if (filterStudentId && studentId !== filterStudentId) continue;
      if (rec.status === 'present') present++;
      else if (rec.status === 'late') late++;
      else if (rec.status === 'absent') absent++;
      else if (rec.status === 'excused') excused++;
    }
  }

  const total = present + late + absent + excused;
  const attended = present + late + excused;
  const rate = total === 0 ? 100 : Math.round((attended / total) * 100);
  return { rate, present, late, absent, excused, total };
}

export function getSubmissionCounts(assignment: Assignment, students: Student[]) {
  const enrolled = students.filter((s) => s.enrolledClassIds.includes(assignment.classId));
  let graded = 0;
  let submitted = 0;
  let open = 0;
  let scoreSum = 0;

  for (const stu of enrolled) {
    const sub = assignment.submissions[stu.id];
    if (!sub || sub.status === 'open') {
      open++;
    } else if (sub.status === 'submitted') {
      submitted++;
    } else if (sub.status === 'graded') {
      graded++;
      scoreSum += sub.score ?? 0;
    }
  }

  return {
    total: enrolled.length,
    graded,
    submitted,
    open,
    averageScore: graded > 0 ? Math.round((scoreSum / graded) * 10) / 10 : null,
  };
}

export function scoreToLetter(score: number, maxPoints: number): string {
  if (maxPoints <= 0) return '—';
  const pct = (score / maxPoints) * 100;
  if (pct >= 93) return 'A';
  if (pct >= 90) return 'A-';
  if (pct >= 87) return 'B+';
  if (pct >= 83) return 'B';
  if (pct >= 80) return 'B-';
  if (pct >= 77) return 'C+';
  if (pct >= 73) return 'C';
  if (pct >= 70) return 'C-';
  if (pct >= 60) return 'D';
  return 'F';
}

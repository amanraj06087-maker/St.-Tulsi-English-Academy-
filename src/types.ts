export type Role = 'teacher' | 'student' | 'admin';

export type NavSection =
  | 'overview'
  | 'classes'
  | 'attendance'
  | 'assignments'
  | 'students'
  | 'announcements';

export type Weekday = 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri';

export type AttendanceStatus = 'present' | 'late' | 'absent' | 'excused';

export type AssignmentStatus = 'open' | 'submitted' | 'graded';

export type AnnouncementCategory = 'Academic' | 'Events' | 'Athletics' | 'Urgent';

export type AnnouncementAudience = 'All Campus' | 'Students' | 'Parents' | 'Faculty';

export interface SchoolClass {
  id: string;
  code: string;
  name: string;
  department: string;
  teacher: string;
  teacherEmail: string;
  room: string;
  gradeLevel: string;
  credits: number;
  description: string;
  colorHex: string;
}

export interface ScheduleSlot {
  id: string;
  classId: string;
  day: Weekday;
  period: number;
  startTime: string;
  endTime: string;
  room: string;
}

export interface Student {
  id: string;
  studentNumber: string;
  fullName: string;
  gradeLevel: string;
  homeroom: string;
  email: string;
  guardianName: string;
  guardianPhone: string;
  avatarUrl?: string;
  initials: string;
  advisor: string;
  enrolledClassIds: string[];
  gpa: number;
  notes?: string;
}

export interface AttendanceRecord {
  status: AttendanceStatus;
  note?: string;
}

/** Map key format: `${date}__${classId}` -> { [studentId]: AttendanceRecord } */
export type AttendanceStore = Record<string, Record<string, AttendanceRecord>>;

export interface Submission {
  studentId: string;
  submittedAt?: string;
  status: AssignmentStatus;
  score?: number;
  feedback?: string;
  workNote?: string;
}

export interface Assignment {
  id: string;
  classId: string;
  title: string;
  description: string;
  dueDate: string;
  maxPoints: number;
  category: 'Homework' | 'Essay' | 'Lab Report' | 'Quiz' | 'Project';
  submissions: Record<string, Submission>;
}

export interface Announcement {
  id: string;
  title: string;
  body: string;
  category: AnnouncementCategory;
  audience: AnnouncementAudience;
  author: string;
  authorRole: string;
  authorAvatar?: string;
  postedAt: string;
  pinned: boolean;
}

export interface SchoolData {
  classes: SchoolClass[];
  schedule: ScheduleSlot[];
  students: Student[];
  attendance: AttendanceStore;
  assignments: Assignment[];
  announcements: Announcement[];
  activeStudentId: string;
}

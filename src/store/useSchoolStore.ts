import { useCallback, useEffect, useState } from 'react';
import { INITIAL_SCHOOL_DATA } from '../data/seedData';
import {
  Announcement,
  Assignment,
  AttendanceStatus,
  Role,
  ScheduleSlot,
  SchoolClass,
  SchoolData,
  Student,
  Submission,
} from '../types';
import { getInitials } from '../utils/format';

const STORAGE_KEY = 'northbrook_school_data_v1';
const ROLE_STORAGE_KEY = 'northbrook_school_role_v1';

function loadInitialData(): SchoolData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_SCHOOL_DATA;
    const parsed = JSON.parse(raw) as Partial<SchoolData>;
    if (!parsed.classes || !parsed.students || !parsed.announcements) {
      return INITIAL_SCHOOL_DATA;
    }
    return {
      ...INITIAL_SCHOOL_DATA,
      ...parsed,
    };
  } catch {
    return INITIAL_SCHOOL_DATA;
  }
}

function loadInitialRole(): Role {
  try {
    const raw = localStorage.getItem(ROLE_STORAGE_KEY);
    if (raw === 'teacher' || raw === 'student' || raw === 'admin') return raw;
    return 'teacher';
  } catch {
    return 'teacher';
  }
}

export function useSchoolStore() {
  const [data, setData] = useState<SchoolData>(loadInitialData);
  const [role, setRoleState] = useState<Role>(loadInitialRole);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Storage quota full or disabled; ignore silently
    }
  }, [data]);

  const setRole = useCallback((nextRole: Role) => {
    setRoleState(nextRole);
    try {
      localStorage.setItem(ROLE_STORAGE_KEY, nextRole);
    } catch {
      // ignore
    }
  }, []);

  const resetDemoData = useCallback(() => {
    setData(INITIAL_SCHOOL_DATA);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_SCHOOL_DATA));
    } catch {
      // ignore
    }
  }, []);

  // Classes
  const addClass = useCallback((cls: Omit<SchoolClass, 'id'>) => {
    const id = `cls-${Date.now()}`;
    setData((prev) => ({
      ...prev,
      classes: [...prev.classes, { ...cls, id }],
    }));
  }, []);

  const updateClass = useCallback((id: string, patch: Partial<Omit<SchoolClass, 'id'>>) => {
    setData((prev) => ({
      ...prev,
      classes: prev.classes.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    }));
  }, []);

  const deleteClass = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      classes: prev.classes.filter((c) => c.id !== id),
      schedule: prev.schedule.filter((s) => s.classId !== id),
      assignments: prev.assignments.filter((a) => a.classId !== id),
      students: prev.students.map((stu) => ({
        ...stu,
        enrolledClassIds: stu.enrolledClassIds.filter((cid) => cid !== id),
      })),
    }));
  }, []);

  // Schedule slots
  const addScheduleSlot = useCallback((slot: Omit<ScheduleSlot, 'id'>) => {
    const id = `sch-${Date.now()}`;
    setData((prev) => ({
      ...prev,
      schedule: [...prev.schedule, { ...slot, id }],
    }));
  }, []);

  const deleteScheduleSlot = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      schedule: prev.schedule.filter((s) => s.id !== id),
    }));
  }, []);

  // Students
  const addStudent = useCallback((stu: Omit<Student, 'id' | 'initials'>) => {
    const id = `stu-${Date.now()}`;
    setData((prev) => ({
      ...prev,
      students: [...prev.students, { ...stu, id, initials: getInitials(stu.fullName) }],
    }));
  }, []);

  const updateStudent = useCallback((id: string, patch: Partial<Omit<Student, 'id'>>) => {
    setData((prev) => ({
      ...prev,
      students: prev.students.map((s) =>
        s.id === id
          ? {
              ...s,
              ...patch,
              initials: patch.fullName ? getInitials(patch.fullName) : s.initials,
            }
          : s
      ),
    }));
  }, []);

  const deleteStudent = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      students: prev.students.filter((s) => s.id !== id),
      activeStudentId:
        prev.activeStudentId === id ? prev.students.find((s) => s.id !== id)?.id || '' : prev.activeStudentId,
    }));
  }, []);

  // Attendance
  const setAttendanceStatus = useCallback(
    (date: string, classId: string, studentId: string, status: AttendanceStatus, note?: string) => {
      const key = `${date}__${classId}`;
      setData((prev) => {
        const classDay = prev.attendance[key] ? { ...prev.attendance[key] } : {};
        classDay[studentId] = {
          status,
          note: note !== undefined ? note : classDay[studentId]?.note,
        };
        return {
          ...prev,
          attendance: {
            ...prev.attendance,
            [key]: classDay,
          },
        };
      });
    },
    []
  );

  const markAllPresent = useCallback((date: string, classId: string, studentIds: string[]) => {
    const key = `${date}__${classId}`;
    setData((prev) => {
      const classDay = prev.attendance[key] ? { ...prev.attendance[key] } : {};
      for (const sid of studentIds) {
        classDay[sid] = { status: 'present', note: classDay[sid]?.note };
      }
      return {
        ...prev,
        attendance: {
          ...prev.attendance,
          [key]: classDay,
        },
      };
    });
  }, []);

  // Assignments
  const addAssignment = useCallback((assignment: Omit<Assignment, 'id' | 'submissions'>) => {
    const id = `asg-${Date.now()}`;
    setData((prev) => {
      const submissions: Record<string, Submission> = {};
      for (const stu of prev.students) {
        if (stu.enrolledClassIds.includes(assignment.classId)) {
          submissions[stu.id] = { studentId: stu.id, status: 'open' };
        }
      }
      return {
        ...prev,
        assignments: [{ ...assignment, id, submissions }, ...prev.assignments],
      };
    });
  }, []);

  const updateAssignment = useCallback((id: string, patch: Partial<Omit<Assignment, 'id'>>) => {
    setData((prev) => ({
      ...prev,
      assignments: prev.assignments.map((a) => (a.id === id ? { ...a, ...patch } : a)),
    }));
  }, []);

  const deleteAssignment = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      assignments: prev.assignments.filter((a) => a.id !== id),
    }));
  }, []);

  const updateSubmission = useCallback(
    (assignmentId: string, studentId: string, patch: Partial<Submission>) => {
      setData((prev) => ({
        ...prev,
        assignments: prev.assignments.map((a) => {
          if (a.id !== assignmentId) return a;
          const current = a.submissions[studentId] || { studentId, status: 'open' as const };
          return {
            ...a,
            submissions: {
              ...a.submissions,
              [studentId]: { ...current, ...patch, studentId },
            },
          };
        }),
      }));
    },
    []
  );

  // Announcements
  const addAnnouncement = useCallback((announcement: Omit<Announcement, 'id'>) => {
    const id = `ann-${Date.now()}`;
    setData((prev) => ({
      ...prev,
      announcements: [{ ...announcement, id }, ...prev.announcements],
    }));
  }, []);

  const updateAnnouncement = useCallback((id: string, patch: Partial<Omit<Announcement, 'id'>>) => {
    setData((prev) => ({
      ...prev,
      announcements: prev.announcements.map((a) => (a.id === id ? { ...a, ...patch } : a)),
    }));
  }, []);

  const deleteAnnouncement = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      announcements: prev.announcements.filter((a) => a.id !== id),
    }));
  }, []);

  const setActiveStudentId = useCallback((studentId: string) => {
    setData((prev) => ({ ...prev, activeStudentId: studentId }));
  }, []);

  return {
    data,
    role,
    setRole,
    setActiveStudentId,
    resetDemoData,
    addClass,
    updateClass,
    deleteClass,
    addScheduleSlot,
    deleteScheduleSlot,
    addStudent,
    updateStudent,
    deleteStudent,
    setAttendanceStatus,
    markAllPresent,
    addAssignment,
    updateAssignment,
    deleteAssignment,
    updateSubmission,
    addAnnouncement,
    updateAnnouncement,
    deleteAnnouncement,
  };
}

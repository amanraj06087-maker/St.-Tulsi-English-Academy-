import { useState } from 'react';
import { Menu, Plus } from 'lucide-react';
import { AnnouncementsView } from './components/AnnouncementsView';
import { AssignmentsView } from './components/AssignmentsView';
import { AttendanceView } from './components/AttendanceView';
import { ClassesView } from './components/ClassesView';
import { ConfirmDialog } from './components/ConfirmDialog';
import { OverviewView } from './components/OverviewView';
import { Sidebar } from './components/Sidebar';
import { StudentsView } from './components/StudentsView';
import { useSchoolStore } from './store/useSchoolStore';
import { NavSection } from './types';

const SECTION_LABELS: Record<NavSection, string> = {
  overview: 'Overview',
  classes: 'Classes & Schedule',
  attendance: 'Attendance',
  assignments: 'Assignments',
  students: 'Students',
  announcements: 'Announcements',
};

export default function App() {
  const {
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
  } = useSchoolStore();

  const [activeSection, setActiveSection] = useState<NavSection>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [resetDialogOpen, setResetDialogOpen] = useState(false);

  // Trigger counters for the single contextual primary action button in the top bar
  const [newClassTrigger, setNewClassTrigger] = useState(0);
  const [newAssignmentTrigger, setNewAssignmentTrigger] = useState(0);
  const [newStudentTrigger, setNewStudentTrigger] = useState(0);
  const [newAnnouncementTrigger, setNewAnnouncementTrigger] = useState(0);

  const [initialAssignmentId, setInitialAssignmentId] = useState<string | null>(null);

  const activeStudent = data.students.find((s) => s.id === data.activeStudentId);
  const canManage = role === 'teacher' || role === 'admin';

  const getPrimaryAction = (): { label: string; onClick: () => void } | null => {
    if (!canManage) return null;
    if (activeSection === 'classes') {
      return { label: 'Add Course', onClick: () => setNewClassTrigger((n) => n + 1) };
    }
    if (activeSection === 'assignments') {
      return { label: 'New Assignment', onClick: () => setNewAssignmentTrigger((n) => n + 1) };
    }
    if (activeSection === 'students') {
      return { label: 'Enroll Student', onClick: () => setNewStudentTrigger((n) => n + 1) };
    }
    if (activeSection === 'announcements') {
      return { label: 'Post Notice', onClick: () => setNewAnnouncementTrigger((n) => n + 1) };
    }
    return {
      label: 'Post Notice',
      onClick: () => {
        setActiveSection('announcements');
        setNewAnnouncementTrigger((n) => n + 1);
      },
    };
  };

  const primaryAction = getPrimaryAction();

  return (
    <div className="min-h-screen flex bg-[#F6F7F8] text-slate-900">
      <Sidebar
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        role={role}
        onChangeRole={setRole}
        activeStudent={activeStudent}
        allStudents={data.students}
        onSelectStudent={setActiveStudentId}
        onRequestReset={() => setResetDialogOpen(true)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top bar */}
        <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden w-9 h-9 rounded-lg inline-flex items-center justify-center text-slate-600 hover:bg-slate-100 shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0 truncate">
              <span className="text-slate-400 hidden sm:inline whitespace-nowrap">
                Northbrook Academy
              </span>
              <span aria-hidden="true" className="text-slate-300 hidden sm:inline">
                /
              </span>
              <span className="font-semibold text-slate-900 truncate">
                {activeSection === 'students' && role === 'student'
                  ? 'My Profile & Grades'
                  : SECTION_LABELS[activeSection]}
              </span>
            </div>
          </div>

          {primaryAction && (
            <button
              type="button"
              onClick={primaryAction.onClick}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-medium text-white bg-[#14532D] hover:bg-[#166534] rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              {primaryAction.label}
            </button>
          )}
        </header>

        {/* Main workspace viewport */}
        <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-8 py-6 sm:py-8">
          {activeSection === 'overview' && (
            <OverviewView
              data={data}
              role={role}
              onNavigate={setActiveSection}
              onOpenAssignment={(id) => {
                setInitialAssignmentId(id);
                setActiveSection('assignments');
              }}
            />
          )}

          {activeSection === 'classes' && (
            <ClassesView
              data={data}
              role={role}
              onAddClass={addClass}
              onUpdateClass={updateClass}
              onDeleteClass={deleteClass}
              onAddSlot={addScheduleSlot}
              onDeleteSlot={deleteScheduleSlot}
              triggerNewClass={newClassTrigger}
            />
          )}

          {activeSection === 'attendance' && (
            <AttendanceView
              data={data}
              role={role}
              onSetStatus={setAttendanceStatus}
              onMarkAllPresent={markAllPresent}
            />
          )}

          {activeSection === 'assignments' && (
            <AssignmentsView
              data={data}
              role={role}
              onAddAssignment={addAssignment}
              onUpdateAssignment={updateAssignment}
              onDeleteAssignment={deleteAssignment}
              onUpdateSubmission={updateSubmission}
              triggerNewAssignment={newAssignmentTrigger}
              initialOpenAssignmentId={initialAssignmentId}
              onClearInitialOpen={() => setInitialAssignmentId(null)}
            />
          )}

          {activeSection === 'students' && (
            <StudentsView
              data={data}
              role={role}
              onAddStudent={addStudent}
              onUpdateStudent={updateStudent}
              onDeleteStudent={deleteStudent}
              triggerNewStudent={newStudentTrigger}
            />
          )}

          {activeSection === 'announcements' && (
            <AnnouncementsView
              data={data}
              role={role}
              onAddAnnouncement={addAnnouncement}
              onUpdateAnnouncement={updateAnnouncement}
              onDeleteAnnouncement={deleteAnnouncement}
              triggerNewAnnouncement={newAnnouncementTrigger}
            />
          )}
        </main>
      </div>

      <ConfirmDialog
        open={resetDialogOpen}
        title="Reset sample data?"
        message="This will restore the default courses, schedule, students, attendance records, assignments, and announcements stored in your browser."
        confirmLabel="Reset Data"
        destructive
        onCancel={() => setResetDialogOpen(false)}
        onConfirm={resetDemoData}
      />
    </div>
  );
}

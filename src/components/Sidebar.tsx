import {
  BookOpen,
  CalendarCheck2,
  ClipboardList,
  GraduationCap,
  LayoutDashboard,
  Megaphone,
  RotateCcw,
  Users,
  X,
} from 'lucide-react';
import { CAMPUS_IMAGES } from '../data/seedData';
import { NavSection, Role, Student } from '../types';
import { Avatar } from './Avatar';

interface SidebarProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  role: Role;
  onChangeRole: (role: Role) => void;
  activeStudent?: Student;
  allStudents: Student[];
  onSelectStudent: (id: string) => void;
  onRequestReset: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: { id: NavSection; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'classes', label: 'Classes & Schedule', icon: BookOpen },
  { id: 'attendance', label: 'Attendance', icon: CalendarCheck2 },
  { id: 'assignments', label: 'Assignments', icon: ClipboardList },
  { id: 'students', label: 'Students', icon: Users },
  { id: 'announcements', label: 'Announcements', icon: Megaphone },
];

const ROLE_OPTIONS: { id: Role; label: string }[] = [
  { id: 'teacher', label: 'Teacher' },
  { id: 'student', label: 'Student' },
  { id: 'admin', label: 'Admin' },
];

export function Sidebar({
  activeSection,
  onSelectSection,
  role,
  onChangeRole,
  activeStudent,
  allStudents,
  onSelectStudent,
  onRequestReset,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const userProfile =
    role === 'admin'
      ? {
          name: 'Margaret Bennett',
          subtitle: 'Head of School',
          avatar: CAMPUS_IMAGES.principal,
          initials: 'MB',
        }
      : role === 'student'
        ? {
            name: activeStudent?.fullName || 'Student Account',
            subtitle: `${activeStudent?.gradeLevel || 'Grade 11'} · ${activeStudent?.studentNumber || ''}`,
            avatar: activeStudent?.avatarUrl,
            initials: activeStudent?.initials || 'ST',
          }
        : {
            name: 'Mr. David Chen',
            subtitle: 'Mathematics · Room B-214',
            avatar: CAMPUS_IMAGES.teacherMath,
            initials: 'DC',
          };

  const navContent = (
    <div className="flex flex-col h-full bg-white border-r border-slate-200">
      {/* Brand header */}
      <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200 shrink-0">
        <button
          type="button"
          onClick={() => {
            onSelectSection('overview');
            onCloseMobile();
          }}
          className="flex items-center gap-2.5 text-left group whitespace-nowrap shrink-0"
        >
          <span className="w-8 h-8 rounded-lg bg-[#14532D] text-white inline-flex items-center justify-center shrink-0">
            <GraduationCap className="w-4 h-4" />
          </span>
          <span className="font-display text-lg font-semibold tracking-tight text-slate-900">
            Northbrook
          </span>
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="lg:hidden w-9 h-9 rounded-lg inline-flex items-center justify-center text-slate-500 hover:bg-slate-100"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Main navigation */}
      <nav aria-label="Primary navigation" className="flex-1 overflow-y-auto px-3 py-5 space-y-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectSection(item.id);
                onCloseMobile();
              }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                active
                  ? 'bg-[#14532D] text-white'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Role switcher & active account */}
      <div className="p-4 border-t border-slate-200 space-y-4 shrink-0">
        <div>
          <p className="text-xs font-medium text-slate-500 mb-2">View portal as</p>
          <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg">
            {ROLE_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChangeRole(opt.id)}
                className={`py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  role === opt.id
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          {role === 'student' && allStudents.length > 0 && (
            <select
              aria-label="Select active student"
              value={activeStudent?.id || ''}
              onChange={(e) => onSelectStudent(e.target.value)}
              className="mt-2 w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-700 focus:border-[#14532D] focus:outline-none"
            >
              {allStudents.map((stu) => (
                <option key={stu.id} value={stu.id}>
                  {stu.fullName} ({stu.gradeLevel})
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="flex items-center gap-3 pt-1">
          <Avatar
            src={userProfile.avatar}
            name={userProfile.name}
            initials={userProfile.initials}
            size="sm"
          />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-slate-900 truncate">{userProfile.name}</p>
            <p className="text-xs text-slate-500 truncate">{userProfile.subtitle}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={onRequestReset}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors whitespace-nowrap"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset Sample Data
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 h-screen sticky top-0">{navContent}</aside>

      {/* Mobile slide-over sidebar */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 lg:hidden bg-slate-950/35 backdrop-blur-[1px]"
          onClick={onCloseMobile}
        >
          <aside className="w-72 max-w-[85vw] h-full" onClick={(e) => e.stopPropagation()}>
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
}

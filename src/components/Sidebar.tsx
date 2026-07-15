import React, { useState, useEffect } from 'react';
import {
  GraduationCap, LayoutDashboard, Users, BookOpen, Briefcase, CalendarClock, ClipboardList, 
  FileText, Award, LogOut, CheckSquare, Bell, User, Video, FileBadge, UserCheck, BarChart3, Settings as SettingsIcon
} from 'lucide-react';

interface SidebarProps {
  userRole: 'admin' | 'trainer' | 'student';
  userName: string;
  userEmail: string;
  userAvatar?: string;
  currentTab: string;
  setCurrentTab: (tab: string) => void;
  onLogout: () => void;
  unreadNotificationsCount: number;
  originalRole?: 'admin' | 'trainer' | 'student';
  onChangeRole?: (role: 'admin' | 'trainer' | 'student') => void;
}

export default function Sidebar({
  userRole,
  userName,
  userEmail,
  userAvatar,
  currentTab,
  setCurrentTab,
  onLogout,
  unreadNotificationsCount,
  originalRole,
  onChangeRole
}: SidebarProps) {
  const [systemSettings, setSystemSettings] = useState<any>(null);

  useEffect(() => {
    fetch('/api/settings')
      .then((res) => res.json())
      .then((data) => {
        if (data && !data.message) {
          setSystemSettings(data);
        }
      })
      .catch((err) => console.error('Failed to load settings in Sidebar:', err));
  }, []);
  
  // Custom navigation structure based on role
  const getNavItems = () => {
    switch (userRole) {
      case 'admin':
        return [
          { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
          { id: 'students', label: 'Manage Students', icon: Users },
          { id: 'trainers', label: 'Manage Trainers', icon: UserCheck },
          { id: 'courses', label: 'Manage Courses', icon: BookOpen },
          { id: 'assignments', label: 'Manage Assignments', icon: ClipboardList },
          { id: 'tests', label: 'Manage Quizzes', icon: CheckSquare },
          { id: 'internships', label: 'Manage Internships', icon: Briefcase },
          { id: 'workshops', label: 'Manage Workshops & Bootcamps', icon: CalendarClock },
          { id: 'attendance', label: 'Manage Attendance', icon: CheckSquare },
          { id: 'certificates', label: 'Manage Certificates', icon: Award },
          { id: 'reports', label: 'Reports & Analytics', icon: BarChart3 },
          { id: 'profile', label: 'Profile', icon: User },
          { id: 'settings', label: 'Settings', icon: SettingsIcon }
        ];
      case 'trainer':
        return [
          { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
          { id: 'courses', label: 'My Courses', icon: BookOpen },
          { id: 'videos', label: 'Upload Videos', icon: Video },
          { id: 'materials', label: 'Study Materials', icon: FileText },
          { id: 'assignments', label: 'Assignments', icon: ClipboardList },
          { id: 'tests', label: 'Tests & Quizzes', icon: CheckSquare },
          { id: 'performance', label: 'Student Performance', icon: UserCheck },
          { id: 'attendance', label: 'Attendance', icon: CalendarClock },
          { id: 'certificates', label: 'Manage Certificates', icon: Award },
          { id: 'internships', label: 'Manage Internships', icon: Briefcase },
          { id: 'workshops', label: 'Manage Workshops & Bootcamps', icon: CalendarClock },
          { id: 'reports', label: 'Reports', icon: BarChart3 },
          { id: 'profile', label: 'Profile', icon: User },
          { id: 'settings', label: 'Settings', icon: SettingsIcon }
        ];
      case 'student':
        return [
          { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
          { id: 'progress', label: 'My Progress', icon: BarChart3 },
          { id: 'courses', label: 'My Courses', icon: BookOpen },
          { id: 'videos', label: 'Course Videos', icon: Video },
          { id: 'materials', label: 'Study Materials', icon: FileText },
          { id: 'assignments', label: 'Assignments', icon: ClipboardList },
          { id: 'tests', label: 'Tests & Quizzes', icon: CheckSquare },
          { id: 'attendance', label: 'Attendance', icon: CalendarClock },
          { id: 'certificates', label: 'Certificates', icon: Award },
          { id: 'internships', label: 'Internships', icon: Briefcase },
          { id: 'workshops', label: 'Workshops & Bootcamps', icon: CalendarClock },
          { id: 'profile', label: 'Profile', icon: User },
          { id: 'settings', label: 'Settings', icon: SettingsIcon }
        ];
    }
  };

  const navItems = getNavItems();

  return (
    <aside className="w-64 bg-slate-900 text-slate-300 flex flex-col h-screen border-r border-slate-800 font-sans select-none shrink-0">
      {/* Header logo */}
      <div className="h-16 flex items-center px-6 gap-3 border-b border-slate-800" id="sidebar-header-logo-container">
        {systemSettings?.sidebarLogo ? (
          <img 
            src={systemSettings.sidebarLogo} 
            alt="Sidebar Logo" 
            className="max-h-10 max-w-full object-contain" 
            referrerPolicy="no-referrer" 
          />
        ) : (
          <>
            <div className="bg-brand-600 p-2 rounded-lg text-white">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div className="flex flex-col">
              <span className="text-sm font-bold font-display tracking-tight text-white leading-none">
                ZENTRIYA
              </span>
              <span className="text-[10px] text-slate-400 font-semibold tracking-wider uppercase mt-1 leading-none">
                IT SOLUTIONS
              </span>
            </div>
          </>
        )}
      </div>

      {/* Active User Information Card */}
      <div className="p-4 mx-3 my-4 bg-slate-850 rounded-xl border border-slate-800/60 flex items-center gap-3">
        {userAvatar ? (
          <img 
            src={userAvatar} 
            alt={userName} 
            className="h-10 w-10 rounded-full object-cover shrink-0 border border-slate-700" 
            referrerPolicy="no-referrer"
          />
        ) : (
          <div className="h-10 w-10 rounded-full bg-brand-600/20 text-brand-400 font-bold font-display flex items-center justify-center text-sm uppercase shrink-0 border border-brand-500/20">
            {userName.charAt(0)}
          </div>
        )}
        <div className="overflow-hidden">
          <h4 className="text-sm font-semibold text-white leading-none truncate">{userName}</h4>
          <span className="text-[10px] text-slate-400 font-medium capitalize block mt-1 leading-none">
            {userRole === 'admin' ? '🛡️ Administrator' : userRole === 'trainer' ? '👨‍🏫 Training Instructor' : '🎓 Enrolled Student'}
          </span>
        </div>
      </div>

      {/* Admin Sandbox Role Switcher */}
      {originalRole === 'admin' && onChangeRole && (
        <div className="mx-3 mb-4 p-3 bg-slate-800/50 rounded-xl border border-slate-800 flex flex-col gap-2">
          <span className="text-[10px] text-slate-400 font-bold tracking-wider uppercase font-display block">
            Role Viewing Sandbox
          </span>
          <div className="grid grid-cols-3 gap-1">
            {(['admin', 'trainer', 'student'] as const).map((role) => (
              <button
                key={role}
                onClick={() => {
                  onChangeRole(role);
                  setCurrentTab('dashboard');
                }}
                className={`py-1 rounded-lg text-[10px] font-bold uppercase transition-all duration-200 cursor-pointer ${
                  userRole === role
                    ? 'bg-brand-600 text-white shadow'
                    : 'bg-slate-900 text-slate-400 hover:text-slate-200 hover:bg-slate-850'
                }`}
              >
                {role}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Navigation list */}
      <nav className="flex-1 px-3 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setCurrentTab(item.id)}
              className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 cursor-pointer ${
                isActive
                  ? 'bg-brand-600 text-white shadow-md shadow-brand-500/10'
                  : 'text-slate-400 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <Icon className={`h-4 w-4 ${isActive ? 'text-white' : 'text-slate-400 group-hover:text-white'}`} />
              <span>{item.label}</span>
              {item.id === 'dashboard' && unreadNotificationsCount > 0 && (
                <span className="ml-auto bg-brand-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full animate-pulse">
                  {unreadNotificationsCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Footer log out button */}
      <div className="p-4 border-t border-slate-800">
        <button
          onClick={onLogout}
          className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium text-rose-400 hover:bg-rose-500/10 hover:text-rose-300 transition-all cursor-pointer"
        >
          <LogOut className="h-4 w-4" />
          <span>Sign Out Session</span>
        </button>
      </div>
    </aside>
  );
}

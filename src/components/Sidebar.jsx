import React, { useState } from 'react';
import {
  Users, BookOpen, Calendar, FileText, LogOut, X, GraduationCap,
  UserCheck, ClipboardList, Home, Building, Settings, Book, User,
  Layers, LayoutDashboard, Sparkles, Award
} from 'lucide-react';

const getGradient = (colorString = '') => {
  const s = colorString.toLowerCase();
  if (s.includes('indigo')) return 'gradient-indigo';
  if (s.includes('purple') || s.includes('violet') || s.includes('fuchsia')) return 'gradient-purple';
  if (s.includes('green') || s.includes('emerald') || s.includes('lime')) return 'gradient-green';
  if (s.includes('blue') || s.includes('cyan') || s.includes('teal') || s.includes('sky')) return 'gradient-blue';
  return 'gradient-orange';
};

const Sidebar = ({ user, onLogout, currentPage, setCurrentPage, isMobileOpen, setIsMobileOpen, variant = 'dark' }) => {
  const isLight = variant === 'light';
  const [collapsed, setCollapsed] = useState(false);
  const [query, setQuery] = useState('');

  // Define menu items with colors for each role
  const menuItems = {
    admin: [
      { icon: LayoutDashboard, label: 'Dashboard', id: 'dashboard', color: 'from-purple-500 to-pink-500', iconBg: 'bg-purple-500' },
      { icon: Users, label: 'Users', id: 'users', color: 'from-blue-500 to-cyan-500', iconBg: 'bg-blue-500' },
      { icon: Users, label: 'Admissions', id: 'students', color: 'from-cyan-500 to-teal-500', iconBg: 'bg-cyan-500' },
      { icon: Users, label: 'Student Records', id: 'studentsRecords', color: 'from-green-500 to-emerald-500', iconBg: 'bg-green-500' },
      { icon: UserCheck, label: 'Teachers', id: 'teachers', color: 'from-green-500 to-emerald-500', iconBg: 'bg-green-500' },
      { icon: Book, label: 'Library', id: 'library', color: 'from-violet-500 to-purple-500', iconBg: 'bg-violet-500' },
      { icon: BookOpen, label: 'Classes', id: 'classes', color: 'from-pink-500 to-rose-500', iconBg: 'bg-pink-500' },
      { icon: BookOpen, label: 'Courses', id: 'courses', color: 'from-orange-500 to-red-500', iconBg: 'bg-orange-500' },
      { icon: Layers, label: 'Modules', id: 'modules', color: 'from-indigo-500 to-blue-500', iconBg: 'bg-indigo-500' },
      { icon: Building, label: 'Departments', id: 'departments', color: 'from-yellow-500 to-orange-500', iconBg: 'bg-yellow-500' },
      { icon: ClipboardList, label: 'Attendance', id: 'attendance', color: 'from-lime-500 to-green-500', iconBg: 'bg-lime-500' },
      { icon: ClipboardList, label: 'Announcements', id: 'announcements', color: 'from-orange-500 to-red-500', iconBg: 'bg-orange-500' },
      { icon: FileText, label: 'Assignments', id: 'assignments', color: 'from-fuchsia-500 to-pink-500', iconBg: 'bg-fuchsia-500' },
      { icon: Calendar, label: 'Exams', id: 'exams', color: 'from-red-500 to-pink-500', iconBg: 'bg-red-500' },
      { icon: Calendar, label: 'Timetable', id: 'timetable', color: 'from-teal-500 to-cyan-500', iconBg: 'bg-teal-500' },
      { icon: FileText, label: 'Reports', id: 'reports', color: 'from-amber-500 to-orange-500', iconBg: 'bg-amber-500' },
      { icon: Home, label: 'Hostel', id: 'hostel', color: 'from-sky-500 to-blue-500', iconBg: 'bg-sky-500' },
      { icon: FileText, label: 'Results', id: 'results', color: 'from-amber-500 to-orange-500', iconBg: 'bg-amber-500' },
      { icon: Settings, label: 'Settings', id: 'settings', color: 'from-slate-500 to-gray-500', iconBg: 'bg-slate-500' }
    ],
    student: [
      { icon: User, label: 'My Portal', id: 'portal', color: 'from-purple-500 to-pink-500', iconBg: 'bg-purple-500' },
      { icon: Book, label: 'Library', id: 'library', color: 'from-blue-500 to-cyan-500', iconBg: 'bg-blue-500' },
      { icon: BookOpen, label: 'My Courses', id: 'courses', color: 'from-green-500 to-emerald-500', iconBg: 'bg-green-500' },
      { icon: FileText, label: 'Assignments', id: 'assignments', color: 'from-orange-500 to-red-500', iconBg: 'bg-orange-500' },
      { icon: Calendar, label: 'Exams', id: 'exams', color: 'from-pink-500 to-rose-500', iconBg: 'bg-pink-500' },
      { icon: Award, label: 'My Grades', id: 'grades', color: 'from-yellow-500 to-orange-500', iconBg: 'bg-yellow-500' },
      { icon: Calendar, label: 'Timetable', id: 'timetable', color: 'from-cyan-500 to-blue-500', iconBg: 'bg-cyan-500' }
    ],
    teacher: [
      { icon: LayoutDashboard, label: 'Dashboard', id: 'dashboard', color: 'from-purple-500 to-pink-500', iconBg: 'bg-purple-500' },
      { icon: BookOpen, label: 'My Classes', id: 'classes', color: 'from-blue-500 to-cyan-500', iconBg: 'bg-blue-500' },
      { icon: Layers, label: 'My Modules', id: 'modules', color: 'from-green-500 to-emerald-500', iconBg: 'bg-green-500' },
      { icon: ClipboardList, label: 'Attendance', id: 'attendance', color: 'from-orange-500 to-red-500', iconBg: 'bg-orange-500' },
      { icon: FileText, label: 'Assignments', id: 'assignments', color: 'from-pink-500 to-rose-500', iconBg: 'bg-pink-500' },
      { icon: Calendar, label: 'Exams', id: 'exams', color: 'from-indigo-500 to-purple-500', iconBg: 'bg-indigo-500' },
      { icon: Calendar, label: 'Timetable', id: 'timetable', color: 'from-cyan-500 to-blue-500', iconBg: 'bg-cyan-500' },
      { icon: FileText, label: 'Results', id: 'results', color: 'from-yellow-500 to-orange-500', iconBg: 'bg-yellow-500' }
    ],
    librarian: [
      { icon: Book, label: 'Library', id: 'library', color: 'from-purple-500 to-pink-500', iconBg: 'bg-purple-500' },
      { icon: Layers, label: 'Manage Books', id: 'library', color: 'from-blue-500 to-cyan-500', iconBg: 'bg-blue-500' }
    ],
    warden: [
      { icon: Home, label: 'Hostel Management', id: 'hostel', color: 'from-purple-500 to-pink-500', iconBg: 'bg-purple-500' },
      { icon: Users, label: 'Room Allocations', id: 'hostel', color: 'from-blue-500 to-cyan-500', iconBg: 'bg-blue-500' }
    ],
    hod: [
      { icon: LayoutDashboard, label: 'Dashboard', id: 'dashboard', color: 'from-purple-500 to-pink-500', iconBg: 'bg-purple-500' },
      { icon: Building, label: 'Departments', id: 'departments', color: 'from-blue-500 to-cyan-500', iconBg: 'bg-blue-500' },
      { icon: BookOpen, label: 'Courses', id: 'courses', color: 'from-green-500 to-emerald-500', iconBg: 'bg-green-500' },
      { icon: Layers, label: 'Modules', id: 'modules', color: 'from-orange-500 to-red-500', iconBg: 'bg-orange-500' },
      { icon: Calendar, label: 'Timetable', id: 'timetable', color: 'from-pink-500 to-rose-500', iconBg: 'bg-pink-500' },
      { icon: FileText, label: 'Reports', id: 'reports', color: 'from-indigo-500 to-purple-500', iconBg: 'bg-indigo-500' }
    ],
    accountant: [
      { icon: FileText, label: 'Financial Reports', id: 'reports', color: 'from-green-500 to-emerald-500', iconBg: 'bg-green-500' },
      { icon: Users, label: 'Student Payments', id: 'students', color: 'from-blue-500 to-cyan-500', iconBg: 'bg-blue-500' },
      { icon: Building, label: 'Department Budgets', id: 'departments', color: 'from-purple-500 to-pink-500', iconBg: 'bg-purple-500' }
    ]
  };

  const role = (user?.role || '').toLowerCase();
  const items = menuItems[role] || [];
  const filteredItems = items.filter(i => i.label.toLowerCase().includes(query.toLowerCase()));

  return (
    <>
      {/* Mobile Overlay */}
      {isMobileOpen && (
        <div
          className="animate-fade-in"
          onClick={() => setIsMobileOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: isLight ? 'rgba(0,0,0,0.2)' : 'rgba(0,0,0,0.6)',
            backdropFilter: 'blur(6px)',
            zIndex: 40
          }}
        />
      )}

      {/* Sidebar Container */}
      <div
        className={`scrollbar-thin lg:translate-x-0 ${isMobileOpen ? 'translate-x-0' : '-translate-x-full'}`}
        style={{
          position: 'fixed',
          top: 0,
          bottom: 0,
          left: 0,
          zIndex: 50,
          width: collapsed ? 80 : 288,
          backgroundColor: isLight ? '#ffffff' : 'rgba(2,6,23,0.8)',
          borderRight: isLight ? '1px solid #e5e7eb' : '1px solid rgba(255,255,255,0.1)',
          boxShadow: isLight ? 'var(--shadow-sm)' : 'var(--shadow-xl)',
          transition: 'transform var(--transition-base), width var(--transition-base)',
          overflowY: 'auto',
          overflowX: 'hidden'
        }}
      >

        {/* Animated Background Pattern */}
        <div className={`${isLight ? 'hidden' : 'absolute inset-0 opacity-5'}`}>
          <div className="absolute inset-0 bg-grid-white/[0.02] bg-[size:20px_20px]"></div>
        </div>

        <div className="relative h-full flex flex-col">

          {/* Header Section */}
          <div className={`p-6 ${isLight ? 'border-b border-gray-200' : 'border-b border-white/10'}`}>
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center space-x-3">
                {/* Animated Logo */}
                <div className="relative">
                  <div className={`${isLight ? 'hidden' : 'absolute inset-0 bg-blue-600 rounded-xl blur-lg opacity-40 animate-pulse'}`}></div>
                  <div className={`relative w-12 h-12 ${isLight ? 'bg-blue-600' : 'bg-gradient-to-br from-cyan-500 to-blue-600'} rounded-xl flex items-center justify-center ${isLight ? 'shadow-sm' : 'shadow-lg'} transform hover:scale-110 transition-transform duration-300`}>
                    <GraduationCap className="text-white" size={24} />
                  </div>
                </div>

                <div className={`${collapsed ? 'hidden' : 'block'}`}>
                  <h1 className={`${isLight ? 'text-gray-900 font-black text-xl' : 'font-black text-xl bg-gradient-to-r from-cyan-400 to-blue-400 bg-clip-text text-transparent'}`}>SMS</h1>
                  <p className={`text-xs capitalize flex items-center ${isLight ? 'text-gray-500' : 'text-gray-400'}`}>
                    <span className="w-2 h-2 bg-green-500 rounded-full mr-1 animate-pulse"></span>
                    {user.role}
                  </p>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <button
                  onClick={() => setCollapsed(!collapsed)}
                  className={`p-2 rounded-lg transition-colors ${isLight ? 'hover:bg-gray-100' : 'hover:bg-white/10'}`}
                >
                  <Settings className={isLight ? 'text-gray-600' : 'text-gray-400'} size={18} />
                </button>
                <button
                  onClick={() => setIsMobileOpen(false)}
                  className={`lg:hidden p-2 rounded-lg transition-colors ${isLight ? 'hover:bg-gray-100' : 'hover:bg-white/10'}`}
                >
                  <X className={isLight ? 'text-gray-600' : 'text-gray-400'} size={20} />
                </button>
              </div>
            </div>

            {/* Subtle Tag */}
            <div className={`${collapsed ? 'hidden' : 'flex'} items-center space-x-1 mt-3 px-3 py-2 rounded-lg ${isLight ? 'bg-gray-100 border border-gray-200' : 'bg-white/5 border border-white/10'}`}>
              <Sparkles className={isLight ? 'text-blue-600' : 'text-blue-300'} size={14} />
              <span className={`text-xs ${isLight ? 'text-gray-600' : 'text-gray-400'}`}>Premium Account</span>
            </div>
            <div className={`${collapsed ? 'hidden' : 'mt-3'}`}>
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search..."
                className="form-input"
                style={{
                  backgroundColor: isLight ? 'var(--color-gray-100)' : 'rgba(255,255,255,0.05)',
                  borderColor: isLight ? 'var(--color-gray-200)' : 'rgba(255,255,255,0.1)',
                  color: isLight ? 'var(--color-gray-900)' : '#ffffff'
                }}
              />
            </div>
          </div>

          {/* Navigation Menu */}
          <nav
            className="flex-1 p-4 space-y-1 overflow-y-auto scrollbar-thin"
            style={{ overflowX: 'hidden' }}
          >
            {filteredItems.map((item, index) => {
              const isActive = currentPage === item.id;

              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setCurrentPage(item.id);
                    setIsMobileOpen(false);
                    window.dispatchEvent(new CustomEvent('navigate', { detail: item.id }));
                  }}
                  className={`w-full ${collapsed ? '' : 'flex'} items-center gap-3 p-4 rounded-xl`}
                  style={{
                    position: 'relative',
                    animationDelay: `${index * 50}ms`,
                    background: isActive ? undefined : (isLight ? 'transparent' : 'rgba(255,255,255,0.05)'),
                    color: isLight ? (isActive ? '#ffffff' : 'var(--color-gray-700)') : (isActive ? '#ffffff' : '#cbd5e1')
                  }}
                  title={collapsed ? item.label : undefined}
                >
                  {/* Active Indicator */}
                  {isActive && (
                    <>
                      <div className={`${isLight ? 'hidden' : 'absolute inset-0 bg-white/10'}`}></div>
                      <div className={`absolute left-0 top-0 bottom-0 w-1 ${isLight ? 'bg-blue-300' : 'bg-white'} rounded-r-full`}></div>
                    </>
                  )}

                  {/* Icon Container */}
                  <div className="p-2 rounded-lg" style={{ background: isActive ? 'rgba(255,255,255,0.2)' : (isLight ? 'var(--color-gray-100)' : 'rgba(255,255,255,0.1)') }}>
                    <item.icon size={20} />
                  </div>

                  {/* Label */}
                  <span
                    className={`${collapsed ? 'hidden' : 'block'} relative z-10 font-semibold text-sm ${isLight ? 'text-gray-800' : ''}`}
                    style={{ overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis' }}
                  >
                    {item.label}
                  </span>

                  {isActive && (
                    <div className={getGradient(item.color)} style={{ position: 'absolute', inset: 0, borderRadius: 12, opacity: 0.95 }} />
                  )}

                  {/* Arrow Indicator for Active */}
                  {isActive && (
                    <div className={`${collapsed ? 'hidden' : 'ml-auto'}`}>
                      <div className={`w-2 h-2 rounded-full animate-pulse ${isLight ? 'bg-white' : 'bg-white'}`}></div>
                    </div>
                  )}
                </button>
              );
            })}
          </nav>

          {/* User Profile Section */}
          <div className={`p-4 ${isLight ? 'border-t border-gray-200' : 'border-t border-white/10'}`}>
            <div className={`mb-3 p-4 rounded-xl ${isLight ? 'bg-gray-50 border border-gray-200' : 'bg-gradient-to-r from-purple-500/10 to-pink-500/10 border border-purple-500/20'}`}>
              <div className="flex items-center space-x-3">
                <div className="relative">
                  <div className={`${isLight ? 'hidden' : 'absolute inset-0 bg-blue-600 rounded-full blur-md opacity-40'}`}></div>
                  <div className={`relative w-12 h-12 ${isLight ? 'bg-blue-600 ring-blue-100' : 'bg-gradient-to-br from-cyan-500 to-blue-600 ring-white/20'} rounded-full flex items-center justify-center ring-2`}>
                    <span className="text-white font-bold text-lg">
                      {user.name.charAt(0).toUpperCase()}
                    </span>
                  </div>
                </div>
                <div className={`${collapsed ? 'hidden' : 'flex-1 min-w-0'}`}>
                  <p className={`text-sm font-bold truncate ${isLight ? 'text-gray-900' : 'text-white'}`}>{user.name}</p>
                  <p className={`text-xs truncate ${isLight ? 'text-gray-600' : 'text-gray-400'}`}>{user.email}</p>
                </div>
              </div>
            </div>

            {/* Logout Button */}
            <button onClick={onLogout} className="w-full btn btn-primary">
              <LogOut size={18} />
              {!collapsed && <span className="font-semibold text-sm">Logout</span>}
            </button>
          </div>
        </div>

        {/* Decorative Elements */}
        <div className={`${isLight ? 'hidden' : 'absolute top-0 right-0 w-32 h-32 bg-blue-500 rounded-full blur-3xl opacity-10 -translate-y-1/2 translate-x-1/2'}`}></div>
        <div className={`${isLight ? 'hidden' : 'absolute bottom-0 left-0 w-32 h-32 bg-cyan-500 rounded-full blur-3xl opacity-10 translate-y-1/2 -translate-x-1/2'}`}></div>
      </div>
    </>
  );
};

export default Sidebar;

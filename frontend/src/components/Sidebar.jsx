import React, { useState } from 'react';
import {
  Award,
  Book,
  BookOpen,
  Building,
  Calendar,
  ClipboardList,
  FileText,
  GraduationCap,
  Home,
  LayoutDashboard,
  Library,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  ShieldCheck,
  User,
  UserCheck,
  Users,
  X,
} from 'lucide-react';

const menuGroups = {
  admin: [
    { label: 'Workspace', items: [{ icon: LayoutDashboard, label: 'Dashboard', id: 'dashboard' }] },
    {
      label: 'People',
      items: [
        { icon: ShieldCheck, label: 'User management', id: 'users' },
        { icon: Users, label: 'Admissions', id: 'students' },
        { icon: Users, label: 'Student records', id: 'studentsRecords' },
        { icon: UserCheck, label: 'Teachers', id: 'teachers' },
      ],
    },
    {
      label: 'Academics',
      items: [
        { icon: Building, label: 'Departments', id: 'departments' },
        { icon: BookOpen, label: 'Classes', id: 'classes' },
        { icon: BookOpen, label: 'Courses', id: 'courses' },
        { icon: ClipboardList, label: 'Modules', id: 'modules' },
        { icon: Calendar, label: 'Timetable', id: 'timetable' },
        { icon: ClipboardList, label: 'Attendance', id: 'attendance' },
        { icon: FileText, label: 'Assignments', id: 'assignments' },
        { icon: Calendar, label: 'Exams', id: 'exams' },
        { icon: Award, label: 'Results', id: 'results' },
      ],
    },
    {
      label: 'Operations',
      items: [
        { icon: Library, label: 'Library', id: 'library' },
        { icon: Home, label: 'Hostel', id: 'hostel' },
        { icon: FileText, label: 'Announcements', id: 'announcements' },
        { icon: FileText, label: 'Reports', id: 'reports' },
        { icon: FileText, label: 'Accounts', id: 'accounts' },
        { icon: FileText, label: 'Fees', id: 'fees' },
        { icon: FileText, label: 'Salary', id: 'salary' },
        { icon: Settings, label: 'Settings', id: 'settings' },
      ],
    },
  ],
  student: [
    {
      label: 'My learning',
      items: [
        { icon: User, label: 'My portal', id: 'portal' },
        { icon: BookOpen, label: 'My courses', id: 'courses' },
        { icon: FileText, label: 'Assignments', id: 'assignments' },
        { icon: Calendar, label: 'Exams', id: 'exams' },
        { icon: Award, label: 'My grades', id: 'grades' },
        { icon: Calendar, label: 'Timetable', id: 'timetable' },
      ],
    },
    { label: 'Resources', items: [{ icon: Book, label: 'Library', id: 'library' }] },
  ],
  teacher: [
    {
      label: 'Teaching',
      items: [
        { icon: LayoutDashboard, label: 'Dashboard', id: 'dashboard' },
        { icon: BookOpen, label: 'My classes', id: 'classes' },
        { icon: ClipboardList, label: 'My modules', id: 'modules' },
        { icon: ClipboardList, label: 'Attendance', id: 'attendance' },
        { icon: FileText, label: 'Assignments', id: 'assignments' },
        { icon: Calendar, label: 'Exams', id: 'exams' },
        { icon: Calendar, label: 'Timetable', id: 'timetable' },
        { icon: Award, label: 'Results', id: 'results' },
      ],
    },
  ],
  librarian: [
    {
      label: 'Library',
      items: [
        { icon: Library, label: 'Catalog', id: 'library' },
        { icon: Book, label: 'By department', id: 'booksByDept' },
      ],
    },
  ],
  warden: [
    { label: 'Residence', items: [{ icon: Home, label: 'Hostel management', id: 'hostel' }] },
  ],
  hod: [
    {
      label: 'Department',
      items: [
        { icon: LayoutDashboard, label: 'Dashboard', id: 'dashboard' },
        { icon: Building, label: 'Departments', id: 'departments' },
        { icon: BookOpen, label: 'Courses', id: 'courses' },
        { icon: ClipboardList, label: 'Modules', id: 'modules' },
        { icon: Calendar, label: 'Timetable', id: 'timetable' },
        { icon: FileText, label: 'Reports', id: 'reports' },
      ],
    },
  ],
  accountant: [
    { label: 'Workspace', items: [{ icon: LayoutDashboard, label: 'Dashboard', id: 'dashboard' }] },
    {
      label: 'Finance',
      items: [
        { icon: FileText, label: 'Accounts', id: 'accounts' },
        { icon: FileText, label: 'Fees', id: 'fees' },
        { icon: FileText, label: 'Salary', id: 'salary' },
        { icon: FileText, label: 'Financial reports', id: 'reports' },
      ],
    },
  ],
};

const groupIcons = {
  Workspace: LayoutDashboard,
  People: Users,
  Academics: BookOpen,
  Operations: Settings,
  'My learning': BookOpen,
  Resources: Library,
  Teaching: BookOpen,
  Library,
  Residence: Home,
  Department: Building,
  Finance: FileText,
};

const Sidebar = ({
  user,
  onLogout,
  currentPage,
  setCurrentPage,
  isMobileOpen,
  setIsMobileOpen,
  collapsed,
  setCollapsed,
}) => {
  const [query, setQuery] = useState('');
  const role = (user?.role || '').toLowerCase();
  const groups = menuGroups[role] || [];
  const filteredGroups = groups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => item.label.toLowerCase().includes(query.trim().toLowerCase())),
    }))
    .filter((group) => group.items.length > 0);
  const initials = (user?.name || 'User')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');
  const roleLabel = role ? role.replace(/\b\w/g, (letter) => letter.toUpperCase()) : 'Member';

  const navigate = (page) => {
    setCurrentPage(page);
    setIsMobileOpen(false);
    window.dispatchEvent(new CustomEvent('navigate', { detail: page }));
  };

  return (
    <>
      {isMobileOpen && (
        <button
          type="button"
          className="app-sidebar-backdrop"
          aria-label="Close navigation"
          onClick={() => setIsMobileOpen(false)}
        />
      )}

      <aside
        className={`app-glass-sidebar ${collapsed ? 'is-collapsed' : ''} ${isMobileOpen ? 'is-open' : ''}`}
        style={{ width: collapsed ? 82 : 280 }}
        aria-label="Main navigation"
      >
        <div className="app-sidebar-brand">
          <div className="app-sidebar-brand-mark">
            <GraduationCap size={23} />
          </div>
          {!collapsed && (
            <div className="app-sidebar-brand-copy">
              <strong>SMS</strong>
              <span>School management</span>
            </div>
          )}
          <button
            type="button"
            className="app-sidebar-icon-button app-sidebar-collapse"
            onClick={() => setCollapsed(!collapsed)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
          </button>
          <button
            type="button"
            className="app-sidebar-icon-button app-sidebar-mobile-close"
            onClick={() => setIsMobileOpen(false)}
            aria-label="Close navigation"
          >
            <X size={19} />
          </button>
        </div>

        {!collapsed && (
          <div className="app-sidebar-account">
            <span className="app-sidebar-avatar">{initials}</span>
            <div className="app-sidebar-account-copy">
              <strong>{user?.name || 'User'}</strong>
              <span>{roleLabel} account</span>
            </div>
          </div>
        )}

        {!collapsed && (
          <label className="app-sidebar-search">
            <Search size={16} aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Filter navigation"
              aria-label="Filter navigation"
            />
            {query && (
              <button type="button" onClick={() => setQuery('')} aria-label="Clear navigation filter">
                <X size={14} />
              </button>
            )}
          </label>
        )}

        <nav className="app-sidebar-nav">
          {filteredGroups.map((group) => (
            <div
              className={`app-sidebar-group app-sidebar-group-${group.label.toLowerCase().replace(/\s+/g, '-')} ${
                group.items.some((item) => item.id === currentPage) ? 'is-current' : ''
              }`}
              key={group.label}
            >
              {!collapsed && (
                <h2>
                  {React.createElement(groupIcons[group.label] || FileText, { size: 14, 'aria-hidden': true })}
                  <span>{group.label}</span>
                  <span className="app-sidebar-group-count">{group.items.length}</span>
                </h2>
              )}
              {group.items.map(({ icon: Icon, label, id }) => {
                const active = currentPage === id;
                const icon = React.createElement(Icon, { size: 19, 'aria-hidden': true });
                return (
                  <button
                    type="button"
                    key={`${group.label}-${id}`}
                    className={`app-sidebar-link ${active ? 'is-active' : ''}`}
                    onClick={() => navigate(id)}
                    aria-current={active ? 'page' : undefined}
                    title={collapsed ? label : undefined}
                  >
                    {icon}
                    {!collapsed && <span>{label}</span>}
                    {active && <span className="app-sidebar-current" aria-hidden="true" />}
                  </button>
                );
              })}
            </div>
          ))}
          {filteredGroups.length === 0 && !collapsed && (
            <p className="app-sidebar-no-results">No matching sections.</p>
          )}
        </nav>

        <div className="app-sidebar-footer">
          {collapsed && <span className="app-sidebar-avatar" title={user?.name || 'User'}>{initials}</span>}
          <button type="button" className="app-sidebar-logout" onClick={onLogout} title="Sign out">
            <LogOut size={18} aria-hidden="true" />
            {!collapsed && <span>Sign out</span>}
          </button>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;

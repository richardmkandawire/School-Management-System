import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import Header from './Header';
import {
  LayoutDashboard, Users, Book, BookOpen, Layers, Building, Calendar, FileText, Award, Home, Settings, ClipboardList
} from 'lucide-react';

// Import all page components
import Dashboard from '../pages/Dashboard';
import UserManagement from '../pages/UserManagement';
import StudentManagement from '../pages/StudentManagement';
import TeacherManagement from '../pages/TeacherManagement';
import DepartmentManagement from '../pages/DepartmentManagement';
import ClassManagement from '../pages/ClassManagement';
import CourseManagement from '../pages/CourseManagement';
import LibraryManagement from '../pages/LibraryManagement';
import HostelManagement from '../pages/HostelManagement';
import Reports from '../pages/Reports';
import AttendanceManagement from '../pages/AttendanceManagement';
import ExamScheduling from '../pages/ExamScheduling';
import ModuleManagement from '../pages/ModuleManagement';
import Timetable from '../pages/Timetable';
import AssignmentManagement from '../pages/AssignmentManagement';
import SettingsManagement from '../pages/SettingsManagement';
import AnnouncementsManagement from '../pages/AnnouncementsManagement';
import AccountsManagement from '../pages/AccountsManagement';
import FeesManagement from '../pages/FeesManagement';
import SalaryManagement from '../pages/SalaryManagement';
import ResultsManagement from '../pages/ResultsManagement';
import Students from '../pages/Students';
import StudentPortal from '../pages/StudentPortal';

const Layout = () => {
  const { user, logout } = useAuth();
  const [currentPage, setCurrentPage] = useState(
    user?.role === 'admin' ? 'dashboard' :
      user?.role === 'student' ? 'portal' :
        user?.role === 'librarian' ? 'library' :
          user?.role === 'warden' ? 'hostel' :
            user?.role === 'hod' ? 'departments' :
              user?.role === 'teacher' ? 'classes' :
                'library'
  );
  const themeVariant = 'light';

  useEffect(() => {
    const handler = (e) => {
      const nextPage = e.detail;
      if (typeof nextPage === 'string' && nextPage.length > 0) {
        setCurrentPage(nextPage);
        setIsMobileOpen(false);
      }
    };
    window.addEventListener('navigate', handler);
    return () => window.removeEventListener('navigate', handler);
  }, []);

  const roleQuickNav = {
    admin: [
      { icon: LayoutDashboard, id: 'dashboard', label: 'Dashboard' },
      { icon: Users, id: 'students', label: 'Admissions' },
      { icon: Users, id: 'studentsRecords', label: 'Student Records' },
      { icon: Building, id: 'departments', label: 'Departments' },
      { icon: BookOpen, id: 'courses', label: 'Courses' },
      { icon: Layers, id: 'modules', label: 'Modules' },
      { icon: Calendar, id: 'timetable', label: 'Timetable' },
      { icon: FileText, id: 'reports', label: 'Reports' }
    ],
    student: [
      { icon: Users, id: 'portal', label: 'My Portal' },
      { icon: Book, id: 'library', label: 'Library' },
      { icon: BookOpen, id: 'courses', label: 'My Courses' },
      { icon: FileText, id: 'assignments', label: 'Assignments' },
      { icon: Award, id: 'grades', label: 'My Grades' },
      { icon: Calendar, id: 'timetable', label: 'Timetable' }
    ],
    teacher: [
      { icon: LayoutDashboard, id: 'dashboard', label: 'Dashboard' },
      { icon: BookOpen, id: 'classes', label: 'My Classes' },
      { icon: Layers, id: 'modules', label: 'My Modules' },
      { icon: ClipboardList, id: 'attendance', label: 'Attendance' },
      { icon: Calendar, id: 'exams', label: 'Exams' },
      { icon: Calendar, id: 'timetable', label: 'Timetable' },
      { icon: FileText, id: 'results', label: 'Results' }
    ],
    hod: [
      { icon: LayoutDashboard, id: 'dashboard', label: 'Dashboard' },
      { icon: Building, id: 'departments', label: 'Departments' },
      { icon: BookOpen, id: 'courses', label: 'Courses' },
      { icon: Layers, id: 'modules', label: 'Modules' },
      { icon: Calendar, id: 'timetable', label: 'Timetable' },
      { icon: FileText, id: 'reports', label: 'Reports' }
    ],
    librarian: [
      { icon: Book, id: 'library', label: 'Library' }
    ],
    warden: [
      { icon: Home, id: 'hostel', label: 'Hostel' }
    ],
    accountant: [
      { icon: FileText, id: 'reports', label: 'Reports' },
      { icon: Users, id: 'students', label: 'Payments' },
      { icon: Building, id: 'departments', label: 'Budgets' }
    ]
  };
  const quickNavItems = roleQuickNav[user.role] || [{ icon: Settings, id: 'settings', label: 'Settings' }];

  const renderPage = () => {
    switch (currentPage) {
      // Dashboard
      case 'dashboard':
        return <Dashboard />;

      // Admin & Management Pages
      case 'users':
        return <UserManagement />;
      case 'students':
        return <StudentManagement />;
      case 'studentsRecords':
        return <Students />;
      case 'teachers':
        return <TeacherManagement />;

      // Academic Pages
      case 'departments':
        return <DepartmentManagement />;
      case 'classes':
        return <ClassManagement />;
      case 'courses':
        return <CourseManagement />;

      // Library
      case 'library':
        return <LibraryManagement />;

      // Hostel
      case 'hostel':
        return <HostelManagement />;

      // Reports
      case 'reports':
        return <Reports />;
      
      //Attendace
      case 'attendance':
        return <AttendanceManagement />;

      //Modules
      case 'modules':
        return <ModuleManagement />;

      //Timetable
      case 'timetable':
        return <Timetable />;

      //Assignsments
      case 'assignments':
        return <AssignmentManagement />;

      case 'exams':
        return <ExamScheduling />;

      // Settings & Others
      case 'settings':
        return <SettingsManagement />;

      case 'announcements':
        return <AnnouncementsManagement />;

      case 'accounts':
        return <AccountsManagement />;

      case 'fees':
        return <FeesManagement />;

      case 'results':
        return <ResultsManagement />;

      case 'salary':
        return <SalaryManagement />;

      case 'grades':
        return <StudentPortal />;
      case 'portal':
        return <StudentPortal />;

      default:
        return (
          <div className="text-center py-12 text-gray-500">
            <p className="text-lg">Page under development</p>
            <p className="text-sm mt-2">This feature will be available soon</p>
          </div>
        );
    }
  };

  return (
    <div
      className="flex"
      style={{
        minHeight: '100vh',
        backgroundColor: themeVariant === 'light' ? 'var(--color-gray-50)' : 'var(--color-gray-100)'
      }}
    >
      <div
        className="flex-1 flex flex-col"
        style={{
          minWidth: 0,
          backgroundColor: themeVariant === 'light' ? 'transparent' : 'var(--color-gray-100)'
        }}
      >
        <Header user={user} onMenuClick={() => {}} variant={themeVariant} />
        <main
          className="flex-1"
          style={{
            padding: 'var(--spacing-xl)',
            overflow: 'auto'
          }}
        >
          <div className="container">
            {currentPage !== 'dashboard' && (
              <div className="card" style={{ marginBottom: '1rem' }}>
                <button
                  className="btn btn-secondary"
                  onClick={() => window.dispatchEvent(new CustomEvent('navigate', { detail: 'dashboard' }))}
                  title="Return to Dashboard"
                >
                  Return to Dashboard
                </button>
              </div>
            )}
            {renderPage()}
          </div>
        </main>
      </div>
    </div>
  );
};

export default Layout;

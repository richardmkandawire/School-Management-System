import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import Header from './Header';
import Sidebar from './Sidebar';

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
import BooksByDepartment from '../pages/BooksByDepartment';
import ModulesByDepartment from '../pages/ModulesByDepartment';

const pageContexts = {
  dashboard: { section: 'Workspace', page: 'Dashboard' },
  users: { section: 'People', page: 'User management' },
  students: { section: 'People', page: 'Admissions' },
  studentsRecords: { section: 'People', page: 'Student records' },
  teachers: { section: 'People', page: 'Teachers' },
  departments: { section: 'Academics', page: 'Departments' },
  classes: { section: 'Academics', page: 'Classes' },
  courses: { section: 'Academics', page: 'Courses' },
  modules: { section: 'Academics', page: 'Modules' },
  modulesByDept: { section: 'Academics', page: 'Department modules' },
  timetable: { section: 'Academics', page: 'Timetable' },
  attendance: { section: 'Academics', page: 'Attendance' },
  assignments: { section: 'Academics', page: 'Assignments' },
  exams: { section: 'Academics', page: 'Exams' },
  results: { section: 'Academics', page: 'Results' },
  library: { section: 'Operations', page: 'Library' },
  booksByDept: { section: 'Operations', page: 'Departmental resources' },
  hostel: { section: 'Operations', page: 'Hostel' },
  announcements: { section: 'Operations', page: 'Announcements' },
  reports: { section: 'Operations', page: 'Reports' },
  accounts: { section: 'Operations', page: 'Accounts' },
  fees: { section: 'Operations', page: 'Fees' },
  salary: { section: 'Operations', page: 'Salary' },
  settings: { section: 'Operations', page: 'Settings' },
  portal: { section: 'My learning', page: 'Student portal' },
  grades: { section: 'My learning', page: 'My grades' },
};

const Layout = () => {
  const { user, logout } = useAuth();
  const role = (user?.role || '').toLowerCase();
  const [currentPage, setCurrentPage] = useState(() =>
    role === 'admin' ? 'dashboard' :
      role === 'student' ? 'portal' :
        role === 'librarian' ? 'library' :
          role === 'warden' ? 'hostel' :
            role === 'hod' ? 'departments' :
              role === 'teacher' ? 'classes' :
                'dashboard'
  );
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const pageContext = pageContexts[currentPage];

  useEffect(() => {
    const handler = (e) => {
      const nextPage = e.detail;
      if (typeof nextPage === 'string' && nextPage.length > 0) {
        setCurrentPage(nextPage);
      }
    };
    window.addEventListener('navigate', handler);
    return () => window.removeEventListener('navigate', handler);
  }, []);

  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-900 text-white">
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-4">Session Expired</h2>
          <p className="mb-6 text-gray-400">Please log in to continue.</p>
          <button onClick={() => window.location.reload()} className="btn btn-primary">Go to Login</button>
        </div>
      </div>
    );
  }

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
      case 'booksByDept':
        return <BooksByDepartment />;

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
      case 'modulesByDept':
        return <ModulesByDepartment />;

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
      className="app-shell"
      style={{ '--sidebar-width': isSidebarCollapsed ? '82px' : '280px' }}
    >
      <Sidebar
        user={user}
        onLogout={logout}
        currentPage={currentPage}
        setCurrentPage={setCurrentPage}
        isMobileOpen={isMobileOpen}
        setIsMobileOpen={setIsMobileOpen}
        collapsed={isSidebarCollapsed}
        setCollapsed={setIsSidebarCollapsed}
      />
      <Header
        onMenuClick={() => setIsMobileOpen(true)}
        currentPageTitle={pageContext?.page || 'School management'}
      />
      <main
        className={`app-content flex-1 ${pageContext ? `app-content-${pageContext.section.toLowerCase().replace(/\s+/g, '-')}` : ''}`}
      >
        {pageContext && (
          <div className="app-content-breadcrumb" aria-label={`${pageContext.section} section`}>
            <span className="app-content-section-label">{pageContext.section}</span>
            <span className="app-content-breadcrumb-divider" aria-hidden="true">/</span>
            <span className="app-content-page-label">{pageContext.page}</span>
            <span className="app-content-workspace-label">School workspace</span>
          </div>
        )}
        {renderPage()}
      </main>
    </div>
  );
};

export default Layout;

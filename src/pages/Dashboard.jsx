import React, { useState, useEffect } from 'react';
import {
  Users,
  BookOpen,
  Building,
  FileText,
  TrendingUp,
  BarChart3,
  Calendar,
  DollarSign,
  BookMarked,
  Home,
  Layers,
  LayoutDashboard,
  ShieldCheck,
} from 'lucide-react';
import { getData, DB_KEYS } from '../utils/database';
import { useAuth } from '../context/AuthContext';
import { Users as IconUsers, BookOpen as IconBookOpen, Building as IconBuilding, Layers as IconLayers, Calendar as IconCalendar, Book as IconBook, FileText as IconFileText } from 'lucide-react';

const StatCard = ({ icon: Icon, label, value }) => (
  <div className="card">
    <div className="flex items-center justify-between">
      <div>
        <p className="text-gray-600 text-sm font-medium mb-1">{label}</p>
        <p className="text-3xl font-bold text-gray-800">{value}</p>
      </div>
      <div className="p-4 rounded-xl" style={{ backgroundColor: 'var(--color-primary)' }}>
        <Icon className="text-white" size={24} />
      </div>
    </div>
  </div>
);

const Dashboard = () => {
  const { user, logout } = useAuth();
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalStudents: 0,
    totalTeachers: 0,
    totalDepartments: 0,
    totalClasses: 0,
    totalCourses: 0,
    totalModules: 0,
    totalBooks: 0,
    totalHostels: 0,
    totalAnnouncements: 0,
    totalFeesPaid: 0,
    totalSalariesPaid: 0,
    attendanceRate: 0,
  });
  const [recentAccepted, setRecentAccepted] = useState([]);

  useEffect(() => {
    loadStatistics();
  }, []);

  const loadStatistics = () => {
    try {
      const users = getData(DB_KEYS.USERS);
      const students = getData(DB_KEYS.STUDENTS);
      const teachers = getData(DB_KEYS.TEACHERS);
      const departments = getData(DB_KEYS.DEPARTMENTS);
      const classes = getData(DB_KEYS.CLASSES);
      const courses = getData(DB_KEYS.COURSES);
      const modules = getData(DB_KEYS.MODULES);
      const books = getData(DB_KEYS.BOOKS);
      const hostels = getData(DB_KEYS.HOSTELS);
      const announcements = getData(DB_KEYS.ANNOUNCEMENTS);
      const fees = getData(DB_KEYS.FEES);
      const salaries = getData(DB_KEYS.SALARIES);
      const attendance = getData(DB_KEYS.ATTENDANCE);
      const applications = getData(DB_KEYS.APPLICATIONS);

      const totalFeesPaid = fees.reduce(
        (sum, f) => sum + (f.status === 'completed' ? f.amount : 0),
        0
      );

      const totalSalariesPaid = salaries.reduce(
        (sum, s) => sum + (s.status === 'completed' ? s.amount : 0),
        0
      );

      const attendanceRate =
        attendance.length > 0
          ? (
            (attendance.filter(a => a.status === 'present').length /
              attendance.length) *
            100
          ).toFixed(1)
          : 0;

      setStats({
        totalUsers: users.length,
        totalStudents: students.length,
        totalTeachers: teachers.length,
        totalDepartments: departments.length,
        totalClasses: classes.length,
        totalCourses: courses.length,
        totalModules: modules.length,
        totalBooks: books.length,
        totalHostels: hostels.length,
        totalAnnouncements: announcements.length,
        totalFeesPaid: totalFeesPaid.toFixed(2),
        totalSalariesPaid: totalSalariesPaid.toFixed(2),
        attendanceRate,
      });
      const accepted = applications
        .filter(a => a.status === 'Accepted')
        .sort((a, b) => new Date(b.appliedAt) - new Date(a.appliedAt))
        .slice(0, 5);
      setRecentAccepted(accepted);
    } catch (error) {
      console.error('Dashboard load error:', error);
    }
  };

  return (
    <div className="page">
      <div className="mb-4 text-sm text-gray-600">
        <span className="font-medium">{(user?.role || 'Admin').charAt(0).toUpperCase() + (user?.role || 'Admin').slice(1)}</span>
        <span className="mx-2">/</span>
        <span className="text-gray-500">Dashboard</span>
      </div>
      <div className="card mb-10">
        <div className="flex items-center justify-between gap-6">
          <div>
            <h1 className="page-title">
              Admin Dashboard
            </h1>
            <p className="text-sm" style={{ color: 'var(--color-gray-600)' }}>System Admin</p>
            <p className="text-gray-600 mt-2">
              Manage your school with real-time insights and quick actions
            </p>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="card text-center">
              <p className="text-xs uppercase tracking-widest text-gray-500">Accepted Today</p>
              <p className="mt-2 text-2xl font-bold text-gray-800">
                {recentAccepted.filter(a => new Date(a.appliedAt).toDateString() === new Date().toDateString()).length}
              </p>
            </div>
            <div className="card text-center">
              <p className="text-xs uppercase tracking-widest text-gray-500">Total Students</p>
              <p className="mt-2 text-2xl font-bold text-gray-800">{stats.totalStudents}</p>
            </div>
          </div>
          <button className="btn btn-danger" onClick={logout} title="Logout">
            Logout
          </button>
        </div>
      </div>

      {/* Feature Cards (Announcements style with View button) */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
        {[
          { id: 'users', label: 'User Management', icon: ShieldCheck, value: stats.totalUsers },
          { id: 'students', label: 'Admissions', icon: IconUsers, value: stats.totalStudents },
          { id: 'studentsRecords', label: 'Student Records', icon: IconUsers, value: stats.totalStudents },
          { id: 'departments', label: 'Departments', icon: IconBuilding, value: stats.totalDepartments },
          { id: 'courses', label: 'Courses', icon: IconBookOpen, value: stats.totalCourses },
          { id: 'modules', label: 'Modules', icon: IconLayers, value: stats.totalModules },
          { id: 'timetable', label: 'Timetable', icon: IconCalendar, value: stats.totalClasses },
          { id: 'library', label: 'Library', icon: IconBook, value: stats.totalBooks },
          { id: 'reports', label: 'Reports', icon: IconFileText, value: null },
        ].map((item) => (
          <div key={item.id} className="card">
            <div className="flex items-start justify-between">
              <p className="text-sm font-medium" style={{ color: 'var(--color-gray-600)' }}>{item.label}</p>
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '0.5rem',
                  borderRadius: 'var(--radius-xl)',
                  backgroundColor: 'var(--color-primary)'
                }}
              >
                <item.icon size={18} color="#fff" />
              </div>
            </div>
            <div className="flex items-center justify-between" style={{ marginTop: '0.75rem' }}>
              <p className="text-3xl font-bold" style={{ color: 'var(--color-gray-900)' }}>
                {item.value !== null ? item.value : '—'}
              </p>
              <button
                className="btn btn-primary btn-sm"
                onClick={() => window.dispatchEvent(new CustomEvent('navigate', { detail: item.id }))}
                title={`View ${item.label}`}
              >
                View
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
        <StatCard icon={Users} label="Total Users" value={stats.totalUsers} />
        <StatCard icon={BookMarked} label="Total Students" value={stats.totalStudents} />
        <StatCard icon={Users} label="Total Teachers" value={stats.totalTeachers} />
        <StatCard icon={Building} label="Departments" value={stats.totalDepartments} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-10">
        <div className="card lg:col-span-2">
          <div className="flex items-center gap-2 mb-4">
            <Users size={22} />
            <h2 className="text-lg font-semibold">Recently Accepted Students</h2>
          </div>
          {recentAccepted.length === 0 ? (
            <p className="text-gray-500">No recent accepted students.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Application ID</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Name</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Course</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Applied At</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {recentAccepted.map(s => (
                    <tr key={s.applicationId} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4 text-sm text-gray-800 font-medium">{s.applicationId}</td>
                      <td className="px-6 py-4 text-sm text-gray-800">{s.firstName} {s.lastName}</td>
                      <td className="px-6 py-4 text-sm text-gray-600">{s.courseName || '-'}</td>
                      <td className="px-6 py-4 text-sm text-gray-600">{new Date(s.appliedAt).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
        <div className="card">
          <div className="flex items-center gap-2 mb-4">
            <LayoutDashboard size={22} />
            <h2 className="text-lg font-semibold">Overview</h2>
          </div>
          <p className="text-sm" style={{ color: 'var(--color-gray-600)' }}>
            Use the flipping cards above to open each section. This keeps navigation clean without sidebars.
          </p>
        </div>
      </div>

      {/* Academic Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6 mb-10">
        <StatCard icon={Calendar} label="Classes" value={stats.totalClasses} />
        <StatCard icon={BookOpen} label="Courses" value={stats.totalCourses} />
        <StatCard icon={Layers} label="Modules" value={stats.totalModules} />
        <StatCard icon={BookMarked} label="Library Books" value={stats.totalBooks} />
        <StatCard icon={Home} label="Hostels" value={stats.totalHostels} />
      </div>

      {/* Finance & Performance */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
        <StatCard icon={DollarSign} label="Fees Collected" value={`$${stats.totalFeesPaid}`} color="bg-blue-500" />
        <StatCard icon={DollarSign} label="Salaries Paid" value={`$${stats.totalSalariesPaid}`} color="bg-indigo-500" />
        <StatCard icon={TrendingUp} label="Attendance Rate" value={`${stats.attendanceRate}%`} color="bg-green-500" />
        <StatCard icon={FileText} label="Announcements" value={stats.totalAnnouncements} color="bg-pink-500" />
      </div>

      {/* Bottom Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* System Overview */}
        <div className="card">
          <div className="flex items-center gap-2 mb-4">
            <BarChart3 size={22} />
            <h2 className="text-lg font-semibold">System Overview</h2>
          </div>

          <div className="space-y-3 text-gray-300">
            <div className="flex justify-between">
              <span>Academic Entities</span>
              <span className="font-semibold text-gray-800">
                {stats.totalClasses +
                  stats.totalCourses +
                  stats.totalModules}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Personnel</span>
              <span className="font-semibold text-gray-800">
                {stats.totalUsers +
                  stats.totalStudents +
                  stats.totalTeachers}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Library Books</span>
              <span className="font-semibold text-gray-800">
                {stats.totalBooks}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Hostels</span>
              <span className="font-semibold text-gray-800">
                {stats.totalHostels}
              </span>
            </div>
          </div>
        </div>

        {/* Financial Summary */}
        <div className="card">
          <div className="flex items-center gap-2 mb-4">
            <DollarSign size={22} />
            <h2 className="text-lg font-semibold">Financial Summary</h2>
          </div>

          <div className="space-y-4">
            <div className="p-4 rounded-xl border">
              <p className="text-sm text-gray-500">Total Income</p>
              <p className="text-2xl font-bold" style={{ color: '#16a34a' }}>
                ${stats.totalFeesPaid}
              </p>
            </div>

            <div className="p-4 rounded-xl border">
              <p className="text-sm text-gray-500">Total Expenses</p>
              <p className="text-2xl font-bold" style={{ color: '#dc2626' }}>
                ${stats.totalSalariesPaid}
              </p>
            </div>

            <div className="p-4 rounded-xl border">
              <p className="text-sm text-gray-500">Balance</p>
              <p className="text-2xl font-bold" style={{ color: '#3b82f6' }}>
                ${(stats.totalFeesPaid - stats.totalSalariesPaid).toFixed(2)}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;

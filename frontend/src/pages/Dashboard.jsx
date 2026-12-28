import React, { useEffect, useState } from 'react';
import {
  ArrowUpRight,
  BookOpen,
  Building,
  CalendarDays,
  FileText,
  GraduationCap,
  LibraryBig,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { getCollections, DB_KEYS } from '../utils/api';
import { useAuth } from '../context/AuthContext';

const initialDashboard = {
  totalUsers: 0,
  totalStudents: 0,
  totalTeachers: 0,
  totalDepartments: 0,
  totalClasses: 0,
  totalCourses: 0,
  totalModules: 0,
  totalBooks: 0,
  totalHostels: 0,
  totalFeesPaid: 0,
  totalSalariesPaid: 0,
  attendanceRate: 0,
  acceptedToday: 0,
  recentAccepted: [],
};

const collection = (collections, key) =>
  Array.isArray(collections[key]) ? collections[key] : [];

const currency = (amount) =>
  new Intl.NumberFormat(undefined, {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(Number(amount) || 0);

const Dashboard = () => {
  const { user } = useAuth();
  const [dashboard, setDashboard] = useState(initialDashboard);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    const loadDashboard = async () => {
      try {
        const collections = await getCollections([
          DB_KEYS.USERS,
          DB_KEYS.STUDENTS,
          DB_KEYS.TEACHERS,
          DB_KEYS.DEPARTMENTS,
          DB_KEYS.CLASSES,
          DB_KEYS.COURSES,
          DB_KEYS.MODULES,
          DB_KEYS.BOOKS,
          DB_KEYS.HOSTELS,
          DB_KEYS.FEES,
          DB_KEYS.SALARIES,
          DB_KEYS.ATTENDANCE,
          DB_KEYS.APPLICATIONS,
        ]);
        if (!active) return;

        const users = collection(collections, DB_KEYS.USERS);
        const students = collection(collections, DB_KEYS.STUDENTS);
        const teachers = collection(collections, DB_KEYS.TEACHERS);
        const departments = collection(collections, DB_KEYS.DEPARTMENTS);
        const classes = collection(collections, DB_KEYS.CLASSES);
        const courses = collection(collections, DB_KEYS.COURSES);
        const modules = collection(collections, DB_KEYS.MODULES);
        const books = collection(collections, DB_KEYS.BOOKS);
        const hostels = collection(collections, DB_KEYS.HOSTELS);
        const fees = collection(collections, DB_KEYS.FEES);
        const salaries = collection(collections, DB_KEYS.SALARIES);
        const attendance = collection(collections, DB_KEYS.ATTENDANCE);
        const applications = collection(collections, DB_KEYS.APPLICATIONS);
        const accepted = applications
          .filter((application) => application.status === 'Accepted')
          .sort((a, b) => new Date(b.appliedAt) - new Date(a.appliedAt));
        const today = new Date().toDateString();
        const totalFeesPaid = fees.reduce(
          (sum, fee) => sum + (fee.status === 'completed' ? Number(fee.amount) || 0 : 0),
          0
        );
        const totalSalariesPaid = salaries.reduce(
          (sum, salary) => sum + (salary.status === 'completed' ? Number(salary.amount) || 0 : 0),
          0
        );
        const presentCount = attendance.filter((record) => record.status === 'present').length;

        setDashboard({
          totalUsers: users.length,
          totalStudents: students.length,
          totalTeachers: teachers.length,
          totalDepartments: departments.length,
          totalClasses: classes.length,
          totalCourses: courses.length,
          totalModules: modules.length,
          totalBooks: books.length,
          totalHostels: hostels.length,
          totalFeesPaid,
          totalSalariesPaid,
          attendanceRate: attendance.length
            ? Number(((presentCount / attendance.length) * 100).toFixed(1))
            : 0,
          acceptedToday: accepted.filter(
            (application) => new Date(application.appliedAt).toDateString() === today
          ).length,
          recentAccepted: accepted.slice(0, 5),
        });
        setError('');
      } catch (loadError) {
        if (active) {
          setError(loadError.message || 'Dashboard data could not be loaded.');
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    loadDashboard();
    return () => { active = false; };
  }, []);

  const navigate = (page) => {
    window.dispatchEvent(new CustomEvent('navigate', { detail: page }));
  };

  const stats = [
    { label: 'Students', value: dashboard.totalStudents, icon: GraduationCap, tone: 'blue' },
    { label: 'Staff members', value: dashboard.totalTeachers, icon: Users, tone: 'violet' },
    { label: 'Courses', value: dashboard.totalCourses, icon: BookOpen, tone: 'teal' },
    { label: 'Attendance', value: `${dashboard.attendanceRate}%`, icon: CalendarDays, tone: 'amber' },
  ];

  const actions = [
    { label: 'Admissions', description: 'Review student applications', page: 'students', icon: GraduationCap },
    { label: 'Users', description: 'Manage system accounts', page: 'users', icon: ShieldCheck },
    { label: 'Library', description: 'Browse books and issues', page: 'library', icon: LibraryBig },
    { label: 'Reports', description: 'View school summaries', page: 'reports', icon: FileText },
  ];

  const financeScale = Math.max(dashboard.totalFeesPaid, dashboard.totalSalariesPaid, 1);
  const balance = dashboard.totalFeesPaid - dashboard.totalSalariesPaid;

  return (
    <div className="page dashboard-page">
      <section className="dashboard-hero">
        <div className="dashboard-hero-copy">
          <span className="dashboard-eyebrow">SCHOOL OVERVIEW</span>
          <h1>Welcome back, {user?.name || 'Admin'}</h1>
          <p>Here’s what’s happening across your school today.</p>
        </div>
        <div className="dashboard-hero-summary">
          <span>Accepted today</span>
          <strong>{loading ? '—' : dashboard.acceptedToday}</strong>
          <small>student applications</small>
        </div>
      </section>

      {error && (
        <div className="dashboard-error" role="alert">
          <strong>Dashboard data unavailable.</strong> {error}
        </div>
      )}

      <section className="dashboard-stat-grid" aria-label="School statistics">
        {stats.map(({ label, value, icon: Icon, tone }) => (
          <article className={`dashboard-stat dashboard-stat-${tone}`} key={label}>
            <div className="dashboard-stat-icon">{React.createElement(Icon, { size: 20 })}</div>
            <div>
              <span>{label}</span>
              <strong>{loading ? '—' : value}</strong>
            </div>
          </article>
        ))}
      </section>

      <section className="dashboard-section">
        <div className="dashboard-section-heading">
          <div>
            <span className="dashboard-eyebrow">SHORTCUTS</span>
            <h2>Quick actions</h2>
          </div>
        </div>
        <div className="dashboard-action-grid">
          {actions.map(({ label, description, page, icon: Icon }) => (
            <button className="dashboard-action" key={page} onClick={() => navigate(page)}>
              <span className="dashboard-action-icon">{React.createElement(Icon, { size: 20 })}</span>
              <span className="dashboard-action-copy">
                <strong>{label}</strong>
                <small>{description}</small>
              </span>
              <ArrowUpRight className="dashboard-action-arrow" size={18} />
            </button>
          ))}
        </div>
      </section>

      <div className="dashboard-content-grid">
        <section className="dashboard-panel dashboard-admissions">
          <div className="dashboard-section-heading">
            <div>
              <span className="dashboard-eyebrow">ADMISSIONS</span>
              <h2>Recently accepted</h2>
            </div>
            <button className="dashboard-text-button" onClick={() => navigate('students')}>
              All applications <ArrowUpRight size={16} />
            </button>
          </div>

          {loading ? (
            <div className="dashboard-empty">Loading applications…</div>
          ) : dashboard.recentAccepted.length === 0 ? (
            <div className="dashboard-empty">No accepted applications yet.</div>
          ) : (
            <div className="dashboard-table-wrap">
              <table className="dashboard-table">
                <thead>
                  <tr>
                    <th>Student</th>
                    <th>Course</th>
                    <th>Application</th>
                    <th>Date accepted</th>
                  </tr>
                </thead>
                <tbody>
                  {dashboard.recentAccepted.map((application) => (
                    <tr key={application.applicationId}>
                      <td>
                        <strong>{application.firstName} {application.lastName}</strong>
                        <small>{application.studentEmail}</small>
                      </td>
                      <td>{application.courseName || '—'}</td>
                      <td>{application.applicationId || '—'}</td>
                      <td>{application.appliedAt ? new Date(application.appliedAt).toLocaleDateString() : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="dashboard-panel dashboard-overview">
          <div className="dashboard-section-heading">
            <div>
              <span className="dashboard-eyebrow">AT A GLANCE</span>
              <h2>School overview</h2>
            </div>
            <Building size={20} />
          </div>
          <div className="dashboard-overview-list">
            <div><span>Departments</span><strong>{loading ? '—' : dashboard.totalDepartments}</strong></div>
            <div><span>Classes</span><strong>{loading ? '—' : dashboard.totalClasses}</strong></div>
            <div><span>Modules</span><strong>{loading ? '—' : dashboard.totalModules}</strong></div>
            <div><span>Library books</span><strong>{loading ? '—' : dashboard.totalBooks}</strong></div>
            <div><span>Hostels</span><strong>{loading ? '—' : dashboard.totalHostels}</strong></div>
            <div><span>User accounts</span><strong>{loading ? '—' : dashboard.totalUsers}</strong></div>
          </div>
        </section>
      </div>

      <section className="dashboard-panel dashboard-finance">
        <div className="dashboard-section-heading">
          <div>
            <span className="dashboard-eyebrow">FINANCE</span>
            <h2>Fees and salaries</h2>
          </div>
        </div>
        <div className="dashboard-finance-grid">
          <div className="dashboard-finance-item">
            <div><span>Fees collected</span><strong>{loading ? '—' : currency(dashboard.totalFeesPaid)}</strong></div>
            <div className="dashboard-meter"><span style={{ width: `${(dashboard.totalFeesPaid / financeScale) * 100}%` }} /></div>
          </div>
          <div className="dashboard-finance-item">
            <div><span>Salaries paid</span><strong>{loading ? '—' : currency(dashboard.totalSalariesPaid)}</strong></div>
            <div className="dashboard-meter dashboard-meter-violet"><span style={{ width: `${(dashboard.totalSalariesPaid / financeScale) * 100}%` }} /></div>
          </div>
          <div className="dashboard-balance">
            <span>Net balance</span>
            <strong>{loading ? '—' : currency(balance)}</strong>
            <small>Collected fees minus paid salaries</small>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Dashboard;

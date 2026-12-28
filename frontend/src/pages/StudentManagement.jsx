import React, { useState, useEffect } from 'react';
import { Search, CheckCircle2, XCircle, FileText, ShieldCheck, Edit, Trash2, Save, X, Users as IconUsers } from 'lucide-react';
import { getCollection, getCollections, saveCollection, DB_KEYS } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { jsPDF } from 'jspdf';

const StudentManagement = () => {
  const { user } = useAuth();
  const isAdmin = (user?.role || '').toLowerCase() === 'admin';
  const [searchTerm, setSearchTerm] = useState('');
  const [applicationStatusFilter, setApplicationStatusFilter] = useState('all');
  const [applications, setApplications] = useState([]);
  const [departments, setDepartments] = useState([]);

  const filtered = React.useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    return applications.filter((application) => {
      const searchableText = [
        application.applicationId,
        application.firstName,
        application.lastName,
        application.courseName,
        application.studentEmail,
        application.email,
      ].filter(Boolean).join(' ').toLowerCase();
      const status = (application.status || 'Pending').toLowerCase();
      return (!query || searchableText.includes(query)) &&
        (applicationStatusFilter === 'all' || status === applicationStatusFilter);
    });
  }, [applications, searchTerm, applicationStatusFilter]);

  const [students, setStudents] = useState([]);
  const [studentsSearch, setStudentsSearch] = useState('');

  const studentsFiltered = React.useMemo(() => {
    const query = studentsSearch.trim().toLowerCase();
    if (!query) return students;
    return students.filter((student) =>
      [student.studentId, student.name, student.email, student.phone]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(query)
    );
  }, [students, studentsSearch]);

  const pendingApplications = applications.filter((application) =>
    (application.status || 'Pending').toLowerCase() === 'pending'
  ).length;

  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    studentId: '',
    name: '',
    email: '',
    phone: '',
    gender: 'male',
    departmentId: ''
  });

  useEffect(() => {
    getCollections([DB_KEYS.APPLICATIONS, DB_KEYS.DEPARTMENTS, DB_KEYS.STUDENTS])
      .then((data) => {
        setApplications(data[DB_KEYS.APPLICATIONS]);
        setDepartments(data[DB_KEYS.DEPARTMENTS]);
        setStudents(data[DB_KEYS.STUDENTS]);
      })
      .catch((error) => console.error('Unable to load student management data:', error));
  }, []);

  const downloadApplicationLetter = (app) => {
    const doc = new jsPDF();
    doc.setFontSize(22);
    doc.setTextColor(30, 64, 175); // Blue 800
    doc.text('ADMISSION OFFER LETTER', 105, 30, { align: 'center' });

    doc.setDrawColor(200, 200, 200);
    doc.line(20, 35, 190, 35);

    doc.setFontSize(12);
    doc.setTextColor(0, 0, 0);
    let y = 50;

    const addField = (label, value) => {
      doc.setFont('helvetica', 'bold');
      doc.text(`${label}:`, 20, y);
      doc.setFont('helvetica', 'normal');
      doc.text(`${value || '-'}`, 60, y);
      y += 10;
    };

    addField('Application ID', app.applicationId);
    addField('Full Name', `${app.firstName} ${app.lastName}`);
    addField('Gender', app.gender);
    addField('Date of Birth', app.dateOfBirth);
    addField('Contact Email', app.studentEmail || app.email);
    addField('Program', app.courseName);

    y += 5;
    doc.setFont('helvetica', 'bold');
    doc.text('Selected Subjects:', 20, y);
    y += 8;
    doc.setFont('helvetica', 'normal');
    (app.subjects || []).forEach((s) => {
      doc.text(`• ${s.name} (${s.points} points)`, 26, y);
      y += 7;
    });

    y += 5;
    doc.setFont('helvetica', 'bold');
    doc.text(`Total Points: ${app.totalPoints ?? '-'}`, 20, y);

    y += 20;
    doc.setFontSize(10);
    doc.setTextColor(100, 100, 100);
    doc.text('This is an electronically generated document. No signature required.', 105, y, { align: 'center' });

    doc.save(`Admission_Letter_${app.applicationId}.pdf`);
  };

  const updateStatus = async (id, status) => {
    if (!isAdmin) {
      alert('Only admin can approve or decline applications.');
      return;
    }
    const app = applications.find(a => a.applicationId === id);
    if (!app) return;

    if (status === 'Accepted') {
      const allStudents = await getCollection(DB_KEYS.STUDENTS);
      const exists = allStudents.find(s => s.applicationId === app.applicationId || s.studentId === app.applicationId);
      if (!exists) {
        const studentRecord = {
          id: new Date().getTime().toString(),
          applicationId: app.applicationId,
          studentId: app.applicationId,
          name: `${app.firstName || ''} ${app.lastName || ''}`.trim(),
          email: app.email || '',
          phone: app.studentPhone || app.parentPhone || '',
          gender: app.gender || 'male',
          departmentId: '',
          courseName: app.courseName || '',
          createdAt: new Date().toISOString()
        };
        const nextStudents = [...allStudents, studentRecord];
        await saveCollection(DB_KEYS.STUDENTS, nextStudents);
        setStudents(nextStudents);
      }

      const users = await getCollection(DB_KEYS.USERS);
      const studentEmail = (app.studentEmail || app.email || '').toLowerCase();
      const userExists = users.find(u => (u.email || '').toLowerCase() === studentEmail);
      if (studentEmail && !userExists) {
        const lastNamePassword = String(app.lastName || app.applicationId || 'password123').trim();
        const newUser = {
          id: new Date().getTime().toString(),
          name: `${app.firstName} ${app.lastName}`,
          email: studentEmail,
          password: lastNamePassword,
          role: 'student',
          department: '',
          phone: app.parentPhone || '',
          address: '',
          joiningDate: new Date().toISOString().split('T')[0],
          createdAt: new Date().toISOString()
        };
        await saveCollection(DB_KEYS.USERS, [...users, newUser]);
      }
    }

    const nextApplications = applications.map(a => a.applicationId === id ? { ...a, status } : a);
    await saveCollection(DB_KEYS.APPLICATIONS, nextApplications);
    setApplications(nextApplications);
  };

  const handleEditStudent = (student) => {
    if (!isAdmin) {
      alert('Only admin can update or delete students.');
      return;
    }
    setEditingId(student.id);
    setForm({
      studentId: student.studentId,
      name: student.name || '',
      email: student.email || '',
      phone: student.phone || '',
      gender: student.gender || 'male',
      departmentId: student.departmentId || ''
    });
  };

  const resetForm = () => {
    setEditingId(null);
    setForm({
      studentId: '',
      name: '',
      email: '',
      phone: '',
      gender: 'male',
      departmentId: ''
    });
  };

  const handleUpdateStudent = async () => {
    if (!isAdmin) {
      alert('Only admin can update students.');
      return;
    }
    if (!form.name || !form.email) {
      alert('Please fill required fields: Name, Email.');
      return;
    }
    const all = await getCollection(DB_KEYS.STUDENTS);
    const updated = all.map(s => s.id === editingId ? { ...s, ...form } : s);
    await saveCollection(DB_KEYS.STUDENTS, updated);
    resetForm();
    setStudents(updated);
  };

  const handleDeleteStudent = async (id) => {
    if (!isAdmin) {
      alert('Only admin can delete students.');
      return;
    }
    if (!confirm('Delete this student record?')) return;
    const all = await getCollection(DB_KEYS.STUDENTS);
    const filteredList = all.filter(s => s.id !== id);
    await saveCollection(DB_KEYS.STUDENTS, filteredList);
    setStudents(filteredList);
  };

  return (
    <div className="page animate-fade-in space-y-8">
      <div className="page-header flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <h2 className="page-title gradient-text-blue text-4xl font-black tracking-tight">Student Admissions</h2>
          <p className="page-subtitle text-gray-500 font-medium mt-1">Review applications and manage student enrollment</p>
        </div>
      </div>

      {!isAdmin && (
        <div className="bg-blue-50 border border-blue-100 text-blue-800 px-6 py-4 rounded-2xl flex items-center gap-3 shadow-sm animate-slide-in-up">
          <ShieldCheck className="w-6 h-6 text-blue-600" />
          <span className="text-sm font-semibold">Staff View: Application approval is restricted to Administrators.</span>
        </div>
      )}

      <section className="card admissions-directory-card">
        <div className="admissions-directory-header">
          <div className="admissions-directory-title">
            <h3>Applications</h3>
            <p>Review applications and track enrollment decisions.</p>
          </div>
          <div className="admissions-counts">
            <span className="admissions-count-total"><strong>{filtered.length}</strong> shown</span>
            <span className="admissions-count-pending"><span />{pendingApplications} pending</span>
          </div>
          <div className="admissions-directory-filters">
            <div className="admissions-search">
              <Search size={17} aria-hidden="true" />
              <input
                type="search"
                placeholder="Search applicant, ID, email, course"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                aria-label="Search applications"
              />
              {searchTerm && (
                <button type="button" onClick={() => setSearchTerm('')} aria-label="Clear application search">
                  <X size={15} />
                </button>
              )}
            </div>
            <select
              className="admissions-status-filter"
              value={applicationStatusFilter}
              onChange={(event) => setApplicationStatusFilter(event.target.value)}
              aria-label="Filter applications by status"
            >
              <option value="all">All statuses</option>
              <option value="pending">Pending</option>
              <option value="accepted">Accepted</option>
              <option value="declined">Declined</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="table admissions-table w-full border-collapse">
            <thead>
              <tr>
                <th>Applicant</th>
                <th>Application ID</th>
                <th>Program</th>
                <th>Points</th>
                <th>Status</th>
                <th className="admissions-actions-heading">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((application) => {
                const fullName = `${application.firstName || ''} ${application.lastName || ''}`.trim() || 'Applicant';
                const status = application.status || 'Pending';
                const initials = fullName.split(/\s+/).slice(0, 2).map((part) => part[0].toUpperCase()).join('');
                return (
                  <tr key={application.applicationId}>
                    <td className="admissions-applicant-cell">
                      <div className="admissions-applicant">
                        <div className="admissions-applicant-avatar" aria-hidden="true">{initials || '?'}</div>
                        <div className="admissions-applicant-copy">
                          <strong>{fullName}</strong>
                          <span>{application.studentEmail || application.email || 'No email provided'}</span>
                        </div>
                      </div>
                    </td>
                    <td><span className="admissions-id">{application.applicationId || '—'}</span></td>
                    <td><span className="admissions-program">{application.courseName || 'Program not selected'}</span></td>
                    <td><span className="admissions-points">{application.totalPoints ?? '—'}<small>{application.totalPoints == null ? '' : ' pts'}</small></span></td>
                    <td>
                      <span className={`admissions-status admissions-status-${status.toLowerCase()}`}>
                        <span aria-hidden="true" />{status}
                      </span>
                    </td>
                    <td className="admissions-actions-cell">
                      <div className="admissions-actions">
                        {isAdmin && status === 'Pending' && (
                        <>
                          <button
                            type="button"
                            onClick={() => updateStatus(application.applicationId, 'Accepted')}
                            className="admissions-action admissions-action-accept"
                            title="Accept"
                            aria-label={`Accept ${fullName}`}
                          >
                            <CheckCircle2 size={17} />
                          </button>
                          <button
                            type="button"
                            onClick={() => updateStatus(application.applicationId, 'Declined')}
                            className="admissions-action admissions-action-decline"
                            title="Decline"
                            aria-label={`Decline ${fullName}`}
                          >
                            <XCircle size={17} />
                          </button>
                        </>
                        )}
                        <button
                          type="button"
                          onClick={() => downloadApplicationLetter(application)}
                          className="admissions-action admissions-action-download"
                          title="Download Letter"
                          aria-label={`Download offer letter for ${fullName}`}
                        >
                          <FileText size={17} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {filtered.length === 0 && (
            <div className="admissions-empty">
              <div><FileText size={23} /></div>
              <h4>{applications.length ? 'No matching applications' : 'No applications yet'}</h4>
              <p>{applications.length
                ? 'Try another search or clear the status filter.'
                : 'New admission applications will appear here when submitted.'}</p>
              {applications.length > 0 && (searchTerm || applicationStatusFilter !== 'all') && (
                <button
                  type="button"
                  className="admissions-clear-filters"
                  onClick={() => {
                    setSearchTerm('');
                    setApplicationStatusFilter('all');
                  }}
                >
                  Clear filters
                </button>
              )}
            </div>
          )}
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <section className="lg:col-span-2 card admissions-student-directory-card">
          <div className="admissions-student-header">
            <div>
              <h3>Enrolled students</h3>
              <p>Student records created from accepted applications.</p>
            </div>
            <span className="admissions-student-total">{studentsFiltered.length} shown</span>
            <div className="admissions-search admissions-student-search">
              <Search size={16} aria-hidden="true" />
              <input
                type="search"
                placeholder="Search students"
                value={studentsSearch}
                onChange={(e) => setStudentsSearch(e.target.value)}
                aria-label="Search enrolled students"
              />
              {studentsSearch && (
                <button type="button" onClick={() => setStudentsSearch('')} aria-label="Clear student search">
                  <X size={15} />
                </button>
              )}
            </div>
          </div>
          <div className="overflow-x-auto max-h-[500px] scrollbar-thin">
            <table className="table admissions-students-table w-full text-sm">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Student ID</th>
                  <th>Department</th>
                  <th>Contact</th>
                  <th className="admissions-actions-heading">Actions</th>
                </tr>
              </thead>
              <tbody>
                {studentsFiltered.map((student) => {
                  const name = student.name || 'Unnamed student';
                  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0].toUpperCase()).join('');
                  const departmentName = departments.find((department) => department.id === student.departmentId)?.name ||
                    student.departmentId || 'Unassigned';
                  return (
                    <tr key={student.id}>
                      <td>
                        <div className="admissions-applicant">
                          <div className="admissions-applicant-avatar admissions-student-avatar" aria-hidden="true">{initials || '?'}</div>
                          <div className="admissions-applicant-copy">
                            <strong>{name}</strong>
                            <span>{student.email || 'No email listed'}</span>
                          </div>
                        </div>
                      </td>
                      <td><span className="admissions-id">{student.studentId || '—'}</span></td>
                      <td><span className="admissions-program">{departmentName}</span></td>
                      <td><span className="admissions-student-contact">{student.phone || 'No phone listed'}</span></td>
                      <td className="admissions-actions-cell">
                        <div className="admissions-actions">
                        {isAdmin && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleEditStudent(student)}
                              className="admissions-action admissions-action-edit"
                              title={`Edit ${name}`}
                              aria-label={`Edit ${name}`}
                            >
                              <Edit size={17} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteStudent(student.id)}
                              className="admissions-action admissions-action-delete"
                              title={`Delete ${name}`}
                              aria-label={`Delete ${name}`}
                            >
                              <Trash2 size={17} />
                            </button>
                          </>
                        )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {studentsFiltered.length === 0 && (
              <div className="admissions-empty admissions-students-empty">
                <div><IconUsers size={23} /></div>
                <h4>{students.length ? 'No matching students' : 'No enrolled students yet'}</h4>
                <p>{students.length
                  ? 'Try another student name, email, phone number, or ID.'
                  : 'Accepted applicants will be added to the student directory.'}</p>
                {studentsSearch && (
                  <button type="button" className="admissions-clear-filters" onClick={() => setStudentsSearch('')}>
                    Clear search
                  </button>
                )}
              </div>
            )}
          </div>
        </section>

        <div className="space-y-6">
          {editingId ? (
            <div className="card border-blue-100 shadow-2xl shadow-blue-500/10 rounded-3xl animate-scale-in">
              <div className="flex items-center justify-between mb-8">
                <h3 className="font-bold text-blue-800 text-xl tracking-tight">Edit Student</h3>
                <button onClick={resetForm} className="p-2 hover:bg-gray-100 rounded-full text-gray-400 transition-colors"><X size={20} /></button>
              </div>
              <div className="space-y-5">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-1">Student ID</label>
                    <input value={form.studentId} disabled className="form-input bg-gray-50 text-gray-400 font-mono text-sm border-gray-100" />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-1">Gender</label>
                    <select
                      value={form.gender}
                      onChange={(e) => setForm({ ...form, gender: e.target.value })}
                      className="form-select w-full rounded-xl border-gray-200 text-sm font-medium"
                    >
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-1">Full Name</label>
                  <input
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="form-input w-full rounded-xl border-gray-200 focus:ring-blue-500/20"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-1">Email Address</label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="form-input w-full rounded-xl border-gray-200 focus:ring-blue-500/20"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-1">Department</label>
                  <select
                    value={form.departmentId}
                    onChange={(e) => setForm({ ...form, departmentId: e.target.value })}
                    className="form-select w-full rounded-xl border-gray-200 text-sm font-medium"
                  >
                    <option value="">Unassigned</option>
                    {departments.map(d => (
                      <option key={d.id} value={d.id}>{d.name}</option>
                    ))}
                  </select>
                </div>
                <div className="flex gap-3 pt-6">
                  <button onClick={handleUpdateStudent} className="btn btn-primary flex-1 py-3 rounded-2xl shadow-lg shadow-blue-500/20 font-bold">Save Changes</button>
                  <button onClick={resetForm} className="btn btn-secondary py-3 px-6 rounded-2xl font-bold">Cancel</button>
                </div>
              </div>
            </div>
          ) : (
            <div className="card bg-gray-50/50 border-dashed border-2 border-gray-200 shadow-none flex flex-col items-center justify-center p-12 text-center rounded-3xl h-full min-h-[400px]">
              <div className="w-20 h-20 bg-white rounded-3xl shadow-sm flex items-center justify-center mb-6">
                <IconUsers className="text-gray-200" size={40} />
              </div>
              <h4 className="font-bold text-gray-800 text-xl mb-2 tracking-tight">Student Manager</h4>
              <p className="text-gray-400 font-medium text-sm max-w-[200px]">Select a student from the list to update their academic profile.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default StudentManagement;

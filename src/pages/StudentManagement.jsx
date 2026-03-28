import React, { useState, useEffect } from 'react';
import { Search, CheckCircle2, XCircle, FileText, ShieldCheck, Edit, Trash2, Save, X } from 'lucide-react';
import { getData, saveData, DB_KEYS } from '../utils/database';
import { useAuth } from '../context/AuthContext';
import { jsPDF } from 'jspdf';

const StudentManagement = () => {
  const { user } = useAuth();
  const isAdmin = (user?.role || '').toLowerCase() === 'admin';
  const [searchTerm, setSearchTerm] = useState('');
  const [applications, setApplications] = useState(() => getData(DB_KEYS.APPLICATIONS));
  const filtered = React.useMemo(() => {
    if (!searchTerm) return applications;
    const t = searchTerm.toLowerCase();
    return applications.filter(a =>
      a.applicationId.toLowerCase().includes(t) ||
      `${a.firstName} ${a.lastName}`.toLowerCase().includes(t) ||
      (a.courseName || '').toLowerCase().includes(t)
    );
  }, [applications, searchTerm]);
  const selectedStudents = applications.filter(a => a.status === 'Accepted');
  const [students, setStudents] = useState(() => getData(DB_KEYS.STUDENTS));
  const [studentsSearch, setStudentsSearch] = useState('');
  const studentsFiltered = React.useMemo(() => {
    if (!studentsSearch) return students;
    const t = studentsSearch.toLowerCase();
    return students.filter(s =>
      s.studentId.toLowerCase().includes(t) ||
      (s.name || '').toLowerCase().includes(t) ||
      (s.email || '').toLowerCase().includes(t) ||
      (s.phone || '').includes(studentsSearch)
    );
  }, [students, studentsSearch]);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    studentId: '',
    name: '',
    email: '',
    phone: '',
    gender: 'male',
    departmentId: ''
  });

  useEffect(() => {}, []);

  const downloadApplicationLetter = (app) => {
    const doc = new jsPDF();
    doc.setFontSize(18);
    doc.text('Application for Admission', 105, 20, { align: 'center' });
    doc.setFontSize(12);
    let y = 35;
    doc.text(`Application ID: ${app.applicationId}`, 20, y); y += 8;
    doc.text(`Name: ${app.firstName} ${app.lastName}`, 20, y); y += 8;
    doc.text(`Gender: ${app.gender || '-'}`, 20, y); y += 8;
    doc.text(`Date of Birth: ${app.dateOfBirth || '-'}`, 20, y); y += 8;
    doc.text(`Student Email: ${app.studentEmail || app.email || '-'}`, 20, y); y += 8;
    doc.text(`Course Applied: ${app.courseName || '-'}`, 20, y); y += 12;
    doc.text('Selected Subjects:', 20, y); y += 8;
    (app.subjects || []).forEach((s) => {
      doc.text(`• ${s.name}: ${s.points} points`, 26, y);
      y += 7;
    });
    y += 8;
    doc.text(`Total Points: ${app.totalPoints ?? '-'}`, 20, y);
    doc.save(`Application_${app.applicationId}.pdf`);
  };

  const updateStatus = (id, status) => {
    if (!isAdmin) {
      alert('Only admin can approve or decline applications.');
      return;
    }
    const app = applications.find(a => a.applicationId === id);
    if (!app) return;
    if (status === 'Accepted') {
      const allStudents = getData(DB_KEYS.STUDENTS);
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
        saveData(DB_KEYS.STUDENTS, nextStudents);
        setStudents(nextStudents);
      }
      const users = getData(DB_KEYS.USERS);
      const studentEmail = (app.studentEmail || app.email || '').toLowerCase();
      const userExists = users.find(u => (u.email || '').toLowerCase() === studentEmail);
      if (!studentEmail) {
        alert('Student email is missing on the application. Unable to create login.');
      } else if (!userExists) {
        const lastNamePassword = String(app.lastName || app.applicationId || '').trim();
        const newUser = {
          id: new Date().getTime().toString(),
          name: app.studentEmail || app.email || 'Student',
          email: app.studentEmail || app.email,
          password: lastNamePassword,
          role: 'student',
          department: '',
          phone: app.parentPhone || '',
          address: '',
          joiningDate: new Date().toISOString().split('T')[0],
          createdAt: new Date().toISOString()
        };
        const nextUsers = [...users, newUser];
        saveData(DB_KEYS.USERS, nextUsers);
      }
    }
    const nextApplications = applications.map(a => a.applicationId === id ? { ...a, status } : a);
    saveData(DB_KEYS.APPLICATIONS, nextApplications);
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

  const handleUpdateStudent = () => {
    if (!isAdmin) {
      alert('Only admin can update students.');
      return;
    }
    if (!form.studentId || !form.name || !form.email) {
      alert('Please fill required fields: Student ID, Name, Email.');
      return;
    }
    const all = getData(DB_KEYS.STUDENTS);
    const updated = all.map(s => s.id === editingId ? { ...s, ...form } : s);
    saveData(DB_KEYS.STUDENTS, updated);
    resetForm();
    setStudents(getData(DB_KEYS.STUDENTS));
  };

  const handleDeleteStudent = (id) => {
    if (!isAdmin) {
      alert('Only admin can delete students.');
      return;
    }
    if (!confirm('Delete this student?')) return;
    const all = getData(DB_KEYS.STUDENTS);
    const filteredList = all.filter(s => s.id !== id);
    saveData(DB_KEYS.STUDENTS, filteredList);
    setStudents(getData(DB_KEYS.STUDENTS));
  };

  return (
    <div className="page space-y-6">
      <div className="page-header">
        <div>
          <h2 className="page-title gradient-text-blue">Student Admissions</h2>
          <p className="page-subtitle">Review applications and accept or decline</p>
        </div>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            placeholder="Search by ID, name or course..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10 pr-4 py-2 bg-slate-900 border border-blue-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-cyan-500"
          />
        </div>
      </div>

      {!isAdmin && (
        <div className="bg-yellow-900/40 border border-yellow-700 text-yellow-200 px-4 py-3 rounded-lg flex items-center gap-2">
          <ShieldCheck className="w-5 h-5" />
          <span>Only admin can approve or decline applications. You have read-only access.</span>
        </div>
      )}

      <div className="bg-gradient-to-br from-slate-800 to-slate-900 border border-blue-700 rounded-xl overflow-hidden shadow-xl">
        <div className="px-6 py-4 border-b border-blue-700 bg-gradient-to-r from-cyan-600 to-blue-600 flex justify-between items-center">
          <h3 className="text-lg font-semibold text-white">Applications ({filtered.length})</h3>
        </div>
        {filtered.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-gray-400 text-base">No applications found.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-900/50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-300 uppercase tracking-wider">Application ID</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-300 uppercase tracking-wider">Applicant</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-300 uppercase tracking-wider">Course</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-300 uppercase tracking-wider">Gender</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-300 uppercase tracking-wider">DOB</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-300 uppercase tracking-wider">Points</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-300 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-300 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-blue-700">
                {filtered.map(a => (
                  <tr key={a.applicationId} className="hover:bg-slate-800/50 transition-colors">
                    <td className="px-6 py-4 text-sm text-white font-medium">{a.applicationId}</td>
                    <td className="px-6 py-4 text-sm text-white">{a.firstName} {a.lastName}</td>
                    <td className="px-6 py-4 text-sm text-gray-300">{a.courseName || '-'}</td>
                    <td className="px-6 py-4 text-sm text-gray-300">{a.gender || '-'}</td>
                    <td className="px-6 py-4 text-sm text-gray-300">{a.dateOfBirth || '-'}</td>
                    <td className="px-6 py-4 text-sm text-gray-300">{a.totalPoints ?? '-'}</td>
                    <td className="px-6 py-4 text-sm">
                      <span className={`px-2 py-1 rounded text-xs ${a.status === 'Accepted' ? 'bg-green-600/20 text-green-400' : a.status === 'Declined' ? 'bg-red-600/20 text-red-400' : 'bg-yellow-600/20 text-yellow-300'}`}>
                        {a.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm">
                      <div className="flex gap-2">
                        {isAdmin && (
                          <>
                            <button
                              onClick={() => updateStatus(a.applicationId, 'Accepted')}
                              className="flex items-center gap-1 bg-green-600 hover:bg-green-700 text-white px-3 py-1.5 rounded-lg transition-colors"
                              title="Accept"
                            >
                              <CheckCircle2 size={16} />
                              Accept
                            </button>
                            <button
                              onClick={() => updateStatus(a.applicationId, 'Declined')}
                              className="flex items-center gap-1 bg-red-600 hover:bg-red-700 text-white px-3 py-1.5 rounded-lg transition-colors"
                              title="Decline"
                            >
                              <XCircle size={16} />
                              Decline
                            </button>
                          </>
                        )}
                        <button
                          onClick={() => downloadApplicationLetter(a)}
                          className="flex items-center gap-1 bg-slate-700 hover:bg-slate-600 text-white px-3 py-1.5 rounded-lg transition-colors"
                          title="Download application letter"
                        >
                          <FileText size={16} />
                          Letter (PDF)
                        </button>
                        <button
                          onClick={() => alert((a.subjects || []).map(s => `${s.name} (${s.points})`).join(', ') || 'No subjects')}
                          className="flex items-center gap-1 bg-slate-700 hover:bg-slate-600 text-white px-3 py-1.5 rounded-lg transition-colors"
                          title="View subjects"
                        >
                          <FileText size={16} />
                          Subjects
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="bg-gradient-to-br from-slate-800 to-slate-900 border border-emerald-700 rounded-xl overflow-hidden shadow-xl">
        <div className="px-6 py-4 border-b border-emerald-700 bg-gradient-to-r from-emerald-600 to-green-600 flex justify-between items-center">
          <h3 className="text-lg font-semibold text-white">Selected Students ({selectedStudents.length})</h3>
        </div>
        {selectedStudents.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-gray-400 text-base">No selected students yet.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-900/50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-300 uppercase tracking-wider">Application ID</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-300 uppercase tracking-wider">Name</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-300 uppercase tracking-wider">Course</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-300 uppercase tracking-wider">Total Points</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-300 uppercase tracking-wider">Applied At</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-emerald-700">
                {selectedStudents.map(s => (
                  <tr key={s.applicationId} className="hover:bg-slate-800/50 transition-colors">
                    <td className="px-6 py-4 text-sm text-white font-medium">{s.applicationId}</td>
                    <td className="px-6 py-4 text-sm text-white">{s.firstName} {s.lastName}</td>
                    <td className="px-6 py-4 text-sm text-gray-300">{s.courseName || '-'}</td>
                    <td className="px-6 py-4 text-sm text-gray-300">{s.totalPoints ?? '-'}</td>
                    <td className="px-6 py-4 text-sm text-gray-300">{s.appliedAt ? new Date(s.appliedAt).toLocaleString() : '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="bg-gradient-to-br from-slate-800 to-slate-900 border border-blue-700 rounded-xl overflow-hidden shadow-xl">
        <div className="px-6 py-4 border-b border-blue-700 bg-gradient-to-r from-cyan-600 to-blue-600 flex justify-between items-center">
          <h3 className="text-lg font-semibold text-white">Students ({studentsFiltered.length})</h3>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search students..."
              value={studentsSearch}
              onChange={(e) => setStudentsSearch(e.target.value)}
              className="pl-10 pr-4 py-2 bg-slate-900 border border-blue-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-cyan-500"
            />
          </div>
        </div>
        {studentsFiltered.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-gray-400 text-base">No students found.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-900/50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-300 uppercase tracking-wider">ID</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-300 uppercase tracking-wider">Name</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-300 uppercase tracking-wider">Email</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-300 uppercase tracking-wider">Phone</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-300 uppercase tracking-wider">Gender</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-300 uppercase tracking-wider">Department</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-300 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-blue-700">
                {studentsFiltered.map(s => (
                  <tr key={s.id} className="hover:bg-slate-800/50 transition-colors">
                    <td className="px-6 py-4 text-sm text-white font-medium">{s.studentId}</td>
                    <td className="px-6 py-4 text-sm text-white">{s.name}</td>
                    <td className="px-6 py-4 text-sm text-gray-300">{s.email}</td>
                    <td className="px-6 py-4 text-sm text-gray-300">{s.phone || '-'}</td>
                    <td className="px-6 py-4 text-sm text-gray-300 capitalize">{s.gender}</td>
                    <td className="px-6 py-4 text-sm text-gray-300">{s.departmentId || '-'}</td>
                    <td className="px-6 py-4 text-sm">
                      <div className="flex gap-2">
                        {isAdmin && (
                          <>
                            <button
                              onClick={() => handleEditStudent(s)}
                              className="flex items-center gap-1 bg-blue-600 hover:bg-blue-700 text-white px-3 py-1.5 rounded-lg transition-colors"
                              title="Edit"
                            >
                              <Edit size={16} />
                              Edit
                            </button>
                            <button
                              onClick={() => handleDeleteStudent(s.id)}
                              className="flex items-center gap-1 bg-red-600 hover:bg-red-700 text-white px-3 py-1.5 rounded-lg transition-colors"
                              title="Delete"
                            >
                              <Trash2 size={16} />
                              Delete
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {editingId && (
        <div className="bg-gradient-to-br from-slate-800 to-slate-900 border border-blue-700 p-6 rounded-xl shadow-xl">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold text-white">Edit Student</h3>
            <button onClick={resetForm} className="text-gray-400 hover:text-white transition-colors">
              <X size={20} />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-300">Student ID</label>
              <input
                value={form.studentId}
                disabled
                className="w-full px-4 py-3 bg-slate-900 border border-blue-700 rounded-lg text-white disabled:opacity-70"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300">Full Name</label>
              <input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-4 py-3 bg-slate-900 border border-blue-700 rounded-lg text-white"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300">Email</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full px-4 py-3 bg-slate-900 border border-blue-700 rounded-lg text-white"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300">Phone</label>
              <input
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full px-4 py-3 bg-slate-900 border border-blue-700 rounded-lg text-white"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300">Gender</label>
              <select
                value={form.gender}
                onChange={(e) => setForm({ ...form, gender: e.target.value })}
                className="w-full px-4 py-3 bg-slate-900 border border-blue-700 rounded-lg text-white"
              >
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300">Department ID</label>
              <input
                value={form.departmentId}
                onChange={(e) => setForm({ ...form, departmentId: e.target.value })}
                className="w-full px-4 py-3 bg-slate-900 border border-blue-700 rounded-lg text-white"
              />
            </div>
          </div>
          <div className="flex gap-3 mt-6">
            <button
              onClick={handleUpdateStudent}
              className="flex items-center gap-2 bg-gradient-to-r from-green-600 to-emerald-600 text-white px-6 py-3 rounded-lg hover:from-green-700 hover:to-emerald-700 transition-all shadow-lg"
            >
              <Save size={18} />
              Save Changes
            </button>
            <button
              onClick={resetForm}
              className="flex items-center gap-2 bg-slate-700 text-white px-6 py-3 rounded-lg hover:bg-slate-600 transition-all"
            >
              <X size={18} />
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default StudentManagement;

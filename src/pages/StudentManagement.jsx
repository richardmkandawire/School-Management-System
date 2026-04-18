import React, { useState, useEffect } from 'react';
import { Search, CheckCircle2, XCircle, FileText, ShieldCheck, Edit, Trash2, Save, X, Users as IconUsers } from 'lucide-react';
import { getData, saveData, DB_KEYS } from '../utils/database';
import { useAuth } from '../context/AuthContext';
import { jsPDF } from 'jspdf';

const StudentManagement = () => {
  const { user } = useAuth();
  const isAdmin = (user?.role || '').toLowerCase() === 'admin';
  const [searchTerm, setSearchTerm] = useState('');
  const [applications, setApplications] = useState(() => getData(DB_KEYS.APPLICATIONS));
  const [departments] = useState(() => getData(DB_KEYS.DEPARTMENTS) || []);

  const filtered = React.useMemo(() => {
    if (!searchTerm) return applications;
    const t = searchTerm.toLowerCase();
    return applications.filter(a =>
      a.applicationId.toLowerCase().includes(t) ||
      `${a.firstName} ${a.lastName}`.toLowerCase().includes(t) ||
      (a.courseName || '').toLowerCase().includes(t)
    );
  }, [applications, searchTerm]);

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
        saveData(DB_KEYS.USERS, [...users, newUser]);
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
    if (!form.name || !form.email) {
      alert('Please fill required fields: Name, Email.');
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
    if (!confirm('Delete this student record?')) return;
    const all = getData(DB_KEYS.STUDENTS);
    const filteredList = all.filter(s => s.id !== id);
    saveData(DB_KEYS.STUDENTS, filteredList);
    setStudents(filteredList);
  };

  return (
    <div className="page animate-fade-in space-y-8">
      <div className="page-header flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <h2 className="page-title gradient-text-blue text-4xl font-black tracking-tight">Student Admissions</h2>
          <p className="page-subtitle text-gray-500 font-medium mt-1">Review applications and manage student enrollment</p>
        </div>
        <div className="relative group">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 group-focus-within:text-blue-500 transition-colors" />
          <input
            type="text"
            placeholder="Search applications..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="form-input pl-12 pr-4 py-3 rounded-2xl border-gray-200 focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 w-full md:w-80 transition-all shadow-sm"
          />
        </div>
      </div>

      {!isAdmin && (
        <div className="bg-blue-50 border border-blue-100 text-blue-800 px-6 py-4 rounded-2xl flex items-center gap-3 shadow-sm animate-slide-in-up">
          <ShieldCheck className="w-6 h-6 text-blue-600" />
          <span className="text-sm font-semibold">Staff View: Application approval is restricted to Administrators.</span>
        </div>
      )}

      <div className="card border-none shadow-2xl shadow-gray-200/50 rounded-3xl overflow-hidden p-0">
        <div className="px-8 py-6 border-b border-gray-50 bg-gray-50/30 flex justify-between items-center">
          <h3 className="font-bold text-gray-800 text-lg flex items-center gap-2">
            New Applications
            <span className="bg-blue-100 text-blue-700 px-2.5 py-0.5 rounded-full text-xs">{filtered.length}</span>
          </h3>
        </div>

        <div className="overflow-x-auto">
          <table className="table w-full border-collapse">
            <thead>
              <tr className="bg-gray-50/20">
                <th className="px-8 py-4 text-left text-xs font-bold text-gray-400 uppercase tracking-widest border-b border-gray-50">App ID</th>
                <th className="px-8 py-4 text-left text-xs font-bold text-gray-400 uppercase tracking-widest border-b border-gray-50">Applicant</th>
                <th className="px-8 py-4 text-left text-xs font-bold text-gray-400 uppercase tracking-widest border-b border-gray-50">Course</th>
                <th className="px-8 py-4 text-left text-xs font-bold text-gray-400 uppercase tracking-widest border-b border-gray-50">Points</th>
                <th className="px-8 py-4 text-left text-xs font-bold text-gray-400 uppercase tracking-widest border-b border-gray-50">Status</th>
                <th className="px-8 py-4 text-right text-xs font-bold text-gray-400 uppercase tracking-widest border-b border-gray-50">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filtered.map((a, idx) => (
                <tr key={a.applicationId} className="hover:bg-blue-50/30 transition-colors group animate-slide-in-up" style={{ animationDelay: `${idx * 0.05}s` }}>
                  <td className="px-8 py-5">
                    <span className="font-mono text-sm font-bold text-blue-600 bg-blue-50 px-2 py-1 rounded-lg">{a.applicationId}</span>
                  </td>
                  <td className="px-8 py-5">
                    <div className="font-bold text-gray-800">{a.firstName} {a.lastName}</div>
                    <div className="text-xs text-gray-400">{a.email}</div>
                  </td>
                  <td className="px-8 py-5 text-gray-600 font-medium">{a.courseName || '-'}</td>
                  <td className="px-8 py-5">
                    <span className="badge bg-indigo-50 text-indigo-600 border border-indigo-100 px-3 py-1 font-bold">{a.totalPoints ?? '-'} pts</span>
                  </td>
                  <td className="px-8 py-5">
                    <span className={`badge px-3 py-1 font-bold text-[10px] uppercase tracking-wider ${a.status === 'Accepted' ? 'bg-green-50 text-green-600 border border-green-100' :
                        a.status === 'Declined' ? 'bg-red-50 text-red-600 border border-red-100' :
                          'bg-amber-50 text-amber-600 border border-amber-100'
                      }`}>
                      {a.status}
                    </span>
                  </td>
                  <td className="px-8 py-5">
                    <div className="flex justify-end gap-1">
                      {isAdmin && a.status === 'Pending' && (
                        <>
                          <button
                            onClick={() => updateStatus(a.applicationId, 'Accepted')}
                            className="p-2 text-green-600 hover:bg-green-100 rounded-xl transition-all"
                            title="Accept"
                          >
                            <CheckCircle2 size={20} />
                          </button>
                          <button
                            onClick={() => updateStatus(a.applicationId, 'Declined')}
                            className="p-2 text-red-600 hover:bg-red-100 rounded-xl transition-all"
                            title="Decline"
                          >
                            <XCircle size={20} />
                          </button>
                        </>
                      )}
                      <button
                        onClick={() => downloadApplicationLetter(a)}
                        className="p-2 text-blue-600 hover:bg-blue-100 rounded-xl transition-all"
                        title="Download Letter"
                      >
                        <FileText size={20} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filtered.length === 0 && (
            <div className="py-20 text-center">
              <p className="text-gray-400 font-medium">No matching applications found.</p>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 card border-none shadow-2xl shadow-gray-200/50 rounded-3xl overflow-hidden p-0">
          <div className="px-8 py-6 border-b border-gray-50 bg-gray-50/30 flex justify-between items-center">
            <h3 className="font-bold text-gray-800 text-lg">Student Directory</h3>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search students..."
                value={studentsSearch}
                onChange={(e) => setStudentsSearch(e.target.value)}
                className="form-input pl-10 pr-4 py-2 rounded-xl text-sm border-gray-100 bg-white focus:ring-2 focus:ring-blue-500/10 w-48 md:w-64"
              />
            </div>
          </div>
          <div className="overflow-x-auto max-h-[500px] scrollbar-thin">
            <table className="table w-full text-sm">
              <thead className="sticky top-0 bg-white shadow-sm z-10">
                <tr>
                  <th className="px-8 py-4 text-left text-xs font-bold text-gray-400 uppercase">ID</th>
                  <th className="px-8 py-4 text-left text-xs font-bold text-gray-400 uppercase">Name</th>
                  <th className="px-8 py-4 text-left text-xs font-bold text-gray-400 uppercase">Dept</th>
                  <th className="px-8 py-4 text-right text-xs font-bold text-gray-400 uppercase">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {studentsFiltered.map(s => (
                  <tr key={s.id} className="hover:bg-gray-50 transition-colors group">
                    <td className="px-8 py-4">
                      <span className="font-mono text-xs font-bold text-blue-600">{s.studentId}</span>
                    </td>
                    <td className="px-8 py-4 font-bold text-gray-800">{s.name}</td>
                    <td className="px-8 py-4">
                      <span className="text-gray-500 font-medium">{s.departmentId || 'Unassigned'}</span>
                    </td>
                    <td className="px-8 py-4">
                      <div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        {isAdmin && (
                          <>
                            <button
                              onClick={() => handleEditStudent(s)}
                              className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all"
                            >
                              <Edit size={16} />
                            </button>
                            <button
                              onClick={() => handleDeleteStudent(s.id)}
                              className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                            >
                              <Trash2 size={16} />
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
        </div>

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

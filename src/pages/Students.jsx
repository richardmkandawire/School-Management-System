import React, { useState } from 'react';
import { Search, Edit, Trash2, Save, X, Camera, ScanFace } from 'lucide-react';
import { getData, saveData, DB_KEYS } from '../utils/database';
import { useAuth } from '../context/AuthContext';
import FaceRegistration from '../components/FaceRegistration';

const Students = () => {
  const { user } = useAuth();
  const isAdmin = (user?.role || '').toLowerCase() === 'admin';

  const [students, setStudents] = useState(() => getData(DB_KEYS.STUDENTS));
  const [search, setSearch] = useState('');
  const filtered = React.useMemo(() => {
    if (!search) return students;
    const t = search.toLowerCase();
    return students.filter(s =>
      (s.studentId || '').toLowerCase().includes(t) ||
      (s.name || '').toLowerCase().includes(t) ||
      (s.email || '').toLowerCase().includes(t) ||
      (s.phone || '').includes(search)
    );
  }, [students, search]);

  const [editingId, setEditingId] = useState(null);
  const [faceRegistrationTarget, setFaceRegistrationTarget] = useState(null);
  const [form, setForm] = useState({
    studentId: '',
    name: '',
    email: '',
    phone: '',
    gender: 'male',
    departmentId: ''
  });

  // initialized via useState lazy initializer above

  const loadStudents = () => {
    const data = getData(DB_KEYS.STUDENTS);
    setStudents(data);
  };



  const handleEdit = (student) => {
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

  const handleUpdate = () => {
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
    loadStudents();
  };

  const handleDelete = (id) => {
    if (!isAdmin) {
      alert('Only admin can delete students.');
      return;
    }
    if (!confirm('Delete this student?')) return;
    const all = getData(DB_KEYS.STUDENTS);
    const filteredList = all.filter(s => s.id !== id);
    saveData(DB_KEYS.STUDENTS, filteredList);
    loadStudents();
  };

  const registeredFaceIds = new Set((getData(DB_KEYS.FACE_DATA) || []).map((item) => item.userId));

  return (
    <div className="page space-y-6">
      {faceRegistrationTarget && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="min-h-full flex items-center justify-center">
            <div className="w-full max-w-2xl">
              <FaceRegistration
                userId={faceRegistrationTarget.id}
                userName={faceRegistrationTarget.name}
                onComplete={() => {
                  loadStudents();
                  setFaceRegistrationTarget(null);
                }}
                onCancel={() => setFaceRegistrationTarget(null)}
              />
            </div>
          </div>
        </div>
      )}

      <div className="page-header">
        <div>
          <h2 className="page-title gradient-text-blue">Students</h2>
          <p className="page-subtitle">View and update student records</p>
        </div>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            placeholder="Search students..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10 pr-4 py-2 bg-slate-900 border border-blue-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-cyan-500"
          />
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="px-6 py-4 border-b border-blue-700 bg-gradient-to-r from-cyan-600 to-blue-600 flex justify-between items-center">
          <h3 className="text-lg font-semibold text-white">Student List ({filtered.length})</h3>
        </div>
        {filtered.length === 0 ? (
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
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-300 uppercase tracking-wider">Camera</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-300 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-blue-700">
                {filtered.map(s => (
                  <tr key={s.id} className="hover:bg-slate-800/50 transition-colors">
                    <td className="px-6 py-4 text-sm text-white font-medium">{s.studentId}</td>
                    <td className="px-6 py-4 text-sm text-white">{s.name}</td>
                    <td className="px-6 py-4 text-sm text-gray-300">{s.email}</td>
                    <td className="px-6 py-4 text-sm text-gray-300">{s.phone || '-'}</td>
                    <td className="px-6 py-4 text-sm text-gray-300 capitalize">{s.gender}</td>
                    <td className="px-6 py-4 text-sm text-gray-300">{s.departmentId || '-'}</td>
                    <td className="px-6 py-4 text-sm">
                      {isAdmin && (
                        <button
                          onClick={() => setFaceRegistrationTarget(s)}
                          className={`flex items-center gap-2 px-3 py-1.5 rounded-lg transition-colors ${
                            registeredFaceIds.has(s.id)
                              ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                              : 'bg-cyan-600 hover:bg-cyan-700 text-white'
                          }`}
                          title={registeredFaceIds.has(s.id) ? 'Update face registration' : 'Register face'}
                        >
                          {registeredFaceIds.has(s.id) ? <ScanFace size={16} /> : <Camera size={16} />}
                          {registeredFaceIds.has(s.id) ? 'Update Face' : 'Register Face'}
                        </button>
                      )}
                    </td>
                    <td className="px-6 py-4 text-sm">
                      <div className="flex gap-2">
                        {isAdmin && (
                          <>
                            <button
                              onClick={() => handleEdit(s)}
                              className="flex items-center gap-1 bg-blue-600 hover:bg-blue-700 text-white px-3 py-1.5 rounded-lg transition-colors"
                              title="Edit"
                            >
                              <Edit size={16} />
                              Edit
                            </button>
                            <button
                              onClick={() => handleDelete(s.id)}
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
              onClick={handleUpdate}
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

export default Students;

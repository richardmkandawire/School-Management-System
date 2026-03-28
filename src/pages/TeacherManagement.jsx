import React, { useState } from 'react';
import { Plus, Trash2, Edit } from 'lucide-react';
import { getData, saveData, DB_KEYS } from '../utils/database';
import { useAuth } from '../context/AuthContext';

const TeacherManagement = () => {
  const { user } = useAuth();
  const [teachers, setTeachers] = useState(() => getData(DB_KEYS.TEACHERS));
  const departments = React.useMemo(() => getData(DB_KEYS.DEPARTMENTS), []);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    teacherId: '', name: '', email: '', phone: '', departmentId: '', qualification: '', specialization: ''
  });
  const canManage = (user?.role || '').toLowerCase() === 'admin';



  const resetForm = () => {
    setForm({ teacherId: '', name: '', email: '', phone: '', departmentId: '', qualification: '', specialization: '' });
    setEditingId(null);
    setShowForm(false);
  };

  const startCreate = () => {
    setEditingId(null);
    setShowForm(true);
    setForm({ teacherId: '', name: '', email: '', phone: '', departmentId: '', qualification: '', specialization: '' });
  };

  const startEdit = (teacher) => {
    setEditingId(teacher.id);
    setForm({
      teacherId: teacher.teacherId || '',
      name: teacher.name || '',
      email: teacher.email || '',
      phone: teacher.phone || '',
      departmentId: teacher.departmentId || '',
      qualification: teacher.qualification || '',
      specialization: teacher.specialization || ''
    });
    setShowForm(true);
  };

  const handleSubmit = () => {
    if (!canManage) return;
    const all = getData(DB_KEYS.TEACHERS);

    if (!form.teacherId || !form.name || !form.email) {
      alert('Teacher ID, Name, and Email are required');
      return;
    }
    const emailExists = all.some(t => t.email?.toLowerCase() === form.email.toLowerCase() && t.id !== editingId);
    if (emailExists) {
      alert('Email already exists');
      return;
    }
    const idExists = all.some(t => (t.teacherId || '') === form.teacherId && t.id !== editingId);
    if (idExists) {
      alert('Teacher ID already exists');
      return;
    }

    if (editingId) {
      const updated = all.map(t => t.id === editingId ? { ...t, ...form, updatedAt: new Date().toISOString() } : t);
      saveData(DB_KEYS.TEACHERS, updated);
    } else {
      const newTeacher = { id: Date.now().toString(), ...form, status: 'active', createdAt: new Date().toISOString() };
      all.push(newTeacher);
      saveData(DB_KEYS.TEACHERS, all);
    }
    resetForm();
    setTeachers(getData(DB_KEYS.TEACHERS));
  };

  const deleteTeacher = (id) => {
    if (!canManage) return;
    if (!confirm('Delete?')) return;
    saveData(DB_KEYS.TEACHERS, getData(DB_KEYS.TEACHERS).filter(t => t.id !== id));
    setTeachers(getData(DB_KEYS.TEACHERS));
  };

  return (
    <div className="page">
      <div className="page-header">
        <h2 className="page-title gradient-text-blue">Teachers ({teachers.length})</h2>
        {canManage && (
          <button onClick={startCreate} className="btn btn-primary">
            <Plus size={20} /><span>Add Teacher</span>
          </button>
        )}
      </div>

      {showForm && (
        <div className="card mb-6">
          <div className="card-header">
            <h3 className="text-xl font-semibold text-white">{editingId ? 'Edit Teacher' : 'Add New Teacher'}</h3>
          </div>
          <div className="card-body">
            <div className="grid grid-cols-3 gap-4">
              <input placeholder="Teacher ID" value={form.teacherId} onChange={(e) => setForm({ ...form, teacherId: e.target.value })} className="form-input" />
              <input placeholder="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="form-input" />
              <input type="email" placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="form-input" />
              <input placeholder="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="form-input" />
              <select value={form.departmentId} onChange={(e) => setForm({ ...form, departmentId: e.target.value })} className="form-input">
                <option value="">Select Department</option>
                {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
              <input placeholder="Qualification" value={form.qualification} onChange={(e) => setForm({ ...form, qualification: e.target.value })} className="form-input" />
              <input placeholder="Specialization" value={form.specialization} onChange={(e) => setForm({ ...form, specialization: e.target.value })} className="form-input col-span-2" />
            </div>
            <div className="modal-footer px-0">
              <button onClick={handleSubmit} className="btn btn-primary">{editingId ? 'Update Teacher' : 'Add Teacher'}</button>
              <button onClick={resetForm} className="btn btn-secondary">Cancel</button>
            </div>
          </div>
        </div>
      )}

      <div className="card">
        <div className="table-wrapper">
          <table className="table">
            <thead>
              <tr>
                <th className="text-gray-300">ID</th>
                <th className="text-gray-300">Name</th>
                <th className="text-gray-300">Email</th>
                <th className="text-gray-300">Qualification</th>
                <th className="text-gray-300">Specialization</th>
                <th className="text-gray-300">Actions</th>
              </tr>
            </thead>
            <tbody>
              {teachers.map(t => (
                <tr key={t.id}>
                  <td className="text-white">{t.teacherId}</td>
                  <td className="font-semibold text-white">{t.name}</td>
                  <td className="text-gray-400">{t.email}</td>
                  <td className="text-gray-400">{t.qualification}</td>
                  <td className="text-gray-400">{t.specialization}</td>
                  <td>
                    {canManage && (
                      <>
                        <button onClick={() => startEdit(t)} className="text-blue-400 hover:text-blue-300 mr-3"><Edit size={18} /></button>
                        <button onClick={() => deleteTeacher(t.id)} className="text-red-400 hover:text-red-300"><Trash2 size={18} /></button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {teachers.length === 0 && <div className="no-data">No teachers found</div>}
      </div>
    </div>
  );
};

export default TeacherManagement;

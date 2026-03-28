import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Edit } from 'lucide-react';
import { getData, saveData, DB_KEYS } from '../utils/database';
import { useAuth } from '../context/AuthContext';

const ClassManagement = () => {
  const { user } = useAuth();
  const isAdmin = (user?.role || '').toLowerCase() === 'admin';
  const [classes, setClasses] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({ name: '', code: '', departmentId: '', capacity: '', teacherId: '' });

  useEffect(() => {
    setClasses(getData(DB_KEYS.CLASSES));
    setDepartments(getData(DB_KEYS.DEPARTMENTS));
  }, []);

  const handleSubmit = () => {
    if (!isAdmin) {
      alert('Only admin can manage classes.');
      return;
    }
    if (!form.name || !form.code || !form.departmentId) {
      alert('Please fill required fields: Name, Code, Department.');
      return;
    }
    const all = getData(DB_KEYS.CLASSES);
    if (editingId) {
      const next = all.map(c => c.id === editingId ? { ...c, ...form } : c);
      saveData(DB_KEYS.CLASSES, next);
    } else {
      const record = { id: Date.now().toString(), ...form };
      all.push(record);
      saveData(DB_KEYS.CLASSES, all);
    }
    setForm({ name: '', code: '', departmentId: '', capacity: '', teacherId: '' });
    setShowForm(false);
    setEditingId(null);
    setClasses(getData(DB_KEYS.CLASSES));
  };

  const deleteClass = (id) => {
    if (!isAdmin) {
      alert('Only admin can manage classes.');
      return;
    }
    if (!confirm('Delete this class?')) return;
    saveData(DB_KEYS.CLASSES, getData(DB_KEYS.CLASSES).filter(c => c.id !== id));
    setClasses(getData(DB_KEYS.CLASSES));
  };

  const startEdit = (cls) => {
    if (!isAdmin) {
      alert('Only admin can manage classes.');
      return;
    }
    setEditingId(cls.id);
    setForm({
      name: cls.name || '',
      code: cls.code || '',
      departmentId: cls.departmentId || '',
      capacity: cls.capacity || '',
      teacherId: cls.teacherId || ''
    });
    setShowForm(true);
  };

  const getDepartmentName = (id) => {
    const dept = departments.find(d => d.id === id);
    return dept ? dept.name : 'N/A';
  };

  return (
    <div className="page">
      <div className="page-header">
        <h2 className="page-title gradient-text-blue">Classes ({classes.length})</h2>
        {isAdmin && (
          <button onClick={() => { setShowForm(!showForm); setEditingId(null); }} className="btn btn-primary">
            <Plus size={20} /><span>Add Class</span>
          </button>
        )}
      </div>

      {showForm && (
        <div className="card mb-6">
          <div className="card-header">
            <h3 className="text-xl font-semibold text-white">{editingId ? 'Edit Class' : 'Create New Class'}</h3>
          </div>
          <div className="card-body">
          <div className="grid grid-cols-3 gap-4">
            <input placeholder="Class Name" value={form.name} onChange={(e) => setForm({...form, name: e.target.value})} className="form-input" />
            <input placeholder="Class Code" value={form.code} onChange={(e) => setForm({...form, code: e.target.value})} className="form-input" />
            <select value={form.departmentId} onChange={(e) => setForm({...form, departmentId: e.target.value})} className="form-input">
              <option value="">Select Department</option>
              {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
            <input type="number" placeholder="Capacity" value={form.capacity} onChange={(e) => setForm({...form, capacity: e.target.value})} className="form-input" />
          </div>
          <div className="modal-footer px-0">
            <button onClick={handleSubmit} className="btn btn-primary">{editingId ? 'Update Class' : 'Create Class'}</button>
            <button onClick={() => setShowForm(false)} className="btn btn-secondary">Cancel</button>
          </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {classes.map(c => (
          <div key={c.id} className="card">
            <div className="flex justify-between items-start mb-3">
              <div>
                <h3 className="text-lg font-semibold text-white mb-1">{c.name}</h3>
                <p className="text-sm text-gray-400">Code: <span className="font-semibold">{c.code}</span></p>
              </div>
              <div className="flex items-center gap-2">
                {isAdmin && (
                  <>
                    <button onClick={() => startEdit(c)} className="text-blue-400 hover:text-blue-300"><Edit size={18} /></button>
                    <button onClick={() => deleteClass(c.id)} className="text-red-400 hover:text-red-300"><Trash2 size={18} /></button>
                  </>
                )}
              </div>
            </div>
            <div className="space-y-2 pt-3 border-t border-blue-700">
              <p className="text-sm text-gray-300"><span className="font-semibold">Department:</span> {getDepartmentName(c.departmentId)}</p>
              <p className="text-sm text-gray-300"><span className="font-semibold">Capacity:</span> {c.capacity} students</p>
            </div>
          </div>
        ))}
      </div>
      {classes.length === 0 && <div className="no-data">No classes found. Create one to get started!</div>}
    </div>
  );
};

export default ClassManagement;

import React, { useState, useEffect } from 'react';
import { Plus, Edit, Trash2, Building, X } from 'lucide-react';
import { getData, saveData, DB_KEYS } from '../utils/database';
import { useAuth } from '../context/AuthContext';

const DepartmentManagement = () => {
  const { user } = useAuth();
  const isAccountant = (user?.role || '').toLowerCase() === 'accountant';
  const [departments, setDepartments] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({ id: '', name: '', code: '' });

  useEffect(() => {
    loadDepartments();
  }, []);

  const loadDepartments = () => {
    setDepartments(getData(DB_KEYS.DEPARTMENTS));
  };

  const handleSubmit = () => {
    if (isAccountant) {
      alert('Accountant has read-only access to departments.');
      return;
    }
    if (!form.id || !form.name || !form.code) {
      alert('Please fill in all fields (ID, Name, and Code)');
      return;
    }

    const all = getData(DB_KEYS.DEPARTMENTS);

    if (editingId) {
      const updated = all.map(d =>
        d.id === editingId ? { ...d, name: form.name, code: form.code } : d
      );
      saveData(DB_KEYS.DEPARTMENTS, updated);
    } else {
      // Check if ID already exists
      if (all.find(d => d.id === form.id)) {
        alert('Department ID already exists');
        return;
      }
      all.push({ id: form.id, name: form.name, code: form.code });
      saveData(DB_KEYS.DEPARTMENTS, all);
    }

    setForm({ id: '', name: '', code: '' });
    setEditingId(null);
    setShowForm(false);
    loadDepartments();
  };

  const editDepartment = (dept) => {
    if (isAccountant) {
      alert('Accountant has read-only access to departments.');
      return;
    }
    setForm({ name: dept.name, code: dept.code });
    setEditingId(dept.id);
    setShowForm(true);
  };

  const deleteDepartment = (id) => {
    if (isAccountant) {
      alert('Accountant has read-only access to departments.');
      return;
    }
    if (!confirm('Delete this department?')) return;
    saveData(DB_KEYS.DEPARTMENTS, getData(DB_KEYS.DEPARTMENTS).filter(d => d.id !== id));
    loadDepartments();
  };

  return (
    <div className="page animate-fade-in">
      <div className="page-header flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h2 className="page-title gradient-text-blue text-3xl font-extrabold tracking-tight">Department Management</h2>
          <p className="text-gray-500 text-sm mt-1 font-medium">Manage academic faculties and department codes</p>
        </div>
        {!isAccountant && (
          <button
            onClick={() => {
              setShowForm(!showForm);
              setEditingId(null);
              setForm({ id: '', name: '', code: '' });
            }}
            className="btn btn-primary shadow-indigo hover:shadow-lg transition-all duration-300 px-6 py-2.5 rounded-xl flex items-center gap-2 group"
          >
            <Plus size={20} className="group-hover:rotate-90 transition-transform duration-300" />
            <span>Add Department</span>
          </button>
        )}
      </div>

      {isAccountant && (
        <div className="bg-amber-50 border border-yellow-200 text-amber-800 px-5 py-4 rounded-2xl mb-8 flex items-center gap-3 shadow-sm animate-slide-in-up">
          <div className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse"></div>
          <p className="text-sm font-semibold">Read-only Access: Creation and edits are disabled for Accountants.</p>
        </div>
      )}

      {showForm && !isAccountant && (
        <div className="card mb-8 border-blue-100 bg-white/80 backdrop-blur-sm shadow-xl animate-scale-in">
          <div className="flex items-center justify-between mb-6">
            <h3 className="font-bold text-xl text-gray-800">
              {editingId ? 'Edit Department' : 'Create New Department'}
            </h3>
            <button
              onClick={() => setShowForm(false)}
              className="p-2 hover:bg-gray-100 rounded-full text-gray-400 transition-colors"
            >
              <X size={20} />
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider ml-1">Department ID</label>
              <input
                placeholder="e.g. CS"
                value={form.id}
                onChange={(e) => setForm({ ...form, id: e.target.value })}
                disabled={editingId !== null}
                className="form-input w-full px-4 py-2.5 rounded-xl border-gray-200 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all disabled:bg-gray-50 disabled:text-gray-400"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider ml-1">Department Name</label>
              <input
                placeholder="e.g. Computer Science"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="form-input w-full px-4 py-2.5 rounded-xl border-gray-200 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider ml-1">Short Code</label>
              <input
                placeholder="e.g. COMP"
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value })}
                className="form-input w-full px-4 py-2.5 rounded-xl border-gray-200 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
              />
            </div>
          </div>
          <div className="flex items-center justify-end space-x-3 mt-8 pt-6 border-t border-gray-50">
            <button
              onClick={() => {
                setShowForm(false);
                setEditingId(null);
                setForm({ id: '', name: '', code: '' });
              }}
              className="btn btn-secondary px-6 py-2.5 rounded-xl font-bold text-gray-600 hover:bg-gray-100 transition-all"
            >
              Cancel
            </button>
            <button
              onClick={handleSubmit}
              className="btn btn-primary px-8 py-2.5 rounded-xl shadow-lg shadow-blue-500/30 hover:shadow-blue-500/40 transition-all font-bold"
            >
              {editingId ? 'Update' : 'Create'} Department
            </button>
          </div>
        </div>
      )}

      <div className="card border-none shadow-2xl shadow-gray-200/50 overflow-hidden rounded-3xl p-0">
        <div className="overflow-x-auto">
          <table className="table w-full border-collapse">
            <thead>
              <tr className="bg-gray-50/50">
                <th className="w-32 px-6 py-5 text-left text-xs font-bold text-gray-400 uppercase tracking-widest border-b border-gray-100">ID</th>
                <th className="px-6 py-5 text-left text-xs font-bold text-gray-400 uppercase tracking-widest border-b border-gray-100">Department Name</th>
                <th className="px-6 py-5 text-left text-xs font-bold text-gray-400 uppercase tracking-widest border-b border-gray-100">Code</th>
                <th className="w-32 px-6 py-5 text-right text-xs font-bold text-gray-400 uppercase tracking-widest border-b border-gray-100">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {departments.map((d, index) => (
                <tr key={d.id} className="hover:bg-blue-50/30 transition-colors group animate-slide-in-up" style={{ animationDelay: `${index * 0.05}s` }}>
                  <td className="px-6 py-5">
                    <span className="font-mono text-sm font-bold text-blue-600 bg-blue-50 px-2.5 py-1 rounded-lg">{d.id}</span>
                  </td>
                  <td className="px-6 py-5">
                    <div className="font-bold text-gray-800 text-lg">{d.name}</div>
                  </td>
                  <td className="px-6 py-5">
                    <span className="badge bg-indigo-50 text-indigo-600 px-3 py-1.5 rounded-xl font-bold text-xs border border-indigo-100/50">{d.code}</span>
                  </td>
                  <td className="px-6 py-5">
                    <div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      {!isAccountant && (
                        <>
                          <button
                            onClick={() => editDepartment(d)}
                            className="p-2.5 text-gray-400 hover:text-blue-600 hover:bg-blue-100/50 rounded-xl transition-all"
                            title="Edit"
                          >
                            <Edit size={18} />
                          </button>
                          <button
                            onClick={() => deleteDepartment(d.id)}
                            className="p-2.5 text-gray-400 hover:text-red-600 hover:bg-red-100/50 rounded-xl transition-all"
                            title="Delete"
                          >
                            <Trash2 size={18} />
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

        {departments.length === 0 && (
          <div className="text-center py-24 bg-gray-50/30">
            <div className="w-20 h-20 bg-white rounded-3xl shadow-sm flex items-center justify-center mx-auto mb-6">
              <Building className="text-gray-200" size={40} />
            </div>
            <h4 className="text-gray-800 font-bold text-xl mb-2">No departments found</h4>
            <p className="text-gray-400 font-medium max-w-xs mx-auto">
              {!isAccountant
                ? "Start building your academic structure by adding your first department."
                : "The academic structure is currently empty. Contact an administrator to add departments."
              }
            </p>
            {!isAccountant && (
              <button
                onClick={() => setShowForm(true)}
                className="mt-8 btn btn-primary px-8 py-3 rounded-2xl shadow-lg shadow-blue-500/20 font-bold"
              >
                Add Your First Department
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default DepartmentManagement;

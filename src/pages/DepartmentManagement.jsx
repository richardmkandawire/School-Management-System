import React, { useState, useEffect } from 'react';
import { Plus, Edit, Trash2 } from 'lucide-react';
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
    <div className="page">
      <div className="page-header">
        <h2 className="page-title gradient-text-blue">Departments ({departments.length})</h2>
        {!isAccountant && (
          <button 
            onClick={() => {
              setShowForm(!showForm);
              setEditingId(null);
              setForm({ id: '', name: '', code: '' });
            }} 
            className="btn btn-primary"
          >
            <Plus size={20} /><span>Add Department</span>
          </button>
        )}
      </div>

      {isAccountant && (
        <div className="bg-yellow-900/40 border border-yellow-700 text-yellow-200 px-4 py-3 rounded-lg mb-6">
          Accountant has read-only access. Creation and edits are disabled.
        </div>
      )}

      {showForm && !isAccountant && (
        <div className="card p-6 rounded-xl mb-6">
          <h3 className="font-semibold mb-4 text-lg text-white">
            {editingId ? 'Edit Department' : 'Create New Department'}
          </h3>
          <div className="grid grid-cols-3 gap-4">
            <input 
              placeholder="Department ID" 
              value={form.id} 
              onChange={(e) => setForm({...form, id: e.target.value})}
              disabled={editingId !== null}
              className="form-input disabled:opacity-60"
            />
            <input 
              placeholder="Department Name" 
              value={form.name} 
              onChange={(e) => setForm({...form, name: e.target.value})} 
              className="form-input"
            />
            <input 
              placeholder="Department Code" 
              value={form.code} 
              onChange={(e) => setForm({...form, code: e.target.value})} 
              className="form-input"
            />
          </div>
          <div className="flex space-x-2 mt-4">
            <button 
              onClick={handleSubmit} 
              className="btn btn-primary"
            >
              {editingId ? 'Update' : 'Create'} Department
            </button>
            <button 
              onClick={() => {
                setShowForm(false);
                setEditingId(null);
                setForm({ name: '', code: '' });
              }} 
              className="btn btn-secondary"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      <div className="overflow-x-auto card rounded-xl">
        <table className="w-full">
          <thead className="bg-slate-900/50 border-b border-blue-700">
            <tr>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-300">ID</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-300">Department Name</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-300">Code</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-300">Actions</th>
            </tr>
          </thead>
          <tbody>
            {departments.map(d => (
              <tr key={d.id} className="border-b border-blue-700 hover:bg-slate-800/50">
                <td className="px-6 py-3 text-sm text-white">{d.id}</td>
                <td className="px-6 py-3 text-sm text-white font-medium">{d.name}</td>
                <td className="px-6 py-3 text-sm text-gray-400">{d.code}</td>
                <td className="px-6 py-3 text-sm space-x-2 flex">
                  {!isAccountant && (
                    <>
                      <button 
                        onClick={() => editDepartment(d)} 
                        className="text-cyan-400 hover:text-cyan-300"
                        title="Edit"
                      >
                        <Edit size={18} />
                      </button>
                      <button 
                        onClick={() => deleteDepartment(d.id)} 
                        className="text-red-400 hover:text-red-300"
                        title="Delete"
                      >
                        <Trash2 size={18} />
                      </button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {departments.length === 0 && !isAccountant && (
        <div className="text-center py-12 text-gray-400">
          <p className="text-lg">No departments found</p>
          <p className="text-sm mt-2">Click "Add Department" to create one</p>
        </div>
      )}
      {departments.length === 0 && isAccountant && (
        <div className="text-center py-12 text-gray-400">
          <p className="text-lg">No departments found</p>
        </div>
      )}
    </div>
  );
};

export default DepartmentManagement;

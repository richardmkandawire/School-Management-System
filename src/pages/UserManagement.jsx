import React, { useState } from 'react';
import { Plus, Edit, Trash2 } from 'lucide-react';
import { getData, saveData, DB_KEYS, USER_ROLES } from '../utils/database';
const ROLE_OPTIONS = USER_ROLES.filter(r => r.value !== 'student');

const UserManagement = () => {
  const [users, setUsers] = useState(() => {
    const allUsers = getData(DB_KEYS.USERS);
    return allUsers.filter(u => u.role !== 'admin');
  });
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'teacher',
    department: '',
    phone: '',
    address: '',
    joiningDate: new Date().toISOString().split('T')[0]
  });

  const refreshUsers = () => {
    const allUsers = getData(DB_KEYS.USERS);
    setUsers(allUsers.filter(u => u.role !== 'admin'));
  };

  const handleSubmit = () => {
    if (!form.name || !form.email || !form.password || !form.role) {
      alert('Please fill in all required fields');
      return;
    }
    if (!editingId && form.role === 'student') {
      alert('Students are managed via admissions, not here.');
      return;
    }

    const allUsers = getData(DB_KEYS.USERS);
    
    if (editingId) {
      const updated = allUsers.map(u => 
        u.id === editingId ? { ...u, ...form } : u
      );
      saveData(DB_KEYS.USERS, updated);
    } else {
      if (allUsers.find(u => u.email === form.email)) {
        alert('Email already exists');
        return;
      }
      const newUser = {
        id: Date.now().toString(),
        ...form,
        createdAt: new Date().toISOString()
      };
      allUsers.push(newUser);
      saveData(DB_KEYS.USERS, allUsers);
    }

    setForm({ 
      name: '', 
      email: '', 
      password: '', 
      role: 'teacher', 
      department: '',
      phone: '',
      address: '',
      joiningDate: new Date().toISOString().split('T')[0]
    });
    setEditingId(null);
    setShowForm(false);
    refreshUsers();
  };

  const editUser = (user) => {
    if ((user.role || '') === 'student') {
      alert('Students are managed via admissions, not here.');
      return;
    }
    setForm({
      name: user.name,
      email: user.email,
      password: user.password,
      role: user.role,
      department: user.department || '',
      phone: user.phone || '',
      address: user.address || '',
      joiningDate: user.joiningDate || new Date().toISOString().split('T')[0]
    });
    setEditingId(user.id);
    setShowForm(true);
  };

  const deleteUser = (id) => {
    if (!confirm('Delete this user?')) return;
    const allUsers = getData(DB_KEYS.USERS);
    saveData(DB_KEYS.USERS, allUsers.filter(u => u.id !== id));
    refreshUsers();
  };

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h2 className="page-title gradient-text-blue">User Management</h2>
          <p className="page-subtitle">Create and manage system users</p>
        </div>
        <button
          onClick={() => {
            setShowForm(!showForm);
            setEditingId(null);
            setForm({ 
              name: '', 
              email: '', 
              password: '', 
              role: 'teacher', 
              department: '',
              phone: '',
              address: '',
              joiningDate: new Date().toISOString().split('T')[0]
            });
          }}
          className="bg-gradient-to-r from-cyan-600 to-blue-600 text-white px-6 py-3 rounded-xl hover:shadow-lg transition-all duration-200 flex items-center space-x-2 font-semibold"
        >
          <Plus size={20} />
          <span>Add User</span>
        </button>
      </div>

      {showForm && (
        <div className="card mb-8">
          <h3 className="font-bold mb-6 text-lg text-cyan-300">
            {editingId ? 'Edit User' : 'Create New User'}
          </h3>
          <div className="grid grid-cols-2 gap-4">
            <input
              type="text"
              placeholder="Full Name *"
              value={form.name}
              onChange={(e) => setForm({...form, name: e.target.value})}
              className="form-input"
            />
            <input
              type="email"
              placeholder="Email Address *"
              value={form.email}
              onChange={(e) => setForm({...form, email: e.target.value})}
              disabled={editingId !== null}
              className="form-input disabled:opacity-50"
            />
            <input
              type="password"
              placeholder="Password *"
              value={form.password}
              onChange={(e) => setForm({...form, password: e.target.value})}
              className="form-input"
            />
            <select
              value={form.role}
              onChange={(e) => setForm({...form, role: e.target.value})}
              className="form-select"
            >
              {ROLE_OPTIONS.map(role => (
                <option key={role.value} value={role.value}>{role.label}</option>
              ))}
            </select>
            <input
              type="tel"
              placeholder="Phone Number"
              value={form.phone}
              onChange={(e) => setForm({...form, phone: e.target.value})}
              className="form-input"
            />
            <input
              type="text"
              placeholder="Department"
              value={form.department}
              onChange={(e) => setForm({...form, department: e.target.value})}
              className="form-input"
            />
            <input
              type="text"
              placeholder="Address"
              value={form.address}
              onChange={(e) => setForm({...form, address: e.target.value})}
              className="form-input col-span-2"
            />
            <input
              type="date"
              placeholder="Joining Date"
              value={form.joiningDate}
              onChange={(e) => setForm({...form, joiningDate: e.target.value})}
              className="form-input"
            />
          </div>
          <div className="flex space-x-3 mt-6">
            <button
              onClick={handleSubmit}
              className="btn-primary"
            >
              {editingId ? 'Update' : 'Create'} User
            </button>
            <button
              onClick={() => {
                setShowForm(false);
                setEditingId(null);
                setForm({ 
                  name: '', 
                  email: '', 
                  password: '', 
                  role: 'teacher', 
                  department: '',
                  phone: '',
                  address: '',
                  joiningDate: new Date().toISOString().split('T')[0]
                });
              }}
              className="btn-secondary"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      <div className="card">
        <table className="table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Role</th>
              <th>Department</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map(user => (
              <tr key={user.id}>
                <td>{user.name}</td>
                <td className="text-muted">{user.email}</td>
                <td>
                  <span className="badge badge-info">
                    {USER_ROLES.find(r => r.value === user.role)?.label}
                  </span>
                </td>
                <td className="text-muted">{user.department || '-'}</td>
                <td>
                  <div className="flex space-x-2">
                    <button
                      onClick={() => editUser(user)}
                      className="btn-secondary p-2"
                    >
                      <Edit size={16} />
                    </button>
                    <button
                      onClick={() => deleteUser(user.id)}
                      className="btn-danger"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        
        {users.length === 0 && (
          <div className="text-center py-12 text-gray-400">
            No users found. Click "Add User" to create one.
          </div>
        )}
      </div>
    </div>
  );
};

export default UserManagement;

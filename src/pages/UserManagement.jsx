import React, { useState } from 'react';
import { Plus, Edit, Trash2, UserPlus, X, Mail, Phone, MapPin, Calendar, Briefcase, Camera, ScanFace } from 'lucide-react';
import { getData, saveData, DB_KEYS, USER_ROLES } from '../utils/database';
import FaceRegistration from '../components/FaceRegistration';
const ROLE_OPTIONS = USER_ROLES.filter(r => r.value !== 'student');

const UserManagement = () => {
  const [users, setUsers] = useState(() => {
    const allUsers = getData(DB_KEYS.USERS);
    return allUsers.filter(u => u.role !== 'admin');
  });
  const [departments] = useState(() => getData(DB_KEYS.DEPARTMENTS) || []);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [faceRegistrationTarget, setFaceRegistrationTarget] = useState(null);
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

    resetFormState();
    refreshUsers();
  };

  const resetFormState = () => {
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
  };

  const editUser = (user) => {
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
    if (!confirm('Permanently delete this user account?')) return;
    const allUsers = getData(DB_KEYS.USERS);
    saveData(DB_KEYS.USERS, allUsers.filter(u => u.id !== id));
    refreshUsers();
  };

  const registeredFaceIds = new Set((getData(DB_KEYS.FACE_DATA) || []).map((item) => item.userId));

  const openFaceRegistration = (user) => {
    setFaceRegistrationTarget(user);
  };

  const closeFaceRegistration = () => {
    setFaceRegistrationTarget(null);
  };

  return (
    <div className="page animate-fade-in space-y-8">
      {faceRegistrationTarget && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="min-h-full flex items-center justify-center">
            <div className="w-full max-w-2xl">
              <FaceRegistration
                userId={faceRegistrationTarget.id}
                userName={faceRegistrationTarget.name}
                onComplete={() => {
                  refreshUsers();
                  closeFaceRegistration();
                }}
                onCancel={closeFaceRegistration}
              />
            </div>
          </div>
        </div>
      )}

      <div className="page-header flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h2 className="page-title gradient-text-blue text-4xl font-black tracking-tight">User Management</h2>
          <p className="page-subtitle text-gray-500 font-medium mt-1">Configure staff accounts and system permissions</p>
        </div>
        <button
          onClick={() => {
            resetFormState();
            setShowForm(true);
          }}
          className="btn btn-primary px-8 py-3 rounded-2xl shadow-xl shadow-blue-500/20 hover:shadow-blue-500/30 transition-all flex items-center gap-3 font-bold group"
        >
          <UserPlus size={20} className="group-hover:scale-110 transition-transform" />
          <span>Add New Staff</span>
        </button>
      </div>

      {showForm && (
        <div className="card border-none shadow-2xl shadow-blue-500/10 rounded-3xl animate-scale-in relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-blue-500 to-cyan-400"></div>
          <div className="flex items-center justify-between mb-8">
            <h3 className="font-bold text-2xl text-gray-800">
              {editingId ? 'Update Staff Profile' : 'Register New Staff Member'}
            </h3>
            <button onClick={resetFormState} className="p-2 hover:bg-gray-100 rounded-full text-gray-400 transition-colors">
              <X size={24} />
            </button>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-1">Full Name *</label>
              <input
                type="text"
                placeholder="John Doe"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="form-input w-full px-4 py-3 rounded-xl border-gray-100 bg-gray-50/50 focus:bg-white focus:ring-4 focus:ring-blue-500/5 transition-all"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-1">Email Address *</label>
              <input
                type="email"
                placeholder="john@school.com"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                disabled={editingId !== null}
                className="form-input w-full px-4 py-3 rounded-xl border-gray-100 bg-gray-50/50 focus:bg-white focus:ring-4 focus:ring-blue-500/5 transition-all disabled:opacity-50"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-1">Account Password *</label>
              <input
                type="password"
                placeholder="••••••••"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="form-input w-full px-4 py-3 rounded-xl border-gray-100 bg-gray-50/50 focus:bg-white focus:ring-4 focus:ring-blue-500/5 transition-all"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-1">System Role *</label>
              <select
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
                className="form-select w-full px-4 py-3 rounded-xl border-gray-100 bg-gray-50/50 focus:bg-white focus:ring-4 focus:ring-blue-500/5 transition-all font-medium"
              >
                {ROLE_OPTIONS.map(role => (
                  <option key={role.value} value={role.value}>{role.label}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-1">Phone Number</label>
              <input
                type="tel"
                placeholder="+1 234 567 890"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="form-input w-full px-4 py-3 rounded-xl border-gray-100 bg-gray-50/50 focus:bg-white focus:ring-4 focus:ring-blue-500/5 transition-all"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-1">Department</label>
              <select
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
                className="form-select w-full px-4 py-3 rounded-xl border-gray-100 bg-gray-50/50 focus:bg-white focus:ring-4 focus:ring-blue-500/5 transition-all font-medium"
              >
                <option value="">General / None</option>
                {departments.map(dept => (
                  <option key={dept.id} value={dept.name}>{dept.name}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5 lg:col-span-2">
              <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-1">Residential Address</label>
              <input
                type="text"
                placeholder="Street, City, Country"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="form-input w-full px-4 py-3 rounded-xl border-gray-100 bg-gray-50/50 focus:bg-white focus:ring-4 focus:ring-blue-500/5 transition-all"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-1">Joining Date</label>
              <input
                type="date"
                value={form.joiningDate}
                onChange={(e) => setForm({ ...form, joiningDate: e.target.value })}
                className="form-input w-full px-4 py-3 rounded-xl border-gray-100 bg-gray-50/50 focus:bg-white focus:ring-4 focus:ring-blue-500/5 transition-all"
              />
            </div>
          </div>
          
          <div className="flex items-center justify-end gap-4 mt-10 pt-8 border-t border-gray-50">
            <button
              onClick={resetFormState}
              className="btn btn-secondary px-8 py-3 rounded-2xl font-bold"
            >
              Discard
            </button>
            <button
              onClick={handleSubmit}
              className="btn btn-primary px-10 py-3 rounded-2xl shadow-lg shadow-blue-500/20 font-bold"
            >
              {editingId ? 'Save Changes' : 'Create Account'}
            </button>
          </div>
        </div>
      )}

      <div className="card border-none shadow-2xl shadow-gray-200/50 rounded-3xl overflow-hidden p-0">
        <div className="overflow-x-auto">
          <table className="table w-full border-collapse">
            <thead>
              <tr className="bg-gray-50/50">
                <th className="px-8 py-5 text-left text-xs font-bold text-gray-400 uppercase tracking-widest">Staff Member</th>
                <th className="px-8 py-5 text-left text-xs font-bold text-gray-400 uppercase tracking-widest">Role & Dept</th>
                <th className="px-8 py-5 text-left text-xs font-bold text-gray-400 uppercase tracking-widest">Contact</th>
                <th className="px-8 py-5 text-left text-xs font-bold text-gray-400 uppercase tracking-widest">Camera</th>
                <th className="px-8 py-5 text-right text-xs font-bold text-gray-400 uppercase tracking-widest">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {users.map((user, idx) => (
                <tr key={user.id} className="hover:bg-blue-50/30 transition-colors group animate-slide-in-up" style={{ animationDelay: `${idx * 0.05}s` }}>
                  <td className="px-8 py-6">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-500 to-cyan-400 flex items-center justify-center text-white font-black text-xl shadow-lg shadow-blue-500/20">
                        {user.name.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <div className="font-bold text-gray-800 text-lg">{user.name}</div>
                        <div className="text-sm text-gray-400 flex items-center gap-1.5">
                          <Mail size={12} /> {user.email}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-8 py-6">
                    <div className="flex flex-col gap-1.5">
                      <span className="badge bg-indigo-50 text-indigo-600 border border-indigo-100/50 px-3 py-1 font-bold text-[10px] uppercase tracking-wider w-fit">
                        {USER_ROLES.find(r => r.value === user.role)?.label}
                      </span>
                      <div className="text-sm text-gray-500 font-medium flex items-center gap-1.5">
                        <Briefcase size={12} /> {user.department || 'General'}
                      </div>
                    </div>
                  </td>
                  <td className="px-8 py-6">
                    <div className="space-y-1">
                      <div className="text-sm text-gray-600 font-bold flex items-center gap-1.5">
                        <Phone size={12} className="text-gray-400" /> {user.phone || 'No phone'}
                      </div>
                      <div className="text-xs text-gray-400 flex items-center gap-1.5">
                        <MapPin size={12} /> {user.address || 'No address'}
                      </div>
                    </div>
                  </td>
                  <td className="px-8 py-6">
                    <button
                      onClick={() => openFaceRegistration(user)}
                      className={`inline-flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-semibold transition-all ${
                        registeredFaceIds.has(user.id)
                          ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                          : 'bg-blue-50 text-blue-700 hover:bg-blue-100'
                      }`}
                      title={registeredFaceIds.has(user.id) ? 'Update face registration' : 'Register face'}
                    >
                      {registeredFaceIds.has(user.id) ? <ScanFace size={16} /> : <Camera size={16} />}
                      <span>{registeredFaceIds.has(user.id) ? 'Update Face' : 'Register Face'}</span>
                    </button>
                  </td>
                  <td className="px-8 py-6">
                    <div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={() => editUser(user)}
                        className="p-2.5 text-gray-400 hover:text-blue-600 hover:bg-blue-100/50 rounded-xl transition-all"
                        title="Edit Profile"
                      >
                        <Edit size={20} />
                      </button>
                      <button
                        onClick={() => deleteUser(user.id)}
                        className="p-2.5 text-gray-400 hover:text-red-600 hover:bg-red-100/50 rounded-xl transition-all"
                        title="Delete User"
                      >
                        <Trash2 size={20} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {users.length === 0 && (
          <div className="text-center py-24 bg-gray-50/30">
            <div className="w-20 h-20 bg-white rounded-3xl shadow-sm flex items-center justify-center mx-auto mb-6">
              <UserPlus className="text-gray-200" size={40} />
            </div>
            <h4 className="text-gray-800 font-bold text-xl mb-2">No staff accounts found</h4>
            <p className="text-gray-400 font-medium max-w-xs mx-auto">
              Start by adding your first teacher, librarian, or accountant to the system.
            </p>
            <button
              onClick={() => setShowForm(true)}
              className="mt-8 btn btn-primary px-10 py-3 rounded-2xl shadow-lg shadow-blue-500/20 font-bold"
            >
              Add Staff Member
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default UserManagement;

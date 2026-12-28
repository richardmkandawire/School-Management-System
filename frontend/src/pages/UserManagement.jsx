import React, { useEffect, useState } from 'react';
import { Plus, Edit, Trash2, UserPlus, X, Mail, Phone, MapPin, Calendar, Briefcase, Camera, ScanFace, UserRound, ShieldCheck, LockKeyhole, Building2, Search } from 'lucide-react';
import { getCollection, getCollections, saveCollection, DB_KEYS, USER_ROLES } from '../utils/api';
import FaceRegistration from '../components/FaceRegistration';
const ROLE_OPTIONS = USER_ROLES.filter(r => r.value !== 'student');

const UserManagement = () => {
  const [users, setUsers] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [registeredFaceIds, setRegisteredFaceIds] = useState(new Set());
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [faceRegistrationTarget, setFaceRegistrationTarget] = useState(null);
  const [staffSearch, setStaffSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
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

  const refreshUsers = async () => {
    const data = await getCollections([
      DB_KEYS.USERS,
      DB_KEYS.DEPARTMENTS,
      DB_KEYS.FACE_DATA,
    ]);
    const allUsers = data[DB_KEYS.USERS];
    setUsers(allUsers.filter(u => u.role !== 'admin'));
    setDepartments(data[DB_KEYS.DEPARTMENTS]);
    setRegisteredFaceIds(new Set(data[DB_KEYS.FACE_DATA].map((item) => item.userId)));
  };

  useEffect(() => {
    refreshUsers().catch((error) => console.error('Unable to load users:', error));
  }, []);

  const handleSubmit = async () => {
    if (!form.name || !form.email || (!editingId && !form.password) || !form.role) {
      alert('Please fill in all required fields');
      return;
    }
    
    const allUsers = await getCollection(DB_KEYS.USERS);
    let updatedUsers;

    if (editingId) {
      updatedUsers = allUsers.map(u => {
        if (u.id !== editingId) return u;
        const { password, ...userForm } = form;
        return { ...u, ...userForm, ...(password ? { password } : {}) };
      });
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
      updatedUsers = [...allUsers, newUser];
    }
    const savedUsers = await saveCollection(DB_KEYS.USERS, updatedUsers);
    setUsers(savedUsers.filter(u => u.role !== 'admin'));

    resetFormState();
  };

  const handleStaffFormSubmit = (event) => {
    event.preventDefault();
    handleSubmit();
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
      password: '',
      role: user.role,
      department: user.department || '',
      phone: user.phone || '',
      address: user.address || '',
      joiningDate: user.joiningDate || new Date().toISOString().split('T')[0]
    });
    setEditingId(user.id);
    setShowForm(true);
  };

  const deleteUser = async (id) => {
    if (!confirm('Permanently delete this user account?')) return;
    const allUsers = await getCollection(DB_KEYS.USERS);
    const updatedUsers = allUsers.filter(u => u.id !== id);
    const savedUsers = await saveCollection(DB_KEYS.USERS, updatedUsers);
    setUsers(savedUsers.filter(u => u.role !== 'admin'));
  };

  const openFaceRegistration = (user) => {
    setFaceRegistrationTarget(user);
  };

  const closeFaceRegistration = () => {
    setFaceRegistrationTarget(null);
  };

  const filteredUsers = users.filter((staff) => {
    const search = staffSearch.trim().toLowerCase();
    const matchesSearch = !search ||
      [staff.name, staff.email, staff.department, staff.phone]
        .some((value) => value?.toLowerCase().includes(search));
    return matchesSearch && (roleFilter === 'all' || staff.role === roleFilter);
  });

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
                  refreshUsers().catch((error) => console.error('Unable to refresh users:', error));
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
        <section className="card staff-registration-card animate-scale-in">
          <div className="staff-registration-heading">
            <div className="staff-registration-mark"><UserPlus size={21} /></div>
            <div>
              <span className="staff-registration-eyebrow">{editingId ? 'STAFF PROFILE' : 'STAFF ONBOARDING'}</span>
              <h3>{editingId ? 'Update staff profile' : 'Register a new staff member'}</h3>
              <p>{editingId ? 'Update account details and work information.' : 'Create a staff account and assign their role.'}</p>
            </div>
            <button
              type="button"
              onClick={resetFormState}
              className="staff-registration-close"
              aria-label="Close staff form"
            >
              <X size={20} />
            </button>
          </div>

          <form
            className="staff-registration-form"
            onSubmit={handleStaffFormSubmit}
          >
            <section className="staff-form-section">
              <div className="staff-form-section-heading">
                <span><ShieldCheck size={17} /></span>
                <div>
                  <h4>Identity & access</h4>
                  <p>Set the staff member’s login and system permissions.</p>
                </div>
                <small><span aria-hidden="true">*</span> Required</small>
              </div>

              <div className="staff-form-grid">
                <div className="staff-form-field">
                  <label htmlFor="staff-name">Full name <span aria-hidden="true">*</span></label>
                  <div className="staff-input-control">
                    <UserRound size={17} aria-hidden="true" />
                    <input
                      id="staff-name"
                      type="text"
                      autoComplete="name"
                      placeholder="e.g. Alex Morgan"
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      required
                    />
                  </div>
                </div>
                <div className="staff-form-field">
                  <label htmlFor="staff-email">Work email <span aria-hidden="true">*</span></label>
                  <div className="staff-input-control">
                    <Mail size={17} aria-hidden="true" />
                    <input
                      id="staff-email"
                      type="email"
                      autoComplete="email"
                      placeholder="name@school.edu"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      disabled={editingId !== null}
                      required
                    />
                  </div>
                </div>
                <div className="staff-form-field">
                  <label htmlFor="staff-role">System role <span aria-hidden="true">*</span></label>
                  <div className="staff-input-control">
                    <ShieldCheck size={17} aria-hidden="true" />
                    <select
                      id="staff-role"
                      value={form.role}
                      onChange={(e) => setForm({ ...form, role: e.target.value })}
                      required
                    >
                      {ROLE_OPTIONS.map(role => (
                        <option key={role.value} value={role.value}>{role.label}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="staff-form-field">
                  <label htmlFor="staff-password">
                    {editingId ? 'New password (optional)' : 'Initial password'}
                    {!editingId && <span aria-hidden="true"> *</span>}
                  </label>
                  <div className="staff-input-control">
                    <LockKeyhole size={17} aria-hidden="true" />
                    <input
                      id="staff-password"
                      type="password"
                      autoComplete="new-password"
                      placeholder={editingId ? 'Enter a new password' : 'Set an initial password'}
                      value={form.password}
                      onChange={(e) => setForm({ ...form, password: e.target.value })}
                      required={!editingId}
                    />
                  </div>
                  {editingId && <small className="staff-field-hint">Leave blank to keep the current password.</small>}
                </div>
              </div>
            </section>

            <section className="staff-form-section">
              <div className="staff-form-section-heading">
                <span><Building2 size={17} /></span>
                <div>
                  <h4>Work information</h4>
                  <p>Connect this account to a department and start date.</p>
                </div>
              </div>

              <div className="staff-form-grid">
                <div className="staff-form-field">
                  <label htmlFor="staff-department">Department</label>
                  <div className="staff-input-control">
                    <Briefcase size={17} aria-hidden="true" />
                    <select
                      id="staff-department"
                      value={form.department}
                      onChange={(e) => setForm({ ...form, department: e.target.value })}
                    >
                      <option value="">General / No department</option>
                      {departments.map(dept => (
                        <option key={dept.id} value={dept.name}>{dept.name}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="staff-form-field">
                  <label htmlFor="staff-joining-date">Joining date</label>
                  <div className="staff-input-control">
                    <Calendar size={17} aria-hidden="true" />
                    <input
                      id="staff-joining-date"
                      type="date"
                      value={form.joiningDate}
                      onChange={(e) => setForm({ ...form, joiningDate: e.target.value })}
                    />
                  </div>
                </div>
              </div>
            </section>

            <section className="staff-form-section">
              <div className="staff-form-section-heading">
                <span><Phone size={17} /></span>
                <div>
                  <h4>Contact details</h4>
                  <p>Optional information for staff records.</p>
                </div>
              </div>

              <div className="staff-form-grid">
                <div className="staff-form-field">
                  <label htmlFor="staff-phone">Phone number</label>
                  <div className="staff-input-control">
                    <Phone size={17} aria-hidden="true" />
                    <input
                      id="staff-phone"
                      type="tel"
                      autoComplete="tel"
                      placeholder="e.g. +1 234 567 890"
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    />
                  </div>
                </div>
                <div className="staff-form-field staff-form-field-wide">
                  <label htmlFor="staff-address">Address</label>
                  <div className="staff-input-control">
                    <MapPin size={17} aria-hidden="true" />
                    <input
                      id="staff-address"
                      type="text"
                      autoComplete="street-address"
                      placeholder="Street, city, country"
                      value={form.address}
                      onChange={(e) => setForm({ ...form, address: e.target.value })}
                    />
                  </div>
                </div>
              </div>
            </section>

            <div className="staff-form-actions">
              <button type="button" onClick={resetFormState} className="btn btn-secondary staff-cancel-button">
                Cancel
              </button>
              <button type="submit" className="btn btn-primary staff-submit-button">
                <UserPlus size={17} />
                {editingId ? 'Save staff changes' : 'Create staff account'}
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="card staff-directory-card">
        <div className="staff-directory-header">
          <div className="staff-directory-title">
            <h3>Staff directory</h3>
            <p>Manage staff profiles, roles, and account access.</p>
          </div>
          <span className="staff-directory-total">
            <strong>{filteredUsers.length}</strong>
            <span>{filteredUsers.length === 1 ? 'staff member' : 'staff members'}</span>
          </span>
          <div className="staff-directory-filters">
            <div className="staff-directory-search">
              <Search size={17} aria-hidden="true" />
              <input
                type="search"
                value={staffSearch}
                onChange={(event) => setStaffSearch(event.target.value)}
                placeholder="Search name, email, department"
                aria-label="Search staff directory"
              />
              {staffSearch && (
                <button type="button" onClick={() => setStaffSearch('')} aria-label="Clear staff search">
                  <X size={15} />
                </button>
              )}
            </div>
            <div className="staff-directory-role-filter">
              <select
                value={roleFilter}
                onChange={(event) => setRoleFilter(event.target.value)}
                aria-label="Filter by staff role"
              >
                <option value="all">All roles</option>
                {USER_ROLES.map((role) => (
                  <option key={role.value} value={role.value}>{role.label}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="table staff-directory-table w-full border-collapse">
            <thead>
              <tr>
                <th>Staff member</th>
                <th>Role & department</th>
                <th>Contact</th>
                <th>Face access</th>
                <th className="staff-directory-actions-heading">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.map((user) => {
                const hasFace = registeredFaceIds.has(user.id);
                const name = user.name || 'Unnamed staff member';
                const roleLabel = USER_ROLES.find((role) => role.value === user.role)?.label || user.role || 'Staff';
                const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0].toUpperCase()).join('');
                return (
                  <tr key={user.id}>
                    <td className="staff-directory-person-cell">
                      <div className="staff-directory-person">
                        <div className="staff-directory-avatar" aria-hidden="true">
                          {initials || '?'}
                        </div>
                        <div className="staff-directory-person-copy">
                          <strong>{name}</strong>
                          <span><Mail size={13} aria-hidden="true" />{user.email || 'No email listed'}</span>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div className="staff-directory-role">
                        <span className={`staff-role-pill staff-role-${user.role || 'staff'}`}>{roleLabel}</span>
                        <span className="staff-directory-department">
                          <Briefcase size={13} aria-hidden="true" /> {user.department || 'General'}
                        </span>
                      </div>
                    </td>
                    <td>
                      <div className="staff-directory-contact">
                        {user.phone ? (
                          <span><Phone size={13} aria-hidden="true" />{user.phone}</span>
                        ) : (
                          <span className="staff-directory-muted">No phone listed</span>
                        )}
                        {user.address && (
                          <span className="staff-directory-address"><MapPin size={13} aria-hidden="true" />{user.address}</span>
                        )}
                      </div>
                    </td>
                    <td>
                      <div className="staff-directory-face">
                        <span className={`staff-face-status ${hasFace ? 'is-registered' : 'is-pending'}`}>
                          <span aria-hidden="true" />
                          {hasFace ? 'Enrolled' : 'Not enrolled'}
                        </span>
                        <button
                          type="button"
                          className="staff-face-action"
                          onClick={() => openFaceRegistration(user)}
                          title={hasFace ? 'Update face registration' : 'Register face'}
                        >
                          {hasFace ? <ScanFace size={15} /> : <Camera size={15} />}
                          {hasFace ? 'Manage' : 'Register'}
                        </button>
                      </div>
                    </td>
                    <td className="staff-directory-actions-cell">
                      <div className="staff-directory-actions">
                        <button
                          type="button"
                          onClick={() => editUser(user)}
                          className="staff-row-action staff-row-action-edit"
                          title={`Edit ${name}`}
                          aria-label={`Edit ${name}`}
                        >
                          <Edit size={17} />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteUser(user.id)}
                          className="staff-row-action staff-row-action-delete"
                          title={`Delete ${name}`}
                          aria-label={`Delete ${name}`}
                        >
                          <Trash2 size={17} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {filteredUsers.length === 0 && (
          <div className="staff-directory-empty">
            <div className="staff-directory-empty-icon">
              {users.length === 0 ? <UserPlus size={25} /> : <Search size={23} />}
            </div>
            <h4>{users.length === 0 ? 'No staff accounts yet' : 'No matching staff found'}</h4>
            <p>
              {users.length === 0
                ? 'Add your first staff account to start building the directory.'
                : 'Try a different name, email, department, or role filter.'}
            </p>
            {users.length === 0 ? (
              <button
                type="button"
                onClick={() => {
                  resetFormState();
                  setShowForm(true);
                }}
                className="btn btn-primary"
              >
                <UserPlus size={17} /> Add staff member
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setStaffSearch('');
                  setRoleFilter('all');
                }}
                className="staff-clear-filters"
              >
                Clear filters
              </button>
            )}
          </div>
        )}
      </section>
    </div>
  );
};

export default UserManagement;

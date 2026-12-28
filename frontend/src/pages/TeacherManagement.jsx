import React, { useEffect, useState } from 'react';
import { Plus, Trash2, Edit, X, Save, UserRound, Mail, Phone, Building2, GraduationCap, BookOpen, Search } from 'lucide-react';
import { getCollection, getCollections, saveCollection, DB_KEYS } from '../utils/api';
import { useAuth } from '../context/AuthContext';

const TeacherManagement = () => {
  const { user } = useAuth();
  const [teachers, setTeachers] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('all');
  const [form, setForm] = useState({
    teacherId: '', name: '', email: '', phone: '', departmentId: '', qualification: '', specialization: ''
  });
  const canManage = (user?.role || '').toLowerCase() === 'admin';
  const filteredTeachers = React.useMemo(() => {
    const query = search.trim().toLowerCase();
    return teachers.filter((teacher) => {
      const departmentName = departments.find((department) => department.id === teacher.departmentId)?.name || '';
      const searchableText = [
        teacher.teacherId,
        teacher.name,
        teacher.email,
        teacher.phone,
        teacher.qualification,
        teacher.specialization,
        teacher.departmentId,
        departmentName,
      ].filter(Boolean).join(' ').toLowerCase();
      return (!query || searchableText.includes(query)) &&
        (departmentFilter === 'all' || teacher.departmentId === departmentFilter);
    });
  }, [teachers, departments, search, departmentFilter]);

  useEffect(() => {
    getCollections([DB_KEYS.TEACHERS, DB_KEYS.DEPARTMENTS])
      .then((data) => {
        setTeachers(data[DB_KEYS.TEACHERS]);
        setDepartments(data[DB_KEYS.DEPARTMENTS]);
      })
      .catch((error) => console.error('Unable to load teacher data:', error));
  }, []);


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

  const handleSubmit = async () => {
    if (!canManage) return;
    const all = await getCollection(DB_KEYS.TEACHERS);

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

    let updatedTeachers;
    if (editingId) {
      updatedTeachers = all.map(t => t.id === editingId ? { ...t, ...form, updatedAt: new Date().toISOString() } : t);
    } else {
      const newTeacher = { id: Date.now().toString(), ...form, status: 'active', createdAt: new Date().toISOString() };
      updatedTeachers = [...all, newTeacher];
    }
    await saveCollection(DB_KEYS.TEACHERS, updatedTeachers);
    resetForm();
    setTeachers(updatedTeachers);
  };

  const deleteTeacher = async (id) => {
    if (!canManage) return;
    if (!confirm('Delete?')) return;
    const updatedTeachers = (await getCollection(DB_KEYS.TEACHERS)).filter(t => t.id !== id);
    await saveCollection(DB_KEYS.TEACHERS, updatedTeachers);
    setTeachers(updatedTeachers);
  };

  return (
    <div className="page teacher-management-page">
      <div className="page-header">
        <div>
          <h2 className="page-title gradient-text-blue">Teachers</h2>
          <p className="page-subtitle">Manage teaching staff, departments, and academic expertise.</p>
        </div>
        {canManage && (
          <button type="button" onClick={startCreate} className="btn btn-primary teacher-add-button">
            <Plus size={19} /><span>Add teacher</span>
          </button>
        )}
      </div>

      {showForm && (
        <section className="card staff-registration-card teacher-registration-card animate-scale-in">
          <div className="staff-registration-heading">
            <div className="staff-registration-mark"><GraduationCap size={21} /></div>
            <div>
              <span className="staff-registration-eyebrow">{editingId ? 'TEACHER PROFILE' : 'TEACHER ONBOARDING'}</span>
              <h3>{editingId ? 'Update teacher profile' : 'Add a teacher'}</h3>
              <p>{editingId ? 'Update contact and teaching information.' : 'Add a teacher to the academic directory.'}</p>
            </div>
            <button type="button" onClick={resetForm} className="staff-registration-close" aria-label="Close teacher form">
              <X size={20} />
            </button>
          </div>

          <div className="staff-form-section">
            <div className="staff-form-section-heading">
              <span><UserRound size={17} /></span>
              <div>
                <h4>Identity & contact</h4>
                <p>Provide the teacher’s staff identifier and contact information.</p>
              </div>
              <small><span aria-hidden="true">*</span> Required</small>
            </div>
            <div className="staff-form-grid">
              <div className="staff-form-field">
                <label htmlFor="teacher-id">Teacher ID <span aria-hidden="true">*</span></label>
                <div className="staff-input-control">
                  <UserRound size={17} aria-hidden="true" />
                  <input
                    id="teacher-id"
                    value={form.teacherId}
                    onChange={(e) => setForm({ ...form, teacherId: e.target.value })}
                    placeholder="e.g. TCH-001"
                    required
                  />
                </div>
              </div>
              <div className="staff-form-field">
                <label htmlFor="teacher-name">Full name <span aria-hidden="true">*</span></label>
                <div className="staff-input-control">
                  <UserRound size={17} aria-hidden="true" />
                  <input
                    id="teacher-name"
                    autoComplete="name"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="e.g. Alex Morgan"
                    required
                  />
                </div>
              </div>
              <div className="staff-form-field">
                <label htmlFor="teacher-email">Work email <span aria-hidden="true">*</span></label>
                <div className="staff-input-control">
                  <Mail size={17} aria-hidden="true" />
                  <input
                    id="teacher-email"
                    type="email"
                    autoComplete="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="name@school.edu"
                    required
                  />
                </div>
              </div>
              <div className="staff-form-field">
                <label htmlFor="teacher-phone">Phone number</label>
                <div className="staff-input-control">
                  <Phone size={17} aria-hidden="true" />
                  <input
                    id="teacher-phone"
                    type="tel"
                    autoComplete="tel"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="Optional"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="staff-form-section">
            <div className="staff-form-section-heading">
              <span><Building2 size={17} /></span>
              <div>
                <h4>Teaching profile</h4>
                <p>Describe the teacher’s department and academic expertise.</p>
              </div>
            </div>
            <div className="staff-form-grid">
              <div className="staff-form-field">
                <label htmlFor="teacher-department">Department</label>
                <div className="staff-input-control">
                  <Building2 size={17} aria-hidden="true" />
                  <select
                    id="teacher-department"
                    value={form.departmentId}
                    onChange={(e) => setForm({ ...form, departmentId: e.target.value })}
                  >
                    <option value="">Select department</option>
                    {departments.map((department) => (
                      <option key={department.id} value={department.id}>{department.name}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="staff-form-field">
                <label htmlFor="teacher-qualification">Qualification</label>
                <div className="staff-input-control">
                  <GraduationCap size={17} aria-hidden="true" />
                  <input
                    id="teacher-qualification"
                    value={form.qualification}
                    onChange={(e) => setForm({ ...form, qualification: e.target.value })}
                    placeholder="e.g. M.Ed., BSc"
                  />
                </div>
              </div>
              <div className="staff-form-field staff-form-field-wide">
                <label htmlFor="teacher-specialization">Specialization</label>
                <div className="staff-input-control">
                  <BookOpen size={17} aria-hidden="true" />
                  <input
                    id="teacher-specialization"
                    value={form.specialization}
                    onChange={(e) => setForm({ ...form, specialization: e.target.value })}
                    placeholder="e.g. Mathematics, Biology"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="staff-form-actions">
            <button type="button" onClick={resetForm} className="btn btn-secondary staff-cancel-button">Cancel</button>
            <button type="button" onClick={handleSubmit} className="btn btn-primary staff-submit-button">
              {editingId ? <Save size={17} /> : <Plus size={17} />}{editingId ? 'Save teacher changes' : 'Add teacher'}
            </button>
          </div>
        </section>
      )}

      <section className="card staff-directory-card teacher-directory-card">
        <div className="staff-directory-header">
          <div className="staff-directory-title">
            <h3>Teacher directory</h3>
            <p>View staff profiles and teaching specialties.</p>
          </div>
          <span className="staff-directory-total">
            <strong>{filteredTeachers.length}</strong>
            <span>{filteredTeachers.length === 1 ? 'teacher' : 'teachers'}</span>
          </span>
          <div className="staff-directory-filters">
            <div className="staff-directory-search">
              <Search size={17} aria-hidden="true" />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search teachers"
                aria-label="Search teacher directory"
              />
              {search && (
                <button type="button" onClick={() => setSearch('')} aria-label="Clear teacher search">
                  <X size={15} />
                </button>
              )}
            </div>
            <div className="staff-directory-role-filter teacher-department-filter">
              <select
                value={departmentFilter}
                onChange={(event) => setDepartmentFilter(event.target.value)}
                aria-label="Filter teachers by department"
              >
                <option value="all">All departments</option>
                {departments.map((department) => (
                  <option key={department.id} value={department.id}>{department.name}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="table staff-directory-table teacher-directory-table">
            <thead>
              <tr>
                <th>Teacher</th>
                <th>Teacher ID</th>
                <th>Department</th>
                <th>Teaching profile</th>
                <th>Contact</th>
                <th className="teacher-actions-heading">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredTeachers.map((teacher) => {
                const name = teacher.name || 'Unnamed teacher';
                const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0].toUpperCase()).join('');
                const departmentName = departments.find((department) => department.id === teacher.departmentId)?.name ||
                  teacher.departmentId || 'Unassigned';
                return (
                  <tr key={teacher.id}>
                    <td>
                      <div className="staff-directory-person">
                        <div className="staff-directory-avatar teacher-directory-avatar" aria-hidden="true">{initials || '?'}</div>
                        <div className="staff-directory-person-copy">
                          <strong>{name}</strong>
                          <span>{teacher.email || 'No email listed'}</span>
                        </div>
                      </div>
                    </td>
                    <td><span className="staff-directory-id">{teacher.teacherId || '—'}</span></td>
                    <td><span className="staff-directory-department teacher-directory-department"><Building2 size={13} />{departmentName}</span></td>
                    <td>
                      <div className="teacher-directory-profile">
                        <strong>{teacher.qualification || 'Qualification not listed'}</strong>
                        <span>{teacher.specialization || 'No specialization listed'}</span>
                      </div>
                    </td>
                    <td>
                      <div className="staff-directory-contact">
                        {teacher.phone
                          ? <span><Phone size={13} aria-hidden="true" />{teacher.phone}</span>
                          : <span className="staff-directory-muted">No phone listed</span>}
                      </div>
                    </td>
                    <td className="teacher-directory-actions-cell">
                      {canManage ? (
                        <div className="staff-directory-actions">
                          <button
                            type="button"
                            onClick={() => startEdit(teacher)}
                            className="staff-row-action staff-row-action-edit"
                            title={`Edit ${name}`}
                            aria-label={`Edit ${name}`}
                          >
                            <Edit size={17} />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteTeacher(teacher.id)}
                            className="staff-row-action staff-row-action-delete"
                            title={`Delete ${name}`}
                            aria-label={`Delete ${name}`}
                          >
                            <Trash2 size={17} />
                          </button>
                        </div>
                      ) : (
                        <span className="teacher-view-only">View only</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {filteredTeachers.length === 0 && (
            <div className="staff-directory-empty">
              <div className="staff-directory-empty-icon">{search || departmentFilter !== 'all' ? <Search size={23} /> : <GraduationCap size={25} />}</div>
              <h4>{teachers.length ? 'No matching teachers' : 'No teachers added yet'}</h4>
              <p>{teachers.length
                ? 'Try another search or department filter.'
                : 'Add a teacher to begin building your teaching directory.'}</p>
              {teachers.length === 0 && canManage ? (
                <button type="button" onClick={startCreate} className="btn btn-primary">
                  <Plus size={17} /> Add teacher
                </button>
              ) : (search || departmentFilter !== 'all') && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch('');
                    setDepartmentFilter('all');
                  }}
                  className="staff-clear-filters"
                >
                  Clear filters
                </button>
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

export default TeacherManagement;

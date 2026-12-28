import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Edit, Search, X, Building2, Users, GraduationCap, Save } from 'lucide-react';
import { getCollections, getCollection, saveCollection, DB_KEYS } from '../utils/api';
import { useAuth } from '../context/AuthContext';

const ClassManagement = () => {
  const { user } = useAuth();
  const isAdmin = (user?.role || '').toLowerCase() === 'admin';
  const [classes, setClasses] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [search, setSearch] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('all');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({ name: '', code: '', departmentId: '', capacity: '', teacherId: '' });

  useEffect(() => {
    getCollections([DB_KEYS.CLASSES, DB_KEYS.DEPARTMENTS])
      .then((data) => {
        setClasses(data[DB_KEYS.CLASSES]);
        setDepartments(data[DB_KEYS.DEPARTMENTS]);
      })
      .catch((error) => console.error('Unable to load classes:', error));
  }, []);

  const handleSubmit = async () => {
    if (!isAdmin) {
      alert('Only admin can manage classes.');
      return;
    }
    if (!form.name.trim() || !form.code.trim() || !form.departmentId) {
      alert('Please fill required fields: Name, Code, Department.');
      return;
    }
    const all = await getCollection(DB_KEYS.CLASSES);
    let updated;
    if (editingId != null) {
      updated = all.map(c => String(c.id) === String(editingId) ? { ...c, ...form } : c);
    } else {
      const record = { id: Date.now().toString(), ...form };
      updated = [...all, record];
    }
    await saveCollection(DB_KEYS.CLASSES, updated);
    setClasses(updated);
    resetForm();
  };

  const resetForm = () => {
    setForm({ name: '', code: '', departmentId: '', capacity: '', teacherId: '' });
    setShowForm(false);
    setEditingId(null);
  };

  const deleteClass = async (id) => {
    if (!isAdmin) {
      alert('Only admin can manage classes.');
      return;
    }
    if (!window.confirm('Delete this class?')) return;
    const updated = (await getCollection(DB_KEYS.CLASSES)).filter(c => String(c.id) !== String(id));
    await saveCollection(DB_KEYS.CLASSES, updated);
    setClasses(updated);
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
      departmentId: String(cls.departmentId ?? ''),
      capacity: cls.capacity ?? '',
      teacherId: cls.teacherId || ''
    });
    setShowForm(true);
  };

  const getDepartmentName = (id) => {
    const dept = departments.find(d => String(d.id) === String(id));
    return dept ? dept.name : 'N/A';
  };

  const query = search.trim().toLowerCase();
  const filteredClasses = classes.filter((cls) => {
    const searchableText = [cls.name, cls.code, getDepartmentName(cls.departmentId)]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    return (!query || searchableText.includes(query)) &&
      (departmentFilter === 'all' || String(cls.departmentId) === departmentFilter);
  });

  return (
    <div className="page classes-management-page animate-fade-in">
      <div className="page-header class-page-header">
        <div>
          <h2 className="page-title gradient-text-blue">Class Directory</h2>
          <p className="page-subtitle">
            Showing <strong>{filteredClasses.length} of {classes.length}</strong> class groups
          </p>
        </div>
        {isAdmin && (
          <button
            type="button"
            onClick={() => {
              resetForm();
              setShowForm(true);
            }}
            className="btn btn-primary class-create-button"
          >
            <Plus size={18} /><span>Add class</span>
          </button>
        )}
      </div>

      {showForm && (
        <div className="card class-form-card">
          <div className="class-form-heading">
            <div className="class-form-icon"><GraduationCap size={20} /></div>
            <div>
              <h3>{editingId != null ? 'Edit class details' : 'Create a class group'}</h3>
              <p>Set the class identity, department, and available seat capacity.</p>
            </div>
            <button type="button" onClick={resetForm} className="class-form-close" aria-label="Close class form">
              <X size={18} />
            </button>
          </div>

          <div className="class-form-grid">
            <div className="class-form-field">
              <label htmlFor="class-name">Class name *</label>
              <input
                id="class-name"
                type="text"
                placeholder="e.g. Year 1 - A"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="form-input"
              />
            </div>
            <div className="class-form-field">
              <label htmlFor="class-code">Class code *</label>
              <input
                id="class-code"
                type="text"
                placeholder="e.g. Y1-A"
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value })}
                className="form-input"
              />
            </div>
            <div className="class-form-field">
              <label htmlFor="class-department">Department *</label>
              <select
                id="class-department"
                value={form.departmentId}
                onChange={(e) => setForm({ ...form, departmentId: e.target.value })}
                className="form-input"
              >
                <option value="">Select department</option>
                {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </div>
            <div className="class-form-field">
              <label htmlFor="class-capacity">Seat capacity</label>
              <input
                id="class-capacity"
                type="number"
                min="0"
                placeholder="e.g. 30"
                value={form.capacity}
                onChange={(e) => setForm({ ...form, capacity: e.target.value })}
                className="form-input"
              />
            </div>
          </div>

          <div className="class-form-actions">
            <button type="button" onClick={resetForm} className="btn btn-secondary">Cancel</button>
            <button type="button" onClick={handleSubmit} className="btn btn-primary class-form-submit">
              <Save size={16} />
              {editingId != null ? 'Save changes' : 'Create class'}
            </button>
          </div>
        </div>
      )}

      <div className="card academic-directory-toolbar">
        <div className="academic-directory-summary">
          <h3>Class directory</h3>
          <p>{filteredClasses.length} of {classes.length} classes</p>
        </div>
        <div className="academic-directory-filters">
          <div className="academic-directory-search">
            <Search size={17} aria-hidden="true" />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search class, code, department"
              aria-label="Search classes"
            />
            {search && (
              <button type="button" onClick={() => setSearch('')} aria-label="Clear class search">
                <X size={15} />
              </button>
            )}
          </div>
          <select
            className="academic-directory-select"
            value={departmentFilter}
            onChange={(event) => setDepartmentFilter(event.target.value)}
            aria-label="Filter classes by department"
          >
            <option value="all">All departments</option>
            {departments.map((department) => (
              <option key={department.id} value={department.id}>{department.name}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="academic-class-grid">
        {filteredClasses.map((cls) => (
          <article key={cls.id} className="card academic-class-card">
            <div className="academic-class-card-heading">
              <div className="class-card-identity">
                <div className="class-card-icon"><Building2 size={19} /></div>
                <div>
                  <span className="academic-class-code">{cls.code || 'NO CODE'}</span>
                  <h3>{cls.name || 'Untitled class'}</h3>
                </div>
              </div>
              {isAdmin && (
                <div className="class-card-actions">
                  <button type="button" onClick={() => startEdit(cls)} className="class-action-edit" title="Edit class" aria-label={`Edit ${cls.name || 'class'}`}>
                    <Edit size={14} /><span>Edit</span>
                  </button>
                  <button type="button" onClick={() => deleteClass(cls.id)} className="class-action-delete" title="Delete class" aria-label={`Delete ${cls.name || 'class'}`}>
                    <Trash2 size={14} /><span>Delete</span>
                  </button>
                </div>
              )}
              {!isAdmin && <span className="class-view-only">Read-only</span>}
            </div>
            <div className="academic-class-details">
              <span><Building2 size={15} aria-hidden="true" />{getDepartmentName(cls.departmentId)}</span>
              <span><Users size={15} aria-hidden="true" />{cls.capacity ?? 'Not set'} seats</span>
            </div>
          </article>
        ))}
      </div>
      {filteredClasses.length === 0 && (
        <div className="academic-directory-empty class-empty">
          <div><Users size={23} /></div>
          <h4>{classes.length ? 'No matching classes' : 'No classes yet'}</h4>
          <p>{classes.length
            ? 'Try another search or department filter.'
            : 'Create a class to organize students and teaching schedules.'}</p>
          {classes.length > 0 && (search || departmentFilter !== 'all') ? (
            <button type="button" onClick={() => { setSearch(''); setDepartmentFilter('all'); }} className="academic-directory-clear">
              Clear filters
            </button>
          ) : isAdmin && (
            <button type="button" onClick={() => { resetForm(); setShowForm(true); }} className="btn btn-primary class-create-button">
              <Plus size={17} /> Create first class
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export default ClassManagement;

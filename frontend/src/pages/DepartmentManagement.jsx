import React, { useState, useEffect } from 'react';
import { Plus, Edit, Trash2, Building, X, Search, Save } from 'lucide-react';
import { getCollection, saveCollection, DB_KEYS } from '../utils/api';
import { useAuth } from '../context/AuthContext';

const DepartmentManagement = () => {
  const { user } = useAuth();
  const isAccountant = (user?.role || '').toLowerCase() === 'accountant';
  const [departments, setDepartments] = useState([]);
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({ id: '', name: '', code: '' });
  const filteredDepartments = React.useMemo(() => {
    const query = search.trim().toLowerCase();
    return departments.filter((department) =>
      [department.id, department.name, department.code].filter(Boolean).join(' ').toLowerCase().includes(query)
    );
  }, [departments, search]);

  useEffect(() => {
    loadDepartments().catch((error) => console.error('Unable to load departments:', error));
  }, []);

  const loadDepartments = async () => {
    setDepartments(await getCollection(DB_KEYS.DEPARTMENTS));
  };

  const handleSubmit = async () => {
    if (isAccountant) {
      alert('Accountant has read-only access to departments.');
      return;
    }
    if (!form.id.trim() || !form.name.trim() || !form.code.trim()) {
      alert('Please fill in all fields (ID, Name, and Code)');
      return;
    }

    const all = await getCollection(DB_KEYS.DEPARTMENTS);
    let updated;
    const department = {
      id: form.id.trim(),
      name: form.name.trim(),
      code: form.code.trim()
    };

    if (editingId != null) {
      updated = all.map(d =>
        String(d.id) === String(editingId) ? { ...d, name: department.name, code: department.code } : d
      );
    } else {
      if (all.find(d => String(d.id) === department.id)) {
        alert('Department ID already exists');
        return;
      }
      updated = [...all, department];
    }
    await saveCollection(DB_KEYS.DEPARTMENTS, updated);
    setDepartments(updated);

    resetForm();
  };

  const resetForm = () => {
    setForm({ id: '', name: '', code: '' });
    setEditingId(null);
    setShowForm(false);
  };

  const editDepartment = (dept) => {
    if (isAccountant) {
      alert('Accountant has read-only access to departments.');
      return;
    }
    setForm({ id: String(dept.id ?? ''), name: dept.name || '', code: dept.code || '' });
    setEditingId(dept.id);
    setShowForm(true);
  };

  const deleteDepartment = async (id) => {
    if (isAccountant) {
      alert('Accountant has read-only access to departments.');
      return;
    }
    if (!window.confirm('Delete this department?')) return;
    const updated = (await getCollection(DB_KEYS.DEPARTMENTS)).filter(d => String(d.id) !== String(id));
    await saveCollection(DB_KEYS.DEPARTMENTS, updated);
    setDepartments(updated);
  };

  return (
    <div className="page department-management-page animate-fade-in">
      <div className="page-header department-page-header">
        <div>
          <h2 className="page-title gradient-text-blue">Department Directory</h2>
          <p className="page-subtitle">
            Showing <strong>{filteredDepartments.length} of {departments.length}</strong> academic departments
          </p>
        </div>
        {!isAccountant && (
          <button
            type="button"
            onClick={() => {
              resetForm();
              setShowForm(true);
            }}
            className="btn btn-primary department-create-button"
          >
            <Plus size={18} />
            <span>Add department</span>
          </button>
        )}
      </div>

      {isAccountant && (
        <div className="department-readonly-notice">
          <span aria-hidden="true"></span>
          <p>Read-only access: department creation and editing are disabled for accountant accounts.</p>
        </div>
      )}

      {showForm && !isAccountant && (
        <div className="card department-form-card">
          <div className="department-form-heading">
            <div className="department-form-icon"><Building size={20} /></div>
            <div>
              <h3>{editingId != null ? 'Edit department details' : 'Create an academic department'}</h3>
              <p>Set the department identifier, display name, and short code.</p>
            </div>
            <button type="button" onClick={resetForm} className="department-form-close" aria-label="Close department form">
              <X size={18} />
            </button>
          </div>

          <div className="department-form-grid">
            <div className="department-form-field">
              <label htmlFor="department-id">Department ID *</label>
              <input
                id="department-id"
                type="text"
                placeholder="e.g. CS"
                value={form.id}
                onChange={(e) => setForm({ ...form, id: e.target.value })}
                disabled={editingId !== null}
                className="form-input"
              />
              {editingId !== null && <span className="department-field-hint">The department ID cannot be changed after creation.</span>}
            </div>
            <div className="department-form-field">
              <label htmlFor="department-name">Department name *</label>
              <input
                id="department-name"
                type="text"
                placeholder="e.g. Computer Science"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="form-input"
              />
            </div>
            <div className="department-form-field">
              <label htmlFor="department-code">Short code *</label>
              <input
                id="department-code"
                type="text"
                placeholder="e.g. COMP"
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value })}
                className="form-input"
              />
            </div>
          </div>

          <div className="department-form-actions">
            <button type="button" onClick={resetForm} className="btn btn-secondary">Cancel</button>
            <button type="button" onClick={handleSubmit} className="btn btn-primary department-form-submit">
              <Save size={16} />
              {editingId != null ? 'Save changes' : 'Create department'}
            </button>
          </div>
        </div>
      )}

      <section className="card department-directory-card">
        <div className="academic-directory-toolbar department-directory-toolbar">
          <div className="academic-directory-summary">
            <h3>Department directory</h3>
            <p>{filteredDepartments.length} departments shown</p>
          </div>
          <div className="academic-directory-search">
            <Search size={17} aria-hidden="true" />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search ID, name, or code"
              aria-label="Search departments"
            />
            {search && (
              <button type="button" onClick={() => setSearch('')} aria-label="Clear department search">
                <X size={15} />
              </button>
            )}
          </div>
        </div>
        <div className="department-card-grid">
          {filteredDepartments.map((department) => (
            <article key={department.id} className="card department-card">
              <div className="department-card-heading">
                <div className="department-card-icon"><Building size={20} /></div>
                {!isAccountant ? (
                  <div className="department-card-actions">
                    <button
                      type="button"
                      onClick={() => editDepartment(department)}
                      className="department-action-edit"
                      title="Edit department"
                      aria-label={`Edit ${department.name || 'department'}`}
                    >
                      <Edit size={14} /><span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteDepartment(department.id)}
                      className="department-action-delete"
                      title="Delete department"
                      aria-label={`Delete ${department.name || 'department'}`}
                    >
                      <Trash2 size={14} /><span>Delete</span>
                    </button>
                  </div>
                ) : <span className="department-view-only">Read-only</span>}
              </div>
              <div className="department-card-identity">
                <span className="department-id-badge">ID · {department.id}</span>
                <h3>{department.name || 'Untitled department'}</h3>
              </div>
              <div className="department-card-footer">
                <span>Department code</span>
                <strong>{department.code || 'Not set'}</strong>
              </div>
            </article>
          ))}
        </div>

        {filteredDepartments.length === 0 && (
          <div className="academic-directory-empty department-empty">
            <div><Building size={23} /></div>
            <h4>{departments.length ? 'No matching departments' : 'No departments yet'}</h4>
            <p>{departments.length
              ? 'Try another department name, ID, or code.'
              : isAccountant
                ? 'Contact an administrator to add the first department.'
                : 'Start building the academic structure by adding a department.'}</p>
            {!isAccountant && departments.length === 0 && (
              <button
                type="button"
                onClick={() => {
                  resetForm();
                  setShowForm(true);
                }}
                className="btn btn-primary department-create-button"
              >
                <Plus size={17} /> Create first department
              </button>
            )}
            {departments.length > 0 && search && (
              <button type="button" onClick={() => setSearch('')} className="academic-directory-clear">
                Clear search
              </button>
            )}
          </div>
        )}
      </section>
    </div>
  );
};

export default DepartmentManagement;

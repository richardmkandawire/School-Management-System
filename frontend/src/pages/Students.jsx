import React, { useEffect, useState } from 'react';
import { Search, Edit, Trash2, Save, X, Camera, ScanFace, UserRound, Mail, Phone, MapPin, Building2, ShieldCheck } from 'lucide-react';
import { getCollection, getCollections, saveCollection, DB_KEYS } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import FaceRegistration from '../components/FaceRegistration';

const Students = () => {
  const { user } = useAuth();
  const isAdmin = (user?.role || '').toLowerCase() === 'admin';

  const [students, setStudents] = useState([]);
  const [registeredFaceIds, setRegisteredFaceIds] = useState(new Set());
  const [search, setSearch] = useState('');
  const filtered = React.useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return students;
    return students.filter((student) =>
      [student.studentId, student.name, student.email, student.phone, student.departmentId]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(query)
    );
  }, [students, search]);

  const [editingId, setEditingId] = useState(null);
  const [faceRegistrationTarget, setFaceRegistrationTarget] = useState(null);
  const [form, setForm] = useState({
    studentId: '',
    name: '',
    email: '',
    phone: '',
    gender: 'male',
    departmentId: ''
  });

  const loadStudents = async () => {
    const data = await getCollections([DB_KEYS.STUDENTS, DB_KEYS.FACE_DATA]);
    setStudents(data[DB_KEYS.STUDENTS]);
    setRegisteredFaceIds(new Set(data[DB_KEYS.FACE_DATA].map((item) => item.userId)));
  };

  useEffect(() => {
    loadStudents().catch((error) => console.error('Unable to load students:', error));
  }, []);


  const handleEdit = (student) => {
    if (!isAdmin) {
      alert('Only admin can update or delete students.');
      return;
    }
    setEditingId(student.id);
    setForm({
      studentId: student.studentId,
      name: student.name || '',
      email: student.email || '',
      phone: student.phone || '',
      gender: student.gender || 'male',
      departmentId: student.departmentId || ''
    });
  };

  const resetForm = () => {
    setEditingId(null);
    setForm({
      studentId: '',
      name: '',
      email: '',
      phone: '',
      gender: 'male',
      departmentId: ''
    });
  };

  const handleUpdate = async () => {
    if (!isAdmin) {
      alert('Only admin can update students.');
      return;
    }
    if (!form.studentId || !form.name || !form.email) {
      alert('Please fill required fields: Student ID, Name, Email.');
      return;
    }
    const all = await getCollection(DB_KEYS.STUDENTS);
    const updated = all.map(s => s.id === editingId ? { ...s, ...form } : s);
    await saveCollection(DB_KEYS.STUDENTS, updated);
    resetForm();
    setStudents(updated);
  };

  const handleDelete = async (id) => {
    if (!isAdmin) {
      alert('Only admin can delete students.');
      return;
    }
    if (!confirm('Delete this student?')) return;
    const all = await getCollection(DB_KEYS.STUDENTS);
    const filteredList = all.filter(s => s.id !== id);
    await saveCollection(DB_KEYS.STUDENTS, filteredList);
    setStudents(filteredList);
  };

  return (
    <div className="page student-records-page">
      {faceRegistrationTarget && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="min-h-full flex items-center justify-center">
            <div className="w-full max-w-2xl">
              <FaceRegistration
                userId={faceRegistrationTarget.id}
                userName={faceRegistrationTarget.name}
                onComplete={() => {
                  loadStudents().catch((error) => console.error('Unable to reload students:', error));
                  setFaceRegistrationTarget(null);
                }}
                onCancel={() => setFaceRegistrationTarget(null)}
              />
            </div>
          </div>
        </div>
      )}

      <div className="page-header">
        <div>
          <h2 className="page-title gradient-text-blue">Student records</h2>
          <p className="page-subtitle">Review student profiles, contact details, and account readiness.</p>
        </div>
      </div>

      <section className="card student-records-card">
        <div className="student-records-toolbar">
          <div className="student-records-title">
            <h3>Student directory</h3>
            <p>Find and manage enrolled student profiles.</p>
          </div>
          <div className="student-records-counts">
            <span className="student-records-total"><strong>{filtered.length}</strong> shown</span>
            <span className="student-records-face-count">
              <ScanFace size={14} aria-hidden="true" />
              {students.filter((student) => registeredFaceIds.has(student.id)).length} face profiles
            </span>
          </div>
          <div className="student-records-search">
            <Search size={17} aria-hidden="true" />
            <input
              type="search"
              placeholder="Search name, ID, email, phone"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Search student records"
            />
            {search && (
              <button type="button" onClick={() => setSearch('')} aria-label="Clear student search">
                <X size={15} />
              </button>
            )}
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="table student-records-table">
            <thead>
              <tr>
                <th>Student</th>
                <th>Student ID</th>
                <th>Contact</th>
                <th>Academic details</th>
                <th>Face access</th>
                <th className="student-records-actions-heading">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((student) => {
                const hasFace = registeredFaceIds.has(student.id);
                const name = student.name || 'Unnamed student';
                const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0].toUpperCase()).join('');
                return (
                  <tr key={student.id}>
                    <td>
                      <div className="student-records-person">
                        <div className="student-records-avatar" aria-hidden="true">{initials || '?'}</div>
                        <div className="student-records-person-copy">
                          <strong>{name}</strong>
                          <span><Mail size={13} aria-hidden="true" />{student.email || 'No email listed'}</span>
                        </div>
                      </div>
                    </td>
                    <td><span className="student-records-id">{student.studentId || '—'}</span></td>
                    <td>
                      <div className="student-records-contact">
                        {student.phone
                          ? <span><Phone size={13} aria-hidden="true" />{student.phone}</span>
                          : <span className="student-records-muted">No phone listed</span>}
                      </div>
                    </td>
                    <td>
                      <div className="student-records-academic">
                        <span className={`student-records-gender student-records-gender-${(student.gender || 'other').toLowerCase()}`}>
                          {student.gender || 'Not specified'}
                        </span>
                        <span className="student-records-department">
                          <Building2 size={13} aria-hidden="true" />{student.departmentId || 'Unassigned'}
                        </span>
                      </div>
                    </td>
                    <td>
                      <div className="student-records-face">
                        <span className={`student-face-status ${hasFace ? 'is-registered' : 'is-pending'}`}>
                          <span aria-hidden="true" />{hasFace ? 'Enrolled' : 'Not enrolled'}
                        </span>
                        {isAdmin && (
                          <button
                            type="button"
                            onClick={() => setFaceRegistrationTarget(student)}
                            className="student-records-face-action"
                            title={hasFace ? 'Update face registration' : 'Register face'}
                          >
                            {hasFace ? <ScanFace size={15} /> : <Camera size={15} />}
                            {hasFace ? 'Manage' : 'Register'}
                          </button>
                        )}
                      </div>
                    </td>
                    <td className="student-records-actions-cell">
                      {isAdmin ? (
                        <div className="student-records-actions">
                          <button
                            type="button"
                            onClick={() => handleEdit(student)}
                            className="student-records-action student-records-action-edit"
                            title={`Edit ${name}`}
                            aria-label={`Edit ${name}`}
                          >
                            <Edit size={17} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(student.id)}
                            className="student-records-action student-records-action-delete"
                            title={`Delete ${name}`}
                            aria-label={`Delete ${name}`}
                          >
                            <Trash2 size={17} />
                          </button>
                        </div>
                      ) : (
                        <span className="student-records-view-only"><ShieldCheck size={14} /> View only</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {filtered.length === 0 && (
            <div className="student-records-empty">
              <div><Search size={22} /></div>
              <h4>{students.length ? 'No matching student records' : 'No student records yet'}</h4>
              <p>{students.length
                ? 'Try another student name, ID, email, phone number, or department.'
                : 'Accepted applicants will appear in the student records directory.'}</p>
              {search && (
                <button type="button" onClick={() => setSearch('')} className="student-records-clear">
                  Clear search
                </button>
              )}
            </div>
          )}
        </div>
      </section>

      {editingId && (
        <section className="card student-records-edit-card">
          <div className="student-records-edit-heading">
            <div>
              <span>STUDENT PROFILE</span>
              <h3>Edit student details</h3>
              <p>Update contact and academic information for this record.</p>
            </div>
            <button type="button" onClick={resetForm} aria-label="Close student editor">
              <X size={19} />
            </button>
          </div>
          <div className="student-records-edit-grid">
            <label>
              Student ID
              <input value={form.studentId} disabled />
            </label>
            <label>
              Full name
              <input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </label>
            <label>
              Email address
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </label>
            <label>
              Phone number
              <input
                type="tel"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </label>
            <label>
              Gender
              <select
                value={form.gender}
                onChange={(e) => setForm({ ...form, gender: e.target.value })}
              >
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </label>
            <label>
              Department ID
              <input
                value={form.departmentId}
                onChange={(e) => setForm({ ...form, departmentId: e.target.value })}
              />
            </label>
          </div>
          <div className="student-records-edit-actions">
            <button type="button" onClick={resetForm} className="student-records-cancel">Cancel</button>
            <button type="button" onClick={handleUpdate} className="student-records-save">
              <Save size={17} /> Save changes
            </button>
          </div>
        </section>
      )}
    </div>
  );
};

export default Students;

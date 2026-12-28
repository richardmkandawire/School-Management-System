import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Edit, FileText, BookOpen, User, Star, Calendar, X, Search, Save } from 'lucide-react';
import { getCollection, getCollections, saveCollection, DB_KEYS } from '../utils/api';
import { useAuth } from '../context/AuthContext';

const ModuleManagement = () => {
  const { user } = useAuth();
  const [modules, setModules] = useState([]);
  const [courses, setCourses] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [students, setStudents] = useState([]);
  const [applications, setApplications] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [courseFilter, setCourseFilter] = useState('');
  const [form, setForm] = useState({
    moduleCode: '',
    moduleName: '',
    courseId: '',
    teacherId: '',
    credits: '',
    semester: '1',
    description: ''
  });

  useEffect(() => {
    loadData().catch((error) => console.error('Unable to load modules:', error));
  }, []);

  const loadData = () => {
    return getCollections([
      DB_KEYS.MODULES,
      DB_KEYS.COURSES,
      DB_KEYS.USERS,
      DB_KEYS.STUDENTS,
      DB_KEYS.APPLICATIONS,
    ]).then((data) => {
      setModules(data[DB_KEYS.MODULES]);
      setCourses(data[DB_KEYS.COURSES]);
      setTeachers(data[DB_KEYS.USERS].filter(u => u.role === 'teacher'));
      setStudents(data[DB_KEYS.STUDENTS]);
      setApplications(data[DB_KEYS.APPLICATIONS]);
    });
  };

  const handleSubmit = async () => {
    if (!form.moduleCode || !form.moduleName || !form.courseId) {
      alert('Please fill in required fields: Code, Name, and Course');
      return;
    }

    const allModules = await getCollection(DB_KEYS.MODULES);
    let updatedModules;

    if (editingId) {
      updatedModules = allModules.map(m =>
        String(m.id) === String(editingId) ? { ...m, ...form, updatedAt: new Date().toISOString() } : m
      );
    } else {
      if (allModules.find(m => m.moduleCode === form.moduleCode)) {
        alert('Module code already exists');
        return;
      }
      const newModule = {
        id: Date.now().toString(),
        ...form,
        createdBy: user.name,
        createdAt: new Date().toISOString()
      };
      updatedModules = [...allModules, newModule];
    }
    await saveCollection(DB_KEYS.MODULES, updatedModules);
    setModules(updatedModules);

    resetForm();
  };

  const resetForm = () => {
    setForm({
      moduleCode: '',
      moduleName: '',
      courseId: '',
      teacherId: '',
      credits: '',
      semester: '1',
      description: ''
    });
    setEditingId(null);
    setShowForm(false);
  };

  const editModule = (module) => {
    setForm({
      moduleCode: module.moduleCode || '',
      moduleName: module.moduleName || '',
      courseId: String(module.courseId ?? ''),
      teacherId: String(module.teacherId ?? ''),
      credits: module.credits ?? '',
      semester: String(module.semester ?? '1'),
      description: module.description || ''
    });
    setEditingId(module.id);
    setShowForm(true);
  };

  const deleteModule = async (id) => {
    if (!window.confirm('Are you sure you want to delete this academic module?')) return;
    const updatedModules = (await getCollection(DB_KEYS.MODULES)).filter(m => String(m.id) !== String(id));
    await saveCollection(DB_KEYS.MODULES, updatedModules);
    setModules(updatedModules);
  };

  const getCourseName = (id) => {
    const course = courses.find(c => String(c.id) === String(id));
    return course ? course.courseName : 'Uncategorized';
  };

  const getTeacherName = (id) => {
    const teacher = teachers.find(t => String(t.id) === String(id));
    return teacher ? teacher.name : 'Not Assigned';
  };

  const canManage = user.role === 'admin' || user.role === 'hod';
  const isStudent = (user?.role || '').toLowerCase() === 'student';

  const filteredModules = React.useMemo(() => {
    let list = modules;
    if (isStudent) {
      try {
        const email = (user?.email || '').toLowerCase();
        const student = students.find(s => (s.email || '').toLowerCase() === email);
        if (student) {
          const app = applications.find(a => a.applicationId === student.applicationId);
          if (app && app.courseId) {
            list = modules.filter(m => String(m.courseId) === String(app.courseId));
          } else if (student.courseName) {
            const course = courses.find(c => (c.courseName || '').toLowerCase() === (student.courseName || '').toLowerCase());
            if (course) {
              list = modules.filter(m => String(m.courseId) === String(course.id));
            }
          } else {
            list = [];
          }
        } else {
          list = [];
        }
      } catch {
        list = [];
      }
    }

    if (courseFilter) {
      list = list.filter(m => String(m.courseId) === String(courseFilter));
    }

    if (!searchTerm.trim()) return list;
    const t = searchTerm.trim().toLowerCase();
    return list.filter(m =>
      (m.moduleName || '').toLowerCase().includes(t) ||
      (m.moduleCode || '').toLowerCase().includes(t) ||
      (m.description || '').toLowerCase().includes(t) ||
      getTeacherName(m.teacherId).toLowerCase().includes(t)
    );
  }, [modules, searchTerm, courseFilter, isStudent, user?.email, courses, teachers, students, applications]);

  const modulesByCourse = React.useMemo(() => {
    return filteredModules.reduce((acc, module) => {
      const courseId = module.courseId || 'uncategorized';
      if (!acc[courseId]) acc[courseId] = [];
      acc[courseId].push(module);
      return acc;
    }, {});
  }, [filteredModules]);

  return (
    <div className="page module-management-page animate-fade-in space-y-8">
      <div className="page-header flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <h2 className="page-title gradient-text-blue text-4xl font-black tracking-tight">Academic Modules</h2>
          <p className="page-subtitle text-gray-500 font-medium mt-1">
            Showing <span className="text-blue-600 font-bold">{filteredModules.length} of {modules.length}</span> learning units
          </p>
        </div>
        <div className="module-page-actions">
          {canManage && (
            <button
              type="button"
              onClick={() => {
                resetForm();
                setShowForm(true);
              }}
              className="btn btn-primary module-create-button"
            >
              <Plus size={18} />
              <span>Add module</span>
            </button>
          )}
        </div>
      </div>

      <div className="card academic-directory-toolbar module-directory-toolbar">
        <div className="academic-directory-summary">
          <h3>Module library</h3>
          <p>{filteredModules.length} modules shown</p>
        </div>
        <div className="academic-directory-filters">
          <div className="academic-directory-search">
            <Search size={17} aria-hidden="true" />
            <input
              type="search"
              placeholder="Search module, code, lecturer"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              aria-label="Search modules"
            />
            {searchTerm && (
              <button type="button" onClick={() => setSearchTerm('')} aria-label="Clear module search">
                <X size={15} />
              </button>
            )}
          </div>
          <select
            className="academic-directory-select"
            value={courseFilter}
            onChange={(e) => setCourseFilter(e.target.value)}
            aria-label="Filter modules by program"
          >
            <option value="">All programs</option>
            {courses.map(c => (
              <option key={c.id} value={c.id}>{c.courseName}</option>
            ))}
          </select>
        </div>
      </div>

      {showForm && canManage && (
        <div className="card module-form-card">
          <div className="module-form-heading">
            <div className="module-form-icon"><BookOpen size={20} /></div>
            <div>
              <h3>{editingId ? 'Edit module details' : 'Create an academic module'}</h3>
              <p>Define the module identity, program, teaching assignment, and credits.</p>
            </div>
            <button type="button" onClick={resetForm} className="module-form-close" aria-label="Close module form">
              <X size={18} />
            </button>
          </div>

          <div className="module-form-grid">
            <div className="module-form-field">
              <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-1">Module Code *</label>
              <input
                type="text"
                placeholder="e.g. CS101-M1"
                value={form.moduleCode}
                onChange={(e) => setForm({ ...form, moduleCode: e.target.value })}
                className="form-input"
              />
            </div>
            <div className="module-form-field module-form-field-wide">
              <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-1">Module Title *</label>
              <input
                type="text"
                placeholder="e.g. Advanced Algorithms"
                value={form.moduleName}
                onChange={(e) => setForm({ ...form, moduleName: e.target.value })}
                className="form-input"
              />
            </div>
            <div className="module-form-field">
              <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-1">Parent Program *</label>
              <select
                value={form.courseId}
                onChange={(e) => setForm({ ...form, courseId: e.target.value })}
                className="form-select"
              >
                <option value="">Select Academic Program</option>
                {courses.map(c => (
                  <option key={c.id} value={c.id}>{c.courseName}</option>
                ))}
              </select>
            </div>
            <div className="module-form-field">
              <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-1">Assigned Lecturer</label>
              <select
                value={form.teacherId}
                onChange={(e) => setForm({ ...form, teacherId: e.target.value })}
                className="form-select"
              >
                <option value="">Select Lecturer</option>
                {teachers.map(t => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>
            </div>
            <div className="module-form-field">
              <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-1">Credit Units</label>
              <input
                type="number"
                placeholder="e.g. 15"
                value={form.credits}
                onChange={(e) => setForm({ ...form, credits: e.target.value })}
                className="form-input"
              />
            </div>
            <div className="module-form-field">
              <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-1">Term / Semester</label>
              <select
                value={form.semester}
                onChange={(e) => setForm({ ...form, semester: e.target.value })}
                className="form-select"
              >
                {[1, 2, 3, 4, 5, 6, 7, 8].map(s => (
                  <option key={s} value={String(s)}>Semester {s}</option>
                ))}
              </select>
            </div>
            <div className="module-form-field module-form-field-wide">
              <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-1">Syllabus Summary</label>
              <textarea
                placeholder="Briefly describe the module contents and learning outcomes..."
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="form-input"
                rows="3"
              />
            </div>
          </div>

          <div className="module-form-actions">
            <button
              type="button"
              onClick={resetForm}
              className="btn btn-secondary"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              className="btn btn-primary module-form-submit"
            >
              <Save size={17} />
              {editingId ? 'Save changes' : 'Create module'}
            </button>
          </div>
        </div>
      )}

      <div className="module-course-sections">
        {Object.keys(modulesByCourse).map((courseId, idx) => (
          <section key={courseId} className="module-course-section animate-slide-in-up" style={{ animationDelay: `${idx * 0.1}s` }}>
            <div className="module-course-heading">
              <div className="module-course-icon">
                <BookOpen size={24} />
              </div>
              <div>
                <h3>
                  {getCourseName(courseId)}
                </h3>
                <p>
                  {modulesByCourse[courseId].length} {modulesByCourse[courseId].length === 1 ? 'module' : 'modules'} in this program
                </p>
              </div>
              <span className="module-course-count">{modulesByCourse[courseId].length}</span>
            </div>

            <div className="module-card-grid">
              {modulesByCourse[courseId].map(module => (
                <article key={module.id} className="card module-card">
                  <div className="module-card-top">
                    <div className="module-card-icon">
                      <FileText size={20} />
                    </div>
                    {canManage && (
                      <div className="module-card-actions">
                        <button
                          type="button"
                          onClick={() => editModule(module)}
                          className="module-action-edit"
                          title={`Edit ${module.moduleName}`}
                          aria-label={`Edit ${module.moduleName}`}
                        >
                          <Edit size={15} /><span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteModule(module.id)}
                          className="module-action-delete"
                          title={`Delete ${module.moduleName}`}
                          aria-label={`Delete ${module.moduleName}`}
                        >
                          <Trash2 size={15} /><span>Delete</span>
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="module-card-identity">
                    <span className="module-code-badge">{module.moduleCode || 'NO CODE'}</span>
                    <h4>{module.moduleName || 'Untitled module'}</h4>
                  </div>
                  <p className="module-card-description">{module.description || 'No module overview provided.'}</p>
                  <div className="module-card-meta">
                    <div><User size={15} /><span>Lecturer</span><strong>{getTeacherName(module.teacherId)}</strong></div>
                    <div><Calendar size={15} /><span>Semester</span><strong>{module.semester || '—'}</strong></div>
                  </div>
                  <div className="module-card-footer">
                    <span className="module-credit-badge"><Star size={14} />{module.credits ?? '—'} credits</span>
                    <span className="module-id-label">ID · {String(module.id ?? '').slice(-6) || '—'}</span>
                  </div>
                </article>
              ))}
            </div>
          </section>
        ))}
      </div>

      {filteredModules.length === 0 && (
        <div className="academic-directory-empty module-empty">
          <div><FileText size={23} /></div>
          <h4>{modules.length ? 'No matching modules' : 'No modules yet'}</h4>
          <p>
            {isStudent
              ? 'Your course curriculum is currently being finalized. Please check back later.'
              : modules.length
                ? 'Try another search or program filter.'
                : 'Build the curriculum by adding the first academic module.'}
          </p>
          {modules.length > 0 && (searchTerm || courseFilter) ? (
            <button type="button" onClick={() => { setSearchTerm(''); setCourseFilter(''); }} className="academic-directory-clear">
              Clear filters
            </button>
          ) : !isStudent && canManage && (
            <button
              type="button"
              onClick={() => setShowForm(true)}
              className="btn btn-primary"
            >
              <Plus size={17} /> Add module
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export default ModuleManagement;

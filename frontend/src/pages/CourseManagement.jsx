import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Edit, BookOpen, GraduationCap, Clock, Layers, X, Search, Save } from 'lucide-react';
import { getCollection, getCollections, saveCollection, DB_KEYS } from '../utils/api';
import { useAuth } from '../context/AuthContext';

const CourseManagement = () => {
  const { user } = useAuth();
  const [courses, setCourses] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [students, setStudents] = useState([]);
  const [applications, setApplications] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('');
  const [form, setForm] = useState({
    courseCode: '',
    courseName: '',
    departmentId: '',
    credits: '',
    duration: '',
    description: '',
    level: 'undergraduate'
  });

  useEffect(() => {
    loadData().catch((error) => console.error('Unable to load courses:', error));
  }, []);

  const loadData = async () => {
    const data = await getCollections([
      DB_KEYS.COURSES,
      DB_KEYS.DEPARTMENTS,
      DB_KEYS.STUDENTS,
      DB_KEYS.APPLICATIONS,
    ]);
    setCourses(data[DB_KEYS.COURSES]);
    setDepartments(data[DB_KEYS.DEPARTMENTS]);
    setStudents(data[DB_KEYS.STUDENTS]);
    setApplications(data[DB_KEYS.APPLICATIONS]);
  };

  const handleSubmit = async () => {
    if (!form.courseCode || !form.courseName || !form.departmentId) {
      alert('Please fill in required fields: Code, Name, and Department');
      return;
    }

    const allCourses = await getCollection(DB_KEYS.COURSES);
    let updatedCourses;
    
    if (editingId) {
      updatedCourses = allCourses.map(c => 
        String(c.id) === String(editingId) ? { ...c, ...form, updatedAt: new Date().toISOString() } : c
      );
    } else {
      if (allCourses.find(c => c.courseCode === form.courseCode)) {
        alert('Course code already exists');
        return;
      }
      const newCourse = {
        id: Date.now().toString(),
        ...form,
        createdBy: user.name,
        createdAt: new Date().toISOString()
      };
      updatedCourses = [...allCourses, newCourse];
    }
    await saveCollection(DB_KEYS.COURSES, updatedCourses);
    setCourses(updatedCourses);

    resetForm();
  };

  const resetForm = () => {
    setForm({
      courseCode: '',
      courseName: '',
      departmentId: '',
      credits: '',
      duration: '',
      description: '',
      level: 'undergraduate'
    });
    setEditingId(null);
    setShowForm(false);
  };

  const editCourse = (course) => {
    setForm({
      courseCode: course.courseCode || '',
      courseName: course.courseName || '',
      departmentId: String(course.departmentId ?? ''),
      credits: course.credits ?? '',
      duration: course.duration || '',
      description: course.description || '',
      level: course.level || 'undergraduate'
    });
    setEditingId(course.id);
    setShowForm(true);
  };

  const deleteCourse = async (id) => {
    if (!window.confirm('Are you sure you want to delete this course? This will not remove modules already assigned to it.')) return;
    const allCourses = await getCollection(DB_KEYS.COURSES);
    const updatedCourses = allCourses.filter(c => String(c.id) !== String(id));
    await saveCollection(DB_KEYS.COURSES, updatedCourses);
    setCourses(updatedCourses);
  };

  const getDepartmentName = (id) => {
    const dept = departments.find(d => String(d.id) === String(id));
    return dept ? dept.name : 'Unassigned';
  };

  const canManage = user.role === 'admin' || user.role === 'hod';
  const isStudent = (user?.role || '').toLowerCase() === 'student';

  const filteredCourses = React.useMemo(() => {
    let list = courses;
    if (isStudent) {
      const email = (user?.email || '').toLowerCase();
      const student = students.find(s => (s.email || '').toLowerCase() === email);
      if (student) {
        const app = applications.find(a => String(a.applicationId) === String(student.applicationId));
        if (app && app.courseId != null) {
          list = courses.filter(c => String(c.id) === String(app.courseId));
        } else if (student.courseName) {
          list = courses.filter(c => (c.courseName || '').toLowerCase() === (student.courseName || '').toLowerCase());
        } else {
          list = [];
        }
      } else {
        list = [];
      }
    }

    if (departmentFilter) {
      list = list.filter(c => String(c.departmentId) === String(departmentFilter));
    }

    if (!searchTerm.trim()) return list;
    const t = searchTerm.trim().toLowerCase();
    return list.filter(c =>
      (c.courseName || '').toLowerCase().includes(t) ||
      (c.courseCode || '').toLowerCase().includes(t) ||
      getDepartmentName(c.departmentId).toLowerCase().includes(t) ||
      (c.description || '').toLowerCase().includes(t)
    );
  }, [courses, searchTerm, departmentFilter, isStudent, user?.email, students, applications, departments]);

  return (
    <div className="page course-management-page animate-fade-in space-y-8">
      <div className="page-header flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <h2 className="page-title gradient-text-blue text-4xl font-black tracking-tight">Academic Courses</h2>
          <p className="page-subtitle text-gray-500 font-medium mt-1">
            Showing <span className="text-blue-600 font-bold">{filteredCourses.length} of {courses.length}</span> programs
          </p>
        </div>
        <div className="course-page-actions">
          {canManage && (
            <button
              type="button"
              onClick={() => {
                resetForm();
                setShowForm(true);
              }}
              className="btn btn-primary course-create-button"
            >
              <Plus size={18} />
              <span>Add course</span>
            </button>
          )}
        </div>
      </div>

      <div className="card academic-directory-toolbar course-directory-toolbar">
        <div className="academic-directory-summary">
          <h3>Course directory</h3>
          <p>{filteredCourses.length} courses shown</p>
        </div>
        <div className="academic-directory-filters">
          <div className="academic-directory-search">
            <Search size={17} aria-hidden="true" />
            <input
              type="search"
              placeholder="Search course, code, department"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              aria-label="Search courses"
            />
            {searchTerm && (
              <button type="button" onClick={() => setSearchTerm('')} aria-label="Clear course search">
                <X size={15} />
              </button>
            )}
          </div>
          <select
            className="academic-directory-select"
            value={departmentFilter}
            onChange={(e) => setDepartmentFilter(e.target.value)}
            aria-label="Filter courses by department"
          >
            <option value="">All departments</option>
            {departments.map(department => (
              <option key={department.id} value={department.id}>{department.name}</option>
            ))}
          </select>
        </div>
      </div>

      {showForm && canManage && (
        <div className="card course-form-card">
          <div className="course-form-heading">
            <div className="course-form-icon"><BookOpen size={20} /></div>
            <div>
              <h3>{editingId ? 'Edit course details' : 'Create an academic course'}</h3>
              <p>Define the course identity, department, credits, and study duration.</p>
            </div>
            <button type="button" onClick={resetForm} className="course-form-close" aria-label="Close course form">
              <X size={18} />
            </button>
          </div>
          
          <div className="course-form-grid">
            <div className="course-form-field">
              <label htmlFor="course-code">Course code *</label>
              <input
                id="course-code"
                type="text"
                placeholder="e.g. CS101"
                value={form.courseCode}
                onChange={(e) => setForm({ ...form, courseCode: e.target.value })}
                className="form-input"
              />
            </div>
            <div className="course-form-field course-form-field-wide">
              <label htmlFor="course-name">Course name *</label>
              <input
                id="course-name"
                type="text"
                placeholder="e.g. Bachelor of Computer Science"
                value={form.courseName}
                onChange={(e) => setForm({ ...form, courseName: e.target.value })}
                className="form-input"
              />
            </div>
            <div className="course-form-field">
              <label htmlFor="course-department">Department *</label>
              <select
                id="course-department"
                value={form.departmentId}
                onChange={(e) => setForm({ ...form, departmentId: e.target.value })}
                className="form-select"
              >
                <option value="">Select department</option>
                {departments.map(d => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>
            </div>
            <div className="course-form-field">
              <label htmlFor="course-credits">Credits</label>
              <input
                id="course-credits"
                type="number"
                min="0"
                placeholder="Total credits"
                value={form.credits}
                onChange={(e) => setForm({ ...form, credits: e.target.value })}
                className="form-input"
              />
            </div>
            <div className="course-form-field">
              <label htmlFor="course-duration">Study duration</label>
              <input
                id="course-duration"
                type="text"
                placeholder="e.g. 4 Years"
                value={form.duration}
                onChange={(e) => setForm({ ...form, duration: e.target.value })}
                className="form-input"
              />
            </div>
            <div className="course-form-field">
              <label htmlFor="course-level">Academic level</label>
              <select
                id="course-level"
                value={form.level}
                onChange={(e) => setForm({ ...form, level: e.target.value })}
                className="form-select"
              >
                <option value="undergraduate">Undergraduate</option>
                <option value="regular">Regular</option>
                <option value="odl">ODL</option>
                <option value="diploma">Diploma</option>
                <option value="certificate">Certificate</option>
              </select>
            </div>
            <div className="course-form-field course-form-field-wide">
              <label htmlFor="course-description">Course overview</label>
              <textarea
                id="course-description"
                placeholder="Define the scope and objectives of this course..."
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="form-input"
                rows="3"
              />
            </div>
          </div>
          
          <div className="course-form-actions">
            <button type="button" onClick={resetForm} className="btn btn-secondary">
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              className="btn btn-primary course-form-submit"
            >
              <Save size={16} />
              {editingId ? 'Save changes' : 'Create course'}
            </button>
          </div>
        </div>
      )}

      {filteredCourses.length > 0 && (
        <div className="course-card-grid">
          {filteredCourses.map(course => (
            <article key={course.id} className="card course-card">
              <div className="course-card-top">
                <div className="course-card-icon"><GraduationCap size={21} /></div>
                {canManage ? (
                  <div className="course-card-actions">
                    <button
                      type="button"
                      onClick={() => editCourse(course)}
                      className="course-action-edit"
                      aria-label={`Edit ${course.courseName || 'course'}`}
                      title="Edit course"
                    >
                      <Edit size={14} />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteCourse(course.id)}
                      className="course-action-delete"
                      aria-label={`Delete ${course.courseName || 'course'}`}
                      title="Delete course"
                    >
                      <Trash2 size={14} />
                      <span>Delete</span>
                    </button>
                  </div>
                ) : <span className="course-view-only">Course information</span>}
              </div>

              <div className="course-card-identity">
                <span className="course-code-badge">{course.courseCode || 'No course code'}</span>
                <h3>{course.courseName || 'Untitled course'}</h3>
              </div>
              <p className="course-card-description">
                {course.description || 'No course overview has been added.'}
              </p>

              <div className="course-card-meta">
                <div>
                  <Layers size={15} aria-hidden="true" />
                  <span>Department</span>
                  <strong>{getDepartmentName(course.departmentId)}</strong>
                </div>
                <div>
                  <Clock size={15} aria-hidden="true" />
                  <span>Duration</span>
                  <strong>{course.duration || 'Not specified'}</strong>
                </div>
              </div>

              <div className="course-card-footer">
                <span className="course-credit-badge">
                  <BookOpen size={13} aria-hidden="true" />
                  {course.credits != null && course.credits !== '' ? `${course.credits} credits` : 'Credits not set'}
                </span>
                <span className="course-level-badge">{course.level || 'Level not set'}</span>
              </div>
            </article>
          ))}
        </div>
      )}

      {filteredCourses.length === 0 && (
        <div className="academic-directory-empty course-empty">
          <div><BookOpen size={25} aria-hidden="true" /></div>
          <h4>{searchTerm || departmentFilter ? 'No matching courses' : 'No courses available yet'}</h4>
          <p>
            {isStudent
              ? 'You are not currently enrolled in a course. Please contact the registrar.'
              : searchTerm || departmentFilter
                ? 'Try adjusting your search or department filter.'
                : 'Build the academic directory by adding your first course.'}
          </p>
          {(searchTerm || departmentFilter) && (
            <button
              type="button"
              onClick={() => {
                setSearchTerm('');
                setDepartmentFilter('');
              }}
              className="academic-directory-clear"
            >
              Clear filters
            </button>
          )}
          {!isStudent && canManage && !searchTerm && !departmentFilter && (
            <button
              type="button"
              onClick={() => {
                resetForm();
                setShowForm(true);
              }}
              className="btn btn-primary course-create-button"
            >
              <Plus size={16} />
              Create first course
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export default CourseManagement;

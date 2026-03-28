import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Edit, BookOpen } from 'lucide-react';
import { getData, saveData, DB_KEYS } from '../utils/database';
import { useAuth } from '../context/AuthContext';

const CourseManagement = () => {
  const { user } = useAuth();
  const [courses, setCourses] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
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
    loadData();
  }, []);

  const loadData = () => {
    setCourses(getData(DB_KEYS.COURSES));
    setDepartments(getData(DB_KEYS.DEPARTMENTS));
  };

  const handleSubmit = () => {
    const allCourses = getData(DB_KEYS.COURSES);
    
    if (editingId) {
      const updated = allCourses.map(c => 
        c.id === editingId ? { ...c, ...form, updatedAt: new Date().toISOString() } : c
      );
      saveData(DB_KEYS.COURSES, updated);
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
      allCourses.push(newCourse);
      saveData(DB_KEYS.COURSES, allCourses);
    }

    resetForm();
    loadData();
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
    setForm(course);
    setEditingId(course.id);
    setShowForm(true);
  };

  const deleteCourse = (id) => {
    if (!window.confirm('Delete this course?')) return;
    const allCourses = getData(DB_KEYS.COURSES);
    saveData(DB_KEYS.COURSES, allCourses.filter(c => c.id !== id));
    loadData();
  };

  const getDepartmentName = (id) => {
    const dept = departments.find(d => d.id === id);
    return dept ? dept.name : 'N/A';
  };

  const canManage = user.role === 'admin' || user.role === 'hod';
  const isStudent = (user?.role || '').toLowerCase() === 'student';

  const displayedCourses = (() => {
    if (!isStudent) return courses;
    try {
      const students = getData(DB_KEYS.STUDENTS);
      const apps = getData(DB_KEYS.APPLICATIONS);
      const email = (user?.email || '').toLowerCase();
      const student = students.find(s => (s.email || '').toLowerCase() === email);
      if (!student) return [];
      const app = apps.find(a => a.applicationId === student.applicationId);
      if (app && app.courseId) {
        return courses.filter(c => String(c.id) === String(app.courseId));
      }
      if (student.courseName) {
        return courses.filter(c => (c.courseName || '').toLowerCase() === (student.courseName || '').toLowerCase());
      }
      return [];
    } catch {
      return [];
    }
  })();

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h2 className="page-title gradient-text-blue">Course Management</h2>
          <p className="page-subtitle">Total Courses: {courses.length}</p>
        </div>
        {canManage && (
          <button
            onClick={() => setShowForm(!showForm)}
            className="btn btn-primary"
          >
            <Plus size={20} />
            <span>Add Course</span>
          </button>
        )}
      </div>

      {showForm && canManage && (
        <div className="card p-6 rounded-xl mb-6">
          <h3 className="font-semibold mb-4 text-lg text-white">
            {editingId ? 'Edit Course' : 'Create New Course'}
          </h3>
          <div className="grid grid-cols-3 gap-4">
            <input
              type="text"
              placeholder="Course Code (e.g., CS101)"
              value={form.courseCode}
              onChange={(e) => setForm({...form, courseCode: e.target.value})}
              className="form-input"
            />
            <input
              type="text"
              placeholder="Course Name"
              value={form.courseName}
              onChange={(e) => setForm({...form, courseName: e.target.value})}
              className="form-input col-span-2"
            />
            <select
              value={form.departmentId}
              onChange={(e) => setForm({...form, departmentId: e.target.value})}
              className="form-input"
            >
              <option value="">Select Department</option>
              {departments.map(d => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
            <input
              type="number"
              placeholder="Credits"
              value={form.credits}
              onChange={(e) => setForm({...form, credits: e.target.value})}
              className="form-input"
            />
            <input
              type="text"
              placeholder="Duration (e.g., 1 Semester)"
              value={form.duration}
              onChange={(e) => setForm({...form, duration: e.target.value})}
              className="form-input"
            />
            <select
              value={form.level}
              onChange={(e) => setForm({...form, level: e.target.value})}
              className="form-input col-span-3"
            >
              <option value="regular">Regular</option>
              <option value="odl">ODL</option>
              <option value="diploma">Diploma</option>
              <option value="certificate">Certificate</option>
            </select>
            <textarea
              placeholder="Course Description"
              value={form.description}
              onChange={(e) => setForm({...form, description: e.target.value})}
              className="form-input col-span-3"
              rows="3"
            />
          </div>
          <div className="flex space-x-2 mt-4">
            <button
              onClick={handleSubmit}
              className="btn btn-primary"
            >
              {editingId ? 'Update' : 'Create'}
            </button>
            <button
              onClick={resetForm}
              className="btn btn-secondary"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {displayedCourses.map(course => (
          <div key={course.id} className="card rounded-xl p-6 hover:shadow-md transition">
            <div className="flex justify-between items-start mb-4">
              <div className="bg-gradient-to-br from-cyan-600 to-blue-600 p-3 rounded-lg">
                <BookOpen className="text-white" size={24} />
              </div>
              {canManage && (
                <div className="flex space-x-2">
                  <button
                    onClick={() => editCourse(course)}
                    className="text-cyan-400 hover:text-cyan-300"
                  >
                    <Edit size={18} />
                  </button>
                  <button
                    onClick={() => deleteCourse(course.id)}
                    className="text-red-400 hover:text-red-300"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              )}
            </div>
            <h3 className="font-bold text-lg mb-1 text-white">{course.courseName}</h3>
            <p className="text-sm text-gray-400 mb-2">Code: {course.courseCode}</p>
            <p className="text-sm text-gray-400 mb-2">Department: {getDepartmentName(course.departmentId)}</p>
            <div className="flex items-center justify-between mt-4">
              <span className="px-3 py-1 bg-green-900/30 text-green-400 text-xs rounded-full font-semibold">
                {course.credits} Credits
              </span>
              <span className="px-3 py-1 bg-purple-900/30 text-purple-400 text-xs rounded-full font-semibold capitalize">
                {course.level}
              </span>
            </div>
            <p className="text-sm text-gray-400 mt-3 line-clamp-2">{course.description}</p>
          </div>
        ))}
      </div>

      {displayedCourses.length === 0 && (
        <div className="text-center py-12 text-gray-400">
          {isStudent ? 'No course assigned. Please contact administration.' : `No courses found. ${canManage ? 'Click "Add Course" to create one.' : ''}`}
        </div>
      )}
    </div>
  );
};

export default CourseManagement;

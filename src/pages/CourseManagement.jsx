import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Edit, BookOpen, GraduationCap, Clock, Layers, X, Search } from 'lucide-react';
import { getData, saveData, DB_KEYS } from '../utils/database';
import { useAuth } from '../context/AuthContext';

const CourseManagement = () => {
  const { user } = useAuth();
  const [courses, setCourses] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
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
    setCourses(getData(DB_KEYS.COURSES) || []);
    setDepartments(getData(DB_KEYS.DEPARTMENTS) || []);
  };

  const handleSubmit = () => {
    if (!form.courseCode || !form.courseName || !form.departmentId) {
      alert('Please fill in required fields: Code, Name, and Department');
      return;
    }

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
    if (!window.confirm('Are you sure you want to delete this course? This will not remove modules already assigned to it.')) return;
    const allCourses = getData(DB_KEYS.COURSES);
    saveData(DB_KEYS.COURSES, allCourses.filter(c => c.id !== id));
    loadData();
  };

  const getDepartmentName = (id) => {
    const dept = departments.find(d => d.id === id);
    return dept ? dept.name : 'Unassigned';
  };

  const canManage = user.role === 'admin' || user.role === 'hod';
  const isStudent = (user?.role || '').toLowerCase() === 'student';

  const filteredCourses = React.useMemo(() => {
    let list = courses;
    if (isStudent) {
      try {
        const students = getData(DB_KEYS.STUDENTS);
        const apps = getData(DB_KEYS.APPLICATIONS);
        const email = (user?.email || '').toLowerCase();
        const student = students.find(s => (s.email || '').toLowerCase() === email);
        if (student) {
          const app = apps.find(a => a.applicationId === student.applicationId);
          if (app && app.courseId) {
            list = courses.filter(c => String(c.id) === String(app.courseId));
          } else if (student.courseName) {
            list = courses.filter(c => (c.courseName || '').toLowerCase() === (student.courseName || '').toLowerCase());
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

    if (!searchTerm) return list;
    const t = searchTerm.toLowerCase();
    return list.filter(c => 
      c.courseName.toLowerCase().includes(t) || 
      c.courseCode.toLowerCase().includes(t) ||
      getDepartmentName(c.departmentId).toLowerCase().includes(t)
    );
  }, [courses, searchTerm, isStudent, user?.email]);

  return (
    <div className="page animate-fade-in space-y-8">
      <div className="page-header flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <h2 className="page-title gradient-text-blue text-4xl font-black tracking-tight">Course Management</h2>
          <p className="page-subtitle text-gray-500 font-medium mt-1">
            Managing <span className="text-blue-600 font-bold">{courses.length}</span> academic programs
          </p>
        </div>
        <div className="flex flex-col md:flex-row gap-4">
          <div className="relative group">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 group-focus-within:text-blue-500 transition-colors" />
            <input
              type="text"
              placeholder="Search courses..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="form-input pl-12 pr-4 py-3 rounded-2xl border-gray-200 focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 w-full md:w-64 transition-all shadow-sm"
            />
          </div>
          {canManage && (
            <button
              onClick={() => {
                resetForm();
                setShowForm(true);
              }}
              className="btn btn-primary px-8 py-3 rounded-2xl shadow-xl shadow-blue-500/20 hover:shadow-blue-500/30 transition-all flex items-center gap-3 font-bold group"
            >
              <Plus size={20} className="group-hover:rotate-90 transition-transform" />
              <span>Add Program</span>
            </button>
          )}
        </div>
      </div>

      {showForm && canManage && (
        <div className="card border-none shadow-2xl shadow-blue-500/10 rounded-3xl animate-scale-in relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-blue-500 to-cyan-400"></div>
          <div className="flex items-center justify-between mb-8">
            <h3 className="font-bold text-2xl text-gray-800">
              {editingId ? 'Edit Program Details' : 'Design New Academic Program'}
            </h3>
            <button onClick={resetForm} className="p-2 hover:bg-gray-100 rounded-full text-gray-400 transition-colors">
              <X size={24} />
            </button>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-1">Program Code *</label>
              <input
                type="text"
                placeholder="e.g. CS101"
                value={form.courseCode}
                onChange={(e) => setForm({...form, courseCode: e.target.value})}
                className="form-input w-full px-4 py-3 rounded-xl border-gray-100 bg-gray-50/50 focus:bg-white focus:ring-4 focus:ring-blue-500/5 transition-all"
              />
            </div>
            <div className="space-y-1.5 lg:col-span-2">
              <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-1">Program Name *</label>
              <input
                type="text"
                placeholder="e.g. Bachelor of Computer Science"
                value={form.courseName}
                onChange={(e) => setForm({...form, courseName: e.target.value})}
                className="form-input w-full px-4 py-3 rounded-xl border-gray-100 bg-gray-50/50 focus:bg-white focus:ring-4 focus:ring-blue-500/5 transition-all"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-1">Hosting Department *</label>
              <select
                value={form.departmentId}
                onChange={(e) => setForm({...form, departmentId: e.target.value})}
                className="form-select w-full px-4 py-3 rounded-xl border-gray-100 bg-gray-50/50 focus:bg-white focus:ring-4 focus:ring-blue-500/5 transition-all font-medium"
              >
                <option value="">Select Faculty</option>
                {departments.map(d => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-1">Credit Weight</label>
              <input
                type="number"
                placeholder="Total Credits"
                value={form.credits}
                onChange={(e) => setForm({...form, credits: e.target.value})}
                className="form-input w-full px-4 py-3 rounded-xl border-gray-100 bg-gray-50/50 focus:bg-white focus:ring-4 focus:ring-blue-500/5 transition-all"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-1">Study Duration</label>
              <input
                type="text"
                placeholder="e.g. 4 Years"
                value={form.duration}
                onChange={(e) => setForm({...form, duration: e.target.value})}
                className="form-input w-full px-4 py-3 rounded-xl border-gray-100 bg-gray-50/50 focus:bg-white focus:ring-4 focus:ring-blue-500/5 transition-all"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-1">Academic Level</label>
              <select
                value={form.level}
                onChange={(e) => setForm({...form, level: e.target.value})}
                className="form-select w-full px-4 py-3 rounded-xl border-gray-100 bg-gray-50/50 focus:bg-white focus:ring-4 focus:ring-blue-500/5 transition-all font-medium"
              >
                <option value="undergraduate">Undergraduate</option>
                <option value="regular">Regular</option>
                <option value="odl">ODL</option>
                <option value="diploma">Diploma</option>
                <option value="certificate">Certificate</option>
              </select>
            </div>
            <div className="space-y-1.5 lg:col-span-3">
              <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-1">Program Overview</label>
              <textarea
                placeholder="Define the scope and objectives of this course..."
                value={form.description}
                onChange={(e) => setForm({...form, description: e.target.value})}
                className="form-input w-full px-4 py-3 rounded-xl border-gray-100 bg-gray-50/50 focus:bg-white focus:ring-4 focus:ring-blue-500/5 transition-all min-h-[100px]"
                rows="3"
              />
            </div>
          </div>
          
          <div className="flex items-center justify-end gap-4 mt-10 pt-8 border-t border-gray-50">
            <button
              onClick={resetForm}
              className="btn btn-secondary px-8 py-3 rounded-2xl font-bold"
            >
              Discard
            </button>
            <button
              onClick={handleSubmit}
              className="btn btn-primary px-10 py-3 rounded-2xl shadow-lg shadow-blue-500/20 font-bold"
            >
              {editingId ? 'Update Program' : 'Publish Program'}
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {filteredCourses.map((course, idx) => (
          <div key={course.id} className="group card border-none shadow-xl shadow-gray-200/40 rounded-3xl p-8 bg-white hover:shadow-2xl hover:shadow-blue-500/10 hover:-translate-y-2 transition-all duration-300 relative overflow-hidden animate-slide-in-up" style={{ animationDelay: `${idx * 0.05}s` }}>
            <div className="absolute top-0 right-0 w-24 h-24 bg-blue-50 rounded-bl-[80px] -mr-8 -mt-8 group-hover:bg-blue-600 transition-colors duration-500 opacity-20 group-hover:opacity-10"></div>
            
            <div className="flex justify-between items-start mb-6">
              <div className="p-4 bg-gradient-to-br from-blue-500 to-cyan-400 rounded-2xl shadow-lg shadow-blue-500/20 group-hover:scale-110 transition-transform duration-500">
                <GraduationCap className="text-white" size={28} />
              </div>
              {canManage && (
                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={() => editCourse(course)}
                    className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-all"
                    title="Edit Course"
                  >
                    <Edit size={18} />
                  </button>
                  <button
                    onClick={() => deleteCourse(course.id)}
                    className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all"
                    title="Delete Course"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              )}
            </div>

            <div className="space-y-4">
              <div>
                <span className="text-[10px] font-black text-blue-500 uppercase tracking-widest bg-blue-50 px-2 py-1 rounded-md mb-2 inline-block">
                  {course.courseCode}
                </span>
                <h3 className="font-black text-xl text-gray-800 line-clamp-2 leading-tight group-hover:text-blue-600 transition-colors">
                  {course.courseName}
                </h3>
              </div>

              <div className="flex items-center gap-2 text-gray-400">
                <Layers size={14} />
                <span className="text-xs font-bold">{getDepartmentName(course.departmentId)}</span>
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-gray-50">
                <div className="flex items-center gap-1.5 text-gray-500">
                  <Clock size={14} className="text-blue-400" />
                  <span className="text-xs font-black">{course.duration || 'N/A'}</span>
                </div>
                <div className="flex gap-2">
                  <span className="px-3 py-1 bg-green-50 text-green-600 text-[10px] rounded-lg font-black uppercase tracking-wider border border-green-100">
                    {course.credits} Credits
                  </span>
                  <span className="px-3 py-1 bg-purple-50 text-purple-600 text-[10px] rounded-lg font-black uppercase tracking-wider border border-purple-100">
                    {course.level}
                  </span>
                </div>
              </div>

              <p className="text-xs text-gray-400 font-medium line-clamp-3 leading-relaxed pt-2 italic">
                {course.description || 'No program description provided.'}
              </p>
            </div>
          </div>
        ))}
      </div>

      {filteredCourses.length === 0 && (
        <div className="text-center py-32 bg-gray-50/30 rounded-3xl border-2 border-dashed border-gray-100">
          <div className="w-24 h-24 bg-white rounded-full flex items-center justify-center mx-auto mb-6 shadow-sm">
            <BookOpen className="text-gray-200" size={48} />
          </div>
          <h4 className="text-xl font-bold text-gray-800 mb-2">No programs discovered</h4>
          <p className="text-gray-400 font-medium max-w-xs mx-auto">
            {isStudent 
              ? 'You are not currently enrolled in any programs. Please contact the registrar.' 
              : 'The academic catalog is empty. Start by designing a new program.'}
          </p>
          {!isStudent && canManage && (
            <button
              onClick={() => setShowForm(true)}
              className="mt-8 btn btn-primary px-10 py-3 rounded-2xl shadow-lg shadow-blue-500/20 font-bold"
            >
              Create First Program
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export default CourseManagement;

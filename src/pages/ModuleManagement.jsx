import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Edit, FileText, BookOpen, User, Star, Calendar, X, Search, Filter } from 'lucide-react';
import { getData, saveData, DB_KEYS } from '../utils/database';
import { useAuth } from '../context/AuthContext';

const ModuleManagement = () => {
  const { user } = useAuth();
  const [modules, setModules] = useState([]);
  const [courses, setCourses] = useState([]);
  const [teachers, setTeachers] = useState([]);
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
    loadData();
  }, []);

  const loadData = () => {
    setModules(getData(DB_KEYS.MODULES) || []);
    setCourses(getData(DB_KEYS.COURSES) || []);
    setTeachers(getData(DB_KEYS.USERS)?.filter(u => u.role === 'teacher') || []);
  };

  const handleSubmit = () => {
    if (!form.moduleCode || !form.moduleName || !form.courseId) {
      alert('Please fill in required fields: Code, Name, and Course');
      return;
    }

    const allModules = getData(DB_KEYS.MODULES);

    if (editingId) {
      const updated = allModules.map(m =>
        m.id === editingId ? { ...m, ...form, updatedAt: new Date().toISOString() } : m
      );
      saveData(DB_KEYS.MODULES, updated);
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
      allModules.push(newModule);
      saveData(DB_KEYS.MODULES, allModules);
    }

    resetForm();
    loadData();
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
    setForm(module);
    setEditingId(module.id);
    setShowForm(true);
  };

  const deleteModule = (id) => {
    if (!window.confirm('Are you sure you want to delete this academic module?')) return;
    const allModules = getData(DB_KEYS.MODULES);
    saveData(DB_KEYS.MODULES, allModules.filter(m => m.id !== id));
    loadData();
  };

  const getCourseName = (id) => {
    const course = courses.find(c => c.id === id);
    return course ? course.courseName : 'Uncategorized';
  };

  const getTeacherName = (id) => {
    const teacher = teachers.find(t => t.id === id);
    return teacher ? teacher.name : 'Not Assigned';
  };

  const canManage = user.role === 'admin' || user.role === 'hod';
  const isStudent = (user?.role || '').toLowerCase() === 'student';

  const filteredModules = React.useMemo(() => {
    let list = modules;
    if (isStudent) {
      try {
        const students = getData(DB_KEYS.STUDENTS);
        const apps = getData(DB_KEYS.APPLICATIONS);
        const email = (user?.email || '').toLowerCase();
        const student = students.find(s => (s.email || '').toLowerCase() === email);
        if (student) {
          const app = apps.find(a => a.applicationId === student.applicationId);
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
      list = list.filter(m => m.courseId === courseFilter);
    }

    if (!searchTerm) return list;
    const t = searchTerm.toLowerCase();
    return list.filter(m =>
      m.moduleName.toLowerCase().includes(t) ||
      m.moduleCode.toLowerCase().includes(t) ||
      getTeacherName(m.teacherId).toLowerCase().includes(t)
    );
  }, [modules, searchTerm, courseFilter, isStudent, user?.email, courses, teachers]);

  const modulesByCourse = React.useMemo(() => {
    return filteredModules.reduce((acc, module) => {
      const courseId = module.courseId || 'uncategorized';
      if (!acc[courseId]) acc[courseId] = [];
      acc[courseId].push(module);
      return acc;
    }, {});
  }, [filteredModules]);

  return (
    <div className="page animate-fade-in space-y-8">
      <div className="page-header flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <h2 className="page-title gradient-text-blue text-4xl font-black tracking-tight">Academic Modules</h2>
          <p className="page-subtitle text-gray-500 font-medium mt-1">
            Total of <span className="text-blue-600 font-bold">{filteredModules.length}</span> active learning units
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <div className="relative group">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 group-focus-within:text-blue-500 transition-colors" />
            <input
              type="text"
              placeholder="Search modules..."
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
              <span>Add Module</span>
            </button>
          )}
        </div>
      </div>

      <div className="card border-none shadow-2xl shadow-gray-200/50 rounded-3xl p-6 bg-white/80 backdrop-blur-sm">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2 text-gray-400">
            <Filter size={18} />
            <span className="text-sm font-bold uppercase tracking-widest">Filter by Program:</span>
          </div>
          <select
            value={courseFilter}
            onChange={(e) => setCourseFilter(e.target.value)}
            className="form-select bg-gray-50 border-gray-100 rounded-xl px-4 py-2 text-sm font-bold text-gray-700 focus:ring-4 focus:ring-blue-500/5 transition-all"
          >
            <option value="">All Programs</option>
            {courses.map(c => (
              <option key={c.id} value={c.id}>{c.courseName}</option>
            ))}
          </select>
        </div>
      </div>

      {showForm && canManage && (
        <div className="card border-none shadow-2xl shadow-blue-500/10 rounded-3xl animate-scale-in relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-blue-500 to-cyan-400"></div>
          <div className="flex items-center justify-between mb-8">
            <h3 className="font-bold text-2xl text-gray-800">
              {editingId ? 'Modify Module Specification' : 'Create New Academic Module'}
            </h3>
            <button onClick={resetForm} className="p-2 hover:bg-gray-100 rounded-full text-gray-400 transition-colors">
              <X size={24} />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-1">Module Code *</label>
              <input
                type="text"
                placeholder="e.g. CS101-M1"
                value={form.moduleCode}
                onChange={(e) => setForm({ ...form, moduleCode: e.target.value })}
                className="form-input w-full px-4 py-3 rounded-xl border-gray-100 bg-gray-50/50 focus:bg-white focus:ring-4 focus:ring-blue-500/5 transition-all"
              />
            </div>
            <div className="space-y-1.5 lg:col-span-2">
              <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-1">Module Title *</label>
              <input
                type="text"
                placeholder="e.g. Advanced Algorithms"
                value={form.moduleName}
                onChange={(e) => setForm({ ...form, moduleName: e.target.value })}
                className="form-input w-full px-4 py-3 rounded-xl border-gray-100 bg-gray-50/50 focus:bg-white focus:ring-4 focus:ring-blue-500/5 transition-all"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-1">Parent Program *</label>
              <select
                value={form.courseId}
                onChange={(e) => setForm({ ...form, courseId: e.target.value })}
                className="form-select w-full px-4 py-3 rounded-xl border-gray-100 bg-gray-50/50 focus:bg-white focus:ring-4 focus:ring-blue-500/5 transition-all font-medium"
              >
                <option value="">Select Academic Program</option>
                {courses.map(c => (
                  <option key={c.id} value={c.id}>{c.courseName}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-1">Assigned Lecturer</label>
              <select
                value={form.teacherId}
                onChange={(e) => setForm({ ...form, teacherId: e.target.value })}
                className="form-select w-full px-4 py-3 rounded-xl border-gray-100 bg-gray-50/50 focus:bg-white focus:ring-4 focus:ring-blue-500/5 transition-all font-medium"
              >
                <option value="">Select Lecturer</option>
                {teachers.map(t => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-1">Credit Units</label>
              <input
                type="number"
                placeholder="e.g. 15"
                value={form.credits}
                onChange={(e) => setForm({ ...form, credits: e.target.value })}
                className="form-input w-full px-4 py-3 rounded-xl border-gray-100 bg-gray-50/50 focus:bg-white focus:ring-4 focus:ring-blue-500/5 transition-all"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-1">Term / Semester</label>
              <select
                value={form.semester}
                onChange={(e) => setForm({ ...form, semester: e.target.value })}
                className="form-select w-full px-4 py-3 rounded-xl border-gray-100 bg-gray-50/50 focus:bg-white focus:ring-4 focus:ring-blue-500/5 transition-all font-medium"
              >
                {[1, 2, 3, 4, 5, 6, 7, 8].map(s => (
                  <option key={s} value={String(s)}>Semester {s}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5 lg:col-span-3">
              <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-1">Syllabus Summary</label>
              <textarea
                placeholder="Briefly describe the module contents and learning outcomes..."
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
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
              {editingId ? 'Update Module' : 'Confirm Module'}
            </button>
          </div>
        </div>
      )}

      <div className="space-y-12">
        {Object.keys(modulesByCourse).map((courseId, idx) => (
          <div key={courseId} className="animate-slide-in-up" style={{ animationDelay: `${idx * 0.1}s` }}>
            <div className="flex items-center gap-4 mb-6 border-b border-gray-100 pb-4">
              <div className="p-2 bg-blue-50 text-blue-600 rounded-xl">
                <BookOpen size={24} />
              </div>
              <div>
                <h3 className="text-2xl font-black text-gray-800 tracking-tight">
                  {getCourseName(courseId)}
                </h3>
                <p className="text-gray-400 text-sm font-medium">
                  {modulesByCourse[courseId].length} modules registered for this program
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {modulesByCourse[courseId].map(module => (
                <div key={module.id} className="group card border-none shadow-xl shadow-gray-200/40 rounded-3xl p-6 bg-white hover:shadow-2xl hover:shadow-blue-500/10 hover:-translate-y-1 transition-all duration-300 relative overflow-hidden">
                  <div className="flex justify-between items-start mb-4">
                    <div className="p-3 bg-gradient-to-br from-indigo-500 to-blue-400 rounded-2xl shadow-lg shadow-indigo-500/20 text-white">
                      <FileText size={20} />
                    </div>
                    {canManage && (
                      <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={() => editModule(module)}
                          className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-all"
                        >
                          <Edit size={16} />
                        </button>
                        <button
                          onClick={() => deleteModule(module.id)}
                          className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="space-y-4">
                    <div>
                      <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest bg-indigo-50 px-2 py-1 rounded-md mb-2 inline-block">
                        {module.moduleCode}
                      </span>
                      <h4 className="font-black text-lg text-gray-800 line-clamp-1 group-hover:text-indigo-600 transition-colors">
                        {module.moduleName}
                      </h4>
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center gap-2 text-gray-500">
                        <User size={14} className="text-blue-400" />
                        <span className="text-xs font-bold">{getTeacherName(module.teacherId)}</span>
                      </div>
                      <div className="flex items-center gap-2 text-gray-500">
                        <Calendar size={14} className="text-indigo-400" />
                        <span className="text-xs font-bold">Semester {module.semester}</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-4 border-t border-gray-50">
                      <div className="flex items-center gap-1.5">
                        <Star size={14} className="text-amber-400 fill-amber-400" />
                        <span className="text-xs font-black text-gray-700">{module.credits} Credits</span>
                      </div>
                      <span className="text-[10px] font-bold text-gray-400 italic">ID: {module.id.slice(-6)}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {filteredModules.length === 0 && (
        <div className="text-center py-32 bg-gray-50/30 rounded-3xl border-2 border-dashed border-gray-100">
          <div className="w-24 h-24 bg-white rounded-full flex items-center justify-center mx-auto mb-6 shadow-sm">
            <FileText className="text-gray-200" size={48} />
          </div>
          <h4 className="text-xl font-bold text-gray-800 mb-2">No modules found</h4>
          <p className="text-gray-400 font-medium max-w-xs mx-auto">
            {isStudent
              ? 'Your course curriculum is currently being finalized. Please check back later.'
              : 'The module registry is empty. Start by adding your first academic unit.'}
          </p>
          {!isStudent && canManage && (
            <button
              onClick={() => setShowForm(true)}
              className="mt-8 btn btn-primary px-10 py-3 rounded-2xl shadow-lg shadow-blue-500/20 font-bold"
            >
              Add First Module
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export default ModuleManagement;

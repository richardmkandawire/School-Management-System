import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Edit, FileText } from 'lucide-react';
import { getData, saveData, DB_KEYS } from '../utils/database';
import { useAuth } from '../context/AuthContext';

const ModuleManagement = () => {
  const { user } = useAuth();
  const [modules, setModules] = useState([]);
  const [courses, setCourses] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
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
    setModules(getData(DB_KEYS.MODULES));
    setCourses(getData(DB_KEYS.COURSES));
    setTeachers(getData(DB_KEYS.TEACHERS));
  };

  const handleSubmit = () => {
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
    if (!window.confirm('Delete this module?')) return;
    const allModules = getData(DB_KEYS.MODULES);
    saveData(DB_KEYS.MODULES, allModules.filter(m => m.id !== id));
    loadData();
  };

  const getCourseName = (id) => {
    const course = courses.find(c => c.id === id);
    return course ? course.courseName : 'N/A';
  };

  const getTeacherName = (id) => {
    const teacher = teachers.find(t => t.id === id);
    return teacher ? teacher.name : 'N/A';
  };

  const canManage = user.role === 'admin' || user.role === 'hod';
  const isStudent = (user?.role || '').toLowerCase() === 'student';

  const displayedModules = (() => {
    if (!isStudent) return modules;
    try {
      const students = getData(DB_KEYS.STUDENTS);
      const apps = getData(DB_KEYS.APPLICATIONS);
      const email = (user?.email || '').toLowerCase();
      const student = students.find(s => (s.email || '').toLowerCase() === email);
      if (!student) return [];
      const app = apps.find(a => a.applicationId === student.applicationId);
      if (app && app.courseId) {
        return modules.filter(m => String(m.courseId) === String(app.courseId));
      }
      if (student.courseName) {
        const course = courses.find(c => (c.courseName || '').toLowerCase() === (student.courseName || '').toLowerCase());
        if (course) {
          return modules.filter(m => String(m.courseId) === String(course.id));
        }
      }
      return [];
    } catch {
      return [];
    }
  })();

  // Group modules by course
  const modulesByCourse = displayedModules.reduce((acc, module) => {
    const courseId = module.courseId || 'uncategorized';
    if (!acc[courseId]) acc[courseId] = [];
    acc[courseId].push(module);
    return acc;
  }, {});

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h2 className="page-title">Module Management</h2>
          <p className="page-subtitle">Total Modules: {displayedModules.length}</p>
        </div>
        {canManage && (
          <button
            onClick={() => setShowForm(!showForm)}
            className="bg-indigo-600 text-white px-4 py-2 rounded-lg flex items-center space-x-2 hover:bg-indigo-700"
          >
            <Plus size={20} />
            <span>Add Module</span>
          </button>
        )}
      </div>

      {showForm && canManage && (
        <div className="bg-white p-6 rounded-xl shadow-sm border mb-6">
          <h3 className="font-semibold mb-4 text-lg">
            {editingId ? 'Edit Module' : 'Create New Module'}
          </h3>
          <div className="grid grid-cols-3 gap-4">
            <input
              type="text"
              placeholder="Module Code (e.g., CS101-M1)"
              value={form.moduleCode}
              onChange={(e) => setForm({...form, moduleCode: e.target.value})}
              className="px-4 py-2 border rounded-lg"
            />
            <input
              type="text"
              placeholder="Module Name"
              value={form.moduleName}
              onChange={(e) => setForm({...form, moduleName: e.target.value})}
              className="px-4 py-2 border rounded-lg col-span-2"
            />
            <select
              value={form.courseId}
              onChange={(e) => setForm({...form, courseId: e.target.value})}
              className="px-4 py-2 border rounded-lg"
            >
              <option value="">Select Course</option>
              {courses.map(c => (
                <option key={c.id} value={c.id}>{c.courseName}</option>
              ))}
            </select>
            <select
              value={form.teacherId}
              onChange={(e) => setForm({...form, teacherId: e.target.value})}
              className="px-4 py-2 border rounded-lg"
            >
              <option value="">Select Teacher</option>
              {teachers.map(t => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>
            <input
              type="number"
              placeholder="Credits"
              value={form.credits}
              onChange={(e) => setForm({...form, credits: e.target.value})}
              className="px-4 py-2 border rounded-lg"
            />
            <select
              value={form.semester}
              onChange={(e) => setForm({...form, semester: e.target.value})}
              className="px-4 py-2 border rounded-lg col-span-3"
            >
              <option value="1">Semester 1</option>
              <option value="2">Semester 2</option>
              <option value="3">Semester 3</option>
              <option value="4">Semester 4</option>
              <option value="5">Semester 5</option>
              <option value="6">Semester 6</option>
              <option value="7">Semester 7</option>
              <option value="8">Semester 8</option>
            </select>
            <textarea
              placeholder="Module Description"
              value={form.description}
              onChange={(e) => setForm({...form, description: e.target.value})}
              className="px-4 py-2 border rounded-lg col-span-3"
              rows="3"
            />
          </div>
          <div className="flex space-x-2 mt-4">
            <button
              onClick={handleSubmit}
              className="bg-indigo-600 text-white px-6 py-2 rounded-lg hover:bg-indigo-700"
            >
              {editingId ? 'Update' : 'Create'}
            </button>
            <button
              onClick={resetForm}
              className="bg-gray-300 text-gray-700 px-6 py-2 rounded-lg hover:bg-gray-400"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {Object.keys(modulesByCourse).map(courseId => (
        <div key={courseId} className="mb-8">
          <h3 className="text-xl font-bold text-gray-800 mb-4">
            {getCourseName(courseId)} 
            <span className="text-sm font-normal text-gray-600 ml-2">
              ({modulesByCourse[courseId].length} modules)
            </span>
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {modulesByCourse[courseId].map(module => (
              <div key={module.id} className="bg-blue-600 text-white rounded-xl shadow-sm border border-blue-500 p-5 hover:shadow-md transition">
                <div className="flex justify-between items-start mb-3">
                  <div className="bg-white/20 p-2 rounded-lg">
                    <FileText className="text-white" size={20} />
                  </div>
                  {canManage && (
                    <div className="flex space-x-2">
                      <button
                        onClick={() => editModule(module)}
                        className="text-white hover:text-blue-200"
                      >
                        <Edit size={16} />
                      </button>
                      <button
                        onClick={() => deleteModule(module.id)}
                        className="text-red-200 hover:text-red-100"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  )}
                </div>
                <h4 className="font-bold mb-1 text-white">{module.moduleName}</h4>
                <p className="text-xs text-white/80 mb-2">Code: {module.moduleCode}</p>
                <p className="text-xs text-white/80 mb-2">Teacher: {getTeacherName(module.teacherId)}</p>
                <div className="flex items-center space-x-2 mt-3">
                  <span className="px-2 py-1 bg-white/20 text-white text-xs rounded-full">
                    {module.credits} Credits
                  </span>
                  <span className="px-2 py-1 bg-white/20 text-white text-xs rounded-full">
                    Sem {module.semester}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}

      {displayedModules.length === 0 && (
        <div className="text-center py-12 text-gray-500">
          {isStudent ? 'No modules found for your course.' : `No modules found. ${canManage ? 'Click "Add Module" to create one.' : ''}`}
        </div>
      )}
    </div>
  );
};

export default ModuleManagement;

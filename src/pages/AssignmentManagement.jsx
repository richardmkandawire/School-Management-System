import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Edit, Upload, Download, FileText, Calendar, Clock } from 'lucide-react';
import { getData, saveData, DB_KEYS } from '../utils/database';
import { useAuth } from '../context/AuthContext';

const AssignmentManagement = () => {
  const { user } = useAuth();
  const [assignments, setAssignments] = useState([]);
  const [modules, setModules] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    title: '',
    description: '',
    moduleId: '',
    dueDate: '',
    totalMarks: '',
    fileUrl: ''
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = () => {
    const assignmentsKey = 'sms_assignments';
    const submissionsKey = 'sms_submissions';
    
    if (!localStorage.getItem(assignmentsKey)) {
      localStorage.setItem(assignmentsKey, JSON.stringify([]));
    }
    if (!localStorage.getItem(submissionsKey)) {
      localStorage.setItem(submissionsKey, JSON.stringify([]));
    }
    
    setAssignments(getData(assignmentsKey));
    setSubmissions(getData(submissionsKey));
    setModules(getData(DB_KEYS.MODULES));
  };

  const handleSubmit = () => {
    const assignmentsKey = 'sms_assignments';
    const allAssignments = getData(assignmentsKey);
    
    if (editingId) {
      const updated = allAssignments.map(a => 
        a.id === editingId ? { ...a, ...form, updatedAt: new Date().toISOString() } : a
      );
      saveData(assignmentsKey, updated);
    } else {
      const newAssignment = {
        id: Date.now().toString(),
        ...form,
        createdBy: user.name,
        createdAt: new Date().toISOString(),
        status: 'active'
      };
      allAssignments.push(newAssignment);
      saveData(assignmentsKey, allAssignments);
    }

    resetForm();
    loadData();
  };

  const resetForm = () => {
    setForm({
      title: '',
      description: '',
      moduleId: '',
      dueDate: '',
      totalMarks: '',
      fileUrl: ''
    });
    setEditingId(null);
    setShowForm(false);
  };

  const deleteAssignment = (id) => {
    if (!window.confirm('Delete this assignment?')) return;
    const assignmentsKey = 'sms_assignments';
    const allAssignments = getData(assignmentsKey);
    saveData(assignmentsKey, allAssignments.filter(a => a.id !== id));
    loadData();
  };

  const getModuleName = (id) => {
    const module = modules.find(m => m.id === id);
    return module ? module.moduleName : 'N/A';
  };

  const getSubmissionCount = (assignmentId) => {
    return submissions.filter(s => s.assignmentId === assignmentId).length;
  };

  const isOverdue = (dueDate) => {
    return new Date(dueDate) < new Date();
  };

  const canManage = user.role === 'admin' || user.role === 'teacher';

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h2 className="page-title">Assignment Management</h2>
          <p className="page-subtitle">Create and manage assignments</p>
        </div>
        {canManage && (
          <button
            onClick={() => setShowForm(!showForm)}
            className="bg-indigo-600 text-white px-4 py-2 rounded-lg flex items-center space-x-2 hover:bg-indigo-700"
          >
            <Plus size={20} />
            <span>Create Assignment</span>
          </button>
        )}
      </div>

      {showForm && canManage && (
        <div className="bg-white p-6 rounded-xl shadow-sm border mb-6">
          <h3 className="font-semibold mb-4 text-lg">
            {editingId ? 'Edit Assignment' : 'Create New Assignment'}
          </h3>
          <div className="grid grid-cols-2 gap-4">
            <input
              type="text"
              placeholder="Assignment Title"
              value={form.title}
              onChange={(e) => setForm({...form, title: e.target.value})}
              className="px-4 py-2 border rounded-lg col-span-2"
            />
            <textarea
              placeholder="Description"
              value={form.description}
              onChange={(e) => setForm({...form, description: e.target.value})}
              className="px-4 py-2 border rounded-lg col-span-2"
              rows="3"
            />
            <select
              value={form.moduleId}
              onChange={(e) => setForm({...form, moduleId: e.target.value})}
              className="px-4 py-2 border rounded-lg"
            >
              <option value="">Select Module</option>
              {modules.map(m => (
                <option key={m.id} value={m.id}>{m.moduleName}</option>
              ))}
            </select>
            <input
              type="date"
              value={form.dueDate}
              onChange={(e) => setForm({...form, dueDate: e.target.value})}
              className="px-4 py-2 border rounded-lg"
            />
            <input
              type="number"
              placeholder="Total Marks"
              value={form.totalMarks}
              onChange={(e) => setForm({...form, totalMarks: e.target.value})}
              className="px-4 py-2 border rounded-lg"
            />
            <input
              type="text"
              placeholder="File URL (optional)"
              value={form.fileUrl}
              onChange={(e) => setForm({...form, fileUrl: e.target.value})}
              className="px-4 py-2 border rounded-lg"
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

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {assignments.map(assignment => (
          <div key={assignment.id} className="bg-white rounded-xl shadow-sm border hover:shadow-md transition">
            <div className="p-6">
              <div className="flex justify-between items-start mb-4">
                <div className="bg-indigo-100 p-3 rounded-lg">
                  <FileText className="text-indigo-600" size={24} />
                </div>
                {canManage && (
                  <div className="flex space-x-2">
                    <button
                      onClick={() => {
                        setForm(assignment);
                        setEditingId(assignment.id);
                        setShowForm(true);
                      }}
                      className="text-blue-600 hover:text-blue-800"
                    >
                      <Edit size={18} />
                    </button>
                    <button
                      onClick={() => deleteAssignment(assignment.id)}
                      className="text-red-600 hover:text-red-800"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                )}
              </div>
              
              <h3 className="font-bold text-lg mb-2">{assignment.title}</h3>
              <p className="text-sm text-gray-600 mb-3 line-clamp-2">{assignment.description}</p>
              
              <div className="space-y-2 mb-4">
                <div className="flex items-center text-sm text-gray-600">
                  <BookOpen size={16} className="mr-2" />
                  {getModuleName(assignment.moduleId)}
                </div>
                <div className="flex items-center text-sm">
                  <Calendar size={16} className="mr-2" />
                  <span className={isOverdue(assignment.dueDate) ? 'text-red-600 font-semibold' : 'text-gray-600'}>
                    Due: {assignment.dueDate}
                  </span>
                </div>
                <div className="flex items-center text-sm text-gray-600">
                  <Clock size={16} className="mr-2" />
                  Total Marks: {assignment.totalMarks}
                </div>
              </div>

              <div className="flex items-center justify-between pt-4 border-t">
                <span className="text-sm text-gray-600">
                  {getSubmissionCount(assignment.id)} submissions
                </span>
                {assignment.fileUrl && (
                  <button
                    onClick={() => window.open(assignment.fileUrl, '_blank')}
                    className="text-indigo-600 hover:text-indigo-800 flex items-center space-x-1"
                  >
                    <Download size={16} />
                    <span className="text-sm">Download</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {assignments.length === 0 && (
        <div className="text-center py-12 text-gray-500">
          <FileText size={48} className="mx-auto mb-4 text-gray-400" />
          <p>No assignments yet. {canManage && 'Create one to get started!'}</p>
        </div>
      )}
    </div>
  );
};

export default AssignmentManagement;

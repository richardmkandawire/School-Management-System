import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Edit, Download, FileText, Calendar, Clock, BookOpen, Search, X } from 'lucide-react';
import { getCollection, getCollections, saveCollection, DB_KEYS } from '../utils/api';
import { useAuth } from '../context/AuthContext';

const AssignmentManagement = () => {
  const { user } = useAuth();
  const [assignments, setAssignments] = useState([]);
  const [modules, setModules] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [form, setForm] = useState({
    title: '',
    description: '',
    moduleId: '',
    dueDate: '',
    totalMarks: '',
    fileUrl: ''
  });

  useEffect(() => {
    loadData().catch((error) => console.error('Unable to load assignments:', error));
  }, []);

  const loadData = async () => {
    const assignmentsKey = 'sms_assignments';
    const submissionsKey = 'sms_submissions';
    const data = await getCollections([assignmentsKey, submissionsKey, DB_KEYS.MODULES]);
    setAssignments(data[assignmentsKey]);
    setSubmissions(data[submissionsKey]);
    setModules(data[DB_KEYS.MODULES]);
  };

  const handleSubmit = async () => {
    const assignmentsKey = 'sms_assignments';
    const allAssignments = await getCollection(assignmentsKey);
    let updatedAssignments;
    
    if (editingId) {
      updatedAssignments = allAssignments.map(a => 
        a.id === editingId ? { ...a, ...form, updatedAt: new Date().toISOString() } : a
      );
    } else {
      const newAssignment = {
        id: Date.now().toString(),
        ...form,
        createdBy: user.name,
        createdAt: new Date().toISOString(),
        status: 'active'
      };
      updatedAssignments = [...allAssignments, newAssignment];
    }
    await saveCollection(assignmentsKey, updatedAssignments);
    setAssignments(updatedAssignments);

    resetForm();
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

  const deleteAssignment = async (id) => {
    if (!window.confirm('Delete this assignment?')) return;
    const assignmentsKey = 'sms_assignments';
    const allAssignments = await getCollection(assignmentsKey);
    const updatedAssignments = allAssignments.filter(a => a.id !== id);
    await saveCollection(assignmentsKey, updatedAssignments);
    setAssignments(updatedAssignments);
  };

  const getModuleName = (id) => {
    const module = modules.find(m => m.id === id);
    return module ? module.moduleName : 'N/A';
  };

  const getSubmissionCount = (assignmentId) => {
    return submissions.filter(s => s.assignmentId === assignmentId).length;
  };

  const isOverdue = (dueDate) => {
    return dueDate ? new Date(`${dueDate}T23:59:59`) < new Date() : false;
  };

  const canManage = user.role === 'admin' || user.role === 'teacher';
  const filteredAssignments = assignments.filter((assignment) => {
    const query = searchTerm.trim().toLowerCase();
    const searchableText = [
      assignment.title,
      assignment.description,
      getModuleName(assignment.moduleId),
    ].filter(Boolean).join(' ').toLowerCase();
    return (!query || searchableText.includes(query)) &&
      (statusFilter === 'all' ||
        (statusFilter === 'overdue' ? isOverdue(assignment.dueDate) : !isOverdue(assignment.dueDate)));
  });

  return (
    <div className="page assignment-management-page">
      <div className="page-header">
        <div>
          <h2 className="page-title">Assignment Management</h2>
          <p className="page-subtitle">Organize coursework, deadlines, resources, and student submissions.</p>
        </div>
        <div className="assignment-page-actions">
          {canManage && (
            <button
              type="button"
              onClick={() => {
                if (showForm) {
                  resetForm();
                  return;
                }
                setEditingId(null);
                setForm({ title: '', description: '', moduleId: '', dueDate: '', totalMarks: '', fileUrl: '' });
                setShowForm(true);
              }}
              className={`btn ${showForm ? 'btn-secondary' : 'btn-primary'}`}
            >
              {showForm ? <X size={18} /> : <Plus size={18} />}
              <span>{showForm ? 'Close form' : 'Create assignment'}</span>
            </button>
          )}
        </div>
      </div>

      {showForm && canManage && (
        <div className="card assignment-form-card mb-6">
          <div className="assignment-form-heading">
            <div className="assignment-form-icon"><FileText size={20} /></div>
            <div>
              <h3>{editingId ? 'Edit assignment' : 'Create an assignment'}</h3>
              <p>Provide the task details, due date, and any supporting resource.</p>
            </div>
            <button type="button" onClick={resetForm} className="assignment-form-close" aria-label="Close assignment form">
              <X size={18} />
            </button>
          </div>

          <div className="assignment-form-grid">
            <label className="assignment-form-field assignment-form-field-wide">
              <span>Assignment title</span>
              <input type="text" placeholder="e.g. Research project: renewable energy" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </label>
            <label className="assignment-form-field assignment-form-field-wide">
              <span>Description</span>
              <textarea placeholder="Explain the task, expectations, and submission requirements." value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows="4" />
            </label>
            <label className="assignment-form-field">
              <span>Module</span>
              <select value={form.moduleId} onChange={(e) => setForm({ ...form, moduleId: e.target.value })}>
                <option value="">Select module</option>
                {modules.map(m => <option key={m.id} value={m.id}>{m.moduleName}</option>)}
              </select>
            </label>
            <label className="assignment-form-field">
              <span>Due date</span>
              <input type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} />
            </label>
            <label className="assignment-form-field">
              <span>Total marks</span>
              <input type="number" min="0" placeholder="e.g. 100" value={form.totalMarks} onChange={(e) => setForm({ ...form, totalMarks: e.target.value })} />
            </label>
            <label className="assignment-form-field assignment-form-field-wide">
              <span>Resource link <small>Optional</small></span>
              <input type="url" placeholder="https://example.com/resource" value={form.fileUrl} onChange={(e) => setForm({ ...form, fileUrl: e.target.value })} />
            </label>
          </div>
          <div className="assignment-form-actions">
            <button type="button" onClick={resetForm} className="btn btn-secondary">Cancel</button>
            <button type="button" onClick={handleSubmit} className="btn btn-primary assignment-form-submit">
              <Plus size={17} />
              {editingId ? 'Save changes' : 'Create assignment'}
            </button>
          </div>
        </div>
      )}

      <div className="card academic-directory-toolbar assignment-directory-toolbar">
        <div className="academic-directory-summary">
          <h3>Assignment library</h3>
          <p>{filteredAssignments.length} of {assignments.length} assignments</p>
        </div>
        <div className="academic-directory-filters">
          <div className="academic-directory-search">
            <Search size={17} aria-hidden="true" />
            <input
              type="search"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder="Search title, description, module"
              aria-label="Search assignments"
            />
            {searchTerm && (
              <button type="button" onClick={() => setSearchTerm('')} aria-label="Clear assignment search">
                <X size={15} />
              </button>
            )}
          </div>
          <select
            className="academic-directory-select"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            aria-label="Filter assignments by due status"
          >
            <option value="all">All assignments</option>
            <option value="open">Not overdue</option>
            <option value="overdue">Past due</option>
          </select>
        </div>
      </div>

      <div className="assignment-card-grid">
        {filteredAssignments.map((assignment) => {
          const overdue = isOverdue(assignment.dueDate);
          const submissionCount = getSubmissionCount(assignment.id);
          return (
            <article key={assignment.id} className={`card assignment-card ${overdue ? 'assignment-card-overdue' : ''}`}>
              <div className="assignment-card-content">
                <div className="assignment-card-top">
                  <div className="assignment-card-type">
                    <FileText size={16} aria-hidden="true" />
                    <span>Assignment</span>
                  </div>
                  <span className={`assignment-status-badge ${overdue ? 'assignment-status-overdue' : 'assignment-status-active'}`}>
                    <span />
                    {overdue ? 'Past due' : 'Active'}
                  </span>
                  {canManage && (
                    <div className="assignment-card-actions">
                      <button
                        type="button"
                        onClick={() => {
                          setForm(assignment);
                          setEditingId(assignment.id);
                          setShowForm(true);
                        }}
                        className="assignment-action-edit"
                        title={`Edit ${assignment.title}`}
                        aria-label={`Edit ${assignment.title}`}
                      >
                        <Edit size={15} /><span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteAssignment(assignment.id)}
                        className="assignment-action-delete"
                        title={`Delete ${assignment.title}`}
                        aria-label={`Delete ${assignment.title}`}
                      >
                        <Trash2 size={15} /><span>Delete</span>
                      </button>
                    </div>
                  )}
                </div>

                <h3 className="assignment-card-title">{assignment.title || 'Untitled assignment'}</h3>
                <p className="assignment-card-description">{assignment.description || 'No description provided.'}</p>

                <div className="assignment-card-details">
                  <div><BookOpen size={15} aria-hidden="true" /><span>Module</span><strong>{getModuleName(assignment.moduleId)}</strong></div>
                  <div><Calendar size={15} aria-hidden="true" /><span>Due date</span><strong>{assignment.dueDate ? new Date(assignment.dueDate).toLocaleDateString() : 'Not set'}</strong></div>
                  <div><Clock size={15} aria-hidden="true" /><span>Total marks</span><strong>{assignment.totalMarks ?? '—'}</strong></div>
                </div>

                <div className="assignment-card-footer">
                  <div className="assignment-submission-count">
                    <span className="assignment-submission-icon"><FileText size={14} /></span>
                    <span><strong>{submissionCount}</strong> {submissionCount === 1 ? 'submission' : 'submissions'}</span>
                  </div>
                  {assignment.fileUrl && (
                    <a
                      href={assignment.fileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="assignment-resource-link"
                    >
                      <Download size={15} />
                      <span>Open resource</span>
                    </a>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {filteredAssignments.length === 0 && (
        <div className="academic-directory-empty assignment-empty">
          <div><FileText size={23} /></div>
          <h4>{assignments.length ? 'No matching assignments' : 'No assignments yet'}</h4>
          <p>{assignments.length
            ? 'Try another search or due-status filter.'
            : canManage ? 'Create an assignment to organize coursework and deadlines.' : 'Assignments will appear here when they are published.'}</p>
          {assignments.length > 0 && (searchTerm || statusFilter !== 'all') ? (
            <button type="button" onClick={() => { setSearchTerm(''); setStatusFilter('all'); }} className="academic-directory-clear">
              Clear filters
            </button>
          ) : canManage && (
            <button type="button" onClick={() => setShowForm(true)} className="btn btn-primary">
              <Plus size={17} /> Create assignment
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export default AssignmentManagement;

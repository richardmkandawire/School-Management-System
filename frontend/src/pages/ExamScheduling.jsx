import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Edit, Calendar, Clock, FileText, MapPin, Users, Search, Download, X } from 'lucide-react';
import { getCollection, getCollections, saveCollection, DB_KEYS } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { jsPDF } from 'jspdf';

const ExamScheduling = () => {
  const { user } = useAuth();
  const [exams, setExams] = useState([]);
  const [modules, setModules] = useState([]);
  const [classes, setClasses] = useState([]);
  const [courses, setCourses] = useState([]);
  const [students, setStudents] = useState([]);
  const [applications, setApplications] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [examTypeFilter, setExamTypeFilter] = useState('all');
  const [form, setForm] = useState({
    examName: '',
    moduleId: '',
    classId: '',
    examDate: '',
    startTime: '',
    endTime: '',
    duration: '',
    totalMarks: '',
    venue: '',
    examType: 'midterm'
  });

  useEffect(() => {
    loadData().catch((error) => console.error('Unable to load exam data:', error));
  }, []);

  const loadData = async () => {
    const examsKey = 'sms_exams';
    const data = await getCollections([
      examsKey,
      DB_KEYS.MODULES,
      DB_KEYS.CLASSES,
      DB_KEYS.COURSES,
      DB_KEYS.STUDENTS,
      DB_KEYS.APPLICATIONS,
    ]);
    setExams(data[examsKey]);
    setModules(data[DB_KEYS.MODULES]);
    setClasses(data[DB_KEYS.CLASSES]);
    setCourses(data[DB_KEYS.COURSES]);
    setStudents(data[DB_KEYS.STUDENTS]);
    setApplications(data[DB_KEYS.APPLICATIONS]);
  };

  const isTimeOverlap = (aStart, aEnd, bStart, bEnd) => {
    // times in "HH:MM" format
    const toMinutes = (t) => {
      const [h, m] = String(t).split(':').map(Number);
      return (h * 60) + (m || 0);
    };
    const s1 = toMinutes(aStart);
    const e1 = toMinutes(aEnd);
    const s2 = toMinutes(bStart);
    const e2 = toMinutes(bEnd);
    return Math.max(s1, s2) < Math.min(e1, e2);
  };

  const handleSubmit = async () => {
    const examsKey = 'sms_exams';
    const allExams = await getCollection(examsKey);
    let updatedExams;
    const sameDayExams = allExams.filter(e => e.examDate === form.examDate && e.id !== editingId);
    const conflicts = sameDayExams.filter(e =>
      (e.classId === form.classId || e.moduleId === form.moduleId || e.venue === form.venue) &&
      isTimeOverlap(e.startTime, e.endTime, form.startTime, form.endTime)
    );
    if (conflicts.length > 0) {
      alert('Time conflict detected with another exam on the same date for the selected class/module/venue.');
      return;
    }

    if (editingId) {
      updatedExams = allExams.map(e =>
        e.id === editingId ? { ...e, ...form, updatedAt: new Date().toISOString() } : e
      );
    } else {
      const newExam = {
        id: Date.now().toString(),
        ...form,
        createdBy: user.name,
        createdAt: new Date().toISOString(),
        status: 'scheduled'
      };
      updatedExams = [...allExams, newExam];
    }
    await saveCollection(examsKey, updatedExams);
    setExams(updatedExams);

    resetForm();
  };

  const resetForm = () => {
    setForm({
      examName: '',
      moduleId: '',
      classId: '',
      examDate: '',
      startTime: '',
      endTime: '',
      duration: '',
      totalMarks: '',
      venue: '',
      examType: 'midterm'
    });
    setEditingId(null);
    setShowForm(false);
  };

  const deleteExam = async (id) => {
    if (!window.confirm('Delete this exam?')) return;
    const examsKey = 'sms_exams';
    const allExams = await getCollection(examsKey);
    const updatedExams = allExams.filter(e => e.id !== id);
    await saveCollection(examsKey, updatedExams);
    setExams(updatedExams);
  };

  const getModuleName = (id) => {
    const module = modules.find(m => m.id === id);
    return module ? module.moduleName : 'N/A';
  };

  const getClassName = (id) => {
    const cls = classes.find(c => c.id === id);
    return cls ? cls.name : 'N/A';
  };

  const getExamTypeColor = (type) => {
    const colors = {
      midterm: 'bg-blue-100 text-blue-800',
      final: 'bg-purple-100 text-purple-800',
      quiz: 'bg-green-100 text-green-800',
      practical: 'bg-orange-100 text-orange-800'
    };
    return colors[type] || 'bg-gray-100 text-gray-800';
  };

  const getExamStatus = (exam) => {
    const now = new Date();
    const startsAt = new Date(`${exam.examDate}T${exam.startTime || '00:00'}`);
    if (startsAt > now) return 'upcoming';
    if (exam.endTime && new Date(`${exam.examDate}T${exam.endTime}`) >= now) return 'in-progress';
    return 'completed';
  };

  const canManage = user.role === 'admin' || user.role === 'teacher' || user.role === 'hod';
  const isStudent = (user?.role || '').toLowerCase() === 'student';

  const displayedExams = (() => {
    if (!isStudent) return exams;
    try {
      const email = (user?.email || '').toLowerCase();
      const student = students.find(s => (s.email || '').toLowerCase() === email);
      if (!student) return [];
      const app = applications.find(a => a.applicationId === student.applicationId);
      if (!app) return [];
      if (app.courseId) {
        const moduleIds = modules.filter(m => String(m.courseId) === String(app.courseId)).map(m => m.id);
        return exams.filter(e => moduleIds.includes(e.moduleId));
      }
      if (student.courseName) {
        const course = courses.find(c => (c.courseName || '').toLowerCase() === (student.courseName || '').toLowerCase());
        if (course) {
          const moduleIds = modules.filter(m => String(m.courseId) === String(course.id)).map(m => m.id);
          return exams.filter(e => moduleIds.includes(e.moduleId));
        }
      }
      return [];
    } catch {
      return [];
    }
  })();

  const filteredExams = displayedExams.filter((exam) => {
    const query = searchTerm.trim().toLowerCase();
    const searchableText = [
      exam.examName,
      getModuleName(exam.moduleId),
      getClassName(exam.classId),
      exam.venue,
    ].filter(Boolean).join(' ').toLowerCase();
    return (!query || searchableText.includes(query)) &&
      (examTypeFilter === 'all' || exam.examType === examTypeFilter);
  });

  const examsByMonth = filteredExams.reduce((acc, exam) => {
    const month = new Date(exam.examDate).toLocaleDateString('en-US', { year: 'numeric', month: 'long' });
    if (!acc[month]) acc[month] = [];
    acc[month].push(exam);
    return acc;
  }, {});

  const exportSchedulePdf = () => {
    if (filteredExams.length === 0) {
      alert('No exams to export.');
      return;
    }
    const doc = new jsPDF();
    doc.setFontSize(18);
    doc.text('Exam Schedule', 105, 16, { align: 'center' });
    doc.setFontSize(12);
    let y = 28;
    const lineH = 6;
    const byMonth = examsByMonth;
    Object.keys(byMonth).forEach((month) => {
      if (y > 270) { doc.addPage(); y = 20; }
      doc.setFont(undefined, 'bold');
      doc.text(month, 20, y); y += lineH;
      doc.setFont(undefined, 'normal');
      byMonth[month].forEach(exam => {
        const moduleName = getModuleName(exam.moduleId);
        const className = getClassName(exam.classId);
        const dateStr = new Date(exam.examDate).toLocaleDateString();
        const line = `${dateStr} • ${exam.startTime}-${exam.endTime} • ${moduleName} • ${className} • ${exam.venue} • ${exam.totalMarks} marks`;
        if (y > 280) { doc.addPage(); y = 20; }
        doc.text(line, 20, y);
        y += lineH;
      });
      y += lineH;
    });
    doc.save('Exam_Schedule.pdf');
  };

  return (
    <div className="page exam-scheduling-page">
      <div className="page-header">
        <div>
          <h2 className="page-title">Exam Scheduling</h2>
          <p className="page-subtitle">Plan assessments, venues, and examination sessions.</p>
        </div>
        <div className="exam-page-actions">
          {canManage && (
            <button
              type="button"
              onClick={() => {
                if (showForm) {
                  resetForm();
                  return;
                }
                setEditingId(null);
                setForm({
                  examName: '',
                  moduleId: '',
                  classId: '',
                  examDate: '',
                  startTime: '',
                  endTime: '',
                  duration: '',
                  totalMarks: '',
                  venue: '',
                  examType: 'midterm'
                });
                setShowForm(true);
              }}
              className={`btn ${showForm ? 'btn-secondary' : 'btn-primary'}`}
            >
              {showForm ? <X size={18} /> : <Plus size={18} />}
              <span>{showForm ? 'Close form' : 'Schedule exam'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={exportSchedulePdf}
            className="btn btn-secondary exam-export-button"
          >
            <Download size={18} />
            <span>Export PDF</span>
          </button>
        </div>
      </div>

      {showForm && canManage && (
        <div className="card exam-form-card mb-6">
          <div className="exam-form-heading">
            <div className="exam-form-icon"><Calendar size={20} /></div>
            <div>
              <h3>{editingId ? 'Edit exam schedule' : 'Schedule a new exam'}</h3>
              <p>Set the assessment, timing, and venue details.</p>
            </div>
            <button type="button" onClick={resetForm} className="exam-form-close" aria-label="Close exam form">
              <X size={18} />
            </button>
          </div>

          <div className="exam-form-grid">
            <label className="exam-form-field exam-form-field-wide">
              <span>Exam name</span>
              <input type="text" placeholder="e.g. Semester 1 Mathematics" value={form.examName} onChange={(e) => setForm({ ...form, examName: e.target.value })} />
            </label>
            <label className="exam-form-field">
              <span>Module</span>
              <select value={form.moduleId} onChange={(e) => setForm({ ...form, moduleId: e.target.value })}>
                <option value="">Select module</option>
                {modules.map(m => <option key={m.id} value={m.id}>{m.moduleName}</option>)}
              </select>
            </label>
            <label className="exam-form-field">
              <span>Class</span>
              <select value={form.classId} onChange={(e) => setForm({ ...form, classId: e.target.value })}>
                <option value="">Select class</option>
                {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </label>
            <label className="exam-form-field">
              <span>Assessment type</span>
              <select value={form.examType} onChange={(e) => setForm({ ...form, examType: e.target.value })}>
                <option value="midterm">Midterm</option>
                <option value="final">Final exam</option>
                <option value="quiz">Quiz</option>
                <option value="practical">Practical</option>
              </select>
            </label>
            <label className="exam-form-field">
              <span>Exam date</span>
              <input type="date" value={form.examDate} onChange={(e) => setForm({ ...form, examDate: e.target.value })} />
            </label>
            <label className="exam-form-field">
              <span>Start time</span>
              <input type="time" value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} />
            </label>
            <label className="exam-form-field">
              <span>End time</span>
              <input type="time" value={form.endTime} onChange={(e) => setForm({ ...form, endTime: e.target.value })} />
            </label>
            <label className="exam-form-field">
              <span>Duration <small>Optional</small></span>
              <input type="text" placeholder="e.g. 2 hours" value={form.duration} onChange={(e) => setForm({ ...form, duration: e.target.value })} />
            </label>
            <label className="exam-form-field">
              <span>Total marks</span>
              <input type="number" min="0" placeholder="e.g. 100" value={form.totalMarks} onChange={(e) => setForm({ ...form, totalMarks: e.target.value })} />
            </label>
            <label className="exam-form-field">
              <span>Venue</span>
              <input type="text" placeholder="e.g. Main Hall" value={form.venue} onChange={(e) => setForm({ ...form, venue: e.target.value })} />
            </label>
          </div>

          <div className="exam-form-actions">
            <button type="button" onClick={resetForm} className="btn btn-secondary">Cancel</button>
            <button type="button" onClick={handleSubmit} className="btn btn-primary exam-form-submit">
              <Calendar size={17} />
              {editingId ? 'Save changes' : 'Schedule exam'}
            </button>
          </div>
        </div>
      )}

      <div className="card academic-directory-toolbar exam-directory-toolbar">
        <div className="academic-directory-summary">
          <h3>Exam schedule</h3>
          <p>{filteredExams.length} of {displayedExams.length} examinations</p>
        </div>
        <div className="academic-directory-filters">
          <div className="academic-directory-search">
            <Search size={17} aria-hidden="true" />
            <input
              type="search"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder="Search exam, module, class, venue"
              aria-label="Search exams"
            />
            {searchTerm && (
              <button type="button" onClick={() => setSearchTerm('')} aria-label="Clear exam search">
                <X size={15} />
              </button>
            )}
          </div>
          <select
            className="academic-directory-select"
            value={examTypeFilter}
            onChange={(event) => setExamTypeFilter(event.target.value)}
            aria-label="Filter exams by type"
          >
            <option value="all">All exam types</option>
            <option value="midterm">Midterm</option>
            <option value="final">Final</option>
            <option value="quiz">Quiz</option>
            <option value="practical">Practical</option>
          </select>
        </div>
      </div>

      {Object.keys(examsByMonth).length > 0 ? (
        Object.keys(examsByMonth).map(month => (
          <div key={month} className="mb-8">
            <div className="exam-month-heading">
              <div><Calendar size={20} /><h3>{month}</h3></div>
              <span>{examsByMonth[month].length} {examsByMonth[month].length === 1 ? 'exam' : 'exams'}</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {examsByMonth[month].map(exam => {
                const status = getExamStatus(exam);
                return (
                <article
                  key={exam.id}
                  className={`card exam-card ${status === 'upcoming' ? 'exam-card-upcoming' : status === 'in-progress' ? 'exam-card-in-progress' : ''
                    }`}
                >
                  <div className="exam-card-content">
                    <div className="exam-card-top">
                      <div className="exam-card-badges">
                        <span className={`exam-type-badge ${getExamTypeColor(exam.examType)}`}>
                          <FileText size={13} aria-hidden="true" />
                          {exam.examType}
                        </span>
                        <span className={`exam-status-badge exam-status-${status}`}>
                          <span />
                          {status === 'in-progress' ? 'In progress' : status === 'upcoming' ? 'Upcoming' : 'Completed'}
                        </span>
                      </div>
                      {canManage && (
                        <div className="exam-card-actions">
                          <button
                            type="button"
                            onClick={() => {
                              setForm(exam);
                              setEditingId(exam.id);
                              setShowForm(true);
                            }}
                            className="exam-action-edit"
                            title={`Edit ${exam.examName}`}
                            aria-label={`Edit ${exam.examName}`}
                          >
                            <Edit size={16} />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteExam(exam.id)}
                            className="exam-action-delete"
                            title={`Delete ${exam.examName}`}
                            aria-label={`Delete ${exam.examName}`}
                          >
                            <Trash2 size={16} />
                            <span>Delete</span>
                          </button>
                        </div>
                      )}
                    </div>

                    <h4 className="exam-card-title">{exam.examName}</h4>

                    <div className="exam-card-details">
                      <div><FileText size={15} aria-hidden="true" /><span>Module</span><strong>{getModuleName(exam.moduleId)}</strong></div>
                      <div><Users size={15} aria-hidden="true" /><span>Class</span><strong>{getClassName(exam.classId)}</strong></div>
                      <div><Calendar size={15} aria-hidden="true" /><span>Date</span><strong>{new Date(exam.examDate).toLocaleDateString()}</strong></div>
                      <div><Clock size={15} aria-hidden="true" /><span>Time</span><strong>{exam.startTime} - {exam.endTime}</strong></div>
                      <div><MapPin size={15} aria-hidden="true" /><span>Venue</span><strong>{exam.venue || 'Not set'}</strong></div>
                    </div>

                    <div className="exam-card-footer">
                      <div className="exam-card-mark-total">
                        <span>Maximum marks</span>
                        <strong>{exam.totalMarks ?? '—'}</strong>
                      </div>
                      <div className="exam-card-duration">
                        <Clock size={14} aria-hidden="true" />
                        <span>{exam.duration || 'Duration not set'}</span>
                      </div>
                    </div>
                  </div>
                </article>
                );
              })}
            </div>
          </div>
        ))
      ) : (
        <div className="academic-directory-empty">
          <div><Calendar size={23} /></div>
          <h4>{displayedExams.length ? 'No matching exams' : 'No exams scheduled yet'}</h4>
          <p>{displayedExams.length
            ? 'Try another search or exam type.'
            : canManage ? 'Schedule an exam to get the academic calendar started.' : 'Scheduled examinations will appear here.'}</p>
          {displayedExams.length > 0 && (searchTerm || examTypeFilter !== 'all') ? (
            <button type="button" onClick={() => { setSearchTerm(''); setExamTypeFilter('all'); }} className="academic-directory-clear">
              Clear filters
            </button>
          ) : canManage && (
            <button type="button" onClick={() => setShowForm(true)} className="btn btn-primary">
              <Plus size={17} /> Schedule exam
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export default ExamScheduling;

import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Edit, Calendar, Clock, FileText, MapPin, Users } from 'lucide-react';
import { getData, saveData, DB_KEYS } from '../utils/database';
import { useAuth } from '../context/AuthContext';
import { jsPDF } from 'jspdf';

const ExamScheduling = () => {
  const { user } = useAuth();
  const [exams, setExams] = useState([]);
  const [modules, setModules] = useState([]);
  const [classes, setClasses] = useState([]);
  const [courses, setCourses] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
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
    loadData();
  }, []);

  const loadData = () => {
    const examsKey = 'sms_exams';
    if (!localStorage.getItem(examsKey)) {
      localStorage.setItem(examsKey, JSON.stringify([]));
    }
    setExams(getData(examsKey));
    setModules(getData(DB_KEYS.MODULES));
    setClasses(getData(DB_KEYS.CLASSES));
    setCourses(getData(DB_KEYS.COURSES));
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

  const handleSubmit = () => {
    const examsKey = 'sms_exams';
    const allExams = getData(examsKey);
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
      const updated = allExams.map(e =>
        e.id === editingId ? { ...e, ...form, updatedAt: new Date().toISOString() } : e
      );
      saveData(examsKey, updated);
    } else {
      const newExam = {
        id: Date.now().toString(),
        ...form,
        createdBy: user.name,
        createdAt: new Date().toISOString(),
        status: 'scheduled'
      };
      allExams.push(newExam);
      saveData(examsKey, allExams);
    }

    resetForm();
    loadData();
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

  const deleteExam = (id) => {
    if (!window.confirm('Delete this exam?')) return;
    const examsKey = 'sms_exams';
    const allExams = getData(examsKey);
    saveData(examsKey, allExams.filter(e => e.id !== id));
    loadData();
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

  const isUpcoming = (date) => {
    return new Date(date) > new Date();
  };

  const canManage = user.role === 'admin' || user.role === 'teacher' || user.role === 'hod';
  const isStudent = (user?.role || '').toLowerCase() === 'student';

  const displayedExams = (() => {
    if (!isStudent) return exams;
    try {
      const students = getData(DB_KEYS.STUDENTS);
      const apps = getData(DB_KEYS.APPLICATIONS);
      const email = (user?.email || '').toLowerCase();
      const student = students.find(s => (s.email || '').toLowerCase() === email);
      if (!student) return [];
      const app = apps.find(a => a.applicationId === student.applicationId);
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

  // Group exams by month
  const examsByMonth = displayedExams.reduce((acc, exam) => {
    const month = new Date(exam.examDate).toLocaleDateString('en-US', { year: 'numeric', month: 'long' });
    if (!acc[month]) acc[month] = [];
    acc[month].push(exam);
    return acc;
  }, {});

  const exportSchedulePdf = () => {
    if (displayedExams.length === 0) {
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
    Object.keys(byMonth).forEach((month, idx) => {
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
    <div className="page">
      <div className="page-header">
        <div>
          <h2 className="page-title">Exam Scheduling</h2>
          <p className="page-subtitle">Schedule and manage examinations</p>
        </div>
        <div className="flex items-center gap-2">
          {canManage && (
            <button
              onClick={() => setShowForm(!showForm)}
              className="bg-indigo-600 text-white px-4 py-2 rounded-lg flex items-center space-x-2 hover:bg-indigo-700 transition shadow-md"
            >
              <Plus size={20} />
              <span>Schedule Exam</span>
            </button>
          )}
          <button
            onClick={exportSchedulePdf}
            className="bg-gray-800 text-white px-4 py-2 rounded-lg flex items-center space-x-2 hover:bg-gray-900 transition shadow-md"
          >
            <FileText size={20} />
            <span>Export Schedule</span>
          </button>
        </div>
      </div>

      {showForm && canManage && (
        <div className="bg-white p-6 rounded-xl shadow-lg border-2 border-indigo-100 mb-6">
          <h3 className="font-bold mb-4 text-lg text-indigo-600">
            {editingId ? 'Edit Exam' : 'Schedule New Exam'}
          </h3>
          <div className="grid grid-cols-3 gap-4">
            <input
              type="text"
              placeholder="Exam Name"
              value={form.examName}
              onChange={(e) => setForm({ ...form, examName: e.target.value })}
              className="px-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 col-span-3"
            />
            <select
              value={form.moduleId}
              onChange={(e) => setForm({ ...form, moduleId: e.target.value })}
              className="px-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500"
            >
              <option value="">Select Module</option>
              {modules.map(m => (
                <option key={m.id} value={m.id}>{m.moduleName}</option>
              ))}
            </select>
            <select
              value={form.classId}
              onChange={(e) => setForm({ ...form, classId: e.target.value })}
              className="px-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500"
            >
              <option value="">Select Class</option>
              {classes.map(c => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
            <select
              value={form.examType}
              onChange={(e) => setForm({ ...form, examType: e.target.value })}
              className="px-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500"
            >
              <option value="midterm">Midterm</option>
              <option value="final">Final Exam</option>
              <option value="quiz">Quiz</option>
              <option value="practical">Practical</option>
            </select>
            <input
              type="date"
              value={form.examDate}
              onChange={(e) => setForm({ ...form, examDate: e.target.value })}
              className="px-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500"
            />
            <input
              type="time"
              placeholder="Start Time"
              value={form.startTime}
              onChange={(e) => setForm({ ...form, startTime: e.target.value })}
              className="px-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500"
            />
            <input
              type="time"
              placeholder="End Time"
              value={form.endTime}
              onChange={(e) => setForm({ ...form, endTime: e.target.value })}
              className="px-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500"
            />
            <input
              type="text"
              placeholder="Duration (e.g., 2 hours)"
              value={form.duration}
              onChange={(e) => setForm({ ...form, duration: e.target.value })}
              className="px-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500"
            />
            <input
              type="number"
              placeholder="Total Marks"
              value={form.totalMarks}
              onChange={(e) => setForm({ ...form, totalMarks: e.target.value })}
              className="px-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500"
            />
            <input
              type="text"
              placeholder="Venue (e.g., Hall A)"
              value={form.venue}
              onChange={(e) => setForm({ ...form, venue: e.target.value })}
              className="px-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <div className="flex space-x-2 mt-4">
            <button
              onClick={handleSubmit}
              className="bg-indigo-600 text-white px-8 py-2 rounded-lg hover:bg-indigo-700 transition shadow-md"
            >
              {editingId ? 'Update Exam' : 'Schedule Exam'}
            </button>
            <button
              onClick={resetForm}
              className="bg-gray-300 text-gray-700 px-6 py-2 rounded-lg hover:bg-gray-400 transition"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Exam Calendar View */}
      {Object.keys(examsByMonth).length > 0 ? (
        Object.keys(examsByMonth).map(month => (
          <div key={month} className="mb-8">
            <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center">
              <Calendar className="mr-2 text-indigo-600" size={24} />
              {month}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {examsByMonth[month].map(exam => (
                <div
                  key={exam.id}
                  className={`bg-blue-600 text-white rounded-xl shadow-md border-l-4 hover:shadow-lg transition ${isUpcoming(exam.examDate) ? 'border-green-400' : 'border-blue-400'
                    }`}
                >
                  <div className="p-6">
                    <div className="flex justify-between items-start mb-4">
                      <span className="px-3 py-1 rounded-full text-xs font-bold uppercase bg-white/20 text-white">
                        {exam.examType}
                      </span>
                      {canManage && (
                        <div className="flex space-x-2">
                          <button
                            onClick={() => {
                              setForm(exam);
                              setEditingId(exam.id);
                              setShowForm(true);
                            }}
                            className="text-white hover:text-blue-200"
                          >
                            <Edit size={16} />
                          </button>
                          <button
                            onClick={() => deleteExam(exam.id)}
                            className="text-red-200 hover:text-red-100"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      )}
                    </div>

                    <h4 className="font-bold text-lg mb-2 text-white">{exam.examName}</h4>

                    <div className="space-y-2 text-sm">
                      <div className="flex items-center text-white/80">
                        <FileText size={16} className="mr-2 text-white" />
                        <span className="font-medium text-white">{getModuleName(exam.moduleId)}</span>
                      </div>
                      <div className="flex items-center text-white/80">
                        <Users size={16} className="mr-2 text-white" />
                        <span className="text-white">{getClassName(exam.classId)}</span>
                      </div>
                      <div className="flex items-center text-white/80">
                        <Calendar size={16} className="mr-2 text-white" />
                        <span className="font-semibold text-white">{new Date(exam.examDate).toLocaleDateString()}</span>
                      </div>
                      <div className="flex items-center text-white/80">
                        <Clock size={16} className="mr-2 text-white" />
                        <span className="text-white">{exam.startTime} - {exam.endTime} ({exam.duration})</span>
                      </div>
                      <div className="flex items-center text-white/80">
                        <MapPin size={16} className="mr-2 text-white" />
                        <span className="text-white">{exam.venue}</span>
                      </div>
                    </div>

                    <div className="mt-4 pt-4 border-t flex justify-between items-center">
                      <span className="text-sm font-bold text-white">
                        Total: {exam.totalMarks} marks
                      </span>
                      {isUpcoming(exam.examDate) && (
                        <span className="px-3 py-1 bg-white/20 text-white rounded-full text-xs font-semibold">
                          Upcoming
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))
      ) : (
        <div className="text-center py-16 bg-blue-600 text-white rounded-xl shadow-sm">
          <Calendar size={64} className="mx-auto mb-4 text-white/50" />
          <p className="text-white text-lg">No exams scheduled yet</p>
          {canManage && <p className="text-sm text-white/80 mt-2">Click "Schedule Exam" to get started</p>}
        </div>
      )}
    </div>
  );
};

export default ExamScheduling;

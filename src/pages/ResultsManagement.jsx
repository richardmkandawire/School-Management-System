import React, { useState } from 'react';
import { FileText, Plus, Search, Edit, Trash2, Award, TrendingUp, TrendingDown, Minus } from 'lucide-react';
import jsPDF from 'jspdf';

const DB_KEYS = {
  STUDENTS: 'sms_students',
  COURSES: 'sms_courses',
  CLASSES: 'sms_classes',
  RESULTS: 'sms_results',
  ASSESSMENTS: 'sms_assessments'
};

const ResultsManagement = () => {
  const [activeTab, setActiveTab] = useState('results');
  const [results, setResults] = useState(() => JSON.parse(localStorage.getItem(DB_KEYS.RESULTS) || '[]'));
  const [assessments, setAssessments] = useState(() => JSON.parse(localStorage.getItem(DB_KEYS.ASSESSMENTS) || '[]'));
  const [students] = useState(() => JSON.parse(localStorage.getItem(DB_KEYS.STUDENTS) || '[]'));
  const [courses] = useState(() => JSON.parse(localStorage.getItem(DB_KEYS.COURSES) || '[]'));
  const [classes] = useState(() => JSON.parse(localStorage.getItem(DB_KEYS.CLASSES) || '[]'));
  const [searchTerm, setSearchTerm] = useState('');
  const [filterClass, setFilterClass] = useState('');
  const [filterCourse, setFilterCourse] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [modalType, setModalType] = useState('');
  const [editingItem, setEditingItem] = useState(null);
  const [formData, setFormData] = useState({});
  const [selectedStudentId, setSelectedStudentId] = useState('');

  // removed effect; use lazy initializers for state

  const saveResults = (data) => {
    localStorage.setItem(DB_KEYS.RESULTS, JSON.stringify(data));
    setResults(data);
  };

  const saveAssessments = (data) => {
    localStorage.setItem(DB_KEYS.ASSESSMENTS, JSON.stringify(data));
    setAssessments(data);
  };

  const handleInputChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmit = () => {
    if (modalType === 'result') {
      const result = {
        id: editingItem?.id || new Date().getTime().toString(),
        studentId: formData.studentId,
        courseId: formData.courseId,
        classId: formData.classId,
        semester: formData.semester,
        academicYear: formData.academicYear,
        totalScore: parseFloat(formData.totalScore),
        finalGrade: calculateGrade(parseFloat(formData.totalScore)),
        remarks: formData.remarks || '',
        createdAt: editingItem?.createdAt || new Date().toISOString()
      };
      editingItem ? saveResults(results.map(r => r.id === editingItem.id ? result : r)) : saveResults([...results, result]);
    } else {
      const assessment = {
        id: editingItem?.id || new Date().getTime().toString(),
        name: formData.name,
        courseId: formData.courseId,
        classId: formData.classId,
        semester: formData.semester,
        type: formData.type,
        maxScore: parseFloat(formData.maxScore),
        weight: parseFloat(formData.weight),
        date: formData.date,
        createdAt: editingItem?.createdAt || new Date().toISOString()
      };
      editingItem ? saveAssessments(assessments.map(a => a.id === editingItem.id ? assessment : a)) : saveAssessments([...assessments, assessment]);
    }
    setShowModal(false);
    setEditingItem(null);
    setFormData({});
  };

  const openModal = (type, item = null) => {
    setModalType(type);
    setEditingItem(item);
    setFormData(item || {});
    setShowModal(true);
  };

  const deleteItem = (type, id) => {
    if (confirm('Delete this item?')) {
      type === 'result' ? saveResults(results.filter(r => r.id !== id)) : saveAssessments(assessments.filter(a => a.id !== id));
    }
  };

  const calculateGrade = (score) => score >= 90 ? 'A+' : score >= 80 ? 'A' : score >= 70 ? 'B' : score >= 60 ? 'C' : score >= 50 ? 'D' : 'F';

  const getGradeColor = (grade) => ({
    'A+': 'text-green-600 bg-green-50',
    'A': 'text-green-600 bg-green-50',
    'B': 'text-blue-600 bg-blue-50',
    'C': 'text-yellow-600 bg-yellow-50',
    'D': 'text-orange-600 bg-orange-50',
    'F': 'text-red-600 bg-red-50'
  }[grade] || 'text-gray-600 bg-gray-50');

  const getName = (arr, id, field = 'name') => arr.find(item => item.id === id)?.[field] || 'Unknown';
  const getStudentName = (id) => {
    const s = students.find(st => st.id === id);
    if (!s) return 'Unknown';
    return s.name || `${s.firstName || ''} ${s.lastName || ''}`.trim() || 'Unknown';
  };

  const gradeToPoints = (grade) => {
    switch (grade) {
      case 'A+':
      case 'A':
        return 4.0;
      case 'B':
        return 3.0;
      case 'C':
        return 2.0;
      case 'D':
        return 1.0;
      case 'F':
      default:
        return 0.0;
    }
  };

  const computeGPA = (studentId, semester = null) => {
    const rs = results.filter(r => r.studentId === studentId && (semester ? r.semester === semester : true));
    if (rs.length === 0) return 0.0;
    const points = rs.map(r => gradeToPoints(r.finalGrade));
    const avg = points.reduce((a, b) => a + b, 0) / points.length;
    return Number(avg.toFixed(2));
  };

  const generateTranscript = (studentId) => {
    if (!studentId) {
      alert('Select a student first.');
      return;
    }
    const s = students.find(st => st.id === studentId);
    const rs = results.filter(r => r.studentId === studentId).sort((a, b) => {
      if (a.academicYear === b.academicYear) return (a.semester || 0) - (b.semester || 0);
      return String(a.academicYear).localeCompare(String(b.academicYear));
    });
    const overallGPA = computeGPA(studentId);

    const doc = new jsPDF();
    let y = 20;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(18);
    doc.text('Official Transcript', 105, y, { align: 'center' });
    y += 12;

    doc.setFontSize(12);
    doc.setFont('helvetica', 'normal');
    doc.text(`Name: ${getStudentName(studentId)}`, 20, y); y += 6;
    doc.text(`Student ID: ${s?.studentId || '-'}`, 20, y); y += 6;
    doc.text(`Program/Course: ${s?.courseName || '-'}`, 20, y); y += 10;

    doc.setFont('helvetica', 'bold');
    doc.text('Semester  Course                Class           Score   Grade   Points', 20, y); y += 6;
    doc.setFont('helvetica', 'normal');
    rs.forEach(r => {
      const row = [
        `Sem ${r.semester || '-'}`.padEnd(8),
        `${getName(courses, r.courseId)}`.padEnd(20),
        `${getName(classes, r.classId)}`.padEnd(15),
        `${r.totalScore ?? '-'}`.toString().padEnd(7),
        `${r.finalGrade ?? '-'}`.padEnd(7),
        `${gradeToPoints(r.finalGrade)}`.padEnd(6)
      ].join('  ');
      doc.text(row, 20, y);
      y += 6;
      if (y > 270) { doc.addPage(); y = 20; }
    });
    y += 8;
    doc.setFont('helvetica', 'bold');
    doc.text(`Overall GPA: ${overallGPA}`, 20, y); y += 10;
    doc.setFont('helvetica', 'normal');
    doc.text(`Issued on: ${new Date().toLocaleDateString()}`, 20, y);

    doc.save(`transcript_${s?.studentId || studentId}.pdf`);
  };

  const filtered = activeTab === 'results' 
    ? results.filter(r => (searchTerm === '' || getStudentName(r.studentId).toLowerCase().includes(searchTerm.toLowerCase())) && (filterClass === '' || r.classId === filterClass) && (filterCourse === '' || r.courseId === filterCourse))
    : assessments.filter(a => (searchTerm === '' || a.name.toLowerCase().includes(searchTerm.toLowerCase())) && (filterClass === '' || a.classId === filterClass) && (filterCourse === '' || a.courseId === filterCourse));

  const stats = (() => {
    if (results.length === 0) return { avg: 0, highest: 0, lowest: 0, passRate: 0 };
    const scores = results.map(r => r.totalScore);
    return {
      avg: (scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(1),
      highest: Math.max(...scores),
      lowest: Math.min(...scores),
      passRate: ((results.filter(r => r.totalScore >= 50).length / results.length) * 100).toFixed(1)
    };
  })();

  return (
    <div className="page">
      <div className="max-w-7xl mx-auto">
        <div className="card mb-6">
          <div className="page-header">
            <div>
              <h1 className="page-title flex items-center gap-2">
                <FileText className="w-8 h-8 text-indigo-600" />
                Results Management
              </h1>
              <p className="page-subtitle">Manage student results and assessments</p>
            </div>
            <button onClick={() => openModal(activeTab === 'results' ? 'result' : 'assessment')} className="btn btn-primary">
              <Plus className="w-5 h-5" />
              Add {activeTab === 'results' ? 'Result' : 'Assessment'}
            </button>
          </div>
          <div className="flex gap-4 border-b">
            {['results', 'assessments', 'transcripts'].map(tab => (
              <button key={tab} onClick={() => setActiveTab(tab)} className={`pb-3 px-4 font-medium ${activeTab === tab ? 'border-b-2 border-indigo-600 text-indigo-600' : 'text-gray-600'}`}>
                {tab.charAt(0).toUpperCase() + tab.slice(1)}
              </button>
            ))}
          </div>
        </div>

        {activeTab === 'results' && (
          <div className="grid grid-cols-4 gap-4 mb-6">
            {[
              { label: 'Average', value: `${stats.avg}%`, icon: Minus, color: 'blue' },
              { label: 'Highest', value: `${stats.highest}%`, icon: TrendingUp, color: 'green' },
              { label: 'Lowest', value: `${stats.lowest}%`, icon: TrendingDown, color: 'red' },
              { label: 'Pass Rate', value: `${stats.passRate}%`, icon: Award, color: 'indigo' }
            ].map((stat, i) => (
              <div key={i} className="card">
                <div className="flex justify-between">
                  <div>
                    <p className="text-gray-600 text-sm">{stat.label}</p>
                    <p className="text-2xl font-bold" style={{ color: stat.color === 'green' ? '#16a34a' : stat.color === 'red' ? '#dc2626' : '#3b82f6' }}>{stat.value}</p>
                  </div>
                  <stat.icon className="w-10 h-10" style={{ color: stat.color === 'green' ? '#16a34a' : stat.color === 'red' ? '#dc2626' : '#3b82f6' }} />
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'transcripts' && (
          <div className="card mb-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="label">Select Student</label>
                <select
                  value={selectedStudentId}
                  onChange={(e) => setSelectedStudentId(e.target.value)}
                  className="field"
                >
                  <option value="">Choose...</option>
                  {students.map(s => (
                    <option key={s.id} value={s.id}>{s.name || `${s.firstName || ''} ${s.lastName || ''}`.trim()} ({s.studentId})</option>
                  ))}
                </select>
              </div>
              <div className="flex items-end">
                <button
                  onClick={() => generateTranscript(selectedStudentId)}
                  className="btn btn-primary"
                  disabled={!selectedStudentId}
                >
                  <FileText className="w-5 h-5" />
                  Generate Transcript (PDF)
                </button>
              </div>
            </div>
            {selectedStudentId && (
              <div className="mt-6">
                <div className="flex items-center gap-6 mb-4">
                  <div className="card">
                    <span className="text-sm text-gray-600">Overall GPA</span>
                    <p className="text-2xl font-bold" style={{ color: '#4f46e5' }}>{computeGPA(selectedStudentId)}</p>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gray-50">
                      <tr>
                        {['Semester', 'Course', 'Class', 'Score', 'Grade', 'Points'].map(h => (
                          <th key={h} className="px-6 py-4 text-left text-xs font-medium text-gray-600 uppercase">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {results.filter(r => r.studentId === selectedStudentId).map(r => (
                        <tr key={r.id} className="hover:bg-gray-50">
                          <td className="px-6 py-4">Sem {r.semester}</td>
                          <td className="px-6 py-4">{getName(courses, r.courseId)}</td>
                          <td className="px-6 py-4">{getName(classes, r.classId)}</td>
                          <td className="px-6 py-4 font-semibold">{r.totalScore}%</td>
                          <td className="px-6 py-4">{r.finalGrade}</td>
                          <td className="px-6 py-4">{gradeToPoints(r.finalGrade)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        <div className="card mb-6">
          <div className="grid grid-cols-3 gap-4">
            <div className="relative">
              <Search style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)' }} className="w-5 h-5 text-gray-500" />
              <input type="text" placeholder="Search..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="w-full pl-10 pr-4 py-2 border rounded-lg" />
            </div>
            <select value={filterClass} onChange={(e) => setFilterClass(e.target.value)} className="field">
              <option value="">All Classes</option>
              {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <select value={filterCourse} onChange={(e) => setFilterCourse(e.target.value)} className="field">
              <option value="">All Courses</option>
              {courses.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
        </div>

        <div className="card">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                {activeTab === 'results' 
                  ? ['Student', 'Course', 'Class', 'Semester', 'Score', 'Grade', 'Actions'].map(h => <th key={h} className="px-6 py-4 text-left text-xs font-medium text-gray-600 uppercase">{h}</th>)
                  : ['Name', 'Course', 'Type', 'Max Score', 'Weight', 'Date', 'Actions'].map(h => <th key={h} className="px-6 py-4 text-left text-xs font-medium text-gray-600 uppercase">{h}</th>)
                }
              </tr>
            </thead>
            <tbody className="divide-y">
              {activeTab === 'results' ? filtered.map(r => (
                <tr key={r.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4">{getStudentName(r.studentId)}</td>
                  <td className="px-6 py-4">{getName(courses, r.courseId)}</td>
                  <td className="px-6 py-4">{getName(classes, r.classId)}</td>
                  <td className="px-6 py-4">Sem {r.semester}</td>
                  <td className="px-6 py-4 font-semibold">{r.totalScore}%</td>
                  <td className="px-6 py-4"><span className="px-3 py-1 rounded-full text-sm font-semibold" style={{ backgroundColor: '#eef2ff', color: '#4f46e5' }}>{r.finalGrade}</span></td>
                  <td className="px-6 py-4">
                    <div className="flex gap-2">
                      <button onClick={() => openModal('result', r)} className="btn"><Edit className="w-4 h-4" /></button>
                      <button onClick={() => deleteItem('result', r.id)} className="btn"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  </td>
                </tr>
              )) : filtered.map(a => (
                <tr key={a.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 font-medium">{a.name}</td>
                  <td className="px-6 py-4">{getName(courses, a.courseId)}</td>
                  <td className="px-6 py-4"><span className="px-2 py-1 rounded text-xs" style={{ backgroundColor: '#dbeafe', color: '#1e40af' }}>{a.type}</span></td>
                  <td className="px-6 py-4">{a.maxScore}</td>
                  <td className="px-6 py-4">{a.weight}%</td>
                  <td className="px-6 py-4">{new Date(a.date).toLocaleDateString()}</td>
                  <td className="px-6 py-4">
                    <div className="flex gap-2">
                      <button onClick={() => openModal('assessment', a)} className="btn"><Edit className="w-4 h-4" /></button>
                      <button onClick={() => deleteItem('assessment', a.id)} className="btn"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filtered.length === 0 && <div className="text-center py-4 text-gray-500">No data found</div>}
        </div>

        {showModal && (
          <div className="fixed inset-0 flex items-center justify-center p-4 z-50" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
            <div className="card" style={{ maxWidth: '640px', width: '100%', maxHeight: '90vh', overflowY: 'auto' }}>
              <h2 className="text-2xl font-bold mb-6">{editingItem ? 'Edit' : 'Add'} {modalType === 'result' ? 'Result' : 'Assessment'}</h2>
              <div className="space-y-4">
                {modalType === 'result' ? (
                  <>
                    <select value={formData.studentId || ''} onChange={(e) => handleInputChange('studentId', e.target.value)} className="field">
                      <option value="">Select Student</option>
                      {students.map(s => <option key={s.id} value={s.id}>{s.firstName} {s.lastName}</option>)}
                    </select>
                    <select value={formData.courseId || ''} onChange={(e) => handleInputChange('courseId', e.target.value)} className="field">
                      <option value="">Select Course</option>
                      {courses.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                    <select value={formData.classId || ''} onChange={(e) => handleInputChange('classId', e.target.value)} className="field">
                      <option value="">Select Class</option>
                      {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                    <div className="grid grid-cols-2 gap-4">
                      <select value={formData.semester || ''} onChange={(e) => handleInputChange('semester', e.target.value)} className="field">
                        <option value="">Semester</option>
                        <option value="1">Semester 1</option>
                        <option value="2">Semester 2</option>
                        <option value="3">Semester 3</option>
                        <option value="4">Semester 4</option>
                        <option value="5">Semester 5</option>
                        <option value="6">Semester 6</option>
                        <option value="7">Semester 7</option>
                        <option value="8">Semester 8</option>
                      </select>
                      <input type="text" value={formData.academicYear || ''} onChange={(e) => handleInputChange('academicYear', e.target.value)} placeholder="2024-2025" className="field" />
                    </div>
                    <input type="number" value={formData.totalScore || ''} onChange={(e) => handleInputChange('totalScore', e.target.value)} placeholder="Total Score (%)" min="0" max="100" step="0.1" className="field" />
                    <textarea value={formData.remarks || ''} onChange={(e) => handleInputChange('remarks', e.target.value)} placeholder="Remarks" rows="3" className="field" />
                  </>
                ) : (
                  <>
                    <input type="text" value={formData.name || ''} onChange={(e) => handleInputChange('name', e.target.value)} placeholder="Assessment Name" className="field" />
                    <select value={formData.courseId || ''} onChange={(e) => handleInputChange('courseId', e.target.value)} className="field">
                      <option value="">Select Course</option>
                      {courses.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                    <select value={formData.classId || ''} onChange={(e) => handleInputChange('classId', e.target.value)} className="field">
                      <option value="">Select Class</option>
                      {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                    <select value={formData.type || ''} onChange={(e) => handleInputChange('type', e.target.value)} className="field">
                      <option value="">Select Type</option>
                      <option value="Assignment">Assignment</option>
                      <option value="Quiz">Quiz</option>
                      <option value="Midterm">Midterm</option>
                      <option value="Final">Final Exam</option>
                    </select>
                    <div className="grid grid-cols-3 gap-4">
                      <input type="number" value={formData.maxScore || ''} onChange={(e) => handleInputChange('maxScore', e.target.value)} placeholder="Max Score" min="0" className="field" />
                      <input type="number" value={formData.weight || ''} onChange={(e) => handleInputChange('weight', e.target.value)} placeholder="Weight %" min="0" max="100" className="field" />
                      <select value={formData.semester || ''} onChange={(e) => handleInputChange('semester', e.target.value)} className="field">
                        <option value="">Sem</option>
                        <option value="1">Sem 1</option>
                        <option value="2">Sem 2</option>
                      </select>
                    </div>
                    <input type="date" value={formData.date || ''} onChange={(e) => handleInputChange('date', e.target.value)} className="field" />
                  </>
                )}
                <div className="flex gap-3 mt-6">
                  <button onClick={handleSubmit} className="btn btn-primary" style={{ flex: 1 }}>{editingItem ? 'Update' : 'Create'}</button>
                  <button onClick={() => { setShowModal(false); setEditingItem(null); setFormData({}); }} className="btn" style={{ flex: 1 }}>Cancel</button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ResultsManagement;

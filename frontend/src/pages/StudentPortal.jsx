import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  BookOpen,
  Calendar,
  FileText,
  User,
  Award,
  Clock,
  Download,
  Eye,
  TrendingUp,
  DollarSign,
  Bell,
  MessageSquare,
  HelpCircle,
  CalendarDays,
  ClipboardList
} from 'lucide-react';
import { getAppState, saveCollection, DB_KEYS, searchBooks } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { jsPDF } from 'jspdf';

const StudentPortalDataContext = createContext(null);

const useStudentPortalData = () => {
  const context = useContext(StudentPortalDataContext);
  if (!context) {
    throw new Error('Student portal data is unavailable outside its provider');
  }
  return context;
};

const StudentPortalDataProvider = ({ children }) => {
  const [collections, setCollections] = useState(null);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    let active = true;
    getAppState()
      .then(({ collections: appCollections }) => {
        if (active) setCollections(appCollections);
      })
      .catch((error) => {
        if (active) setLoadError(error.message || 'Unable to load student data.');
      });
    return () => { active = false; };
  }, []);

  const getData = useCallback((key) => {
    const data = collections?.[key];
    return Array.isArray(data) ? data : [];
  }, [collections]);

  const saveData = useCallback(async (key, data) => {
    const saved = await saveCollection(key, data);
    setCollections((current) => ({ ...current, [key]: saved }));
    return saved;
  }, []);

  if (loadError) {
    return <div className="card" role="alert">Student data failed to load: {loadError}</div>;
  }
  if (!collections) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="card">Loading student portal...</div>
      </div>
    );
  }

  return (
    <StudentPortalDataContext.Provider value={{ getData, saveData }}>
      {children}
    </StudentPortalDataContext.Provider>
  );
};

const StatCard = ({ iconEl, title, value, color }) => (
  <div className="card">
    <div className="flex items-center justify-between">
      <div>
        <p className="text-gray-600 text-sm">{title}</p>
        <p className="text-3xl font-bold text-gray-800 mt-2">{value}</p>
      </div>
      <div className="w-12 h-12 rounded-full flex items-center justify-center" style={{ backgroundColor: 'var(--color-primary)' }}>
        {iconEl}
      </div>
    </div>
  </div>
);

const OverviewTab = ({ enrolledCourses, recentResults, resultsCount, calculateGPA, upcomingAssignments, upcomingExams, attendanceRate }) => (
  <div>
    <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
      <StatCard iconEl={<BookOpen className="text-white" size={24} />} title="Enrolled Courses" value={enrolledCourses.length} color="bg-blue-500" />
      <StatCard iconEl={<Award className="text-white" size={24} />} title="Current GPA" value={calculateGPA()} color="bg-green-500" />
      <StatCard iconEl={<FileText className="text-white" size={24} />} title="Results Count" value={resultsCount} color="bg-purple-500" />
      <StatCard iconEl={<TrendingUp className="text-white" size={24} />} title="Attendance" value={`${attendanceRate}%`} color="bg-orange-500" />
    </div>

    <div className="card mb-6">
      <h3 className="font-bold text-lg mb-4">Recent Grades</h3>
      <div className="space-y-3">
        {recentResults.slice(0, 3).map((r, index) => (
          <div key={index} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
            <div>
              <p className="font-semibold text-gray-800">{r.courseName || 'Course'}</p>
              <p className="text-sm text-gray-600">Semester {r.semester || '-'}</p>
            </div>
            <div className="text-right">
              <span className="px-4 py-2 bg-green-100 text-green-800 rounded-full font-bold text-lg">
                {r.finalGrade}
              </span>
              <p className="text-sm text-gray-600 mt-1">{r.totalScore}%</p>
            </div>
          </div>
        ))}
      </div>
    </div>

    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      <button className="btn btn-primary flex flex-col items-center space-y-2 p-4 rounded-xl">
        <BookOpen size={24} />
        <span>My Courses</span>
      </button>
      <button className="btn btn-secondary flex flex-col items-center space-y-2 p-4 rounded-xl">
        <Calendar size={24} />
        <span>Timetable</span>
      </button>
      <button className="btn btn-secondary flex flex-col items-center space-y-2 p-4 rounded-xl">
        <FileText size={24} />
        <span>Grades</span>
      </button>
      <button className="btn btn-secondary flex flex-col items-center space-y-2 p-4 rounded-xl">
        <Download size={24} />
        <span>Resources</span>
      </button>
    </div>

    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <div className="card">
        <h3 className="font-bold text-lg mb-4">Upcoming Assignments</h3>
        {upcomingAssignments.length === 0 ? (
          <p className="text-gray-500 text-sm">No upcoming assignments.</p>
        ) : (
          <div className="space-y-3">
            {upcomingAssignments.slice(0, 4).map(a => (
              <div key={a.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                <div>
                  <p className="font-semibold text-gray-800">{a.title}</p>
                  <p className="text-sm text-gray-600">Due: {new Date(a.dueDate).toLocaleString()}</p>
                </div>
                <a href={a.fileUrl || '#'} target="_blank" rel="noreferrer" className="text-indigo-600 hover:text-indigo-800 font-semibold text-sm flex items-center space-x-1">
                  <Download size={16} />
                  <span>Open</span>
                </a>
              </div>
            ))}
          </div>
        )}
      </div>
      <div className="card">
        <h3 className="font-bold text-lg mb-4">Upcoming Exams</h3>
        {upcomingExams.length === 0 ? (
          <p className="text-gray-500 text-sm">No upcoming exams.</p>
        ) : (
          <div className="space-y-3">
            {upcomingExams.slice(0, 4).map(e => (
              <div key={e.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                <div>
                  <p className="font-semibold text-gray-800">{e.examName || 'Exam'}</p>
                  <p className="text-sm text-gray-600">{e.examDate} • {e.startTime} - {e.endTime}</p>
                </div>
                <span className="px-3 py-1 bg-indigo-100 text-indigo-800 text-xs rounded-full font-semibold">{e.venue || 'TBA'}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  </div>
);

const CoursesTab = ({ enrolledCourses }) => (
  <div>
    <h3 className="font-bold text-xl mb-6">My Enrolled Courses</h3>
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      {enrolledCourses.map(course => (
        <div key={course.id} className="card">
          <div className="flex items-start justify-between mb-4">
            <div className="bg-indigo-100 p-3 rounded-lg">
              <BookOpen className="text-indigo-600" size={24} />
            </div>
            <span className="px-3 py-1 bg-green-100 text-green-800 text-xs rounded-full font-semibold">
              Active
            </span>
          </div>
          <h4 className="font-bold text-lg mb-2">{course.courseName}</h4>
          <p className="text-sm text-gray-600 mb-4">Code: {course.courseCode}</p>
          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-600">{course.credits} Credits</span>
            <button className="text-indigo-600 hover:text-indigo-800 font-semibold text-sm flex items-center space-x-1">
              <Eye size={16} />
              <span>View Details</span>
            </button>
          </div>
        </div>
      ))}
    </div>
  </div>
);

const GradesTab = ({ results, courses, calculateGPA, onDownloadTranscript }) => (
  <div>
    <div className="card mb-6">
      <div className="flex justify-between items-center mb-6">
        <h3 className="font-bold text-xl">Academic Performance</h3>
        <div className="text-right">
          <p className="text-sm text-gray-600">Current GPA</p>
          <p className="text-4xl font-bold text-green-600">{calculateGPA()}</p>
        </div>
      </div>
      <div className="mb-4">
        <button onClick={onDownloadTranscript} className="px-4 py-2 rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 flex items-center space-x-2">
          <Download size={18} />
          <span>Download Transcript</span>
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Course</th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Semester</th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Score</th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Grade</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {results.map((r) => (
              <tr key={r.id} className="hover:bg-gray-50">
                <td className="px-6 py-4 text-sm font-medium">{courses.find(c => c.id === r.courseId)?.courseName || 'Course'}</td>
                <td className="px-6 py-4 text-sm">{r.semester || '-'}</td>
                <td className="px-6 py-4 text-sm">{r.totalScore}%</td>
                <td className="px-6 py-4">
                  <span className={`px-3 py-1 rounded-full text-xs font-semibold ${String(r.finalGrade).startsWith('A') ? 'bg-green-100 text-green-800' :
                    String(r.finalGrade).startsWith('B') ? 'bg-blue-100 text-blue-800' :
                      'bg-yellow-100 text-yellow-800'
                    }`}>
                    {r.finalGrade}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>

    <div className="card">
      <h3 className="font-bold text-lg mb-4">Performance Trend</h3>
      <div className="h-64 flex items-center justify-center bg-gray-50 rounded-lg">
        <p className="text-gray-500">Performance chart will be displayed here</p>
      </div>
    </div>
  </div>
);

const TimetableTab = ({ timetable }) => {
  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
  return (
    <div>
      <h3 className="font-bold text-xl mb-6">My Weekly Timetable</h3>
      <div className="card">
        {days.map(day => {
          const daySchedules = timetable.filter(t => t.day === day);
          return (
            <div key={day} className="mb-6 last:mb-0">
              <h4 className="font-semibold text-lg mb-3 text-indigo-600">{day}</h4>
              {daySchedules.length > 0 ? (
                <div className="space-y-2">
                  {daySchedules.map((schedule, index) => (
                    <div key={index} className="flex items-center justify-between p-4 bg-indigo-50 rounded-lg border-l-4 border-indigo-600">
                      <div className="flex items-center space-x-4">
                        <div className="bg-indigo-600 text-white px-3 py-2 rounded-lg">
                          <Clock size={20} />
                        </div>
                        <div>
                          <p className="font-semibold text-gray-800">Module Name</p>
                          <p className="text-sm text-gray-600">Room: {schedule.room}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-gray-800">{schedule.startTime} - {schedule.endTime}</p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-500 text-sm italic">No classes scheduled</p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

const FeesTab = ({ studentId }) => {
  const { getData, saveData } = useStudentPortalData();
  const payments = React.useMemo(() => getData(DB_KEYS.FEES), [getData]);
  const mine = React.useMemo(() => payments.filter(p => String(p.studentId) === String(studentId)), [payments, studentId]);
  const totalPaid = React.useMemo(() => mine.filter(p => p.status === 'completed').reduce((s, p) => s + (Number(p.amount) || 0), 0), [mine]);
  const pendingCount = React.useMemo(() => mine.filter(p => p.status === 'pending').length, [mine]);
  const structures = React.useMemo(() => getData(DB_KEYS.FEE_STRUCTURES), [getData]);
  const totalDue = React.useMemo(() => structures.reduce((s, f) => s + (Number(f.amount) || 0), 0), [structures]);
  const outstanding = React.useMemo(() => Math.max(0, totalDue - totalPaid), [totalDue, totalPaid]);
  const downloadReceipt = (p) => {
    try {
      const doc = new jsPDF();
      let y = 20;
      doc.setFontSize(16);
      doc.text('Payment Receipt', 105, y, { align: 'center' });
      y += 10;
      doc.setFontSize(12);
      doc.text(`Date: ${new Date(p.paymentDate).toLocaleDateString()}`, 20, y); y += 6;
      doc.text(`Student: ${p.studentName || studentId}`, 20, y); y += 6;
      doc.text(`Description: ${p.description}`, 20, y); y += 6;
      doc.text(`Amount: $${Number(p.amount).toFixed(2)}`, 20, y); y += 6;
      doc.text(`Status: ${p.status}`, 20, y);
      doc.save(`Receipt_${p.id}.pdf`);
      try {
        const logs = getData(DB_KEYS.ACTIVITY_LOGS) || [];
        logs.push({ id: Date.now().toString(), studentId, action: 'download_receipt', details: { paymentId: p.id }, createdAt: new Date().toISOString() });
        saveData(DB_KEYS.ACTIVITY_LOGS, logs);
      } catch { }
    } catch {
      alert('Unable to generate receipt.');
    }
  };
  return (
    <div>
      {outstanding > 0 && (
        <div className="alert alert-warning">
          <span className="font-semibold">Outstanding balance:</span>
          <span>${outstanding.toFixed(2)} due</span>
        </div>
      )}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
        <div className="card">
          <p className="text-sm text-gray-600">Total Paid</p>
          <p className="text-3xl font-bold" style={{ color: '#16a34a' }}>${totalPaid.toFixed(2)}</p>
        </div>
        <div className="card">
          <p className="text-sm text-gray-600">Pending Payments</p>
          <p className="text-3xl font-bold" style={{ color: '#f59e0b' }}>{pendingCount}</p>
        </div>
        <div className="card">
          <p className="text-sm text-gray-600">Records</p>
          <p className="text-3xl font-bold" style={{ color: '#1f2937' }}>{mine.length}</p>
        </div>
        <div className="card">
          <p className="text-sm text-gray-600">Outstanding</p>
          <p className="text-3xl font-bold" style={{ color: '#dc2626' }}>${outstanding.toFixed(2)}</p>
        </div>
      </div>
      <div className="card mb-6">
        <h4 className="font-bold mb-2">Fee Structure</h4>
        {structures.length === 0 ? (
          <p className="text-gray-500">No fee structure found.</p>
        ) : (
          <div className="space-y-2">
            {structures.map((f, idx) => (
              <div key={idx} className="flex items-center justify-between">
                <span>{f.name || 'Fee'}</span>
                <span className="font-semibold">${Number(f.amount || 0).toFixed(2)}</span>
              </div>
            ))}
            <div className="divider"></div>
            <div className="flex items-center justify-between">
              <span className="font-semibold">Total Due</span>
              <span className="font-bold">${totalDue.toFixed(2)}</span>
            </div>
          </div>
        )}
      </div>
      <div className="card overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Date</th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Description</th>
              <th className="px-6 py-3 text-right text-xs font-semibold text-gray-600 uppercase">Amount</th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Status</th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {mine.length === 0 ? (
              <tr>
                <td className="px-6 py-4 text-center text-gray-500" colSpan={5}>No payments found</td>
              </tr>
            ) : (
              mine.map(p => (
                <tr key={p.id}>
                  <td className="px-6 py-4">{new Date(p.paymentDate).toLocaleDateString()}</td>
                  <td className="px-6 py-4">{p.description}</td>
                  <td className="px-6 py-4 text-right font-semibold">${Number(p.amount).toFixed(2)}</td>
                  <td className="px-6 py-4">
                    <span className={`badge ${p.status === 'completed' ? 'badge-success' :
                      p.status === 'pending' ? 'badge-warning' :
                        'badge-danger'
                      }`}>{p.status}</span>
                  </td>
                  <td className="px-6 py-4">
                    <button className="btn btn-secondary btn-sm" onClick={() => downloadReceipt(p)}>Download Receipt</button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

const QuizzesTab = ({ studentId }) => {
  const { getData, saveData } = useStudentPortalData();
  const quizzes = React.useMemo(() => getData(DB_KEYS.QUIZZES), [getData]);
  const attempts = React.useMemo(() => getData(DB_KEYS.QUIZ_ATTEMPTS), [getData]);
  const myAttempts = React.useMemo(() => attempts.filter(a => String(a.studentId) === String(studentId)), [attempts, studentId]);
  const [selectedQuizId, setSelectedQuizId] = React.useState('');
  const selected = React.useMemo(() => quizzes.find(q => String(q.id) === String(selectedQuizId)) || null, [quizzes, selectedQuizId]);
  const [answers, setAnswers] = React.useState({});
  const submit = () => {
    if (!selected) return;
    const total = (selected.questions || []).length;
    let correct = 0;
    (selected.questions || []).forEach((q, idx) => {
      const ans = answers[q.id] ?? answers[idx];
      const correctIndex = typeof q.correctIndex === 'number' ? q.correctIndex : (q.options || []).indexOf(q.correctOption);
      if (typeof ans !== 'undefined' && Number(ans) === Number(correctIndex)) correct += 1;
    });
    const score = Math.round((correct / Math.max(1, total)) * 100);
    const all = getData(DB_KEYS.QUIZ_ATTEMPTS) || [];
    all.push({
      id: Date.now().toString(),
      studentId,
      quizId: selected.id,
      score,
      answers,
      submittedAt: new Date().toISOString()
    });
    saveData(DB_KEYS.QUIZ_ATTEMPTS, all);
    setSelectedQuizId('');
    setAnswers({});
    alert(`Submitted. Score: ${score}%`);
  };
  return (
    <div>
      <h3 className="font-bold text-xl mb-6">Online Quizzes</h3>
      {!selected ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {quizzes.length === 0 ? (
            <div className="card"><p className="text-gray-500">No quizzes available.</p></div>
          ) : (
            quizzes.map(q => (
              <div key={q.id} className="card">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="font-bold">{q.title || 'Quiz'}</p>
                    <p className="text-sm text-gray-600">{(q.questions || []).length} Questions</p>
                  </div>
                  <div className="p-2 rounded-lg" style={{ backgroundColor: 'var(--color-primary)' }}>
                    <ClipboardList size={18} color="#fff" />
                  </div>
                </div>
                <div style={{ marginTop: '0.75rem' }}>
                  <button className="btn btn-primary btn-sm" onClick={() => setSelectedQuizId(q.id)}>Start</button>
                </div>
              </div>
            ))
          )}
        </div>
      ) : (
        <div className="card">
          <p className="section-title" style={{ fontSize: '1.25rem' }}>{selected.title || 'Quiz'}</p>
          <div className="space-y-4">
            {(selected.questions || []).map((q, idx) => (
              <div key={q.id || idx} className="p-4 bg-gray-50 rounded-lg">
                <p className="font-semibold">{q.title || `Question ${idx + 1}`}</p>
                <div className="space-y-2" style={{ marginTop: '0.5rem' }}>
                  {(q.options || []).map((opt, oi) => (
                    <label key={oi} className="flex items-center gap-2">
                      <input
                        type="radio"
                        name={`q-${q.id || idx}`}
                        checked={Number(answers[q.id || idx]) === Number(oi)}
                        onChange={() => setAnswers(prev => ({ ...prev, [q.id || idx]: oi }))}
                      />
                      <span>{opt}</span>
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <div style={{ marginTop: '0.75rem' }} className="flex gap-3">
            <button className="btn btn-primary" onClick={submit}>Submit</button>
            <button className="btn btn-secondary" onClick={() => { setSelectedQuizId(''); setAnswers({}); }}>Cancel</button>
          </div>
        </div>
      )}
      <div className="card" style={{ marginTop: '1rem' }}>
        <h4 className="font-bold mb-2">My Attempts</h4>
        {myAttempts.length === 0 ? (
          <p className="text-gray-500">No attempts yet.</p>
        ) : (
          <div className="space-y-2">
            {myAttempts.map(a => (
              <div key={a.id} className="flex items-center justify-between">
                <span>{quizzes.find(q => String(q.id) === String(a.quizId))?.title || 'Quiz'}</span>
                <span className="font-semibold">{a.score}%</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

const AcademicsTab = ({ studentId }) => {
  const { getData, saveData } = useStudentPortalData();
  const courses = React.useMemo(() => getData(DB_KEYS.COURSES), [getData]);
  const enrollments = React.useMemo(() => getData(DB_KEYS.ENROLLMENTS), [getData]);
  const mine = React.useMemo(() => enrollments.filter(e => String(e.studentId) === String(studentId)), [enrollments, studentId]);
  const enrolledIds = React.useMemo(() => new Set(mine.map(e => String(e.courseId))), [mine]);
  const enroll = (courseId) => {
    const all = getData(DB_KEYS.ENROLLMENTS) || [];
    if (all.some(e => String(e.studentId) === String(studentId) && String(e.courseId) === String(courseId))) return;
    all.push({ id: Date.now().toString(), studentId, courseId, createdAt: new Date().toISOString() });
    saveData(DB_KEYS.ENROLLMENTS, all);
    try {
      const logs = getData(DB_KEYS.ACTIVITY_LOGS) || [];
      logs.push({ id: Date.now().toString(), studentId, action: 'enroll_course', details: { courseId }, createdAt: new Date().toISOString() });
      saveData(DB_KEYS.ACTIVITY_LOGS, logs);
    } catch { }
    alert('Enrolled successfully.');
  };
  const drop = (courseId) => {
    const all = getData(DB_KEYS.ENROLLMENTS) || [];
    const next = all.filter(e => !(String(e.studentId) === String(studentId) && String(e.courseId) === String(courseId)));
    saveData(DB_KEYS.ENROLLMENTS, next);
    try {
      const logs = getData(DB_KEYS.ACTIVITY_LOGS) || [];
      logs.push({ id: Date.now().toString(), studentId, action: 'drop_course', details: { courseId }, createdAt: new Date().toISOString() });
      saveData(DB_KEYS.ACTIVITY_LOGS, logs);
    } catch { }
    alert('Dropped successfully.');
  };
  return (
    <div>
      <h3 className="font-bold text-xl mb-6">Course Registration</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {courses.length === 0 ? (
          <div className="card"><p className="text-gray-500">No courses available.</p></div>
        ) : (
          courses.map(c => {
            const isEnrolled = enrolledIds.has(String(c.id));
            return (
              <div key={c.id} className="card">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="font-bold">{c.courseName}</p>
                    <p className="text-sm text-gray-600">Code: {c.courseCode} • Credits: {c.credits || '-'}</p>
                  </div>
                  <span className={`badge ${isEnrolled ? 'badge-success' : 'badge-info'}`}>{isEnrolled ? 'Enrolled' : 'Available'}</span>
                </div>
                <div className="flex items-center gap-3" style={{ marginTop: '0.75rem' }}>
                  {!isEnrolled ? (
                    <button className="btn btn-primary btn-sm" onClick={() => enroll(c.id)}>Enroll</button>
                  ) : (
                    <button className="btn btn-secondary btn-sm" onClick={() => drop(c.id)}>Drop</button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

const AssignmentsTab = ({ studentId }) => {
  const { getData, saveData } = useStudentPortalData();
  const assignments = React.useMemo(() => getData('sms_assignments'), [getData]);
  const submissions = React.useMemo(() => getData(DB_KEYS.ASSIGNMENT_SUBMISSIONS), [getData]);
  const mine = React.useMemo(() => submissions.filter(s => String(s.studentId) === String(studentId)), [submissions, studentId]);
  const [uploadingId, setUploadingId] = React.useState(null);
  const onFileChange = (a, e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const all = getData(DB_KEYS.ASSIGNMENT_SUBMISSIONS) || [];
      const record = {
        id: Date.now().toString(),
        assignmentId: a.id,
        studentId,
        fileName: file.name,
        fileDataUrl: reader.result,
        submittedAt: new Date().toISOString(),
        status: 'submitted'
      };
      all.push(record);
      saveData(DB_KEYS.ASSIGNMENT_SUBMISSIONS, all);
      try {
        const logs = getData(DB_KEYS.ACTIVITY_LOGS) || [];
        logs.push({ id: Date.now().toString(), studentId, action: 'submit_assignment', details: { assignmentId: a.id }, createdAt: new Date().toISOString() });
        saveData(DB_KEYS.ACTIVITY_LOGS, logs);
      } catch { }
      setUploadingId(null);
      alert('Assignment uploaded.');
    };
    reader.readAsDataURL(file);
  };
  const isSubmitted = (aId) => mine.some(s => String(s.assignmentId) === String(aId));
  return (
    <div>
      <h3 className="font-bold text-xl mb-6">Assignments</h3>
      <div className="space-y-4">
        {assignments.length === 0 ? (
          <div className="card"><p className="text-gray-500">No assignments.</p></div>
        ) : (
          assignments.map(a => (
            <div key={a.id} className="card">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-semibold">{a.title || 'Assignment'}</p>
                  <p className="text-sm text-gray-600">Due: {new Date(a.dueDate).toLocaleString()}</p>
                </div>
                <span className={`badge ${isSubmitted(a.id) ? 'badge-success' : 'badge-warning'}`}>
                  {isSubmitted(a.id) ? 'Submitted' : 'Pending'}
                </span>
              </div>
              <div style={{ marginTop: '0.75rem' }}>
                <label className="upload">
                  <span className="btn btn-primary btn-sm">{uploadingId === a.id ? 'Uploading...' : 'Upload Submission'}</span>
                  <input type="file" onChange={(e) => onFileChange(a, e)} />
                </label>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

const AttendanceTab = ({ studentId }) => {
  const { getData } = useStudentPortalData();
  const logs = React.useMemo(() => getData(DB_KEYS.ATTENDANCE), [getData]);
  const mine = React.useMemo(() => logs.filter(l => String(l.studentId) === String(studentId) || (l.email && l.email.toLowerCase() === (getData(DB_KEYS.STUDENTS).find(s => String(s.id) === String(studentId))?.email || '').toLowerCase())), [logs, studentId]);
  return (
    <div>
      <h3 className="font-bold text-xl mb-6">Attendance</h3>
      <div className="card overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Date</th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Status</th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Module</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {mine.length === 0 ? (
              <tr><td className="px-6 py-4 text-center text-gray-500" colSpan={3}>No attendance records.</td></tr>
            ) : (
              mine.map((l, idx) => (
                <tr key={idx}>
                  <td className="px-6 py-4">{new Date(l.date || l.createdAt || Date.now()).toLocaleString()}</td>
                  <td className="px-6 py-4">
                    <span className={`badge ${l.status === 'present' ? 'badge-success' : 'badge-danger'}`}>{l.status}</span>
                  </td>
                  <td className="px-6 py-4">{l.moduleName || '-'}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

const CalendarTab = () => {
  const { getData } = useStudentPortalData();
  const items = React.useMemo(() => getData(DB_KEYS.CALENDAR), [getData]);
  const sorted = React.useMemo(() => items.slice().sort((a, b) => (a.date || '').localeCompare(b.date || '')), [items]);
  return (
    <div>
      <h3 className="font-bold text-xl mb-6">Academic Calendar</h3>
      {sorted.length === 0 ? (
        <div className="card"><p className="text-gray-500">No calendar entries.</p></div>
      ) : (
        <div className="space-y-4">
          {sorted.map(e => (
            <div key={e.id} className="card">
              <div className="flex items-center justify-between">
                <p className="font-semibold">{e.title || 'Event'}</p>
                <span className="badge">{new Date(e.date).toLocaleDateString()}</span>
              </div>
              <p className="text-sm text-gray-700 mt-2">{e.description || ''}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
const ResourcesTab = ({ studentData }) => {
  const [search, setSearch] = useState('');
  const [books, setBooks] = useState([]);
  const [activeSubTab, setActiveSubTab] = useState('relevant'); // 'relevant' or 'all'

  useEffect(() => {
    // Show books prioritized by department and course
    const all = searchBooks(search, {
      departmentId: activeSubTab === 'relevant' ? studentData?.departmentId : ''
    });
    setBooks(all);
  }, [search, studentData, activeSubTab]);

  return (
    <div>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <h3 className="font-bold text-xl">Learning Resources</h3>
          <div className="flex gap-2 mt-2">
            <button
              onClick={() => setActiveSubTab('relevant')}
              className={`px-3 py-1 rounded-full text-xs font-bold transition ${activeSubTab === 'relevant' ? 'bg-indigo-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
            >
              Recommended for My Course
            </button>
            <button
              onClick={() => setActiveSubTab('all')}
              className={`px-3 py-1 rounded-full text-xs font-bold transition ${activeSubTab === 'all' ? 'bg-indigo-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
            >
              All Library Books
            </button>
          </div>
        </div>
        <div className="relative w-full md:w-64">
          <Search className="absolute left-3 top-2.5 text-gray-500" size={18} />
          <input
            type="text"
            placeholder="Search books, authors, ISBN..."
            className="form-input pl-10 w-full"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {books.length === 0 ? (
          <div className="card text-center py-12 text-gray-400">
            <p className="text-lg">No resources found matching your search</p>
          </div>
        ) : (
          books.map(b => (
            <div key={b.id} className="card hover:shadow-lg transition flex flex-col h-full">
              <div className="flex gap-4 flex-1">
                {b.coverImage ? (
                  <img src={b.coverImage} alt={b.title} className="w-16 h-24 object-cover rounded shadow" />
                ) : (
                  <div className="w-16 h-24 rounded bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow">
                    <BookOpen className="text-white/80" size={24} />
                  </div>
                )}
                <div className="flex-1">
                  <h4 className="font-bold text-gray-800 text-sm line-clamp-2">{b.title}</h4>
                  <p className="text-xs text-gray-500 mb-2">by {b.author || 'Unknown'}</p>
                  <div className="flex flex-wrap gap-1 mb-2">
                    <span className="px-1.5 py-0.5 rounded bg-blue-100 text-blue-700 text-[10px] font-bold">
                      {b.category || 'General'}
                    </span>
                    {b.shelf && (
                      <span className="px-1.5 py-0.5 rounded bg-gray-100 text-gray-600 text-[10px]">
                        Shelf: {b.shelf}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between">
                <span className={`text-[10px] font-bold ${Number(b.availableCopies || 0) > 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {Number(b.availableCopies || 0) > 0 ? 'AVAILABLE' : 'BORROWED'}
                </span>
                {b.fileUrl && (
                  <a
                    href={b.fileUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-indigo-600 hover:text-indigo-800 font-bold text-xs flex items-center gap-1"
                  >
                    <Download size={14} />
                    <span>Download</span>
                  </a>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

const AnnouncementsTab = () => {
  const { getData } = useStudentPortalData();
  const items = React.useMemo(() => getData(DB_KEYS.ANNOUNCEMENTS), [getData]);
  const sorted = React.useMemo(() => items.slice().sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || '')), [items]);
  return (
    <div>
      <h3 className="font-bold text-xl mb-6">Announcements</h3>
      <div className="space-y-4">
        {sorted.length === 0 ? (
          <div className="card">
            <p className="text-gray-500">No announcements at the moment.</p>
          </div>
        ) : (
          sorted.map(a => (
            <div key={a.id} className="card">
              <p className="text-sm text-gray-500">{new Date(a.createdAt || Date.now()).toLocaleString()}</p>
              <p className="section-title" style={{ fontSize: '1rem' }}>{a.title || 'Announcement'}</p>
              <p className="text-sm text-gray-700">{a.content || a.message || ''}</p>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

const SupportTab = ({ studentId }) => {
  const { getData, saveData } = useStudentPortalData();
  const [subject, setSubject] = React.useState('');
  const [message, setMessage] = React.useState('');
  const tickets = React.useMemo(() => getData(DB_KEYS.TICKETS), [getData]);
  const mine = React.useMemo(() => tickets.filter(t => String(t.studentId) === String(studentId)), [tickets, studentId]);
  const submit = () => {
    if (!subject || !message) {
      alert('Please enter subject and message');
      return;
    }
    const all = getData(DB_KEYS.TICKETS) || [];
    const record = {
      id: Date.now().toString(),
      studentId,
      subject,
      message,
      status: 'open',
      createdAt: new Date().toISOString()
    };
    all.push(record);
    saveData(DB_KEYS.TICKETS, all);
    setSubject('');
    setMessage('');
    alert('Ticket submitted.');
  };
  return (
    <div>
      <div className="card mb-6">
        <h3 className="font-bold text-lg mb-4">Submit a Support Ticket</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="label">Subject</label>
            <input value={subject} onChange={(e) => setSubject(e.target.value)} className="field" />
          </div>
          <div style={{ gridColumn: '1 / -1' }}>
            <label className="label">Message</label>
            <textarea value={message} onChange={(e) => setMessage(e.target.value)} className="field" rows={4} />
          </div>
        </div>
        <div style={{ marginTop: '1rem' }}>
          <button onClick={submit} className="btn btn-primary">Submit Ticket</button>
        </div>
      </div>
      <div className="card">
        <h3 className="font-bold text-lg mb-4">My Tickets</h3>
        {mine.length === 0 ? (
          <p className="text-gray-500">No tickets submitted.</p>
        ) : (
          <div className="space-y-3">
            {mine.map(t => (
              <div key={t.id} className="p-4 bg-gray-50 rounded-lg">
                <div className="flex items-center justify-between">
                  <p className="font-semibold">{t.subject}</p>
                  <span className={`badge ${t.status === 'open' ? 'badge-warning' :
                    t.status === 'resolved' ? 'badge-success' :
                      'badge-secondary'
                    }`}>{t.status}</span>
                </div>
                <p className="text-sm text-gray-700 mt-2">{t.message}</p>
                <p className="text-xs text-gray-500 mt-1">{new Date(t.createdAt).toLocaleString()}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

const EventsTab = () => {
  const { getData, saveData } = useStudentPortalData();
  const events = React.useMemo(() => getData(DB_KEYS.EVENTS), [getData]);
  const sorted = React.useMemo(() => events.slice().sort((a, b) => (a.date || '').localeCompare(b.date || '')), [events]);
  return (
    <div>
      <h3 className="font-bold text-xl mb-6">School Events</h3>
      {sorted.length === 0 ? (
        <div className="card">
          <p className="text-gray-500">No upcoming events.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {sorted.map(e => (
            <div key={e.id} className="card">
              <div className="flex items-center justify-between">
                <p className="font-semibold">{e.title || 'Event'}</p>
                <span className="badge">{new Date(e.date).toLocaleDateString()}</span>
              </div>
              <p className="text-sm text-gray-700 mt-2">{e.description || ''}</p>
              <p className="text-xs text-gray-500 mt-1">{e.location || ''}</p>
              <div style={{ marginTop: '0.75rem' }}>
                <button
                  className="btn btn-primary btn-sm"
                  onClick={() => {
                    const regs = getData(DB_KEYS.EVENT_REGISTRATIONS) || [];
                    regs.push({ id: Date.now().toString(), eventId: e.id, createdAt: new Date().toISOString() });
                    saveData(DB_KEYS.EVENT_REGISTRATIONS, regs);
                    try {
                      const logs = getData(DB_KEYS.ACTIVITY_LOGS) || [];
                      logs.push({ id: Date.now().toString(), action: 'register_event', details: { eventId: e.id }, createdAt: new Date().toISOString() });
                      saveData(DB_KEYS.ACTIVITY_LOGS, logs);
                    } catch { }
                    alert('Registered for event.');
                  }}
                >
                  Register
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
const MessagesTab = ({ currentUserId }) => {
  const { getData, saveData } = useStudentPortalData();
  const users = React.useMemo(() => getData(DB_KEYS.USERS), [getData]);
  const lecturersAndAdmins = React.useMemo(
    () => users.filter(u => u.role === 'teacher' || u.role === 'admin'),
    [users]
  );
  const [recipientId, setRecipientId] = React.useState('');
  const [content, setContent] = React.useState('');
  const messages = React.useMemo(() => getData(DB_KEYS.MESSAGES), [getData]);
  const myMessages = React.useMemo(
    () => messages
      .filter(m => String(m.fromId) === String(currentUserId) || String(m.toId) === String(currentUserId))
      .sort((a, b) => (a.createdAt || '').localeCompare(b.createdAt || '')),
    [messages, currentUserId]
  );
  const send = () => {
    if (!recipientId || !content.trim()) {
      alert('Select a recipient and enter a message.');
      return;
    }
    const toUser = users.find(u => String(u.id) === String(recipientId));
    const fromUser = users.find(u => String(u.id) === String(currentUserId));
    const all = getData(DB_KEYS.MESSAGES) || [];
    const record = {
      id: Date.now().toString(),
      fromId: currentUserId,
      fromName: fromUser?.name || 'You',
      fromRole: fromUser?.role || 'student',
      toId: recipientId,
      toName: toUser?.name || 'Recipient',
      toRole: toUser?.role || 'teacher',
      content: content.trim(),
      createdAt: new Date().toISOString(),
      status: 'sent'
    };
    all.push(record);
    saveData(DB_KEYS.MESSAGES, all);
    setContent('');
    alert('Message sent.');
  };
  return (
    <div>
      <div className="card mb-6">
        <h3 className="font-bold text-lg mb-4">New Message</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="label">Recipient</label>
            <select className="field" value={recipientId} onChange={(e) => setRecipientId(e.target.value)}>
              <option value="">Select recipient</option>
              {lecturersAndAdmins.map(u => (
                <option key={u.id} value={u.id}>{u.name} ({u.role})</option>
              ))}
            </select>
          </div>
          <div style={{ gridColumn: '1 / -1' }}>
            <label className="label">Message</label>
            <textarea className="field" rows={4} value={content} onChange={(e) => setContent(e.target.value)} />
          </div>
        </div>
        <div style={{ marginTop: '0.75rem' }}>
          <button className="btn btn-primary" onClick={send}>Send</button>
        </div>
      </div>
      <div className="card">
        <h3 className="font-bold text-lg mb-4">Conversation</h3>
        {myMessages.length === 0 ? (
          <p className="text-gray-500">No messages yet.</p>
        ) : (
          <div className="space-y-3">
            {myMessages.map(m => (
              <div key={m.id} className="p-4 bg-gray-50 rounded-lg">
                <div className="flex items-center justify-between">
                  <p className="font-semibold">
                    {String(m.fromId) === String(currentUserId) ? 'You' : m.fromName} → {String(m.toId) === String(currentUserId) ? 'You' : m.toName}
                  </p>
                  <span className="text-xs text-gray-500">{new Date(m.createdAt).toLocaleString()}</span>
                </div>
                <p className="text-sm text-gray-700 mt-2">{m.content}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
const ProfileTab = ({ user, studentData, calculateGPA }) => {
  const { getData, saveData } = useStudentPortalData();
  const [form, setForm] = React.useState(() => ({
    phone: studentData?.phone || '',
    gender: studentData?.gender || 'male',
    address: studentData?.address || '',
    dateOfBirth: studentData?.dateOfBirth || '',
    guardianName: studentData?.guardianName || '',
    guardianPhone: studentData?.guardianPhone || '',
    emergencyContactName: studentData?.emergencyContactName || '',
    emergencyContactPhone: studentData?.emergencyContactPhone || '',
    profileImage: studentData?.profileImage || ''
  }));
  const [saving, setSaving] = React.useState(false);
  const onFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setForm(prev => ({ ...prev, profileImage: reader.result }));
    };
    reader.readAsDataURL(file);
  };
  const saveProfile = () => {
    if (!studentData?.id) {
      alert('Student record not found.');
      return;
    }
    setSaving(true);
    const all = getData(DB_KEYS.STUDENTS);
    const next = all.map(s => (String(s.id) === String(studentData.id) ? { ...s, ...form } : s));
    saveData(DB_KEYS.STUDENTS, next);
    setSaving(false);
    alert('Profile updated.');
  };
  const requestApproval = () => {
    if (!studentData?.id) return;
    const all = getData(DB_KEYS.PROFILE_UPDATES) || [];
    const record = {
      id: Date.now().toString(),
      studentId: studentData.id,
      patch: form,
      status: 'pending',
      createdAt: new Date().toISOString()
    };
    all.push(record);
    saveData(DB_KEYS.PROFILE_UPDATES, all);
    alert('Profile change request sent for approval.');
  };
  return (
    <div>
      <div className="card">
        <div className="profile-header">
          <div>
            {form.profileImage ? (
              <img src={form.profileImage} alt="Profile" className="avatar avatar-lg" />
            ) : (
              <div className="avatar avatar-lg" style={{ backgroundColor: '#4f46e5', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}>
                <span style={{ fontSize: '1.75rem', fontWeight: 700 }}>
                  {(user.name || 'S').charAt(0).toUpperCase()}
                </span>
              </div>
            )}
            <label className="upload">
              <span className="btn btn-primary">Upload Photo</span>
              <input type="file" accept="image/*" onChange={onFileChange} />
            </label>
          </div>
          <div className="profile-info">
            <h3 className="section-title">{user.name}</h3>
            <p>Student ID: {studentData?.studentId || 'N/A'}</p>
            <p>Email: {user.email}</p>
            <span className="badge" style={{ marginTop: '0.5rem' }}>
              Active Student
            </span>
          </div>
        </div>
        <div className="grid-2">
          <div>
            <label className="label">Phone</label>
            <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="field" />
          </div>
          <div>
            <label className="label">Gender</label>
            <select value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })} className="field">
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="other">Other</option>
            </select>
          </div>
          <div style={{ gridColumn: '1 / -1' }}>
            <label className="label">Address</label>
            <input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="field" />
          </div>
          <div>
            <label className="label">Date of Birth</label>
            <input type="date" value={form.dateOfBirth} onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })} className="field" />
          </div>
          <div>
            <label className="label">Guardian Name</label>
            <input value={form.guardianName} onChange={(e) => setForm({ ...form, guardianName: e.target.value })} className="field" />
          </div>
          <div>
            <label className="label">Guardian Phone</label>
            <input value={form.guardianPhone} onChange={(e) => setForm({ ...form, guardianPhone: e.target.value })} className="field" />
          </div>
          <div>
            <label className="label">Emergency Contact Name</label>
            <input value={form.emergencyContactName} onChange={(e) => setForm({ ...form, emergencyContactName: e.target.value })} className="field" />
          </div>
          <div>
            <label className="label">Emergency Contact Phone</label>
            <input value={form.emergencyContactPhone} onChange={(e) => setForm({ ...form, emergencyContactPhone: e.target.value })} className="field" />
          </div>
        </div>
        <div className="grid-2" style={{ marginTop: '1rem' }}>
          <button onClick={saveProfile} disabled={saving} className="btn btn-primary">
            {saving ? 'Saving...' : 'Save Profile'}
          </button>
          <div className="card">
            <p className="label">Current GPA</p>
            <p style={{ color: 'var(--color-success)', fontWeight: 700 }}>{calculateGPA()}</p>
          </div>
        </div>
        <div style={{ marginTop: '0.75rem' }}>
          <button onClick={requestApproval} className="btn btn-secondary">Request Approval</button>
        </div>
      </div>
    </div>
  );
};

const StudentPortalContent = () => {
  const { user } = useAuth();
  const { getData } = useStudentPortalData();
  const studentData = React.useMemo(() => {
    const students = getData(DB_KEYS.STUDENTS);
    return students.find(s => s.email === user.email) || null;
  }, [getData, user]);
  const courses = React.useMemo(() => getData(DB_KEYS.COURSES), [getData]);
  const enrolledCourses = React.useMemo(() => {
    try {
      if (!studentData) return [];
      const apps = getData(DB_KEYS.APPLICATIONS);
      const app = apps.find(a => a.applicationId === studentData.applicationId);
      if (app && app.courseId) {
        return courses.filter(c => String(c.id) === String(app.courseId));
      }
      if (studentData.courseName) {
        return courses.filter(c => (c.courseName || '').toLowerCase() === (studentData.courseName || '').toLowerCase());
      }
      return [];
    } catch {
      return [];
    }
  }, [studentData, courses, getData]);
  const studentResults = React.useMemo(() => {
    const results = getData(DB_KEYS.RESULTS);
    if (!studentData) return [];
    const rs = results.filter(r => String(r.studentId) === String(studentData.id));
    return rs;
  }, [getData, studentData]);
  const timetable = React.useMemo(() => {
    return getData('sms_timetable') || [];
  }, [getData]);
  const [activeTab, setActiveTab] = useState('overview');

  // data derived via useMemo; no effects needed

  const calculateGPA = () => {
    if (studentResults.length === 0) return '0.00';
    const gradePoints = {
      'A': 4.0, 'A-': 3.7, 'B+': 3.3, 'B': 3.0, 'B-': 2.7,
      'C+': 2.3, 'C': 2.0, 'C-': 1.7, 'D': 1.0, 'F': 0.0
    };

    let totalPoints = 0;

    studentResults.forEach(r => {
      totalPoints += gradePoints[String(r.finalGrade)] || 0;
    });

    return (totalPoints / studentResults.length).toFixed(2);
  };

  const attendanceRate = React.useMemo(() => {
    try {
      const logs = getData(DB_KEYS.ATTENDANCE);
      if (!studentData) return 0;
      const mine = logs.filter(a => (a.studentId === studentData.studentId) || ((a.email || '').toLowerCase() === (studentData.email || '').toLowerCase()));
      if (mine.length === 0) return 0;
      const present = mine.filter(a => a.status === 'present').length;
      return Number(((present / mine.length) * 100).toFixed(1));
    } catch {
      return 0;
    }
  }, [getData, studentData]);

  const upcomingAssignments = React.useMemo(() => {
    const assignments = getData('sms_assignments');
    const modules = getData(DB_KEYS.MODULES);
    const courses = getData(DB_KEYS.COURSES);
    const today = new Date();
    const course = courses.find(c => (c.courseName || '').toLowerCase() === (studentData?.courseName || '').toLowerCase());
    const relevantModuleIds = course ? modules.filter(m => String(m.courseId) === String(course.id)).map(m => m.id) : modules.map(m => m.id);
    return assignments
      .filter(a => {
        const due = new Date(a.dueDate);
        return due >= today && relevantModuleIds.includes(a.moduleId);
      })
      .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));
  }, [getData, studentData]);

  const upcomingExams = React.useMemo(() => {
    const exams = getData('sms_exams');
    const modules = getData(DB_KEYS.MODULES);
    const courses = getData(DB_KEYS.COURSES);
    const todayStr = new Date().toISOString().split('T')[0];
    const course = courses.find(c => (c.courseName || '').toLowerCase() === (studentData?.courseName || '').toLowerCase());
    const relevantModuleIds = course ? modules.filter(m => String(m.courseId) === String(course.id)).map(m => m.id) : modules.map(m => m.id);
    return exams
      .filter(e => (e.examDate || '') >= todayStr && relevantModuleIds.includes(e.moduleId))
      .sort((a, b) => String(a.examDate).localeCompare(String(b.examDate)));
  }, [studentData]);

  const downloadTranscript = () => {
    try {
      const results = getData(DB_KEYS.RESULTS);
      const students = getData(DB_KEYS.STUDENTS);
      const courses = getData(DB_KEYS.COURSES);
      const me = students.find(s => (s.email || '').toLowerCase() === (user.email || '').toLowerCase());
      const myResults = results.filter(r => String(r.studentId) === String(me?.id));
      const doc = new jsPDF();
      let y = 20;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(18);
      doc.text('Official Transcript', 105, y, { align: 'center' });
      y += 12;
      doc.setFontSize(12);
      doc.setFont('helvetica', 'normal');
      doc.text(`Name: ${me?.name || user.name || 'Student'}`, 20, y); y += 6;
      doc.text(`Student ID: ${me?.studentId || '-'}`, 20, y); y += 6;
      doc.text(`Course: ${me?.courseName || '-'}`, 20, y); y += 10;
      doc.setFont('helvetica', 'bold');
      doc.text('Results', 20, y); y += 6;
      doc.setFont('helvetica', 'normal');
      if (myResults.length === 0) {
        doc.text('No results available.', 20, y);
      } else {
        myResults.forEach(r => {
          const courseName = (courses.find(c => c.id === r.courseId)?.courseName) || 'Course';
          doc.text(`${courseName} • Score: ${r.totalScore} • Grade: ${r.finalGrade}`, 20, y);
          y += 6;
        });
      }
      y += 8;
      doc.setFont('helvetica', 'bold');
      doc.text(`GPA: ${calculateGPA()}`, 20, y);
      doc.save(`Transcript_${me?.studentId || me?.id || 'student'}.pdf`);
    } catch {
      alert('Unable to generate transcript.');
    }
  };

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Student Portal</h1>
          <p className="page-subtitle">Welcome back, {user.name}!</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-xl shadow-sm mb-6">
        <div className="flex border-b overflow-x-auto">
          {[
            { id: 'overview', label: 'Overview', icon: User },
            { id: 'courses', label: 'My Courses', icon: BookOpen },
            { id: 'academics', label: 'Academics', icon: BookOpen },
            { id: 'grades', label: 'Grades', icon: Award },
            { id: 'quizzes', label: 'Quizzes', icon: ClipboardList },
            { id: 'timetable', label: 'Timetable', icon: Calendar },
            { id: 'attendance', label: 'Attendance', icon: Calendar },
            { id: 'calendar', label: 'Calendar', icon: CalendarDays },
            { id: 'fees', label: 'Fees', icon: DollarSign },
            { id: 'resources', label: 'Resources', icon: FileText },
            { id: 'announcements', label: 'Announcements', icon: Bell },
            { id: 'messages', label: 'Messages', icon: MessageSquare },
            { id: 'events', label: 'Events', icon: CalendarDays },
            { id: 'support', label: 'Support', icon: HelpCircle },
            { id: 'profile', label: 'Profile', icon: User }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center space-x-2 px-6 py-4 font-semibold transition whitespace-nowrap ${activeTab === tab.id
                ? 'border-b-2 border-indigo-600 text-indigo-600'
                : 'text-gray-600 hover:text-gray-800'
                }`}
            >
              <tab.icon size={20} />
              <span>{tab.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Tab Content */}
      <div>
        {activeTab === 'overview' && <OverviewTab enrolledCourses={enrolledCourses} recentResults={studentResults.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))} resultsCount={studentResults.length} calculateGPA={calculateGPA} upcomingAssignments={upcomingAssignments} upcomingExams={upcomingExams} attendanceRate={attendanceRate} />}
        {activeTab === 'courses' && <CoursesTab enrolledCourses={enrolledCourses} />}
        {activeTab === 'academics' && <AcademicsTab studentId={studentData?.id} />}
        {activeTab === 'grades' && <GradesTab results={studentResults} courses={courses} calculateGPA={calculateGPA} onDownloadTranscript={downloadTranscript} />}
        {activeTab === 'quizzes' && <QuizzesTab studentId={studentData?.id} />}
        {activeTab === 'timetable' && <TimetableTab timetable={timetable} />}
        {activeTab === 'attendance' && <AttendanceTab studentId={studentData?.id} />}
        {activeTab === 'calendar' && <CalendarTab />}
        {activeTab === 'fees' && <FeesTab studentId={studentData?.id} />}
        {activeTab === 'resources' && <ResourcesTab studentData={studentData} />}
        {activeTab === 'announcements' && <AnnouncementsTab />}
        {activeTab === 'messages' && <MessagesTab currentUserId={user.id} />}
        {activeTab === 'events' && <EventsTab />}
        {activeTab === 'support' && <SupportTab studentId={studentData?.id} />}
        {activeTab === 'profile' && <ProfileTab user={user} studentData={studentData} calculateGPA={calculateGPA} />}
      </div>
    </div>
  );
};

const StudentPortal = () => (
  <StudentPortalDataProvider>
    <StudentPortalContent />
  </StudentPortalDataProvider>
);

export default StudentPortal;

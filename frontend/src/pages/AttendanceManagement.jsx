import React, { useState, useEffect } from 'react';
import { Calendar, Users, CheckCircle, XCircle, Search, Save, ClipboardCheck, History, UserCheck, UserX, Check, X } from 'lucide-react';
import { getCollection, getCollections, saveCollection, DB_KEYS } from '../utils/api';
import { useAuth } from '../context/AuthContext';

const AttendanceManagement = () => {
  const { user } = useAuth();
  const canManage = user.role === 'admin' || user.role === 'teacher';
  const [attendanceRecords, setAttendanceRecords] = useState([]);
  const [classes, setClasses] = useState([]);
  const [students, setStudents] = useState([]);
  const [selectedClass, setSelectedClass] = useState('');
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [attendance, setAttendance] = useState({});
  const [viewMode, setViewMode] = useState(canManage ? 'mark' : 'view');
  const [recordsClassFilter, setRecordsClassFilter] = useState('all');
  const [recordsSearch, setRecordsSearch] = useState('');
  const [studentSearch, setStudentSearch] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');

  useEffect(() => {
    loadData().catch((error) => console.error('Unable to load attendance data:', error));
  }, []);

  const loadData = async () => {
    const attendanceKey = 'sms_attendance';
    const data = await getCollections([attendanceKey, DB_KEYS.CLASSES, DB_KEYS.STUDENTS]);
    setAttendanceRecords(data[attendanceKey]);
    setClasses(data[DB_KEYS.CLASSES]);
    setStudents(data[DB_KEYS.STUDENTS]);
  };

  useEffect(() => {
    if (selectedClass && selectedDate) {
      loadAttendanceForDate().catch((error) => console.error('Unable to load attendance:', error));
    }
  }, [selectedClass, selectedDate]);

  const loadAttendanceForDate = async () => {
    const attendanceKey = 'sms_attendance';
    const records = await getCollection(attendanceKey);
    const existingRecord = records.find(
      r => String(r.classId) === String(selectedClass) && r.date === selectedDate
    );

    if (existingRecord) {
      setAttendance(existingRecord.attendance || {});
    } else {
      // Initialize attendance for all students in class
      const classStudents = students.filter(s => String(s.classId) === String(selectedClass));
      const initialAttendance = {};
      classStudents.forEach(student => {
        initialAttendance[student.id] = 'present';
      });
      setAttendance(initialAttendance);
    }
  };

  const setStudentStatus = (studentId, status) => {
    setSaveMessage('');
    setAttendance(prev => ({
      ...prev,
      [studentId]: status
    }));
  };

  const setAllStudentStatuses = (status) => {
    setSaveMessage('');
    setAttendance(Object.fromEntries(
      students
        .filter((student) => String(student.classId) === String(selectedClass))
        .map((student) => [student.id, status])
    ));
  };

  const saveAttendance = async () => {
    if (!selectedClass || !selectedDate) {
      alert('Please select class and date');
      return;
    }

    setIsSaving(true);
    try {
      const attendanceKey = 'sms_attendance';
      const records = await getCollection(attendanceKey);
      const existingIndex = records.findIndex(
        r => String(r.classId) === String(selectedClass) && r.date === selectedDate
      );
      const newRecord = {
        id: existingIndex >= 0 ? records[existingIndex].id : Date.now().toString(),
        classId: selectedClass,
        date: selectedDate,
        attendance: attendance,
        markedBy: user.name,
        markedAt: new Date().toISOString()
      };

      if (existingIndex >= 0) {
        records[existingIndex] = newRecord;
      } else {
        records.push(newRecord);
      }

      await saveCollection(attendanceKey, records);
      setAttendanceRecords(records);
      setSaveMessage('Attendance saved successfully.');
    } finally {
      setIsSaving(false);
    }
  };

  const getClassStudents = () => {
    const query = studentSearch.trim().toLowerCase();
    return students.filter((student) => {
      const matchesClass = String(student.classId) === String(selectedClass);
      const studentName = student.name || [student.firstName, student.lastName].filter(Boolean).join(' ');
      const searchableText = `${studentName} ${student.studentId || ''}`.toLowerCase();
      return matchesClass && (!query || searchableText.includes(query));
    });
  };

  const calculateAttendanceStats = () => {
    const classStudents = students.filter((student) => String(student.classId) === String(selectedClass));
    const present = classStudents.filter((student) => attendance[student.id] === 'present').length;
    const absent = classStudents.filter((student) => attendance[student.id] === 'absent').length;
    const total = classStudents.length;
    
    return { present, absent, total, percentage: total > 0 ? ((present / total) * 100).toFixed(1) : 0 };
  };

  const stats = calculateAttendanceStats();
  const filteredAttendanceRecords = attendanceRecords.filter((record) => {
    const matchesClass = recordsClassFilter === 'all' || String(record.classId) === recordsClassFilter;
    const className = classes.find((cls) => String(cls.id) === String(record.classId))?.name || '';
    const query = recordsSearch.trim().toLowerCase();
    return matchesClass && (!query || `${className} ${record.date} ${record.markedBy || ''}`.toLowerCase().includes(query));
  });

  return (
    <div className="page attendance-page">
      <div className="page-header">
        <div>
          <h2 className="page-title gradient-text-blue">Attendance Management</h2>
          <p className="page-subtitle">Take class roll, review attendance sessions, and monitor participation.</p>
        </div>
        <div className="attendance-view-tabs" role="tablist" aria-label="Attendance sections">
          {canManage && (
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'mark'}
              onClick={() => setViewMode('mark')}
              className={`attendance-mode-button ${viewMode === 'mark' ? 'attendance-mode-active' : ''}`}
            >
              <ClipboardCheck size={16} />
              Mark attendance
            </button>
          )}
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'view'}
            onClick={() => setViewMode('view')}
            className={`attendance-mode-button ${viewMode === 'view' ? 'attendance-mode-active' : ''}`}
          >
            <History size={16} />
            View records
          </button>
        </div>
      </div>

      {viewMode === 'mark' && canManage && (
        <div>
          <div className="card attendance-filter-card mb-6">
            <div className="attendance-controls-heading">
              <div className="attendance-controls-icon"><Calendar size={18} /></div>
              <div>
                <h3>Attendance session</h3>
                <p>Choose the class and date to take or update the roll.</p>
              </div>
            </div>
            <div className="attendance-controls-grid">
              <label className="attendance-control-field">
                <span>Class</span>
                <select
                  value={selectedClass}
                  onChange={(e) => { setSaveMessage(''); setSelectedClass(e.target.value); }}
                  className="w-full form-input"
                >
                  <option value="">Choose a class</option>
                  {classes.map(cls => (
                    <option key={cls.id} value={cls.id}>{cls.name}</option>
                  ))}
                </select>
              </label>
              <label className="attendance-control-field">
                <span>Attendance date</span>
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => { setSaveMessage(''); setSelectedDate(e.target.value); }}
                  className="w-full form-input"
                />
              </label>
              <div className="attendance-save-field">
                <button
                  type="button"
                  onClick={saveAttendance}
                  disabled={!selectedClass || isSaving}
                  className="btn btn-primary attendance-save-button"
                >
                  <Save size={17} />
                  {isSaving ? 'Saving...' : 'Save attendance'}
                </button>
                {saveMessage && <span className="attendance-save-message" aria-live="polite"><Check size={14} />{saveMessage}</span>}
              </div>
            </div>
          </div>

          {selectedClass && (
            <div className="attendance-stats-grid mb-6">
              <div className="card attendance-stat-card attendance-stat-total">
                <div><span>Total students</span><strong>{stats.total}</strong></div>
                <span className="attendance-stat-icon"><Users size={20} /></span>
              </div>
              <div className="card attendance-stat-card attendance-stat-present">
                <div><span>Present</span><strong>{stats.present}</strong></div>
                <span className="attendance-stat-icon"><CheckCircle size={20} /></span>
              </div>
              <div className="card attendance-stat-card attendance-stat-absent">
                <div><span>Absent</span><strong>{stats.absent}</strong></div>
                <span className="attendance-stat-icon"><XCircle size={20} /></span>
              </div>
              <div className="card attendance-stat-card attendance-stat-rate">
                <div><span>Attendance rate</span><strong>{stats.percentage}%</strong></div>
                <span className="attendance-stat-icon"><Calendar size={20} /></span>
              </div>
            </div>
          )}

          {selectedClass && (
            <div className="card attendance-student-list rounded-xl overflow-hidden">
              <div className="attendance-list-header">
                <div>
                  <h3>{classes.find(c => String(c.id) === String(selectedClass))?.name} attendance</h3>
                  <p>{stats.total} students · {new Date(`${selectedDate}T00:00:00`).toLocaleDateString()}</p>
                </div>
                <div className="attendance-list-tools">
                  <div className="attendance-student-search">
                    <Search size={15} aria-hidden="true" />
                    <input
                      type="search"
                      value={studentSearch}
                      onChange={(event) => setStudentSearch(event.target.value)}
                      placeholder="Find a student"
                      aria-label="Search students in selected class"
                    />
                    {studentSearch && (
                      <button type="button" onClick={() => setStudentSearch('')} aria-label="Clear student search">
                        <X size={14} />
                      </button>
                    )}
                  </div>
                  <button type="button" onClick={() => setAllStudentStatuses('present')} className="attendance-bulk-button attendance-bulk-present">
                    <UserCheck size={15} /> Mark all present
                  </button>
                  <button type="button" onClick={() => setAllStudentStatuses('absent')} className="attendance-bulk-button attendance-bulk-absent">
                    <UserX size={15} /> Mark all absent
                  </button>
                </div>
              </div>
              <div className="attendance-student-rows">
                {getClassStudents().map((student) => {
                  const studentName = student.name || [student.firstName, student.lastName].filter(Boolean).join(' ') || 'Unnamed student';
                  return (
                    <div key={student.id} className="attendance-student-row">
                      <div className="attendance-student-profile">
                        <div className="attendance-student-avatar">
                          <span>{studentName.charAt(0).toUpperCase()}</span>
                        </div>
                        <div className="attendance-student-identity">
                          <p>{studentName}</p>
                          <span>Student ID: {student.studentId || '—'}</span>
                        </div>
                      </div>
                      <div className="attendance-toggle-group">
                        <button
                          type="button"
                          onClick={() => setStudentStatus(student.id, 'present')}
                          aria-pressed={attendance[student.id] === 'present'}
                          className={`attendance-choice-button attendance-choice-present ${attendance[student.id] === 'present' ? 'attendance-choice-selected' : ''}`}
                        >
                          <CheckCircle size={17} />
                          Present
                        </button>
                        <button
                          type="button"
                          onClick={() => setStudentStatus(student.id, 'absent')}
                          aria-pressed={attendance[student.id] === 'absent'}
                          className={`attendance-choice-button attendance-choice-absent ${attendance[student.id] === 'absent' ? 'attendance-choice-selected' : ''}`}
                        >
                          <XCircle size={17} />
                          Absent
                        </button>
                      </div>
                    </div>
                  );
                })}
                {getClassStudents().length === 0 && (
                  <div className="attendance-student-empty">
                    <Users size={20} />
                    <p>{studentSearch ? 'No students match this search.' : 'No students are assigned to this class yet.'}</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {viewMode === 'view' && (
        <div className="card attendance-records-card rounded-xl overflow-hidden">
          <div className="attendance-records-header">
            <div>
              <h3>Attendance records</h3>
              <p>{filteredAttendanceRecords.length} of {attendanceRecords.length} sessions</p>
            </div>
            <div className="attendance-records-filters">
              <div className="attendance-records-search">
                <Search size={16} aria-hidden="true" />
                <input
                  type="search"
                  value={recordsSearch}
                  onChange={(event) => setRecordsSearch(event.target.value)}
                  placeholder="Search date, class, marker"
                  aria-label="Search attendance records"
                />
                {recordsSearch && (
                  <button type="button" onClick={() => setRecordsSearch('')} aria-label="Clear record search">
                    <X size={14} />
                  </button>
                )}
              </div>
              <select
                className="academic-directory-select"
                value={recordsClassFilter}
                onChange={(event) => setRecordsClassFilter(event.target.value)}
                aria-label="Filter records by class"
              >
                <option value="all">All classes</option>
                {classes.map((cls) => <option key={cls.id} value={cls.id}>{cls.name}</option>)}
              </select>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="table attendance-records-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Class</th>
                  <th>Present</th>
                  <th>Absent</th>
                  <th>Total</th>
                  <th>Attendance rate</th>
                  <th>Marked by</th>
                </tr>
              </thead>
              <tbody>
                {filteredAttendanceRecords.map((record) => {
                  const recordAttendance = record.attendance || {};
                  const present = Object.values(recordAttendance).filter(a => a === 'present').length;
                  const absent = Object.values(recordAttendance).filter(a => a === 'absent').length;
                  const total = present + absent;
                  const percentage = total ? ((present / total) * 100).toFixed(1) : '0.0';
                  const className = classes.find(c => String(c.id) === String(record.classId))?.name || 'N/A';

                  return (
                    <tr key={record.id}>
                      <td className="attendance-date-cell">
                        {record.date ? new Date(`${record.date}T00:00:00`).toLocaleDateString() : '—'}
                      </td>
                      <td>{className}</td>
                      <td>
                        <span className="attendance-count attendance-count-present">
                          {present}
                        </span>
                      </td>
                      <td>
                        <span className="attendance-count attendance-count-absent">
                          {absent}
                        </span>
                      </td>
                      <td>{total}</td>
                      <td><span className="attendance-rate-cell">{percentage}%</span></td>
                      <td>{record.markedBy || '—'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {filteredAttendanceRecords.length === 0 && (
              <div className="attendance-records-empty">
                <Calendar size={22} />
                <h4>{attendanceRecords.length ? 'No matching attendance sessions' : 'No attendance records yet'}</h4>
                <p>{attendanceRecords.length
                  ? 'Try another search or choose a different class.'
                  : 'Saved attendance sessions will appear here.'}</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default AttendanceManagement;

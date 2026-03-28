import React, { useState, useEffect } from 'react';
import { Calendar, Users, CheckCircle, XCircle, Clock, Download } from 'lucide-react';
import { getData, saveData, DB_KEYS } from '../utils/database';
import { useAuth } from '../context/AuthContext';

const AttendanceManagement = () => {
  const { user } = useAuth();
  const [attendanceRecords, setAttendanceRecords] = useState([]);
  const [classes, setClasses] = useState([]);
  const [students, setStudents] = useState([]);
  const [selectedClass, setSelectedClass] = useState('');
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [attendance, setAttendance] = useState({});
  const [viewMode, setViewMode] = useState('mark'); // 'mark' or 'view'

  useEffect(() => {
    loadData();
  }, []);

  const loadData = () => {
    const attendanceKey = 'sms_attendance';
    if (!localStorage.getItem(attendanceKey)) {
      localStorage.setItem(attendanceKey, JSON.stringify([]));
    }
    setAttendanceRecords(getData(attendanceKey));
    setClasses(getData(DB_KEYS.CLASSES));
    setStudents(getData(DB_KEYS.STUDENTS));
  };

  useEffect(() => {
    if (selectedClass && selectedDate) {
      loadAttendanceForDate();
    }
  }, [selectedClass, selectedDate]);

  const loadAttendanceForDate = () => {
    const attendanceKey = 'sms_attendance';
    const records = getData(attendanceKey);
    const existingRecord = records.find(
      r => r.classId === selectedClass && r.date === selectedDate
    );

    if (existingRecord) {
      setAttendance(existingRecord.attendance);
    } else {
      // Initialize attendance for all students in class
      const classStudents = students.filter(s => s.classId === selectedClass);
      const initialAttendance = {};
      classStudents.forEach(student => {
        initialAttendance[student.id] = 'present';
      });
      setAttendance(initialAttendance);
    }
  };

  const toggleAttendance = (studentId) => {
    setAttendance(prev => ({
      ...prev,
      [studentId]: prev[studentId] === 'present' ? 'absent' : 'present'
    }));
  };

  const saveAttendance = () => {
    if (!selectedClass || !selectedDate) {
      alert('Please select class and date');
      return;
    }

    const attendanceKey = 'sms_attendance';
    const records = getData(attendanceKey);
    
    const existingIndex = records.findIndex(
      r => r.classId === selectedClass && r.date === selectedDate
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

    saveData(attendanceKey, records);
    setAttendanceRecords(records);
    alert('Attendance saved successfully!');
  };

  const getClassStudents = () => {
    return students.filter(s => s.classId === selectedClass);
  };

  const calculateAttendanceStats = () => {
    const classStudents = getClassStudents();
    const present = Object.values(attendance).filter(a => a === 'present').length;
    const absent = Object.values(attendance).filter(a => a === 'absent').length;
    const total = classStudents.length;
    
    return { present, absent, total, percentage: total > 0 ? ((present / total) * 100).toFixed(1) : 0 };
  };

  const stats = calculateAttendanceStats();
  const canManage = user.role === 'admin' || user.role === 'teacher';

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h2 className="page-title gradient-text-blue">Attendance Management</h2>
          <p className="page-subtitle">Mark and track student attendance</p>
        </div>
        <div className="flex space-x-2">
          <button
            onClick={() => setViewMode('mark')}
            className={`px-4 py-2 rounded-lg font-medium ${
              viewMode === 'mark' ? 'btn btn-primary' : 'btn btn-secondary'
            }`}
          >
            Mark Attendance
          </button>
          <button
            onClick={() => setViewMode('view')}
            className={`px-4 py-2 rounded-lg font-medium ${
              viewMode === 'view' ? 'btn btn-primary' : 'btn btn-secondary'
            }`}
          >
            View Records
          </button>
        </div>
      </div>

      {viewMode === 'mark' && canManage && (
        <div>
          {/* Filters */}
          <div className="card rounded-xl p-6 mb-6">
            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Select Class</label>
                <select
                  value={selectedClass}
                  onChange={(e) => setSelectedClass(e.target.value)}
                  className="w-full form-input"
                >
                  <option value="">Choose a class</option>
                  {classes.map(cls => (
                    <option key={cls.id} value={cls.id}>{cls.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Select Date</label>
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="w-full form-input"
                />
              </div>
              <div className="flex items-end">
                <button
                  onClick={saveAttendance}
                  disabled={!selectedClass}
                  className="w-full btn btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Save Attendance
                </button>
              </div>
            </div>
          </div>

          {/* Stats */}
          {selectedClass && (
            <div className="grid grid-cols-4 gap-4 mb-6">
              <div className="card rounded-xl p-6 border-l-4 border-blue-500">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-400">Total Students</p>
                    <p className="text-3xl font-bold text-white mt-1">{stats.total}</p>
                  </div>
                  <Users className="text-blue-500" size={32} />
                </div>
              </div>
              <div className="card rounded-xl p-6 border-l-4 border-green-500">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-400">Present</p>
                    <p className="text-3xl font-bold text-green-400 mt-1">{stats.present}</p>
                  </div>
                  <CheckCircle className="text-green-500" size={32} />
                </div>
              </div>
              <div className="card rounded-xl p-6 border-l-4 border-red-500">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-400">Absent</p>
                    <p className="text-3xl font-bold text-red-400 mt-1">{stats.absent}</p>
                  </div>
                  <XCircle className="text-red-500" size={32} />
                </div>
              </div>
              <div className="card rounded-xl p-6 border-l-4 border-cyan-500">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-400">Attendance %</p>
                    <p className="text-3xl font-bold text-cyan-400 mt-1">{stats.percentage}%</p>
                  </div>
                  <Calendar className="text-cyan-500" size={32} />
                </div>
              </div>
            </div>
          )}

          {/* Student List */}
          {selectedClass && (
            <div className="card rounded-xl overflow-hidden">
              <div className="px-6 py-4 bg-slate-900/50 border-b border-blue-700">
                <h3 className="font-semibold text-lg text-white">Students - {classes.find(c => c.id === selectedClass)?.name}</h3>
              </div>
              <div className="divide-y divide-blue-700">
                {getClassStudents().map(student => (
                  <div key={student.id} className="px-6 py-4 hover:bg-slate-800/50 transition">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-4">
                        <div className="w-12 h-12 bg-gradient-to-br from-cyan-600 to-blue-600 rounded-full flex items-center justify-center">
                          <span className="text-white font-bold text-lg">
                            {student.name.charAt(0)}
                          </span>
                        </div>
                        <div>
                          <p className="font-semibold text-white">{student.name}</p>
                          <p className="text-sm text-gray-400">ID: {student.studentId}</p>
                        </div>
                      </div>
                      <div className="flex space-x-2">
                        <button
                          onClick={() => toggleAttendance(student.id)}
                          className={`px-6 py-2 rounded-lg font-medium transition ${
                            attendance[student.id] === 'present'
                              ? 'bg-green-600 text-white hover:bg-green-700'
                              : 'bg-slate-700 text-gray-400 hover:bg-slate-600'
                          }`}
                        >
                          <CheckCircle size={20} className="inline mr-2" />
                          Present
                        </button>
                        <button
                          onClick={() => toggleAttendance(student.id)}
                          className={`px-6 py-2 rounded-lg font-medium transition ${
                            attendance[student.id] === 'absent'
                              ? 'bg-red-600 text-white hover:bg-red-700'
                              : 'bg-slate-700 text-gray-400 hover:bg-slate-600'
                          }`}
                        >
                          <XCircle size={20} className="inline mr-2" />
                          Absent
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {viewMode === 'view' && (
        <div className="card rounded-xl overflow-hidden">
          <div className="px-6 py-4 bg-slate-900/50 border-b border-blue-700">
            <h3 className="font-semibold text-lg text-white">Attendance Records</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-900/50 border-b border-blue-700">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-300 uppercase">Date</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-300 uppercase">Class</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-300 uppercase">Present</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-300 uppercase">Absent</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-300 uppercase">Marked By</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-blue-700">
                {attendanceRecords.map(record => {
                  const present = Object.values(record.attendance).filter(a => a === 'present').length;
                  const absent = Object.values(record.attendance).filter(a => a === 'absent').length;
                  const className = classes.find(c => c.id === record.classId)?.name || 'N/A';
                  
                  return (
                    <tr key={record.id} className="hover:bg-slate-800/50">
                      <td className="px-6 py-4 text-sm text-gray-300">{record.date}</td>
                      <td className="px-6 py-4 text-sm text-gray-300">{className}</td>
                      <td className="px-6 py-4">
                        <span className="px-3 py-1 bg-green-900/30 text-green-400 rounded-full text-xs font-semibold">
                          {present}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span className="px-3 py-1 bg-red-900/30 text-red-400 rounded-full text-xs font-semibold">
                          {absent}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-300">{record.markedBy}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default AttendanceManagement;

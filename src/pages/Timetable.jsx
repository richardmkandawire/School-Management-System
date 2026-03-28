import React, { useState } from 'react';
import { Plus, Calendar, Clock, Edit, Trash2 } from 'lucide-react';
import { getData, saveData, DB_KEYS } from '../utils/database';
import { useAuth } from '../context/AuthContext';

const Timetable = () => {
  const { user } = useAuth();
  const [schedules, setSchedules] = useState(() => {
    const timetableKey = 'sms_timetable';
    if (!localStorage.getItem(timetableKey)) {
      localStorage.setItem(timetableKey, JSON.stringify([]));
    }
    return getData(timetableKey);
  });
  const [modules, setModules] = useState(() => getData(DB_KEYS.MODULES));
  const [classes, setClasses] = useState(() => getData(DB_KEYS.CLASSES));
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    moduleId: '',
    classId: '',
    day: 'Monday',
    startTime: '',
    endTime: '',
    room: ''
  });

  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
  const timeSlots = [
    '08:00', '09:00', '10:00', '11:00', '12:00', 
    '13:00', '14:00', '15:00', '16:00', '17:00'
  ];

  const refreshData = () => {
    const timetableKey = 'sms_timetable';
    setSchedules(getData(timetableKey));
    setModules(getData(DB_KEYS.MODULES));
    setClasses(getData(DB_KEYS.CLASSES));
  };

  const timesOverlap = (aStart, aEnd, bStart, bEnd) => {
    const toMin = t => {
      const [h, m] = String(t).split(':').map(Number);
      return h * 60 + (m || 0);
    };
    return Math.max(toMin(aStart), toMin(bStart)) < Math.min(toMin(aEnd), toMin(bEnd));
  };

  const handleSubmit = () => {
    const timetableKey = 'sms_timetable';
    const allSchedules = getData(timetableKey);

    const conflicts = allSchedules.filter(s =>
      s.id !== editingId &&
      s.day === form.day &&
      (s.classId === form.classId || s.moduleId === form.moduleId || s.room === form.room) &&
      timesOverlap(s.startTime, s.endTime, form.startTime, form.endTime)
    );
    if (conflicts.length > 0) {
      alert('Time conflict with another schedule for the same day/class/module/room.');
      return;
    }

    if (editingId) {
      const updated = allSchedules.map(s =>
        s.id === editingId ? { ...s, ...form, updatedAt: new Date().toISOString() } : s
      );
      saveData(timetableKey, updated);
    } else {
      const newSchedule = {
        id: Date.now().toString(),
        ...form,
        createdBy: user.name,
        createdAt: new Date().toISOString()
      };
      allSchedules.push(newSchedule);
      saveData(timetableKey, allSchedules);
    }
    
    setForm({
      moduleId: '',
      classId: '',
      day: 'Monday',
      startTime: '',
      endTime: '',
      room: ''
    });
    setShowForm(false);
    refreshData();
  };

  const startCreate = () => {
    setEditingId(null);
    setShowForm(true);
    setForm({
      moduleId: '',
      classId: '',
      day: 'Monday',
      startTime: '',
      endTime: '',
      room: ''
    });
  };

  const startEdit = (schedule) => {
    setEditingId(schedule.id);
    setForm({
      moduleId: schedule.moduleId,
      classId: schedule.classId,
      day: schedule.day,
      startTime: schedule.startTime,
      endTime: schedule.endTime,
      room: schedule.room
    });
    setShowForm(true);
  };

  const deleteSchedule = (id) => {
    if (!window.confirm('Delete this schedule?')) return;
    const timetableKey = 'sms_timetable';
    const allSchedules = getData(timetableKey);
    saveData(timetableKey, allSchedules.filter(s => s.id !== id));
    refreshData();
  };

  const getModuleName = (id) => {
    const module = modules.find(m => m.id === id);
    return module ? module.moduleName : 'N/A';
  };

  const getClassName = (id) => {
    const cls = classes.find(c => c.id === id);
    return cls ? cls.name : 'N/A';
  };

  const getScheduleForDayAndTime = (day, time) => {
    return schedules.find(s => s.day === day && s.startTime === time);
  };

  const canManage = user.role === 'admin' || user.role === 'hod';

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h2 className="page-title">Timetable</h2>
          <p className="page-subtitle">Manage class schedules</p>
        </div>
        {canManage && (
          <button onClick={startCreate} className="btn btn-primary">
            <Plus size={20} />
            <span>Add Schedule</span>
          </button>
        )}
      </div>

      {showForm && canManage && (
        <div className="card mb-6">
          <h3 className="section-title" style={{ marginBottom: '1rem' }}>{editingId ? 'Edit Schedule' : 'Add New Schedule'}</h3>
          <div className="grid grid-cols-3 gap-4">
            <select
              value={form.moduleId}
              onChange={(e) => setForm({...form, moduleId: e.target.value})}
              className="field"
            >
              <option value="">Select Module</option>
              {modules.map(m => (
                <option key={m.id} value={m.id}>{m.moduleName}</option>
              ))}
            </select>
            <select
              value={form.classId}
              onChange={(e) => setForm({...form, classId: e.target.value})}
              className="field"
            >
              <option value="">Select Class</option>
              {classes.map(c => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
            <select
              value={form.day}
              onChange={(e) => setForm({...form, day: e.target.value})}
              className="field"
            >
              {days.map(day => (
                <option key={day} value={day}>{day}</option>
              ))}
            </select>
            <select
              value={form.startTime}
              onChange={(e) => setForm({...form, startTime: e.target.value})}
              className="field"
            >
              <option value="">Start Time</option>
              {timeSlots.map(time => (
                <option key={time} value={time}>{time}</option>
              ))}
            </select>
            <select
              value={form.endTime}
              onChange={(e) => setForm({...form, endTime: e.target.value})}
              className="field"
            >
              <option value="">End Time</option>
              {timeSlots.map(time => (
                <option key={time} value={time}>{time}</option>
              ))}
            </select>
            <input
              type="text"
              placeholder="Room (e.g., Room 101)"
              value={form.room}
              onChange={(e) => setForm({...form, room: e.target.value})}
              className="field"
            />
          </div>
          <button onClick={handleSubmit} className="btn btn-primary" style={{ marginTop: '1rem' }}>
            {editingId ? 'Update Timetable' : 'Add to Timetable'}
          </button>
          <button onClick={() => { setShowForm(false); setEditingId(null); }} className="btn btn-secondary" style={{ marginTop: '1rem', marginLeft: '0.5rem' }}>
            Cancel
          </button>
        </div>
      )}

      {/* Timetable Grid */}
      <div className="card" style={{ overflowX: 'auto' }}>
        <table className="table">
          <thead>
            <tr className="bg-gray-50">
              <th>Time</th>
              {days.map(day => (
                <th key={day} className="text-center">{day}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {timeSlots.map(time => (
              <tr key={time}>
                <td style={{ backgroundColor: 'var(--color-gray-50)', fontWeight: 600 }}>{time}</td>
                {days.map(day => {
                  const schedule = getScheduleForDayAndTime(day, time);
                  return (
                    <td key={day}>
                      {schedule ? (
                        <div style={{ backgroundColor: 'rgba(37,99,235,0.08)', borderLeft: '4px solid var(--color-primary)', padding: '0.5rem', borderRadius: '0.75rem' }}>
                          <p className="font-semibold text-sm" style={{ color: 'var(--color-primary-dark)' }}>
                            {getModuleName(schedule.moduleId)}
                          </p>
                          <p className="text-xs" style={{ color: 'var(--color-gray-600)' }}>
                            {getClassName(schedule.classId)}
                          </p>
                          <p className="text-xs flex items-center mt-1" style={{ color: 'var(--color-gray-600)' }}>
                            <Clock size={12} style={{ marginRight: '0.25rem' }} />
                            {schedule.startTime} - {schedule.endTime}
                          </p>
                          <p className="text-xs" style={{ color: 'var(--color-gray-600)' }}>{schedule.room}</p>
                          {canManage && (
                            <div className="flex items-center gap-2 mt-2">
                              <button
                                onClick={() => startEdit(schedule)}
                                className="btn btn-info btn-sm"
                              >
                                <Edit size={14} />
                              </button>
                              <button
                                onClick={() => deleteSchedule(schedule.id)}
                                className="btn btn-danger btn-sm"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          )}
                        </div>
                      ) : (
                        <div style={{ height: '5rem' }}></div>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default Timetable;

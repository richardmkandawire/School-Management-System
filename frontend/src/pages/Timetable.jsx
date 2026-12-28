import React, { useEffect, useState } from 'react';
import { Plus, Calendar, Clock, Edit, Trash2, Search, X, Save, BookOpen, Users, MapPin } from 'lucide-react';
import { getCollection, getCollections, saveCollection, DB_KEYS } from '../utils/api';
import { useAuth } from '../context/AuthContext';

const Timetable = () => {
  const { user } = useAuth();
  const [schedules, setSchedules] = useState([]);
  const [modules, setModules] = useState([]);
  const [classes, setClasses] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [classFilter, setClassFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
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

  const refreshData = async () => {
    const timetableKey = 'sms_timetable';
    const data = await getCollections([timetableKey, DB_KEYS.MODULES, DB_KEYS.CLASSES]);
    setSchedules(data[timetableKey]);
    setModules(data[DB_KEYS.MODULES]);
    setClasses(data[DB_KEYS.CLASSES]);
  };

  useEffect(() => {
    refreshData().catch((error) => console.error('Unable to load timetable:', error));
  }, []);

  const timesOverlap = (aStart, aEnd, bStart, bEnd) => {
    const toMin = t => {
      const [h, m] = String(t).split(':').map(Number);
      return h * 60 + (m || 0);
    };
    return Math.max(toMin(aStart), toMin(bStart)) < Math.min(toMin(aEnd), toMin(bEnd));
  };

  const handleSubmit = async () => {
    const timetableKey = 'sms_timetable';
    const allSchedules = await getCollection(timetableKey);
    let updatedSchedules;

    const conflicts = allSchedules.filter(s =>
      s.id !== editingId &&
      s.day === form.day &&
      (String(s.classId) === String(form.classId) ||
        String(s.moduleId) === String(form.moduleId) ||
        (s.room || '').trim().toLowerCase() === (form.room || '').trim().toLowerCase()) &&
      timesOverlap(s.startTime, s.endTime, form.startTime, form.endTime)
    );
    if (conflicts.length > 0) {
      alert('Time conflict with another schedule for the same day/class/module/room.');
      return;
    }

    if (editingId) {
      updatedSchedules = allSchedules.map(s =>
        s.id === editingId ? { ...s, ...form, updatedAt: new Date().toISOString() } : s
      );
    } else {
      const newSchedule = {
        id: Date.now().toString(),
        ...form,
        createdBy: user.name,
        createdAt: new Date().toISOString()
      };
      updatedSchedules = [...allSchedules, newSchedule];
    }
    await saveCollection(timetableKey, updatedSchedules);
    setSchedules(updatedSchedules);
    
    resetForm();
  };

  const resetForm = () => {
    setForm({
      moduleId: '',
      classId: '',
      day: 'Monday',
      startTime: '',
      endTime: '',
      room: ''
    });
    setEditingId(null);
    setShowForm(false);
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
      room: schedule.room || ''
    });
    setShowForm(true);
  };

  const deleteSchedule = async (id) => {
    if (!window.confirm('Delete this schedule?')) return;
    const timetableKey = 'sms_timetable';
    const updatedSchedules = (await getCollection(timetableKey)).filter(s => s.id !== id);
    await saveCollection(timetableKey, updatedSchedules);
    setSchedules(updatedSchedules);
  };

  const getModuleName = (id) => {
    const module = modules.find(m => String(m.id) === String(id));
    return module ? module.moduleName : 'N/A';
  };

  const getClassName = (id) => {
    const cls = classes.find(c => String(c.id) === String(id));
    return cls ? cls.name : 'N/A';
  };

  const getSchedulesForDayAndTime = (day, time) => {
    return filteredSchedules.filter(schedule => schedule.day === day && schedule.startTime === time);
  };

  const canManage = user.role === 'admin' || user.role === 'hod';
  const query = searchTerm.trim().toLowerCase();
  const filteredSchedules = schedules.filter((schedule) => {
    const matchesClass = classFilter === 'all' || String(schedule.classId) === classFilter;
    const searchableText = [
      getModuleName(schedule.moduleId),
      getClassName(schedule.classId),
      schedule.room,
    ].filter(Boolean).join(' ').toLowerCase();
    return matchesClass && (!query || searchableText.includes(query));
  });
  const visibleScheduleCount = filteredSchedules.length;

  return (
    <div className="page timetable-page">
      <div className="page-header">
        <div>
          <h2 className="page-title">Timetable</h2>
          <p className="page-subtitle">Coordinate classes, modules, rooms, and teaching hours for the week.</p>
        </div>
        {canManage && (
          <button
            type="button"
            onClick={() => { if (showForm) resetForm(); else startCreate(); }}
            className={`btn ${showForm ? 'btn-secondary' : 'btn-primary'} timetable-create-button`}
          >
            {showForm ? <X size={18} /> : <Plus size={18} />}
            <span>{showForm ? 'Close form' : 'Add schedule'}</span>
          </button>
        )}
      </div>

      {showForm && canManage && (
        <div className="card timetable-form-card mb-6">
          <div className="timetable-form-heading">
            <div className="timetable-form-icon"><Calendar size={20} /></div>
            <div>
              <h3>{editingId ? 'Edit schedule' : 'Add a teaching session'}</h3>
              <p>Choose the module, class, time, and room. Scheduling conflicts are checked when saved.</p>
            </div>
            <button type="button" onClick={resetForm} className="timetable-form-close" aria-label="Close schedule form">
              <X size={18} />
            </button>
          </div>
          <div className="timetable-form-grid">
            <label className="timetable-form-field">
              <span>Module</span>
              <select value={form.moduleId} onChange={(e) => setForm({ ...form, moduleId: e.target.value })}>
                <option value="">Select module</option>
                {modules.map(m => <option key={m.id} value={m.id}>{m.moduleName}</option>)}
              </select>
            </label>
            <label className="timetable-form-field">
              <span>Class</span>
              <select value={form.classId} onChange={(e) => setForm({ ...form, classId: e.target.value })}>
                <option value="">Select class</option>
                {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </label>
            <label className="timetable-form-field">
              <span>Day</span>
              <select value={form.day} onChange={(e) => setForm({ ...form, day: e.target.value })}>
                {days.map(day => <option key={day} value={day}>{day}</option>)}
              </select>
            </label>
            <label className="timetable-form-field">
              <span>Start time</span>
              <select value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })}>
                <option value="">Select start time</option>
                {timeSlots.map(time => <option key={time} value={time}>{time}</option>)}
              </select>
            </label>
            <label className="timetable-form-field">
              <span>End time</span>
              <select value={form.endTime} onChange={(e) => setForm({ ...form, endTime: e.target.value })}>
                <option value="">Select end time</option>
                {timeSlots.map(time => <option key={time} value={time}>{time}</option>)}
              </select>
            </label>
            <label className="timetable-form-field">
              <span>Room</span>
              <input type="text" placeholder="e.g. Room 101" value={form.room} onChange={(e) => setForm({ ...form, room: e.target.value })} />
            </label>
          </div>
          <div className="timetable-form-actions">
            <button type="button" onClick={resetForm} className="btn btn-secondary">Cancel</button>
            <button type="button" onClick={handleSubmit} className="btn btn-primary timetable-form-submit">
              <Save size={17} />
              {editingId ? 'Save changes' : 'Add to timetable'}
            </button>
          </div>
        </div>
      )}

      <div className="card academic-directory-toolbar timetable-toolbar">
        <div className="academic-directory-summary">
          <h3>Weekly timetable</h3>
          <p>{visibleScheduleCount} scheduled sessions</p>
        </div>
        <div className="academic-directory-filters">
          <div className="academic-directory-search">
            <Search size={17} aria-hidden="true" />
            <input
              type="search"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder="Search module, class, or room"
              aria-label="Search timetable sessions"
            />
            {searchTerm && (
              <button type="button" onClick={() => setSearchTerm('')} aria-label="Clear timetable search">
                <X size={15} />
              </button>
            )}
          </div>
          <select
            className="academic-directory-select"
            value={classFilter}
            onChange={(event) => setClassFilter(event.target.value)}
            aria-label="Filter timetable by class"
          >
            <option value="all">All classes</option>
            {classes.map((cls) => <option key={cls.id} value={cls.id}>{cls.name}</option>)}
          </select>
        </div>
      </div>

      <div className="card timetable-grid-card">
        {visibleScheduleCount === 0 && (
          <div className="timetable-empty">
            <Calendar size={21} />
            <span>{schedules.length ? 'No sessions match the current filters.' : 'No sessions scheduled yet.'}</span>
            {schedules.length > 0 && (searchTerm || classFilter !== 'all') && (
              <button type="button" onClick={() => { setSearchTerm(''); setClassFilter('all'); }} className="academic-directory-clear">
                Clear filters
              </button>
            )}
          </div>
        )}
        <table className="table" aria-label="Weekly timetable">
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
                  const slotSchedules = getSchedulesForDayAndTime(day, time);
                  return (
                    <td key={day}>
                      {slotSchedules.length > 0 ? (
                        <div className="timetable-session-list">
                          {slotSchedules.map((schedule) => (
                            <article key={schedule.id} className="timetable-session">
                              <p className="timetable-session-module">
                                <BookOpen size={13} aria-hidden="true" />
                                <span>{getModuleName(schedule.moduleId)}</span>
                              </p>
                              <p className="timetable-session-class">
                                <Users size={13} aria-hidden="true" />
                                <span>{getClassName(schedule.classId)}</span>
                              </p>
                              <p className="timetable-session-time">
                                <Clock size={12} aria-hidden="true" />
                                {schedule.startTime} - {schedule.endTime}
                              </p>
                              <p className="timetable-session-room">
                                <MapPin size={13} aria-hidden="true" />
                                <span>{schedule.room || 'Room not set'}</span>
                              </p>
                              {canManage && (
                                <div className="timetable-session-actions">
                                  <button
                                    type="button"
                                    onClick={() => startEdit(schedule)}
                                    className="timetable-session-edit"
                                    title={`Edit ${getModuleName(schedule.moduleId)} schedule`}
                                    aria-label={`Edit ${getModuleName(schedule.moduleId)} schedule`}
                                  >
                                    <Edit size={14} />
                                    <span>Edit</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => deleteSchedule(schedule.id)}
                                    className="timetable-session-delete"
                                    title={`Delete ${getModuleName(schedule.moduleId)} schedule`}
                                    aria-label={`Delete ${getModuleName(schedule.moduleId)} schedule`}
                                  >
                                    <Trash2 size={14} />
                                    <span>Delete</span>
                                  </button>
                                </div>
                              )}
                            </article>
                          ))}
                        </div>
                      ) : <div className="timetable-empty-slot" />}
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

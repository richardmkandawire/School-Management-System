import React, { useState, useEffect } from 'react';
import { Plus, Building2, BedDouble, Users, UserPlus, X, Save, Search, Home } from 'lucide-react';
import { getCollection, getCollections, saveCollection, DB_KEYS } from '../utils/api';
import { useAuth } from '../context/AuthContext';

const HostelManagement = () => {
  const { user } = useAuth();
  const [hostels, setHostels] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [allocations, setAllocations] = useState([]);
  const [students, setStudents] = useState([]);
  const [showHostelForm, setShowHostelForm] = useState(false);
  const [showRoomForm, setShowRoomForm] = useState(false);
  const [showAllocationForm, setShowAllocationForm] = useState(false);
  const [search, setSearch] = useState('');
  const [hostelForm, setHostelForm] = useState({ name: '', capacity: '', gender: 'mixed' });
  const [roomForm, setRoomForm] = useState({ hostelId: '', number: '', capacity: '' });
  const [allocationForm, setAllocationForm] = useState({ roomId: '', studentId: '' });

  useEffect(() => {
    getCollections([DB_KEYS.HOSTELS, DB_KEYS.ROOMS, DB_KEYS.ALLOCATIONS, DB_KEYS.STUDENTS])
      .then((data) => {
        setHostels(data[DB_KEYS.HOSTELS]);
        setRooms(data[DB_KEYS.ROOMS]);
        setAllocations(data[DB_KEYS.ALLOCATIONS]);
        setStudents(data[DB_KEYS.STUDENTS]);
      })
      .catch((error) => console.error('Unable to load hostel data:', error));
  }, []);

  const createHostel = async () => {
    const capacity = Number(hostelForm.capacity);
    if (!hostelForm.name.trim() || !Number.isFinite(capacity) || capacity < 1) {
      alert('Enter a hostel name and a bed capacity greater than zero.');
      return;
    }
    const all = await getCollection(DB_KEYS.HOSTELS);
    const updated = [...all, { id: Date.now().toString(), ...hostelForm }];
    await saveCollection(DB_KEYS.HOSTELS, updated);
    setHostels(updated);
    setHostelForm({ name: '', capacity: '', gender: 'mixed' });
    setShowHostelForm(false);
  };

  const createRoom = async () => {
    const capacity = Number(roomForm.capacity);
    if (!hostels.some((hostel) => String(hostel.id) === String(roomForm.hostelId))
      || !roomForm.number.trim()
      || !Number.isFinite(capacity)
      || capacity < 1) {
      alert('Select a hostel and enter a room number and capacity greater than zero.');
      return;
    }
    const all = await getCollection(DB_KEYS.ROOMS);
    const updated = [...all, { id: Date.now().toString(), ...roomForm }];
    await saveCollection(DB_KEYS.ROOMS, updated);
    setRooms(updated);
    setRoomForm({ hostelId: '', number: '', capacity: '' });
    setShowRoomForm(false);
  };

  const allocateStudent = async () => {
    const [allAllocations, allRooms] = await Promise.all([
      getCollection(DB_KEYS.ALLOCATIONS),
      getCollection(DB_KEYS.ROOMS),
    ]);
    const room = allRooms.find((item) => String(item.id) === String(allocationForm.roomId));
    const studentExists = students.some((item) => String(item.id) === String(allocationForm.studentId));
    const roomOccupants = allAllocations.filter((item) => String(item.roomId) === String(allocationForm.roomId)).length;
    const roomCapacity = Number(room?.capacity || 0);
    if (!room || !studentExists) {
      alert('Select a valid room and student before creating an allocation.');
      return;
    }
    if (allAllocations.some((item) => String(item.studentId) === String(allocationForm.studentId))) {
      alert('This student already has a room allocation.');
      return;
    }
    if (!Number.isFinite(roomCapacity) || roomCapacity < 1 || roomOccupants >= roomCapacity) {
      alert('This room is at capacity. Select a room with an available bed.');
      return;
    }
    const updated = [...allAllocations, { id: Date.now().toString(), ...allocationForm, allocatedBy: user.name }];
    await saveCollection(DB_KEYS.ALLOCATIONS, updated);
    setAllocations(updated);
    setAllocationForm({ roomId: '', studentId: '' });
    setShowAllocationForm(false);
  };

  const canManage = user.role === 'admin' || user.role === 'warden';
  const getHostelName = (hostelId) =>
    hostels.find((hostel) => String(hostel.id) === String(hostelId))?.name || 'Unassigned hostel';
  const getRoomName = (roomId) =>
    rooms.find((room) => String(room.id) === String(roomId))?.number || 'Unknown room';
  const getStudentName = (studentId) => {
    const student = students.find((item) => String(item.id) === String(studentId));
    return student?.name || student?.fullName || student?.email || 'Unknown student';
  };
  const availableRooms = rooms.filter((room) => {
    const capacity = Number(room.capacity || 0);
    const occupants = allocations.filter((allocation) => String(allocation.roomId) === String(room.id)).length;
    return capacity > occupants;
  });
  const unallocatedStudents = students.filter((student) =>
    !allocations.some((allocation) => String(allocation.studentId) === String(student.id))
  );
  const query = search.trim().toLowerCase();
  const filteredHostels = hostels.filter((hostel) =>
    [hostel.name, hostel.gender].some((value) => String(value || '').toLowerCase().includes(query))
  );
  const filteredRooms = rooms.filter((room) =>
    [room.number, getHostelName(room.hostelId)].some((value) => String(value || '').toLowerCase().includes(query))
  );
  const filteredAllocations = allocations.filter((allocation) =>
    [getStudentName(allocation.studentId), getRoomName(allocation.roomId), getHostelName(rooms.find((room) => String(room.id) === String(allocation.roomId))?.hostelId)]
      .some((value) => String(value || '').toLowerCase().includes(query))
  );
  const totalBedCapacity = rooms.reduce((total, room) => total + Number(room.capacity || 0), 0);

  return (
    <div className="page hostel-management-page animate-fade-in">
      <div className="page-header hostel-page-header">
        <div>
          <h2 className="page-title gradient-text-blue">Hostel Management</h2>
          <p className="page-subtitle">Manage residences, rooms, capacity, and student placements.</p>
        </div>
        {canManage && (
          <div className="hostel-header-actions">
            <button type="button" onClick={() => setShowHostelForm(!showHostelForm)} className="btn btn-primary hostel-create-hostel">
              <Plus size={17} /><span>Add hostel</span>
            </button>
            <button type="button" onClick={() => setShowRoomForm(!showRoomForm)} className="btn btn-secondary hostel-create-room">
              <Plus size={17} /><span>Add room</span>
            </button>
            <button type="button" onClick={() => setShowAllocationForm(!showAllocationForm)} className="btn btn-secondary hostel-create-allocation">
              <UserPlus size={17} /><span>Allocate student</span>
            </button>
          </div>
        )}
      </div>

      <div className="hostel-summary-grid">
        <article className="card hostel-summary-card">
          <div className="hostel-summary-icon hostel-summary-icon-blue"><Building2 size={20} /></div>
          <div><span>Hostels</span><strong>{hostels.length}</strong></div>
        </article>
        <article className="card hostel-summary-card">
          <div className="hostel-summary-icon hostel-summary-icon-purple"><BedDouble size={20} /></div>
          <div><span>Rooms</span><strong>{rooms.length}</strong></div>
        </article>
        <article className="card hostel-summary-card">
          <div className="hostel-summary-icon hostel-summary-icon-teal"><Users size={20} /></div>
          <div><span>Bed capacity</span><strong>{totalBedCapacity}</strong></div>
        </article>
        <article className="card hostel-summary-card">
          <div className="hostel-summary-icon hostel-summary-icon-amber"><UserPlus size={20} /></div>
          <div><span>Student placements</span><strong>{allocations.length}</strong></div>
        </article>
      </div>

      <div className="card hostel-directory-toolbar">
        <div>
          <h3>Residence directory</h3>
          <p>Search hostels, room numbers, or allocated students.</p>
        </div>
        <label className="hostel-directory-search">
          <Search size={17} aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search hostel, room, student"
            aria-label="Search hostel directory"
          />
          {search && <button type="button" onClick={() => setSearch('')} aria-label="Clear hostel search"><X size={15} /></button>}
        </label>
      </div>

      {showHostelForm && (
        <div className="card hostel-form-card">
          <div className="hostel-form-heading">
            <div className="hostel-form-icon"><Building2 size={19} /></div>
            <div><h3>Add a hostel</h3><p>Set residence name, total capacity, and accommodation type.</p></div>
            <button type="button" onClick={() => setShowHostelForm(false)} aria-label="Close hostel form"><X size={18} /></button>
          </div>
          <div className="hostel-form-grid">
            <div className="hostel-form-field">
              <label htmlFor="hostel-name">Hostel name</label>
              <input id="hostel-name" placeholder="e.g. North Residence" value={hostelForm.name} onChange={(e) => setHostelForm({ ...hostelForm, name: e.target.value })} className="form-input" />
            </div>
            <div className="hostel-form-field">
              <label htmlFor="hostel-capacity">Bed capacity</label>
              <input id="hostel-capacity" type="number" min="1" placeholder="e.g. 120" value={hostelForm.capacity} onChange={(e) => setHostelForm({ ...hostelForm, capacity: e.target.value })} className="form-input" />
            </div>
            <div className="hostel-form-field">
              <label htmlFor="hostel-gender">Accommodation</label>
              <select id="hostel-gender" value={hostelForm.gender} onChange={(e) => setHostelForm({ ...hostelForm, gender: e.target.value })} className="form-input">
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="mixed">Mixed</option>
              </select>
            </div>
          </div>
          <div className="hostel-form-actions">
            <button type="button" onClick={() => setShowHostelForm(false)} className="btn btn-secondary">Cancel</button>
            <button type="button" onClick={createHostel} className="btn btn-primary"><Save size={15} /> Create hostel</button>
          </div>
        </div>
      )}

      {showRoomForm && (
        <div className="card hostel-form-card">
          <div className="hostel-form-heading">
            <div className="hostel-form-icon hostel-form-icon-purple"><BedDouble size={19} /></div>
            <div><h3>Add a room</h3><p>Assign a room number and bed capacity to a hostel.</p></div>
            <button type="button" onClick={() => setShowRoomForm(false)} aria-label="Close room form"><X size={18} /></button>
          </div>
          <div className="hostel-form-grid">
            <div className="hostel-form-field">
              <label htmlFor="room-hostel">Hostel</label>
              <select id="room-hostel" value={roomForm.hostelId} onChange={(e) => setRoomForm({ ...roomForm, hostelId: e.target.value })} className="form-input">
                <option value="">Select hostel</option>
                {hostels.map(h => <option key={h.id} value={h.id}>{h.name}</option>)}
              </select>
            </div>
            <div className="hostel-form-field">
              <label htmlFor="room-number">Room number</label>
              <input id="room-number" placeholder="e.g. A-104" value={roomForm.number} onChange={(e) => setRoomForm({ ...roomForm, number: e.target.value })} className="form-input" />
            </div>
            <div className="hostel-form-field">
              <label htmlFor="room-capacity">Bed capacity</label>
              <input id="room-capacity" type="number" min="1" placeholder="e.g. 4" value={roomForm.capacity} onChange={(e) => setRoomForm({ ...roomForm, capacity: e.target.value })} className="form-input" />
            </div>
          </div>
          <div className="hostel-form-actions">
            <button type="button" onClick={() => setShowRoomForm(false)} className="btn btn-secondary">Cancel</button>
            <button type="button" onClick={createRoom} className="btn btn-primary"><Save size={15} /> Create room</button>
          </div>
        </div>
      )}

      {showAllocationForm && (
        <div className="card hostel-form-card">
          <div className="hostel-form-heading">
            <div className="hostel-form-icon hostel-form-icon-amber"><UserPlus size={19} /></div>
            <div><h3>Allocate a student</h3><p>Assign an unallocated student to a room with an available bed.</p></div>
            <button type="button" onClick={() => setShowAllocationForm(false)} aria-label="Close allocation form"><X size={18} /></button>
          </div>
          <div className="hostel-form-grid hostel-allocation-grid">
            <div className="hostel-form-field">
              <label htmlFor="allocation-room">Room</label>
              <select id="allocation-room" value={allocationForm.roomId} onChange={(e) => setAllocationForm({ ...allocationForm, roomId: e.target.value })} className="form-input">
                <option value="">{availableRooms.length ? 'Select available room' : 'No rooms with available beds'}</option>
                {availableRooms.map(r => <option key={r.id} value={r.id}>{getHostelName(r.hostelId)} · Room {r.number}</option>)}
              </select>
            </div>
            <div className="hostel-form-field">
              <label htmlFor="allocation-student">Student</label>
              <select id="allocation-student" value={allocationForm.studentId} onChange={(e) => setAllocationForm({ ...allocationForm, studentId: e.target.value })} className="form-input">
                <option value="">{unallocatedStudents.length ? 'Select student' : 'No unallocated students'}</option>
                {unallocatedStudents.map(s => <option key={s.id} value={s.id}>{getStudentName(s.id)}</option>)}
              </select>
            </div>
          </div>
          <div className="hostel-form-actions">
            <button type="button" onClick={() => setShowAllocationForm(false)} className="btn btn-secondary">Cancel</button>
            <button type="button" onClick={allocateStudent} className="btn btn-primary"><UserPlus size={15} /> Allocate student</button>
          </div>
        </div>
      )}

      <section className="hostel-section">
        <div className="hostel-section-heading">
          <div><h3>Hostels</h3><p>{filteredHostels.length} residences</p></div>
          <Building2 size={19} aria-hidden="true" />
        </div>
        <div className="hostel-card-grid">
          {filteredHostels.map((hostel) => {
            const hostelRooms = rooms.filter((room) => String(room.hostelId) === String(hostel.id));
            const hostelRoomIds = hostelRooms.map((room) => String(room.id));
            const placedStudents = allocations.filter((allocation) => hostelRoomIds.includes(String(allocation.roomId))).length;
            return (
              <article key={hostel.id} className="card hostel-card">
                <div className="hostel-card-top">
                  <div className="hostel-card-icon"><Home size={19} /></div>
                  <span className={`hostel-gender-badge hostel-gender-${String(hostel.gender || 'mixed').toLowerCase()}`}>
                    {hostel.gender || 'Mixed'}
                  </span>
                </div>
                <h4>{hostel.name || 'Unnamed hostel'}</h4>
                <div className="hostel-card-metrics">
                  <div><span>Rooms</span><strong>{hostelRooms.length}</strong></div>
                  <div><span>Bed capacity</span><strong>{Number(hostel.capacity || 0)}</strong></div>
                  <div><span>Placements</span><strong>{placedStudents}</strong></div>
                </div>
              </article>
            );
          })}
          {filteredHostels.length === 0 && (
            <div className="hostel-empty-card">
              <p>{hostels.length ? 'No hostels match your search.' : 'No hostels have been added yet.'}</p>
              {!hostels.length && canManage && (
                <button type="button" onClick={() => setShowHostelForm(true)} className="btn btn-primary">
                  <Plus size={15} /> Add first hostel
                </button>
              )}
            </div>
          )}
        </div>
      </section>

      <section className="hostel-section">
        <div className="hostel-section-heading">
          <div><h3>Rooms</h3><p>{filteredRooms.length} rooms</p></div>
          <BedDouble size={19} aria-hidden="true" />
        </div>
        <div className="hostel-card-grid">
          {filteredRooms.map((room) => {
            const occupants = allocations.filter((allocation) => String(allocation.roomId) === String(room.id)).length;
            const capacity = Number(room.capacity || 0);
            const isFull = capacity > 0 && occupants >= capacity;
            const hasCapacity = capacity > 0;
            return (
              <article key={room.id} className="card hostel-room-card">
                <div className="hostel-room-icon"><BedDouble size={18} /></div>
                <div className="hostel-room-heading">
                  <div><span>{getHostelName(room.hostelId)}</span><h4>Room {room.number || '—'}</h4></div>
                  <span className={`hostel-room-status ${!hasCapacity ? 'is-unavailable' : isFull ? 'is-full' : 'is-available'}`}>
                    {!hasCapacity ? 'Capacity unset' : isFull ? 'Full' : 'Available'}
                  </span>
                </div>
                <div className="hostel-room-capacity">
                  <span><Users size={14} /> {occupants} / {capacity} occupied</span>
                  <div className="hostel-capacity-track"><span style={{ width: `${capacity > 0 ? Math.min((occupants / capacity) * 100, 100) : 0}%` }} /></div>
                </div>
              </article>
            );
          })}
          {filteredRooms.length === 0 && (
            <div className="hostel-empty-card">
              <p>{rooms.length ? 'No rooms match your search.' : 'Add rooms to start managing capacity.'}</p>
              {!rooms.length && canManage && hostels.length > 0 && (
                <button type="button" onClick={() => setShowRoomForm(true)} className="btn btn-primary">
                  <Plus size={15} /> Add first room
                </button>
              )}
            </div>
          )}
        </div>
      </section>

      <section className="hostel-section">
        <div className="hostel-section-heading">
          <div><h3>Student allocations</h3><p>{filteredAllocations.length} placements</p></div>
          <UserPlus size={19} aria-hidden="true" />
        </div>
        <div className="hostel-allocation-grid-list">
          {filteredAllocations.map((allocation) => {
            const room = rooms.find((item) => String(item.id) === String(allocation.roomId));
            return (
              <article key={allocation.id} className="card hostel-allocation-card">
                <div className="hostel-student-avatar">{getStudentName(allocation.studentId).slice(0, 1).toUpperCase()}</div>
                <div className="hostel-allocation-details">
                  <h4>{getStudentName(allocation.studentId)}</h4>
                  <p>{room ? `${getHostelName(room.hostelId)} · Room ${room.number}` : 'Room assignment unavailable'}</p>
                </div>
                <span className="hostel-assigned-badge">Allocated</span>
              </article>
            );
          })}
          {filteredAllocations.length === 0 && (
            <div className="hostel-empty-card">
              <p>{allocations.length ? 'No student placements match your search.' : 'Student placements will appear here after allocation.'}</p>
              {!allocations.length && canManage && rooms.length > 0 && students.length > 0 && (
                <button type="button" onClick={() => setShowAllocationForm(true)} className="btn btn-primary">
                  <UserPlus size={15} /> Allocate first student
                </button>
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

export default HostelManagement;

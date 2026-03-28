import React, { useState, useEffect } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { getData, saveData, DB_KEYS } from '../utils/database';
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
  const [hostelForm, setHostelForm] = useState({ name: '', capacity: '', gender: 'mixed' });
  const [roomForm, setRoomForm] = useState({ hostelId: '', number: '', capacity: '' });
  const [allocationForm, setAllocationForm] = useState({ roomId: '', studentId: '' });

  useEffect(() => {
    setHostels(getData(DB_KEYS.HOSTELS));
    setRooms(getData(DB_KEYS.ROOMS));
    setAllocations(getData(DB_KEYS.ALLOCATIONS));
    setStudents(getData(DB_KEYS.STUDENTS));
  }, []);

  const createHostel = () => {
    const all = getData(DB_KEYS.HOSTELS);
    all.push({ id: Date.now().toString(), ...hostelForm });
    saveData(DB_KEYS.HOSTELS, all);
    setHostelForm({ name: '', capacity: '', gender: 'mixed' });
    setShowHostelForm(false);
    setHostels(getData(DB_KEYS.HOSTELS));
  };

  const createRoom = () => {
    const all = getData(DB_KEYS.ROOMS);
    all.push({ id: Date.now().toString(), ...roomForm });
    saveData(DB_KEYS.ROOMS, all);
    setRoomForm({ hostelId: '', number: '', capacity: '' });
    setShowRoomForm(false);
    setRooms(getData(DB_KEYS.ROOMS));
  };

  const allocateStudent = () => {
    const all = getData(DB_KEYS.ALLOCATIONS);
    all.push({ id: Date.now().toString(), ...allocationForm, allocatedBy: user.name });
    saveData(DB_KEYS.ALLOCATIONS, all);
    setAllocationForm({ roomId: '', studentId: '' });
    setShowAllocationForm(false);
    setAllocations(getData(DB_KEYS.ALLOCATIONS));
  };

  const canManage = user.role === 'admin' || user.role === 'warden';

  return (
    <div className="page">
      <div className="page-header">
        <h2 className="page-title gradient-text-blue">Hostel Management</h2>
        {canManage && (
          <div className="flex gap-2 flex-wrap">
            <button onClick={() => setShowHostelForm(!showHostelForm)} className="btn btn-primary">
              <Plus size={20} /><span>Add Hostel</span>
            </button>
            <button onClick={() => setShowRoomForm(!showRoomForm)} className="btn btn-success">
              <Plus size={20} /><span>Add Room</span>
            </button>
            <button onClick={() => setShowAllocationForm(!showAllocationForm)} className="btn btn-info">
              <Plus size={20} /><span>Allocate Student</span>
            </button>
          </div>
        )}
      </div>

      {showHostelForm && (
        <div className="card mb-6">
          <div className="card-header">
            <h3 className="text-xl font-semibold text-white">Add New Hostel</h3>
          </div>
          <div className="card-body">
          <div className="grid grid-cols-3 gap-4">
            <input placeholder="Hostel Name" value={hostelForm.name} onChange={(e) => setHostelForm({...hostelForm, name: e.target.value})} className="form-input" />
            <input placeholder="Capacity" value={hostelForm.capacity} onChange={(e) => setHostelForm({...hostelForm, capacity: e.target.value})} className="form-input" />
            <select value={hostelForm.gender} onChange={(e) => setHostelForm({...hostelForm, gender: e.target.value})} className="form-input">
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="mixed">Mixed</option>
            </select>
          </div>
          <div className="modal-footer px-0">
            <button onClick={createHostel} className="btn btn-primary">Create Hostel</button>
            <button onClick={() => setShowHostelForm(false)} className="btn btn-secondary">Cancel</button>
          </div>
          </div>
        </div>
      )}

      {showRoomForm && (
        <div className="card mb-6">
          <div className="card-header">
            <h3 className="text-xl font-semibold text-white">Add New Room</h3>
          </div>
          <div className="card-body">
          <div className="grid grid-cols-3 gap-4">
            <select value={roomForm.hostelId} onChange={(e) => setRoomForm({...roomForm, hostelId: e.target.value})} className="form-input">
              <option value="">Select Hostel</option>
              {hostels.map(h => <option key={h.id} value={h.id}>{h.name}</option>)}
            </select>
            <input placeholder="Room Number" value={roomForm.number} onChange={(e) => setRoomForm({...roomForm, number: e.target.value})} className="form-input" />
            <input placeholder="Capacity" value={roomForm.capacity} onChange={(e) => setRoomForm({...roomForm, capacity: e.target.value})} className="form-input" />
          </div>
          <div className="modal-footer px-0">
            <button onClick={createRoom} className="btn btn-primary">Create Room</button>
            <button onClick={() => setShowRoomForm(false)} className="btn btn-secondary">Cancel</button>
          </div>
          </div>
        </div>
      )}

      {showAllocationForm && (
        <div className="card mb-6">
          <div className="card-header">
            <h3 className="text-xl font-semibold text-white">Allocate Student to Room</h3>
          </div>
          <div className="card-body">
          <div className="grid grid-cols-2 gap-4">
            <select value={allocationForm.roomId} onChange={(e) => setAllocationForm({...allocationForm, roomId: e.target.value})} className="form-input">
              <option value="">Select Room</option>
              {rooms.map(r => <option key={r.id} value={r.id}>Room {r.number}</option>)}
            </select>
            <select value={allocationForm.studentId} onChange={(e) => setAllocationForm({...allocationForm, studentId: e.target.value})} className="form-input">
              <option value="">Select Student</option>
              {students.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
          <div className="modal-footer px-0">
            <button onClick={allocateStudent} className="btn btn-primary">Allocate Student</button>
            <button onClick={() => setShowAllocationForm(false)} className="btn btn-secondary">Cancel</button>
          </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {hostels.map(h => (
          <div key={h.id} className="card">
            <h3 className="text-lg font-semibold text-white mb-4">{h.name}</h3>
            <div className="space-y-2">
              <p className="text-sm text-gray-300"><span className="font-semibold">Capacity:</span> {h.capacity}</p>
              <p className="text-sm text-gray-300"><span className="font-semibold">Gender:</span> <span className="capitalize badge badge-info bg-blue-900/30 text-blue-400">{h.gender}</span></p>
              <p className="text-sm text-gray-300"><span className="font-semibold">Rooms:</span> {rooms.filter(r => r.hostelId === h.id).length}</p>
            </div>
          </div>
        ))}
      </div>
      {hostels.length === 0 && <div className="no-data">No hostels found</div>}
    </div>
  );
};

export default HostelManagement;

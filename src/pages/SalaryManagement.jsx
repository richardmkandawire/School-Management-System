import React, { useState } from 'react';
import { Plus, Edit, Trash2, DollarSign } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getData, saveData, DB_KEYS } from '../utils/database';

const SalaryManagement = () => {
  const { user } = useAuth();
  const [users, setUsers] = useState(() => {
    const allUsers = getData(DB_KEYS.USERS) || [];
    return allUsers.filter(u => !['admin', 'student'].includes(u.role));
  });
  const [salaries, setSalaries] = useState(() => getData(DB_KEYS.SALARIES) || []);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    userId: '',
    amount: '',
    month: new Date().toISOString().slice(0, 7),
    description: '',
    paymentDate: new Date().toISOString().split('T')[0],
    status: 'completed'
  });

  const refreshData = () => {
    const allUsers = getData(DB_KEYS.USERS) || [];
    setUsers(allUsers.filter(u => !['admin', 'student'].includes(u.role)));
    setSalaries(getData(DB_KEYS.SALARIES) || []);
  };

  const handleSubmit = () => {
    if (!form.userId || !form.amount || !form.month) {
      alert('Please fill in all required fields');
      return;
    }

    if (isNaN(parseFloat(form.amount)) || parseFloat(form.amount) <= 0) {
      alert('Please enter a valid amount');
      return;
    }

    const allSalaries = getData(DB_KEYS.SALARIES) || [];

    if (editingId) {
      const updated = allSalaries.map(s =>
        s.id === editingId ? { ...s, ...form, amount: parseFloat(form.amount) } : s
      );
      saveData(DB_KEYS.SALARIES, updated);
    } else {
      const staffMember = (getData(DB_KEYS.USERS) || []).find(u => u.id === form.userId);
      const newSalary = {
        id: new Date().getTime().toString(),
        ...form,
        amount: parseFloat(form.amount),
        userName: staffMember?.name || 'Unknown',
        userRole: staffMember?.role || 'Unknown',
        recordedBy: user.id,
        recordedByName: user.name,
        createdAt: new Date().toISOString()
      };
      allSalaries.push(newSalary);
      saveData(DB_KEYS.SALARIES, allSalaries);
    }

    setForm({
      userId: '',
      amount: '',
      month: new Date().toISOString().slice(0, 7),
      description: '',
      paymentDate: new Date().toISOString().split('T')[0],
      status: 'completed'
    });
    setEditingId(null);
    setShowForm(false);
    refreshData();
  };

  const editSalary = (salary) => {
    setForm({
      userId: salary.userId,
      amount: salary.amount.toString(),
      month: salary.month,
      description: salary.description,
      paymentDate: salary.paymentDate,
      status: salary.status
    });
    setEditingId(salary.id);
    setShowForm(true);
  };

  const deleteSalary = (id) => {
    if (!confirm('Delete this salary record?')) return;
    const allSalaries = getData(DB_KEYS.SALARIES) || [];
    saveData(DB_KEYS.SALARIES, allSalaries.filter(s => s.id !== id));
    refreshData();
  };

  const totalPaid = salaries
    .filter(s => s.status === 'completed')
    .reduce((sum, s) => sum + s.amount, 0);

  const currentMonthTotal = salaries
    .filter(s => s.month === new Date().toISOString().slice(0, 7) && s.status === 'completed')
    .reduce((sum, s) => sum + s.amount, 0);

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h2 className="page-title gradient-text-blue">Salary Management</h2>
          <p className="page-subtitle">Manage staff salary payments</p>
        </div>
        <button
          onClick={() => {
            setShowForm(!showForm);
            setEditingId(null);
            setForm({
              userId: '',
              amount: '',
              month: new Date().toISOString().slice(0, 7),
              description: '',
              paymentDate: new Date().toISOString().split('T')[0],
              status: 'completed'
            });
          }}
          className="bg-gradient-to-r from-cyan-600 to-blue-600 text-white px-6 py-3 rounded-xl hover:shadow-lg transition-all duration-200 flex items-center space-x-2 font-semibold"
        >
          <Plus size={20} />
          <span>Record Salary</span>
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 gap-6 mb-8">
        <div className="bg-gradient-to-r from-green-900/30 to-emerald-900/30 border-2 border-green-700 rounded-2xl p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-green-400 text-sm font-semibold">Total Paid</p>
              <p className="text-3xl font-bold text-green-300 mt-2">${totalPaid.toFixed(2)}</p>
            </div>
            <DollarSign className="text-green-400" size={48} />
          </div>
        </div>
        <div className="bg-gradient-to-r from-blue-900/30 to-cyan-900/30 border-2 border-blue-700 rounded-2xl p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-blue-400 text-sm font-semibold">This Month</p>
              <p className="text-3xl font-bold text-cyan-300 mt-2">${currentMonthTotal.toFixed(2)}</p>
            </div>
            <DollarSign className="text-cyan-400" size={48} />
          </div>
        </div>
      </div>

      {showForm && (
        <div className="card p-8 mb-8">
          <h3 className="font-bold mb-6 text-lg text-cyan-300">
            {editingId ? 'Edit Salary' : 'Record New Salary'}
          </h3>
          <div className="grid grid-cols-2 gap-4">
            <select
              value={form.userId}
              onChange={(e) => setForm({...form, userId: e.target.value})}
              disabled={editingId !== null}
              className="form-select disabled:opacity-50"
            >
              <option value="">Select Staff Member</option>
              {users.map(u => (
                <option key={u.id} value={u.id}>{u.name} ({u.role})</option>
              ))}
            </select>
            <input
              type="month"
              value={form.month}
              onChange={(e) => setForm({...form, month: e.target.value})}
              className="form-input"
            />
            <input
              type="number"
              placeholder="Amount"
              value={form.amount}
              onChange={(e) => setForm({...form, amount: e.target.value})}
              className="form-input"
              step="0.01"
            />
            <input
              type="date"
              value={form.paymentDate}
              onChange={(e) => setForm({...form, paymentDate: e.target.value})}
              className="form-input"
            />
            <input
              type="text"
              placeholder="Description (optional)"
              value={form.description}
              onChange={(e) => setForm({...form, description: e.target.value})}
              className="form-input"
            />
            <select
              value={form.status}
              onChange={(e) => setForm({...form, status: e.target.value})}
              className="form-select"
            >
              <option value="completed">Completed</option>
              <option value="pending">Pending</option>
              <option value="failed">Failed</option>
            </select>
          </div>
          <div className="flex space-x-3 mt-6">
            <button
              onClick={handleSubmit}
              className="btn-primary"
            >
              {editingId ? 'Update' : 'Record'} Salary
            </button>
            <button
              onClick={() => {
                setShowForm(false);
                setEditingId(null);
                setForm({
                  userId: '',
                  amount: '',
                  month: new Date().toISOString().slice(0, 7),
                  description: '',
                  paymentDate: new Date().toISOString().split('T')[0],
                  status: 'completed'
                });
              }}
              className="btn-secondary"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      <div className="card overflow-hidden">
        <table className="table">
          <thead>
            <tr>
              <th>Payment Date</th>
              <th>Staff Member</th>
              <th>Role</th>
              <th>Month</th>
              <th className="text-right">Amount</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {salaries.length === 0 ? (
              <tr>
                <td colSpan="7" className="px-6 py-8 text-center text-gray-400">
                  No salary records found
                </td>
              </tr>
            ) : (
              salaries.map((s) => (
                <tr key={s.id}>
                  <td className="font-medium">
                    {new Date(s.paymentDate).toLocaleDateString()}
                  </td>
                  <td className="font-semibold">{s.userName}</td>
                  <td className="text-gray-400 capitalize">{s.userRole}</td>
                  <td className="text-gray-400">{s.month}</td>
                  <td className="text-right font-bold text-green-400">${s.amount.toFixed(2)}</td>
                  <td>
                    <span className={`badge ${
                      s.status === 'completed' ? 'badge-success' :
                      s.status === 'pending' ? 'badge-warning' :
                      'badge-danger'
                    }`}>
                      {s.status.charAt(0).toUpperCase() + s.status.slice(1)}
                    </span>
                  </td>
                  <td>
                    <div className="flex space-x-2">
                      <button
                        onClick={() => editSalary(s)}
                        className="btn-secondary p-2"
                      >
                        <Edit size={16} />
                      </button>
                      <button
                        onClick={() => deleteSalary(s.id)}
                        className="btn-danger"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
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

export default SalaryManagement;

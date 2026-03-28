import React, { useState, useEffect } from 'react';
import { Plus, Edit, Trash2, DollarSign } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getData, saveData, DB_KEYS } from '../utils/database';

const FeesManagement = () => {
  const { user } = useAuth();
  const [students, setStudents] = useState([]);
  const [payments, setPayments] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [selectedStudent, setSelectedStudent] = useState('');
  const [form, setForm] = useState({
    studentId: '',
    amount: '',
    description: '',
    paymentDate: new Date().toISOString().split('T')[0],
    status: 'completed'
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = () => {
    const allStudents = getData(DB_KEYS.STUDENTS) || [];
    const allPayments = getData(DB_KEYS.FEES) || [];
    setStudents(allStudents);
    setPayments(allPayments);
  };

  const handleSubmit = () => {
    if (!form.studentId || !form.amount || !form.description) {
      alert('Please fill in all fields');
      return;
    }

    if (isNaN(parseFloat(form.amount)) || parseFloat(form.amount) <= 0) {
      alert('Please enter a valid amount');
      return;
    }

    const allPayments = getData(DB_KEYS.FEES) || [];

    if (editingId) {
      const updated = allPayments.map(p =>
        p.id === editingId ? { ...p, ...form, amount: parseFloat(form.amount) } : p
      );
      saveData(DB_KEYS.FEES, updated);
    } else {
      const student = students.find(s => s.id === form.studentId);
      const newPayment = {
        id: Date.now().toString(),
        ...form,
        amount: parseFloat(form.amount),
        studentName: student?.name || 'Unknown',
        recordedBy: user.id,
        recordedByName: user.name,
        createdAt: new Date().toISOString()
      };
      allPayments.push(newPayment);
      saveData(DB_KEYS.FEES, allPayments);
    }

    setForm({
      studentId: '',
      amount: '',
      description: '',
      paymentDate: new Date().toISOString().split('T')[0],
      status: 'completed'
    });
    setEditingId(null);
    setShowForm(false);
    loadData();
  };

  const editPayment = (payment) => {
    setForm({
      studentId: payment.studentId,
      amount: payment.amount.toString(),
      description: payment.description,
      paymentDate: payment.paymentDate,
      status: payment.status
    });
    setEditingId(payment.id);
    setShowForm(true);
  };

  const deletePayment = (id) => {
    if (!confirm('Delete this payment record?')) return;
    const allPayments = getData(DB_KEYS.FEES) || [];
    saveData(DB_KEYS.FEES, allPayments.filter(p => p.id !== id));
    loadData();
  };

  const calculateStudentTotal = (studentId) => {
    return payments
      .filter(p => p.studentId === studentId && p.status === 'completed')
      .reduce((sum, p) => sum + p.amount, 0);
  };

  const totalCollected = payments
    .filter(p => p.status === 'completed')
    .reduce((sum, p) => sum + p.amount, 0);

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h2 className="page-title gradient-text-blue">Fees Management</h2>
          <p className="page-subtitle">Manage student fee payments</p>
        </div>
        <button
          onClick={() => {
            setShowForm(!showForm);
            setEditingId(null);
            setForm({
              studentId: '',
              amount: '',
              description: '',
              paymentDate: new Date().toISOString().split('T')[0],
              status: 'completed'
            });
          }}
          className="bg-gradient-to-r from-cyan-600 to-blue-600 text-white px-6 py-3 rounded-xl hover:shadow-lg transition-all duration-200 flex items-center space-x-2 font-semibold"
        >
          <Plus size={20} />
          <span>Record Payment</span>
        </button>
      </div>

      {/* Summary Card */}
      <div className="bg-gradient-to-r from-green-900/30 to-emerald-900/30 border-2 border-green-700 rounded-2xl p-6 mb-8">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-green-400 text-sm font-semibold">Total Collected</p>
            <p className="text-4xl font-bold text-green-300 mt-2">${totalCollected.toFixed(2)}</p>
          </div>
          <DollarSign className="text-green-400" size={64} />
        </div>
      </div>

      {showForm && (
        <div className="card p-8 mb-8">
          <h3 className="font-bold mb-6 text-lg text-cyan-300">
            {editingId ? 'Edit Payment' : 'Record New Payment'}
          </h3>
          <div className="grid grid-cols-2 gap-4">
            <select
              value={form.studentId}
              onChange={(e) => setForm({...form, studentId: e.target.value})}
              disabled={editingId !== null}
              className="form-select disabled:opacity-50"
            >
              <option value="">Select Student</option>
              {students.map(s => (
                <option key={s.id} value={s.id}>{s.name} ({s.id})</option>
              ))}
            </select>
            <input
              type="number"
              placeholder="Amount"
              value={form.amount}
              onChange={(e) => setForm({...form, amount: e.target.value})}
              className="form-input"
              step="0.01"
            />
            <input
              type="text"
              placeholder="Description (e.g., Term 1 Tuition)"
              value={form.description}
              onChange={(e) => setForm({...form, description: e.target.value})}
              className="form-input col-span-2"
            />
            <input
              type="date"
              value={form.paymentDate}
              onChange={(e) => setForm({...form, paymentDate: e.target.value})}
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
              {editingId ? 'Update' : 'Record'} Payment
            </button>
            <button
              onClick={() => {
                setShowForm(false);
                setEditingId(null);
                setForm({
                  studentId: '',
                  amount: '',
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
              <th>Date</th>
              <th>Student</th>
              <th>Description</th>
              <th className="text-right">Amount</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {payments.length === 0 ? (
              <tr>
                <td colSpan="6" className="px-6 py-8 text-center text-gray-400">
                  No payment records found
                </td>
              </tr>
            ) : (
              payments.map((p, idx) => (
                <tr key={p.id}>
                  <td className="font-medium">
                    {new Date(p.paymentDate).toLocaleDateString()}
                  </td>
                  <td className="font-semibold">{p.studentName}</td>
                  <td className="text-gray-400">{p.description}</td>
                  <td className="text-right font-bold text-green-400">${p.amount.toFixed(2)}</td>
                  <td>
                    <span className={`badge ${
                      p.status === 'completed' ? 'badge-success' :
                      p.status === 'pending' ? 'badge-warning' :
                      'badge-danger'
                    }`}>
                      {p.status.charAt(0).toUpperCase() + p.status.slice(1)}
                    </span>
                  </td>
                  <td>
                    <div className="flex space-x-2">
                      <button
                        onClick={() => editPayment(p)}
                        className="btn-secondary p-2"
                      >
                        <Edit size={16} />
                      </button>
                      <button
                        onClick={() => deletePayment(p.id)}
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

export default FeesManagement;

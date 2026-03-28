import React, { useState, useEffect } from 'react';
import { Plus, Edit, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getData, saveData, DB_KEYS } from '../utils/database';

const AccountsManagement = () => {
  const { user } = useAuth();
  const [accounts, setAccounts] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    description: '',
    amount: '',
    type: 'income',
    category: '',
    date: new Date().toISOString().split('T')[0]
  });

  useEffect(() => {
    loadAccounts();
  }, []);

  const loadAccounts = () => {
    const allAccounts = getData(DB_KEYS.ACCOUNTS) || [];
    setAccounts(allAccounts);
  };

  const handleSubmit = () => {
    if (!form.description || !form.amount || !form.category) {
      alert('Please fill in all fields');
      return;
    }

    if (isNaN(parseFloat(form.amount)) || parseFloat(form.amount) <= 0) {
      alert('Please enter a valid amount');
      return;
    }

    const allAccounts = getData(DB_KEYS.ACCOUNTS) || [];

    if (editingId) {
      const updated = allAccounts.map(a =>
        a.id === editingId ? { ...a, ...form, amount: parseFloat(form.amount) } : a
      );
      saveData(DB_KEYS.ACCOUNTS, updated);
    } else {
      const newAccount = {
        id: Date.now().toString(),
        ...form,
        amount: parseFloat(form.amount),
        recordedBy: user.id,
        recordedByName: user.name,
        createdAt: new Date().toISOString()
      };
      allAccounts.push(newAccount);
      saveData(DB_KEYS.ACCOUNTS, allAccounts);
    }

    setForm({
      description: '',
      amount: '',
      type: 'income',
      category: '',
      date: new Date().toISOString().split('T')[0]
    });
    setEditingId(null);
    setShowForm(false);
    loadAccounts();
  };

  const editAccount = (account) => {
    setForm({
      description: account.description,
      amount: account.amount.toString(),
      type: account.type,
      category: account.category,
      date: account.date
    });
    setEditingId(account.id);
    setShowForm(true);
  };

  const deleteAccount = (id) => {
    if (!confirm('Delete this account entry?')) return;
    const allAccounts = getData(DB_KEYS.ACCOUNTS) || [];
    saveData(DB_KEYS.ACCOUNTS, allAccounts.filter(a => a.id !== id));
    loadAccounts();
  };

  const calculateTotals = () => {
    const totalIncome = accounts
      .filter(a => a.type === 'income')
      .reduce((sum, a) => sum + a.amount, 0);
    
    const totalExpense = accounts
      .filter(a => a.type === 'expense')
      .reduce((sum, a) => sum + a.amount, 0);
    
    return {
      totalIncome,
      totalExpense,
      balance: totalIncome - totalExpense
    };
  };

  const totals = calculateTotals();

  return (
    <div className="page">
      <div className="page-header">
        <h2 className="page-title gradient-text-blue">Accounts Management</h2>
        <button
          onClick={() => {
            setShowForm(!showForm);
            setEditingId(null);
            setForm({
              description: '',
              amount: '',
              type: 'income',
              category: '',
              date: new Date().toISOString().split('T')[0]
            });
          }}
          className="btn btn-primary"
        >
          <Plus size={20} />
          <span>Add Entry</span>
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-white p-6 rounded-xl shadow-sm border border-green-100">
          <p className="text-sm text-gray-600 mb-2">Total Income</p>
          <p className="text-3xl font-bold text-green-600">${totals.totalIncome.toFixed(2)}</p>
        </div>
        <div className="bg-white p-6 rounded-xl shadow-sm border border-red-100">
          <p className="text-sm text-gray-600 mb-2">Total Expense</p>
          <p className="text-3xl font-bold text-red-600">${totals.totalExpense.toFixed(2)}</p>
        </div>
        <div className={`bg-white p-6 rounded-xl shadow-sm border ${totals.balance >= 0 ? 'border-blue-100' : 'border-orange-100'}`}>
          <p className="text-sm text-gray-600 mb-2">Balance</p>
          <p className={`text-3xl font-bold ${totals.balance >= 0 ? 'text-blue-600' : 'text-orange-600'}`}>
            ${totals.balance.toFixed(2)}
          </p>
        </div>
      </div>

      {showForm && (
        <div className="bg-white p-6 rounded-xl shadow-sm border mb-6">
          <h3 className="font-semibold mb-4 text-lg">
            {editingId ? 'Edit Account Entry' : 'Create New Entry'}
          </h3>
          <div className="grid grid-cols-2 gap-4">
            <input
              type="text"
              placeholder="Description"
              value={form.description}
              onChange={(e) => setForm({...form, description: e.target.value})}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
            />
            <input
              type="number"
              placeholder="Amount"
              value={form.amount}
              onChange={(e) => setForm({...form, amount: e.target.value})}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
              step="0.01"
            />
            <select
              value={form.type}
              onChange={(e) => setForm({...form, type: e.target.value})}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
            >
              <option value="income">Income</option>
              <option value="expense">Expense</option>
            </select>
            <input
              type="text"
              placeholder="Category (e.g., Tuition, Salary, Supplies)"
              value={form.category}
              onChange={(e) => setForm({...form, category: e.target.value})}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
            />
            <input
              type="date"
              value={form.date}
              onChange={(e) => setForm({...form, date: e.target.value})}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <div className="flex space-x-2 mt-4">
            <button
              onClick={handleSubmit}
              className="bg-indigo-600 text-white px-6 py-2 rounded-lg hover:bg-indigo-700"
            >
              {editingId ? 'Update' : 'Create'} Entry
            </button>
            <button
              onClick={() => {
                setShowForm(false);
                setEditingId(null);
                setForm({
                  description: '',
                  amount: '',
                  type: 'income',
                  category: '',
                  date: new Date().toISOString().split('T')[0]
                });
              }}
              className="bg-gray-300 text-gray-700 px-6 py-2 rounded-lg hover:bg-gray-400"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Accounts Table */}
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-50 border-b">
            <tr>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Date</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Description</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Category</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Type</th>
              <th className="px-6 py-3 text-right text-sm font-semibold text-gray-700">Amount</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Recorded By</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Actions</th>
            </tr>
          </thead>
          <tbody>
            {accounts.length === 0 ? (
              <tr>
                <td colSpan="7" className="px-6 py-4 text-center text-gray-500">
                  No account entries found
                </td>
              </tr>
            ) : (
              accounts.map(account => (
                <tr key={account.id} className="border-b hover:bg-gray-50">
                  <td className="px-6 py-3 text-sm text-gray-900">
                    {new Date(account.date).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-3 text-sm text-gray-900 font-medium">
                    {account.description}
                  </td>
                  <td className="px-6 py-3 text-sm text-gray-600">
                    {account.category}
                  </td>
                  <td className="px-6 py-3 text-sm">
                    <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                      account.type === 'income'
                        ? 'bg-green-100 text-green-800'
                        : 'bg-red-100 text-red-800'
                    }`}>
                      {account.type.toUpperCase()}
                    </span>
                  </td>
                  <td className={`px-6 py-3 text-sm font-semibold text-right ${
                    account.type === 'income' ? 'text-green-600' : 'text-red-600'
                  }`}>
                    {account.type === 'income' ? '+' : '-'}${account.amount.toFixed(2)}
                  </td>
                  <td className="px-6 py-3 text-sm text-gray-600">
                    {account.recordedByName}
                  </td>
                  <td className="px-6 py-3 text-sm space-x-2 flex">
                    <button
                      onClick={() => editAccount(account)}
                      className="text-indigo-600 hover:text-indigo-800"
                      title="Edit"
                    >
                      <Edit size={18} />
                    </button>
                    <button
                      onClick={() => deleteAccount(account.id)}
                      className="text-red-600 hover:text-red-800"
                      title="Delete"
                    >
                      <Trash2 size={18} />
                    </button>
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

export default AccountsManagement;

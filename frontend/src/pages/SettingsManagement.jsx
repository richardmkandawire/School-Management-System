import React, { useState } from 'react';
import { Eye, EyeOff, Check, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getCollection, saveCollection, DB_KEYS } from '../utils/api';

const SettingsManagement = () => {
  const { user } = useAuth();
  const isStudent = (user?.role || '').toLowerCase() === 'student';
  const [activeTab, setActiveTab] = useState('password');
  const [message, setMessage] = useState({ type: '', text: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });

  const [emailForm, setEmailForm] = useState({
    newEmail: user?.email || '',
    password: ''
  });

  const [usernameForm, setUsernameForm] = useState({
    newUsername: user?.name || '',
    password: ''
  });

  const handlePasswordChange = async () => {
    setMessage({ type: '', text: '' });

    if (!passwordForm.currentPassword || !passwordForm.newPassword || !passwordForm.confirmPassword) {
      setMessage({ type: 'error', text: 'Please fill in all password fields' });
      return;
    }

    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setMessage({ type: 'error', text: 'New passwords do not match' });
      return;
    }

    if (passwordForm.newPassword.length < 6) {
      setMessage({ type: 'error', text: 'New password must be at least 6 characters' });
      return;
    }

    if (passwordForm.currentPassword === passwordForm.newPassword) {
      setMessage({ type: 'error', text: 'New password must be different from current password' });
      return;
    }

    const users = await getCollection(DB_KEYS.USERS) || [];
    const userIndex = users.findIndex(u => u.id === user.id);

    if (userIndex === -1) {
      setMessage({ type: 'error', text: 'User not found' });
      return;
    }

    if (users[userIndex].password !== passwordForm.currentPassword) {
      setMessage({ type: 'error', text: 'Current password is incorrect' });
      return;
    }

    users[userIndex].password = passwordForm.newPassword;
    await saveCollection(DB_KEYS.USERS, users);

    setMessage({ type: 'success', text: 'Password updated successfully!' });
    setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    setTimeout(() => setMessage({ type: '', text: '' }), 3000);
  };

  const handleUsernameChange = async () => {
    setMessage({ type: '', text: '' });

    if (!usernameForm.newUsername || !usernameForm.password) {
      setMessage({ type: 'error', text: 'Please fill in all fields' });
      return;
    }

    if (usernameForm.newUsername.length < 2) {
      setMessage({ type: 'error', text: 'Username must be at least 2 characters' });
      return;
    }

    const users = await getCollection(DB_KEYS.USERS) || [];
    const userIndex = users.findIndex(u => u.id === user.id);

    if (userIndex === -1) {
      setMessage({ type: 'error', text: 'User not found' });
      return;
    }

    if (users[userIndex].password !== usernameForm.password) {
      setMessage({ type: 'error', text: 'Password is incorrect' });
      return;
    }

    users[userIndex].name = usernameForm.newUsername;
    await saveCollection(DB_KEYS.USERS, users);

    setMessage({ type: 'success', text: 'Username updated successfully!' });
    setUsernameForm({ newUsername: usernameForm.newUsername, password: '' });
    setTimeout(() => setMessage({ type: '', text: '' }), 3000);
  };

  const handleEmailChange = async () => {
    setMessage({ type: '', text: '' });

    if (isStudent) {
      setMessage({ type: 'error', text: 'Students cannot change email.' });
      return;
    }

    if (!emailForm.newEmail || !emailForm.password) {
      setMessage({ type: 'error', text: 'Please fill in all fields' });
      return;
    }

    if (!emailForm.newEmail.includes('@')) {
      setMessage({ type: 'error', text: 'Please enter a valid email address' });
      return;
    }

    const users = await getCollection(DB_KEYS.USERS) || [];
    const userIndex = users.findIndex(u => u.id === user.id);

    if (userIndex === -1) {
      setMessage({ type: 'error', text: 'User not found' });
      return;
    }

    if (users[userIndex].password !== emailForm.password) {
      setMessage({ type: 'error', text: 'Password is incorrect' });
      return;
    }

    if (users.some(u => u.email === emailForm.newEmail && u.id !== user.id)) {
      setMessage({ type: 'error', text: 'This email is already in use' });
      return;
    }

    users[userIndex].email = emailForm.newEmail;
    await saveCollection(DB_KEYS.USERS, users);

    setMessage({ type: 'success', text: 'Email updated successfully!' });
    setEmailForm({ newEmail: emailForm.newEmail, password: '' });
    setTimeout(() => setMessage({ type: '', text: '' }), 3000);
  };

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h2 className="page-title">Account Settings</h2>
          <p className="page-subtitle">Manage your login credentials and account information</p>
        </div>
      </div>
      <div className="max-w-2xl mx-auto bg-white rounded-xl shadow-sm p-6 border">

        {message.text && (
          <div className={`p-4 rounded-lg mb-6 flex items-center space-x-2 ${
            message.type === 'success' 
              ? 'bg-green-50 border border-green-200 text-green-800' 
              : 'bg-red-50 border border-red-200 text-red-800'
          }`}>
            {message.type === 'success' ? (
              <Check size={20} />
            ) : (
              <AlertCircle size={20} />
            )}
            <span>{message.text}</span>
          </div>
        )}

        {/* User Info Card */}
        <div className="bg-gradient-to-r from-indigo-50 to-blue-50 p-6 rounded-lg border border-indigo-100 mb-6">
          <div className="grid grid-cols-2 gap-6">
            <div>
              <p className="text-sm text-gray-600 mb-1">Username</p>
              <p className="text-lg font-semibold text-gray-900">{user?.name || 'N/A'}</p>
            </div>
            <div>
              <p className="text-sm text-gray-600 mb-1">Email</p>
              <p className="text-lg font-semibold text-gray-900">{user?.email || 'N/A'}</p>
            </div>
            <div>
              <p className="text-sm text-gray-600 mb-1">Role</p>
              <p className="text-lg font-semibold text-gray-900 capitalize">{user?.role || 'N/A'}</p>
            </div>
            <div>
              <p className="text-sm text-gray-600 mb-1">Department</p>
              <p className="text-lg font-semibold text-gray-900">{user?.department || 'N/A'}</p>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex space-x-4 border-b mb-6">
          <button
            onClick={() => setActiveTab('password')}
            className={`px-4 py-2 font-medium transition-colors ${
              activeTab === 'password'
                ? 'border-b-2 border-indigo-600 text-indigo-600'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            Change Password
          </button>
          <button
            onClick={() => setActiveTab('username')}
            className={`px-4 py-2 font-medium transition-colors ${
              activeTab === 'username'
                ? 'border-b-2 border-indigo-600 text-indigo-600'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            Change Username
          </button>
          <button
            onClick={() => setActiveTab('email')}
            className={`px-4 py-2 font-medium transition-colors ${
              activeTab === 'email'
                ? 'border-b-2 border-indigo-600 text-indigo-600'
                : 'text-gray-600 hover:text-gray-900'
            } ${isStudent ? 'cursor-not-allowed opacity-60' : ''}`}
            disabled={isStudent}
          >
            Change Email
          </button>
        </div>

        {/* Change Password Tab */}
        {activeTab === 'password' && (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Current Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={passwordForm.currentPassword}
                  onChange={(e) => setPasswordForm({...passwordForm, currentPassword: e.target.value})}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                  placeholder="Enter your current password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                New Password
              </label>
              <div className="relative">
                <input
                  type={showNewPassword ? 'text' : 'password'}
                  value={passwordForm.newPassword}
                  onChange={(e) => setPasswordForm({...passwordForm, newPassword: e.target.value})}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                  placeholder="Enter your new password"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword(!showNewPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                >
                  {showNewPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              <p className="text-xs text-gray-500 mt-1">At least 6 characters</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Confirm New Password
              </label>
              <div className="relative">
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  value={passwordForm.confirmPassword}
                  onChange={(e) => setPasswordForm({...passwordForm, confirmPassword: e.target.value})}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                  placeholder="Confirm your new password"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                >
                  {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <button
              onClick={handlePasswordChange}
              className="w-full bg-indigo-600 text-white py-2 rounded-lg hover:bg-indigo-700 font-medium mt-6"
            >
              Update Password
            </button>
          </div>
        )}

        {/* Change Username Tab */}
        {activeTab === 'username' && (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Current Username
              </label>
              <input
                value={user?.name || ''}
                disabled
                className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-50 text-gray-600 cursor-not-allowed"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                New Username
              </label>
              <input
                value={usernameForm.newUsername}
                onChange={(e) => setUsernameForm({...usernameForm, newUsername: e.target.value})}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                placeholder="Enter your new username"
              />
              <p className="text-xs text-gray-500 mt-1">2 characters minimum</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Password (for verification)
              </label>
              <input
                type="password"
                value={usernameForm.password}
                onChange={(e) => setUsernameForm({...usernameForm, password: e.target.value})}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                placeholder="Enter your password to confirm"
              />
            </div>

            <button
              onClick={handleUsernameChange}
              className="w-full bg-indigo-600 text-white py-2 rounded-lg hover:bg-indigo-700 font-medium mt-6"
            >
              Update Username
            </button>
          </div>
        )}

        {/* Change Email Tab */}
        {activeTab === 'email' && (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Current Email
              </label>
              <input
                type="email"
                value={user?.email || ''}
                disabled
                className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-50 text-gray-600 cursor-not-allowed"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                New Email Address
              </label>
              <input
                type="email"
                value={emailForm.newEmail}
                onChange={(e) => setEmailForm({...emailForm, newEmail: e.target.value})}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                placeholder="Enter your new email address"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Password (for verification)
              </label>
              <input
                type="password"
                value={emailForm.password}
                onChange={(e) => setEmailForm({...emailForm, password: e.target.value})}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                placeholder="Enter your password to confirm"
              />
              <p className="text-xs text-gray-500 mt-1">We need your password to confirm this change</p>
            </div>

            <button
              onClick={handleEmailChange}
              className="w-full bg-indigo-600 text-white py-2 rounded-lg hover:bg-indigo-700 font-medium mt-6"
            >
              Update Email
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default SettingsManagement;

import React, { useState } from 'react';
import { GraduationCap, AlertCircle, Mail, Lock, Eye, EyeOff, Sparkles, ArrowRight, ShieldCheck, KeyRound, ScanFace } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Link } from 'react-router-dom';
import { getData, DB_KEYS } from '../utils/database';
import FaceLogin from '../components/FaceLogin';


const Login = () => {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [twoFactorRequired, setTwoFactorRequired] = useState(false);
  const [twoFactorCode, setTwoFactorCode] = useState('');
  const [pendingUser, setPendingUser] = useState(null);
  const [showReset, setShowReset] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetNew, setResetNew] = useState('');
  const [resetConfirm, setResetConfirm] = useState('');
  const [resetError, setResetError] = useState('');
  const [resetSuccess, setResetSuccess] = useState('');
  const [faceLoginMode, setFaceLoginMode] = useState(false);

  const handleSubmit = async (e) => {
    if (e) e.preventDefault();

    setError('');
    setIsLoading(true);

    try {
      const users = getData(DB_KEYS.USERS);
      const user = users.find(u => u.email === email && u.password === password);

      if (user) {
        if (user.twoFactorCode) {
          setPendingUser(user);
          setTwoFactorRequired(true);
          setIsLoading(false);
        } else {
          setTimeout(() => {
            login(user);
          }, 500);
        }
      } else {
        setError('Invalid email or password. Please try again.');
      }
    } catch (error) {
      setError('An error occurred. Please try again.');
    } finally {
      if (!twoFactorRequired) setIsLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !isLoading) {
      handleSubmit();
    }
  };

  const verifyTwoFactor = () => {
    if (!pendingUser) return;
    if (String(twoFactorCode).trim() === String(pendingUser.twoFactorCode)) {
      login(pendingUser);
    } else {
      setError('Invalid verification code.');
    }
  };

  const handleReset = () => {
    setResetError('');
    setResetSuccess('');
    const users = getData(DB_KEYS.USERS) || [];
    const idx = users.findIndex(u => (u.email || '').toLowerCase() === resetEmail.toLowerCase());
    if (idx === -1) {
      setResetError('No account found for this email.');
      return;
    }
    if (!resetNew || resetNew.length < 6) {
      setResetError('Password must be at least 6 characters.');
      return;
    }
    if (resetNew !== resetConfirm) {
      setResetError('Passwords do not match.');
      return;
    }
    users[idx] = { ...users[idx], password: resetNew };
    localStorage.setItem(DB_KEYS.USERS, JSON.stringify(users));
    setResetSuccess('Password updated successfully. You can sign in now.');
    setResetEmail('');
    setResetNew('');
    setResetConfirm('');
  };

  if (faceLoginMode) {
    return (
      <div className="page" style={{ minHeight: '100vh', display: 'grid', placeItems: 'center' }}>
        <FaceLogin
          onBack={() => setFaceLoginMode(false)}
          onSuccess={() => {
            // Navigation handled by auth context
          }}
        />
      </div>
    );
  }

  return (
    <div className="page" style={{ minHeight: '100vh', display: 'grid', placeItems: 'center' }}>
      <div className="card" style={{ maxWidth: '480px', width: '100%' }}>
        <div className="text-center mb-6">
          <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 80, height: 80, borderRadius: 16, background: 'linear-gradient(135deg,#06b6d4 0%, #2563eb 100%)', boxShadow: 'var(--shadow-lg)', marginBottom: '1rem' }}>
            <GraduationCap color="#fff" size={40} />
          </div>
          <h1 className="section-title">Welcome Back</h1>
          <p className="text-sm" style={{ color: 'var(--color-gray-600)' }}>School Management System</p>
        </div>

        <div className="space-y-3">
          <div>
            <label className="label">Email Address</label>
            <div style={{ position: 'relative' }}>
              <Mail size={20} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--color-gray-400)' }} />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onKeyPress={handleKeyPress}
                disabled={isLoading}
                placeholder="your@email.com"
                className="field"
                style={{ paddingLeft: '2.5rem' }}
              />
            </div>
          </div>

          <div>
            <label className="label">Password</label>
            <div style={{ position: 'relative' }}>
              <Lock size={20} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--color-gray-400)' }} />
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onKeyPress={handleKeyPress}
                disabled={isLoading}
                placeholder="*******"
                className="field"
                style={{ paddingLeft: '2.5rem', paddingRight: '2.5rem' }}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                tabIndex={-1}
                style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--color-gray-500)' }}
              >
                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>
          </div>

          {error && (
            <div className="alert alert-error">
              <AlertCircle size={18} />
              <span className="text-sm">{error}</span>
            </div>
          )}

          <button
            onClick={handleSubmit}
            disabled={isLoading || !email || !password}
            className="btn btn-primary w-full"
          >
            {isLoading ? 'Signing in...' : (
              <>
                <span>Sign In</span>
                <ArrowRight className="w-5 h-5" />
              </>
            )}
          </button>

          <div className="divider"><span>or</span></div>

          <button
            type="button"
            onClick={() => setFaceLoginMode(true)}
            className="btn btn-secondary w-full"
            disabled={isLoading}
          >
            <ScanFace size={20} />
            <span>Sign in with Face Recognition</span>
          </button>

          {twoFactorRequired && (
            <div className="card" style={{ marginTop: '1rem' }}>
              <div className="flex items-center space-x-2 mb-2">
                <ShieldCheck size={18} />
                <p className="font-semibold">Two-Factor Verification</p>
              </div>
              <div style={{ position: 'relative' }}>
                <KeyRound size={18} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--color-gray-400)' }} />
                <input
                  type="text"
                  value={twoFactorCode}
                  onChange={(e) => setTwoFactorCode(e.target.value)}
                  placeholder="Enter 6-digit code"
                  className="field"
                  style={{ paddingLeft: '2.5rem' }}
                />
              </div>
              <div style={{ marginTop: '0.75rem' }}>
                <button className="btn btn-secondary w-full" onClick={verifyTwoFactor}>Verify Code</button>
              </div>
            </div>
          )}

          <div className="divider"></div>

          <div className="text-center">
            <button className="link" disabled={isLoading} onClick={() => setShowReset(!showReset)}>Forgot password?</button>
            <p className="text-xs" style={{ color: 'var(--color-gray-500)', marginTop: '0.25rem' }}>
              Contact administrator for account assistance
            </p>
          </div>

          {showReset && (
            <div className="card" style={{ marginTop: '0.75rem' }}>
              <div className="text-center mb-2">
                <p className="font-semibold">Reset Password</p>
              </div>
              <div className="space-y-3">
                <div style={{ position: 'relative' }}>
                  <Mail size={18} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--color-gray-400)' }} />
                  <input
                    type="email"
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                    placeholder="Account email"
                    className="field"
                    style={{ paddingLeft: '2.5rem' }}
                  />
                </div>
                <input
                  type="password"
                  value={resetNew}
                  onChange={(e) => setResetNew(e.target.value)}
                  placeholder="New password"
                  className="field"
                />
                <input
                  type="password"
                  value={resetConfirm}
                  onChange={(e) => setResetConfirm(e.target.value)}
                  placeholder="Confirm new password"
                  className="field"
                />
                {resetError && (
                  <div className="alert alert-error">
                    <AlertCircle size={18} />
                    <span className="text-sm">{resetError}</span>
                  </div>
                )}
                {resetSuccess && (
                  <div className="alert alert-success">
                    <span className="text-sm">{resetSuccess}</span>
                  </div>
                )}
                <button className="btn w-full" onClick={handleReset}>Update Password</button>
              </div>
            </div>
          )}

          <div className="text-center" style={{ marginTop: '0.75rem' }}>
            <p className="text-sm" style={{ color: 'var(--color-gray-600)', marginBottom: '0.5rem' }}>New Student?</p>
            <Link to="/apply" className="btn">
              <span>Apply for Admission</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </div>

      <p className="text-sm" style={{ color: 'var(--color-gray-600)', marginTop: '1rem' }}>
        © 2026 School Management System. All rights reserved.
      </p>
    </div>
  );
};

export default Login;

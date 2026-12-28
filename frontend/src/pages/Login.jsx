import React, { useState } from 'react';
import { GraduationCap, AlertCircle, Mail, Lock, Eye, EyeOff, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Link } from 'react-router-dom';

const Login = () => {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = async (e) => {
    if (e) e.preventDefault();

    setError('');
    setIsLoading(true);

    try {
      await login(email.trim(), password);
    } catch (error) {
      setError(error.message || 'Unable to sign in. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !isLoading) {
      handleSubmit();
    }
  };

  return (
    <div className="page login-page">
      <div className="card login-card" style={{ maxWidth: '480px', width: '100%' }}>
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

          <p className="text-center text-xs text-gray-500">
            Face recognition sign-in requires server-side enrollment and is temporarily unavailable.
          </p>

          <div className="text-center">
            <button
              className="link"
              disabled={isLoading}
              onClick={() => setError('Password resets are managed by your system administrator.')}
            >
              Forgot password?
            </button>
            <p className="text-xs" style={{ color: 'var(--color-gray-500)', marginTop: '0.25rem' }}>
              Contact administrator for account assistance
            </p>
          </div>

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

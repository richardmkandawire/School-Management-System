import React, { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Login from './pages/Login';
import Layout from './components/Layout';
import StudentApplication from './pages/ApplicationForm';

function AppContent() {
  const { user, authReady } = useAuth();
  const [syncError, setSyncError] = useState('');

  useEffect(() => {
    const handleApiError = (event) => setSyncError(event.detail || 'Database request failed.');
    window.addEventListener('api-request-error', handleApiError);
    return () => window.removeEventListener('api-request-error', handleApiError);
  }, []);

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <Routes>
        <Route path="/apply" element={<StudentApplication />} />
        <Route path="/login" element={user ? <Navigate to="/" replace /> : <Login />} />
        <Route path="/" element={user ? <Layout /> : <Navigate to="/login" replace />} />
        <Route path="/*" element={<Navigate to="/" replace />} />
      </Routes>
      {syncError && (
        <div className="alert alert-error fixed top-4 right-4 z-50" role="alert">
          Database sync failed: {syncError}
          <button type="button" onClick={() => setSyncError('')} aria-label="Dismiss error">×</button>
        </div>
      )}
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppContent />
      </BrowserRouter>
    </AuthProvider>
  );
}

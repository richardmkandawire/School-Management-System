import React, { useRef, useState, useEffect } from 'react';
import { Camera, Scan, UserCheck, AlertCircle, ArrowLeft, Fingerprint, ScanFace } from 'lucide-react';
import { loadFaceRecognitionModels, detectFace, findBestMatch, createLabeledDescriptor } from '../utils/faceRecognition';
import { getCollection, DB_KEYS } from '../utils/api';
import { getCameraErrorInfo, requestCameraStream } from '../utils/camera';
import { useAuth } from '../context/AuthContext';

const FaceLogin = ({ onBack, onSuccess }) => {
  const videoRef = useRef(null);
  const { login } = useAuth();
  const [isLoading, setIsLoading] = useState(true);
  const [isScanning, setIsScanning] = useState(false);
  const [status, setStatus] = useState('Initializing camera...');
  const [error, setError] = useState('');
  const [matchResult, setMatchResult] = useState(null);
  const [cameraError, setCameraError] = useState(null);
  const scanIntervalRef = useRef(null);

  useEffect(() => {
    initializeFaceLogin();
    return () => cleanup();
  }, []);

  const initializeFaceLogin = async () => {
    try {
      setIsLoading(true);
      setStatus('Initializing camera...');
      await loadFaceRecognitionModels();
      const stream = await requestCameraStream();

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        setCameraError(null);
        setError('');
        setIsLoading(false);
        setStatus('Position your face in the frame');
        startScanning();
      }
    } catch (err) {
      const errorInfo = getCameraErrorInfo(err);
      setCameraError(errorInfo);
      setError(`${errorInfo.title}: ${errorInfo.message}`);
      setIsLoading(false);
      console.error('Camera error:', err.name, err.message);
    }
  };

  const cleanup = () => {
    if (scanIntervalRef.current) clearInterval(scanIntervalRef.current);
    if (videoRef.current?.srcObject) {
      videoRef.current.srcObject.getTracks().forEach(track => track.stop());
    }
  };

  const startScanning = () => {
    setIsScanning(true);
    scanIntervalRef.current = setInterval(scanForFace, 500);
  };

  const scanForFace = async () => {
    if (!videoRef.current || isLoading) return;

    try {
      const detection = await detectFace(videoRef.current);

      if (!detection) {
        setStatus('Looking for face...');
        return;
      }

      setStatus('Face detected - matching...');

      // Load registered faces
      const registeredFaces = await getCollection(DB_KEYS.FACE_DATA) || [];

      if (registeredFaces.length === 0) {
        setError('No registered faces found. Please register first.');
        cleanup();
        return;
      }

      // Create labeled descriptors
      const labeledDescriptors = registeredFaces.map(faceData => {
        const descriptors = faceData.descriptors.map(d => new Float32Array(d));
        return createLabeledDescriptor(faceData.userId, descriptors);
      });

      // Find match
      const match = findBestMatch(detection.descriptor, labeledDescriptors);

      if (match && match.label !== 'unknown' && match.confidence > 70) {
        setMatchResult(match);
        cleanup();
        await authenticateUser(match.label, match.confidence);
      } else {
        setStatus('Face not recognized. Try again.');
      }
    } catch (err) {
      console.error('Scan error:', err);
    }
  };

  const authenticateUser = async (userId, confidence) => {
    try {
      // Find user by ID
      const users = await getCollection(DB_KEYS.USERS) || [];
      const students = await getCollection(DB_KEYS.STUDENTS) || [];

      let user = users.find(u => u.id === userId);
      let role = 'user';

      if (!user) {
        // Check if it's a student
        const student = students.find(s => s.id === userId);
        if (student) {
          user = {
            id: student.id,
            name: student.name,
            email: student.email,
            role: 'student',
            faceAuthenticated: true,
            confidence
          };
          role = 'student';
        }
      } else {
        user = {
          ...user,
          faceAuthenticated: true,
          confidence
        };
        role = user.role || 'user';
      }

      if (user) {
        setStatus('Authentication successful!');
        login(user);
        if (onSuccess) onSuccess(user);
      } else {
        setError('User not found. Please contact administrator.');
      }
    } catch (err) {
      setError('Authentication failed. Please try again.');
      console.error('Auth error:', err);
    }
  };

  return (
    <div className="card" style={{ maxWidth: '450px', margin: '0 auto' }}>
      <div className="text-center mb-4">
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: 64,
            height: 64,
            borderRadius: '50%',
            background: 'linear-gradient(135deg, #8b5cf6 0%, #6366f1 100%)',
            marginBottom: '1rem'
          }}
        >
          <Fingerprint size={32} color="#fff" />
        </div>
        <h3 className="section-title">Face Login</h3>
        <p className="text-sm" style={{ color: 'var(--color-gray-600)' }}>
          {status}
        </p>
      </div>

      <div style={{ position: 'relative', marginBottom: '1rem' }}>
        <video
          ref={videoRef}
          autoPlay
          muted
          playsInline
          style={{
            width: '100%',
            borderRadius: '12px',
            transform: 'scaleX(-1)',
            display: isLoading ? 'none' : 'block'
          }}
        />

        {/* Scan overlay */}
        {!isLoading && (
          <div
            style={{
              position: 'absolute',
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              width: '200px',
              height: '200px',
              border: '2px dashed rgba(255,255,255,0.5)',
              borderRadius: '50%',
              pointerEvents: 'none'
            }}
          >
            {isScanning && (
              <div
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  borderRadius: '50%',
                  border: '2px solid #22c55e',
                  animation: 'pulse 1.5s infinite',
                  opacity: 0.7
                }}
              />
            )}
          </div>
        )}

        {isLoading && (
          <div className="text-center py-8">
            <div className="spinner" />
            <p className="text-sm mt-2">Loading face recognition...</p>
          </div>
        )}
      </div>

      {cameraError && (
        <div className="alert alert-error mb-3" style={{ flexDirection: 'column', alignItems: 'stretch' }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.5rem', marginBottom: '0.75rem' }}>
            <AlertCircle size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
            <div className="text-sm" style={{ flex: 1 }}>
              <strong>{cameraError.title}</strong>
              <p style={{ marginTop: '0.25rem', opacity: 0.9 }}>{cameraError.message}</p>
              {!window.isSecureContext && (
                <p style={{ marginTop: '0.5rem', opacity: 0.9 }}>
                  Try opening <strong>http://localhost:5173</strong> instead of the network address.
                </p>
              )}
            </div>
          </div>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button
              className="btn btn-primary"
              onClick={() => {
                setCameraError(null);
                setError('');
                initializeFaceLogin();
              }}
              style={{ flex: 1 }}
            >
              <ScanFace size={18} />
              <span>Try Again</span>
            </button>
            <button
              className="btn btn-secondary"
              onClick={onBack}
              style={{ flex: 1 }}
            >
              <ArrowLeft size={18} />
              <span>Use Password</span>
            </button>
          </div>
        </div>
      )}

      {error && !cameraError && (
        <div className="alert alert-error mb-3">
          <AlertCircle size={18} />
          <span className="text-sm">{error}</span>
        </div>
      )}

      {matchResult && (
        <div className="alert alert-success mb-3">
          <UserCheck size={18} />
          <span className="text-sm">
            Matched with {matchResult.confidence}% confidence
          </span>
        </div>
      )}

      {cameraError ? (
        <button
          className="btn btn-primary w-full"
          onClick={onBack}
          style={{ background: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)' }}
        >
          <ArrowLeft size={18} />
          <span>Use Password Login Instead</span>
        </button>
      ) : (
        <button className="btn btn-secondary w-full" onClick={onBack}>
          <ArrowLeft size={18} />
          <span>Back to Password Login</span>
        </button>
      )}

      <style>{`
        @keyframes pulse {
          0% { transform: scale(1); opacity: 0.7; }
          50% { transform: scale(1.1); opacity: 0.3; }
          100% { transform: scale(1); opacity: 0.7; }
        }
      `}</style>
    </div>
  );
};

export default FaceLogin;

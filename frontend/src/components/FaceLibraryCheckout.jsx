import React, { useRef, useState, useEffect } from 'react';
import { BookOpen, Scan, CheckCircle, XCircle, AlertCircle, Camera } from 'lucide-react';
import { loadFaceRecognitionModels, detectFace, findBestMatch, createLabeledDescriptor } from '../utils/faceRecognition';
import { getCollection, saveCollection, DB_KEYS } from '../utils/api';
import { getCameraErrorInfo, requestCameraStream } from '../utils/camera';

const FaceLibraryCheckout = ({ book, onComplete, onCancel }) => {
  const videoRef = useRef(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isScanning, setIsScanning] = useState(false);
  const [status, setStatus] = useState('Initializing face recognition...');
  const [error, setError] = useState('');
  const [matchedUser, setMatchedUser] = useState(null);
  const scanIntervalRef = useRef(null);

  const LOAN_PERIOD_DAYS = 14;

  useEffect(() => {
    initializeScanner();
    return () => cleanup();
  }, []);

  const initializeScanner = async () => {
    try {
      setIsLoading(true);
      setError('');
      await loadFaceRecognitionModels();
      const stream = await requestCameraStream();

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        setIsLoading(false);
        setStatus('Position your face to verify identity');
        startScanning();
      }
    } catch (err) {
      const errorInfo = getCameraErrorInfo(err);
      setError(errorInfo.message);
      setIsLoading(false);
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

      setStatus('Verifying identity...');

      // Load registered faces
      const registeredFaces = await getCollection(DB_KEYS.FACE_DATA) || [];

      if (registeredFaces.length === 0) {
        setError('No registered faces found. Please register your face first.');
        cleanup();
        return;
      }

      const labeledDescriptors = registeredFaces.map(faceData => {
        const descriptors = faceData.descriptors.map(d => new Float32Array(d));
        return createLabeledDescriptor(faceData.userId, descriptors);
      });

      const match = findBestMatch(detection.descriptor, labeledDescriptors);

      if (match && match.label !== 'unknown' && match.confidence > 65) {
        setIsScanning(false);
        cleanup();
        await verifyAndCheckout(match.label, match.confidence);
      } else {
        setStatus('Face not recognized. Try again or use manual checkout.');
      }
    } catch (err) {
      console.error('Scan error:', err);
    }
  };

  const verifyAndCheckout = async (userId, confidence) => {
    try {
      const users = await getCollection(DB_KEYS.USERS) || [];
      const students = await getCollection(DB_KEYS.STUDENTS) || [];

      let user = users.find(u => u.id === userId);
      let userType = 'user';

      if (!user) {
        const student = students.find(s => s.id === userId);
        if (student) {
          user = {
            id: student.id,
            name: student.name,
            email: student.email,
            role: 'student'
          };
          userType = 'student';
        }
      }

      if (!user) {
        setError('User not found in system.');
        return;
      }

      setMatchedUser({ ...user, confidence });
      setStatus(`Welcome ${user.name}! Confirming book checkout...`);

      // Process the checkout
      await processCheckout(user, userType);
    } catch (err) {
      setError('Verification failed. Please try again.');
    }
  };

  const processCheckout = async (user, userType) => {
    try {
      const issueDate = new Date().toISOString();
      const dueDate = new Date();
      dueDate.setDate(dueDate.getDate() + LOAN_PERIOD_DAYS);

      const issueRecord = {
        id: `issue_${Date.now()}`,
        bookId: book.id,
        bookTitle: book.title,
        borrowerId: user.id,
        borrowerName: user.name,
        borrowerType: userType,
        issueDate,
        dueDate: dueDate.toISOString(),
        returnDate: null,
        status: 'issued',
        faceVerified: true,
        verificationConfidence: matchedUser?.confidence
      };

      // Update book availability
      const books = await getCollection(DB_KEYS.BOOKS) || [];
      const bookIndex = books.findIndex(b => b.id === book.id);
      if (bookIndex >= 0) {
        books[bookIndex].available = false;
        await saveCollection(DB_KEYS.BOOKS, books);
      }

      // Save issue record
      const issues = await getCollection(DB_KEYS.BOOK_ISSUES) || [];
      issues.push(issueRecord);
      await saveCollection(DB_KEYS.BOOK_ISSUES, issues);

      // Log face verification
      const faceLogs = await getCollection(DB_KEYS.FACE_LOGS) || [];
      faceLogs.push({
        id: `log_${Date.now()}`,
        userId: user.id,
        userName: user.name,
        action: 'library_checkout',
        timestamp: issueDate,
        success: true,
        confidence: matchedUser?.confidence
      });
      await saveCollection(DB_KEYS.FACE_LOGS, faceLogs);

      setTimeout(() => {
        if (onComplete) onComplete(issueRecord);
      }, 1500);
    } catch (err) {
      setError('Checkout failed. Please try manual checkout.');
    }
  };

  if (matchedUser) {
    return (
      <div className="card text-center" style={{ maxWidth: '400px', margin: '0 auto' }}>
        <div className="mb-4">
          <CheckCircle size={64} color="#22c55e" />
        </div>
        <h3 className="section-title">Book Checked Out!</h3>
        <p className="text-sm mb-2">
          <strong>{matchedUser.name}</strong>
        </p>
        <p className="text-sm mb-2" style={{ color: 'var(--color-gray-600)' }}>
          "{book.title}"
        </p>
        <p className="text-sm" style={{ color: 'var(--color-gray-500)' }}>
          Due: {new Date(Date.now() + LOAN_PERIOD_DAYS * 24 * 60 * 60 * 1000).toLocaleDateString()}
        </p>
      </div>
    );
  }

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
            background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
            marginBottom: '1rem'
          }}
        >
          <BookOpen size={28} color="#fff" />
        </div>
        <h3 className="section-title">Face Checkout</h3>
        <p className="text-sm" style={{ color: 'var(--color-gray-600)' }}>
          "{book.title}"
        </p>
        <p className="text-sm mt-2" style={{ color: 'var(--color-gray-500)' }}>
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

        {!isLoading && (
          <div
            style={{
              position: 'absolute',
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              width: '180px',
              height: '180px',
              border: `2px ${isScanning ? 'dashed' : 'solid'} rgba(255,255,255,0.5)`,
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
                  animation: 'pulse 1.5s infinite'
                }}
              />
            )}
          </div>
        )}

        {isLoading && (
          <div className="text-center py-8">
            <div className="spinner" />
            <p className="text-sm mt-2">Loading...</p>
          </div>
        )}
      </div>

      {error && (
        <div className="alert alert-error mb-3">
          <AlertCircle size={18} />
          <span className="text-sm">{error}</span>
        </div>
      )}

      <div className="flex gap-3">
        {!isLoading && !matchedUser && (
          <button className="btn btn-primary" onClick={initializeScanner} style={{ flex: 1 }}>
            <Camera size={18} />
            <span>Retry Camera</span>
          </button>
        )}
        <button className="btn btn-secondary" onClick={onCancel} style={{ flex: 1 }}>
          <XCircle size={18} />
          <span>Cancel</span>
        </button>
      </div>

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

export default FaceLibraryCheckout;

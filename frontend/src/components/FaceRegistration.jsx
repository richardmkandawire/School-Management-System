import React, { useRef, useState, useEffect } from 'react';
import { Camera, CheckCircle, XCircle, RefreshCw, UserCheck, AlertCircle } from 'lucide-react';
import { loadFaceRecognitionModels, detectFace, createLabeledDescriptor } from '../utils/faceRecognition';
import { getCollection, saveCollection, DB_KEYS } from '../utils/api';
import { getCameraErrorInfo, requestCameraStream } from '../utils/camera';

const FaceRegistration = ({ userId, userName, onComplete, onCancel }) => {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isCameraOn, setIsCameraOn] = useState(false);
  const [faceDetected, setFaceDetected] = useState(false);
  const [samples, setSamples] = useState([]);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const REQUIRED_SAMPLES = 3;

  useEffect(() => {
    initializeCamera();
    return () => stopCamera();
  }, []);

  const initializeCamera = async () => {
    try {
      setIsLoading(true);
      setError('');
      await loadFaceRecognitionModels();
      const stream = await requestCameraStream();

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        setIsCameraOn(true);
      }
    } catch (err) {
      const errorInfo = getCameraErrorInfo(err);
      setError(errorInfo.message);
      console.error('Camera error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const stopCamera = () => {
    if (videoRef.current?.srcObject) {
      videoRef.current.srcObject.getTracks().forEach(track => track.stop());
    }
  };

  const captureFace = async () => {
    if (!videoRef.current || samples.length >= REQUIRED_SAMPLES) return;

    try {
      const detection = await detectFace(videoRef.current);

      if (!detection) {
        setError('No face detected. Please position your face in the center.');
        setFaceDetected(false);
        return;
      }

      setFaceDetected(true);
      setError('');

      // Draw detection box on canvas
      if (canvasRef.current) {
        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);

        // Draw box around face
        const box = detection.detection.box;
        ctx.strokeStyle = '#22c55e';
        ctx.lineWidth = 3;
        ctx.strokeRect(box.x, box.y, box.width, box.height);
      }

      // Store the face descriptor
      const newSample = Array.from(detection.descriptor);
      setSamples(prev => [...prev, newSample]);

      if (samples.length + 1 >= REQUIRED_SAMPLES) {
        await saveFaceData([...samples, newSample]);
      }
    } catch (err) {
      setError('Error capturing face. Please try again.');
      console.error('Capture error:', err);
    }
  };

  const saveFaceData = async (allSamples) => {
    try {
      // Save face descriptors to database
      const faceData = {
        userId,
        userName,
        descriptors: allSamples,
        registeredAt: new Date().toISOString(),
        sampleCount: allSamples.length
      };

      // Get existing face data or initialize
      const existingFaces = await getCollection(DB_KEYS.FACE_DATA) || [];
      const updatedFaces = existingFaces.filter(f => f.userId !== userId);
      updatedFaces.push(faceData);

      await saveCollection(DB_KEYS.FACE_DATA, updatedFaces);

      setSuccess(true);
      if (onComplete) onComplete(faceData);
    } catch (err) {
      setError('Failed to save face data. Please try again.');
      console.error('Save error:', err);
    }
  };

  const retake = () => {
    setSamples([]);
    setSuccess(false);
    setFaceDetected(false);
    setError('');
    if (canvasRef.current) {
      const ctx = canvasRef.current.getContext('2d');
      ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    }
  };

  if (success) {
    return (
      <div className="card text-center" style={{ maxWidth: '400px', margin: '0 auto' }}>
        <div className="mb-4">
          <CheckCircle size={64} color="#22c55e" />
        </div>
        <h3 className="section-title">Face Registered Successfully!</h3>
        <p className="text-sm mb-4" style={{ color: 'var(--color-gray-600)' }}>
          You can now use face recognition to login and access services.
        </p>
        <button className="btn btn-primary w-full" onClick={onComplete}>
          Continue
        </button>
      </div>
    );
  }

  return (
    <div className="card" style={{ maxWidth: '500px', margin: '0 auto' }}>
      <div className="text-center mb-4">
        <h3 className="section-title">Face Registration</h3>
        <p className="text-sm" style={{ color: 'var(--color-gray-600)' }}>
          We need {REQUIRED_SAMPLES} samples of your face for accurate recognition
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
            display: isCameraOn ? 'block' : 'none'
          }}
        />
        <canvas
          ref={canvasRef}
          width={640}
          height={480}
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            borderRadius: '12px',
            transform: 'scaleX(-1)',
            pointerEvents: 'none'
          }}
        />

        {!isCameraOn && (
          <div className="text-center py-8">
            <Camera size={48} color="var(--color-gray-400)" />
            <p className="text-sm mt-2">{isLoading ? 'Camera initializing...' : 'Camera not ready'}</p>
          </div>
        )}

        {/* Progress indicator */}
        <div style={{
          position: 'absolute',
          bottom: '16px',
          left: '50%',
          transform: 'translateX(-50%)',
          display: 'flex',
          gap: '8px'
        }}>
          {Array.from({ length: REQUIRED_SAMPLES }).map((_, i) => (
            <div
              key={i}
              style={{
                width: '12px',
                height: '12px',
                borderRadius: '50%',
                backgroundColor: i < samples.length ? '#22c55e' : 'rgba(255,255,255,0.5)'
              }}
            />
          ))}
        </div>
      </div>

      {error && (
        <div className="alert alert-error mb-3">
          <AlertCircle size={18} />
          <span className="text-sm">{error}</span>
        </div>
      )}

      <div className="flex gap-3">
        <button
          className="btn btn-secondary"
          onClick={retake}
          disabled={samples.length === 0}
          style={{ flex: 1 }}
        >
          <RefreshCw size={18} />
          <span>Retake</span>
        </button>

        <button
          className="btn btn-primary"
          onClick={captureFace}
          disabled={!isCameraOn || samples.length >= REQUIRED_SAMPLES}
          style={{ flex: 2 }}
        >
          <Camera size={18} />
          <span>
            {samples.length === 0 ? 'Capture Face' :
             samples.length >= REQUIRED_SAMPLES ? 'Done!' :
             `Capture Sample ${samples.length + 1}/${REQUIRED_SAMPLES}`}
          </span>
        </button>
      </div>

      {!isCameraOn && !isLoading && (
        <div className="mt-3">
          <button className="btn btn-secondary w-full" onClick={initializeCamera}>
            <Camera size={18} />
            <span>Retry Camera</span>
          </button>
        </div>
      )}

      <div className="mt-4 text-center">
        <button className="link text-sm" onClick={onCancel}>
          Cancel Registration
        </button>
      </div>

      <div className="mt-4 p-3" style={{ background: 'var(--color-gray-50)', borderRadius: '8px' }}>
        <p className="text-xs" style={{ color: 'var(--color-gray-600)' }}>
          <strong>Tips for best results:</strong>
        </p>
        <ul className="text-xs mt-1" style={{ color: 'var(--color-gray-500)', paddingLeft: '1rem' }}>
          <li>Ensure good lighting on your face</li>
          <li>Look directly at the camera</li>
          <li>Remove glasses if possible</li>
          <li>Keep a neutral expression</li>
        </ul>
      </div>
    </div>
  );
};

export default FaceRegistration;

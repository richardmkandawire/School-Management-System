const CAMERA_CONSTRAINTS = [
  { video: { facingMode: { ideal: 'user' }, width: { ideal: 640 }, height: { ideal: 480 } }, audio: false },
  { video: { width: { ideal: 640 }, height: { ideal: 480 } }, audio: false },
  { video: true, audio: false }
];

export const getCameraErrorInfo = (err) => {
  if (!window.isSecureContext) {
    return {
      title: 'Secure Context Required',
      message: 'Open the app on http://localhost:5173 or HTTPS. Camera access is usually blocked on network IP addresses.',
      action: 'Open Localhost'
    };
  }

  if (err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError') {
    return {
      title: 'Camera Access Denied',
      message: 'Allow camera permission for this site in your browser settings, then try again.',
      action: 'Allow Camera'
    };
  }

  if (err?.name === 'NotFoundError' || err?.name === 'DevicesNotFoundError') {
    return {
      title: 'No Camera Found',
      message: 'No camera device was detected on this computer.',
      action: 'Connect Camera'
    };
  }

  if (err?.name === 'NotReadableError' || err?.name === 'TrackStartError') {
    return {
      title: 'Camera In Use',
      message: 'Another app is already using the camera. Close Zoom, Teams, browser tabs, or camera apps and retry.',
      action: 'Close Other Apps'
    };
  }

  if (err?.name === 'OverconstrainedError') {
    return {
      title: 'Camera Constraints Failed',
      message: 'The preferred camera settings were not supported. The app will retry with simpler settings.',
      action: 'Retry'
    };
  }

  if (err?.name === 'SecurityError') {
    return {
      title: 'Security Restriction',
      message: 'Camera access is blocked for this page. Use localhost or HTTPS.',
      action: 'Open Localhost'
    };
  }

  return {
    title: 'Camera Unavailable',
    message: 'The browser could not start the camera. Check permissions, close other camera apps, and try localhost.',
    action: 'Retry'
  };
};

export const requestCameraStream = async () => {
  if (!navigator.mediaDevices?.getUserMedia) {
    const unsupported = new Error('Browser does not support camera access');
    unsupported.name = 'NotSupportedError';
    throw unsupported;
  }

  let lastError = null;

  for (const constraints of CAMERA_CONSTRAINTS) {
    try {
      return await navigator.mediaDevices.getUserMedia(constraints);
    } catch (err) {
      lastError = err;
    }
  }

  throw lastError || new Error('Unable to access camera');
};

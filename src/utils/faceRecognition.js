import * as faceapi from 'face-api.js';

const MODEL_URL = '/models';

let modelsLoaded = false;

export const loadFaceRecognitionModels = async () => {
  if (modelsLoaded) return;

  try {
    await Promise.all([
      faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
      faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
      faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL),
      faceapi.nets.ssdMobilenetv1.loadFromUri(MODEL_URL)
    ]);
    modelsLoaded = true;
    console.log('Face recognition models loaded');
  } catch (error) {
    console.error('Error loading face models:', error);
    throw new Error('Failed to load face recognition models');
  }
};

export const detectFace = async (videoElement) => {
  if (!modelsLoaded) await loadFaceRecognitionModels();

  const detection = await faceapi
    .detectSingleFace(videoElement, new faceapi.TinyFaceDetectorOptions())
    .withFaceLandmarks()
    .withFaceDescriptor();

  return detection;
};

export const compareFaces = (descriptor1, descriptor2, threshold = 0.6) => {
  const distance = faceapi.euclideanDistance(descriptor1, descriptor2);
  return {
    match: distance < threshold,
    distance,
    confidence: Math.round((1 - distance) * 100)
  };
};

export const findBestMatch = (faceDescriptor, labeledDescriptors) => {
  if (!labeledDescriptors || labeledDescriptors.length === 0) {
    return null;
  }

  const faceMatcher = new faceapi.FaceMatcher(labeledDescriptors, 0.6);
  const match = faceMatcher.findBestMatch(faceDescriptor);

  return {
    label: match.label,
    distance: match.distance,
    confidence: Math.round((1 - match.distance) * 100)
  };
};

export const createLabeledDescriptor = (label, descriptors) => {
  return new faceapi.LabeledFaceDescriptors(label, descriptors);
};

export const extractDescriptorFromImage = async (imageElement) => {
  if (!modelsLoaded) await loadFaceRecognitionModels();

  const detection = await faceapi
    .detectSingleFace(imageElement, new faceapi.TinyFaceDetectorOptions())
    .withFaceLandmarks()
    .withFaceDescriptor();

  return detection?.descriptor || null;
};

import { QualityCheck, FaceBox } from '../types';

export const checkDistance = (faceBox: FaceBox | null, imageH: number, minRatio = 0.12, maxRatio = 0.75): QualityCheck => {
  if (!faceBox) {
    return { pass: false, score: 0, label: 'Distance', message: 'No face detected' };
  }

  const faceHeight = faceBox.bottomRight[1] - faceBox.topLeft[1];
  const ratio = faceHeight / imageH;

  let pass = true;
  let message = 'Distance OK';

  if (ratio < minRatio) {
    pass = false;
    message = 'Move closer to the camera';
  } else if (ratio > maxRatio) {
    pass = false;
    message = 'Move further away';
  }

  return { pass, score: Math.round(ratio * 100), label: 'Distance', message };
};
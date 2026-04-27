import { QualityCheck, FaceBox } from '../types';

export const checkRelevantArea = (faceBox: FaceBox | null, imageW: number, imageH: number, minCoverage = 0.10): QualityCheck => {
  if (!faceBox) {
    return { pass: false, score: 0, label: 'Framing', message: 'No face detected in frame' };
  }

  const w = faceBox.bottomRight[0] - faceBox.topLeft[0];
  const h = faceBox.bottomRight[1] - faceBox.topLeft[1];
  const cx = faceBox.topLeft[0] + w / 2;
  const cy = faceBox.topLeft[1] + h / 2;

  const areaRatio = (w * h) / (imageW * imageH);
  const isCentered = cx > imageW * 0.2 && cx < imageW * 0.8 && cy > imageH * 0.15 && cy < imageH * 0.85;
  const isCutOff = faceBox.topLeft[0] < 5 || faceBox.topLeft[1] < 5 || faceBox.bottomRight[0] > imageW - 5 || faceBox.bottomRight[1] > imageH - 5;

  let pass = true;
  let message = 'Framing OK';

  if (isCutOff) {
    pass = false; message = 'Part of your face is cut off';
  } else if (!isCentered) {
    pass = false; message = 'Center your face in the frame';
  } else if (areaRatio < minCoverage) {
    pass = false; message = 'Move closer so your face is more visible';
  }

  return { pass, score: Math.round(areaRatio * 100), label: 'Framing', message };
};
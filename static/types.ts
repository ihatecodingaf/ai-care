export interface QualityCheck {
  pass: boolean;
  score: number;
  label: string;
  message: string;
}

export interface QualityResult {
  overallPass: boolean;
  checks: {
    sharpness: QualityCheck;
    lighting: QualityCheck;
    distance: QualityCheck;
    relevantArea: QualityCheck;
  };
  feedback: string[];
}

export interface CaptureConfig {
  targetArea?: 'face' | 'body';
  minSharpnessScore?: number;
  minLuminance?: number;
  maxLuminance?: number;
  minFaceRatio?: number;
  maxFaceRatio?: number;
  minFaceCoverage?: number;
  knownFaceHeightCm?: number;
  focalLengthPx?: number;
}

export interface FaceBox {
  topLeft: [number, number];
  bottomRight: [number, number];
}
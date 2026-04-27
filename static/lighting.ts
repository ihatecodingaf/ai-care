import * as tf from '@tensorflow/tfjs';
import { QualityCheck } from '../types';

export const checkLighting = async (tensor: tf.Tensor3D, minLum = 60, maxLum = 210): Promise<QualityCheck> => {
  return tf.tidy(() => {
    // Convert to grayscale to evaluate luminance
    const rgbWeights = tf.tensor1d([0.299, 0.587, 0.114]);
    const gray = tensor.mul(rgbWeights).sum(-1); 

    const avgLuminance = gray.mean().dataSync()[0];
    const overexposedRatio = gray.greaterStrict(240).mean().dataSync()[0];
    const underexposedRatio = gray.lessStrict(30).mean().dataSync()[0];

    let pass = true;
    let message = 'Lighting OK';

    if (avgLuminance < minLum || underexposedRatio > 0.25) {
      pass = false;
      message = 'Too dark. Move to a brighter area';
    } else if (avgLuminance > maxLum || overexposedRatio > 0.2) {
      pass = false;
      message = 'Too bright. Avoid direct light or glare';
    }

    return { pass, score: Math.round(avgLuminance), label: 'Lighting', message };
  });
};
import * as tf from '@tensorflow/tfjs';
import { QualityCheck } from '../types';

export const checkSharpness = async (tensor: tf.Tensor3D, minScore: number = 80): Promise<QualityCheck> => {
  // Use tf.tidy to automatically clean up intermediate GPU tensors
  return tf.tidy(() => {
    // Convert [height, width, 3] to [1, height, width, 1] Grayscale
    const batched = tensor.expandDims(0) as tf.Tensor4D;
    const rgbWeights = tf.tensor1d([0.299, 0.587, 0.114]);
    const gray = batched.mul(rgbWeights).sum(-1, true) as tf.Tensor4D;

    // 3x3 Laplacian Kernel for edge detection
    const laplacianKernel = tf.tensor4d(
      [0, 1, 0, 1, -4, 1, 0, 1, 0],
      [3, 3, 1, 1]
    );

    const edges = tf.conv2d(gray, laplacianKernel, 1, 'valid');
    const mean = edges.mean();
    const variance = edges.squaredDifference(mean).mean().dataSync()[0];
    const score = Math.round(variance);

    return {
      pass: score >= minScore,
      score,
      label: 'Sharpness',
      message: score >= minScore ? 'Sharpness OK' : (score < 40 ? 'Hold the camera steady' : 'Slightly blurry')
    };
  });
};
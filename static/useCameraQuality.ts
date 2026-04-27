import { useState, useEffect, useRef } from 'react';
import * as tf from '@tensorflow/tfjs';
import * as blazeface from '@tensorflow-models/blazeface';
import { QualityResult, CaptureConfig, FaceBox } from '../types';
import { checkSharpness } from '../checks/sharpness';
import { checkLighting } from '../checks/lighting';
import { checkDistance } from '../checks/distance';
import { checkRelevantArea } from '../checks/relevantArea';

export function useCameraQuality(config: CaptureConfig = {}) {
  const [isModelReady, setIsModelReady] = useState(false);
  const [liveResult, setLiveResult] = useState<QualityResult | null>(null);
  
  const cameraRef = useRef<any>(null);
  const modelRef = useRef<blazeface.BlazeFaceModel | null>(null);
  const isProcessing = useRef(false);
  const lastRun = useRef(Date.now());

  useEffect(() => {
    let isMounted = true;
    const initTF = async () => {
      await tf.ready();
      
      if (config.targetArea !== 'body') {
        const model = await blazeface.load();
        if (isMounted) modelRef.current = model;
      }
      
      if (isMounted) setIsModelReady(true);
    };
    initTF();
    return () => { isMounted = false; };
  }, []);

  const handleCameraStream = (images: IterableIterator<tf.Tensor3D>) => {
    const loop = async () => {
      const nextImageTensor = images.next().value;
      if (!nextImageTensor) return;
      
      const now = Date.now();
      // Execute live checks exactly every 800ms off the TF stream
      if (isModelReady && !isProcessing.current && now - lastRun.current >= 800) {
        isProcessing.current = true;
        lastRun.current = now;
        
        try {
          const [height, width] = nextImageTensor.shape;
          
          const sharpness = await checkSharpness(nextImageTensor, config.minSharpnessScore);
          const lighting = await checkLighting(nextImageTensor, config.minLuminance, config.maxLuminance);
          
          let distance: QualityCheck;
          let framing: QualityCheck;

          // Dynamically route logic based on the target area
          if (config.targetArea === 'body') {
            // Bypass face checks for body parts
            distance = { pass: true, score: 100, label: 'Distance', message: 'N/A for body' };
            framing = { pass: true, score: 100, label: 'Framing', message: 'N/A for body' };
          } else {
            // Run BlazeFace for facial treatments
            const predictions = modelRef.current ? await modelRef.current.estimateFaces(nextImageTensor, false) : [];
            const faceBox = predictions.length > 0 ? (predictions[0] as unknown as FaceBox) : null;
            
            distance = checkDistance(faceBox, height, config.minFaceRatio, config.maxFaceRatio);
            framing = checkRelevantArea(faceBox, width, height, config.minFaceCoverage);
          }
          
          const overallPass = sharpness.pass && lighting.pass && distance.pass && framing.pass;
          const feedback = [sharpness, lighting, distance, framing]
            .filter(c => !c.pass)
            .map(c => c.message);
            
          setLiveResult({ overallPass, checks: { sharpness, lighting, distance, relevantArea: framing }, feedback });
        } catch (e) {
          console.warn("Quality check error", e);
        } finally {
          isProcessing.current = false;
        }
      }
      
      // Dispose tensor to prevent Out-Of-Memory (OOM) crashes
      tf.dispose(nextImageTensor);
      requestAnimationFrame(loop);
    };
    loop();
  };

  const capture = async () => {
    if (!cameraRef.current) throw new Error("Camera not referenced");
    const photo = await cameraRef.current.takePictureAsync();
    return { uri: photo.uri, result: liveResult };
  };

  return { cameraRef, isModelReady, liveResult, handleCameraStream, capture };
}
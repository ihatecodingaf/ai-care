import React, { useEffect, useState } from 'react';
import { StyleSheet, View, Text, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Camera } from 'expo-camera/build/legacy';
import { cameraWithTensors } from '@tensorflow/tfjs-react-native';
import { useCameraQuality } from '../hooks/useCameraQuality';
import { QualityIndicator } from './QualityIndicator';

const TensorCamera = cameraWithTensors(Camera);

export const QualityCamera: React.FC<{ targetArea?: 'face' | 'body', onCapture: (uri: string, res: any) => void }> = ({ targetArea = 'face', onCapture }) => {
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const { cameraRef, isModelReady, liveResult, handleCameraStream, capture } = useCameraQuality({ targetArea });

  useEffect(() => {
    (async () => {
      const { status } = await Camera.requestCameraPermissionsAsync();
      setHasPermission(status === 'granted');
    })();
  }, []);

  const handleTakeAction = async () => {
    const photo = await capture();
    if (photo) {
      onCapture(photo.uri, liveResult);
    }
  };

  if (hasPermission === null) return <View style={styles.center}><ActivityIndicator size="large" color="#2c3e50" /><Text style={styles.text}>Requesting permissions...</Text></View>;
  if (hasPermission === false) return <View style={styles.center}><Text style={styles.text}>Camera access denied</Text></View>;

  return (
    <View style={styles.container}>
      <TensorCamera
        ref={cameraRef}
        style={StyleSheet.absoluteFill}
        type={'front' as any}
        cameraTextureHeight={1920}
        cameraTextureWidth={1080}
        resizeHeight={480} // Downscaled for ML performance
        resizeWidth={360}
        resizeDepth={3}
        onReady={handleCameraStream}
        autorender={true}
      />
      
      {/* Loading Overlay */}
      {!isModelReady && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color="#ffffff" />
          <Text style={styles.loadingText}>Loading CareCompanion AI...</Text>
        </View>
      )}

      {/* App Title */}
      <View style={styles.header}>
        <Text style={styles.title}>CareCompanion AI</Text>
      </View>

      {/* Live Check Overlays */}
      {isModelReady && liveResult && (
        <View style={styles.overlay}>
          <QualityIndicator check={liveResult.checks.sharpness} />
          <QualityIndicator check={liveResult.checks.lighting} />
          <QualityIndicator check={liveResult.checks.distance} />
          <QualityIndicator check={liveResult.checks.relevantArea} />
        </View>
      )}

      {/* Capture Button */}
      {isModelReady && (
        <View style={styles.footer}>
          <TouchableOpacity style={styles.captureBtn} onPress={handleTakeAction}>
            <View style={styles.captureBtnInner} />
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: 'black' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f0f4f8' },
  text: { marginTop: 10, fontSize: 16, color: '#333' },
  loadingOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', alignItems: 'center' },
  loadingText: { color: 'white', marginTop: 10, fontSize: 18, fontWeight: 'bold' },
  header: { position: 'absolute', top: 50, width: '100%', alignItems: 'center' },
  title: { fontSize: 24, fontWeight: 'bold', color: 'white', textShadowColor: 'rgba(0,0,0,0.8)', textShadowOffset: { width: 1, height: 1 }, textShadowRadius: 4 },
  overlay: { position: 'absolute', top: 100, left: 10, flexDirection: 'row', flexWrap: 'wrap' },
  footer: { position: 'absolute', bottom: 40, width: '100%', alignItems: 'center' },
  captureBtn: { width: 70, height: 70, borderRadius: 35, backgroundColor: 'rgba(255,255,255,0.3)', justifyContent: 'center', alignItems: 'center' },
  captureBtnInner: { width: 54, height: 54, borderRadius: 27, backgroundColor: 'white' }
});
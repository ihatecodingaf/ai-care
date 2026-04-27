import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { QualityCheck } from '../types';

export const QualityIndicator: React.FC<{ check: QualityCheck }> = ({ check }) => {
  return (
    <View style={[styles.container, { backgroundColor: check.pass ? '#10b981' : '#ef4444' }]}>
      <Text style={styles.text}>{check.label}: {check.pass ? '✓' : '✗'}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, margin: 4 },
  text: { color: 'white', fontWeight: 'bold', fontSize: 12 }
});
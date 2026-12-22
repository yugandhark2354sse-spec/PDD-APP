import React, { useState } from 'react';
import { ScrollView, View, Text, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { apiFetch } from '../../src/services/api';

export default function DiseaseScreen() {
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const pickAndScan = async (useCamera: boolean) => {
    const perm = useCamera
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return;

    const picked = useCamera
      ? await ImagePicker.launchCameraAsync({ quality: 0.7 })
      : await ImagePicker.launchImageLibraryAsync({ quality: 0.7 });

    if (picked.canceled || !picked.assets[0]) return;

    setLoading(true);
    try {
      const form = new FormData();
      form.append('file', {
        uri: picked.assets[0].uri,
        name: 'leaf.jpg',
        type: 'image/jpeg',
      } as any);
      const data = await apiFetch('/api/disease/detect', { method: 'POST', body: form });
      setResult(data);
    } catch (err: any) {
      setResult({ supported: false, message: err.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16 }}>
      <Text style={styles.title}>AI Crop Disease Detection</Text>
      <View style={styles.row}>
        <TouchableOpacity style={styles.btn} onPress={() => pickAndScan(true)}>
          <Text style={styles.btnText}>📷 Camera</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.btn} onPress={() => pickAndScan(false)}>
          <Text style={styles.btnText}>🖼️ Gallery</Text>
        </TouchableOpacity>
      </View>

      {loading && <ActivityIndicator size="large" color="#2e7d32" style={{ marginTop: 20 }} />}

      {result && (
        <View style={styles.card}>
          {!result.supported ? (
            <Text style={{ color: '#c62828' }}>{result.message}</Text>
          ) : (
            <>
              <Text style={styles.disease}>{result.disease_name}</Text>
              <Text style={styles.meta}>Crop: {result.crop} • Confidence: {Math.round(result.confidence * 100)}%</Text>
              <Text style={styles.section}>Symptoms: {result.symptoms?.join('; ')}</Text>
              <Text style={styles.section}>Treatment: {result.treatment?.join('; ')}</Text>
            </>
          )}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f7f2' },
  title: { fontSize: 20, fontWeight: '700', marginBottom: 14 },
  row: { flexDirection: 'row', gap: 12 },
  btn: { flex: 1, backgroundColor: '#2e7d32', padding: 14, borderRadius: 8, alignItems: 'center' },
  btnText: { color: '#fff', fontWeight: '600' },
  card: { backgroundColor: '#fff', padding: 16, borderRadius: 12, marginTop: 16 },
  disease: { fontSize: 18, fontWeight: '700', color: '#2e7d32' },
  meta: { color: '#526356', marginVertical: 6 },
  section: { marginTop: 6, color: '#1b261d' },
});

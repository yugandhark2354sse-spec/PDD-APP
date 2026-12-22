import React, { useEffect, useState } from 'react';
import { ScrollView, View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { apiFetch } from '../../src/services/api';

const CROPS = ['Rice', 'Wheat', 'Tomato', 'Potato', 'Onion', 'Cotton'];

export default function MarketScreen() {
  const [crop, setCrop] = useState('Rice');
  const [data, setData] = useState<any>(null);

  const load = (c: string) => {
    setCrop(c);
    apiFetch(`/api/market/predict?crop=${encodeURIComponent(c)}&horizon_days=7`).then(setData).catch(() => {});
  };

  useEffect(() => {
    load('Rice');
  }, []);

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16 }}>
      <Text style={styles.title}>Market Intelligence</Text>
      <View style={styles.chips}>
        {CROPS.map((c) => (
          <TouchableOpacity key={c} style={[styles.chip, crop === c && styles.chipActive]} onPress={() => load(c)}>
            <Text style={{ color: crop === c ? '#fff' : '#1b261d', fontWeight: '600' }}>{c}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {data && (
        <View style={styles.card}>
          <Text style={styles.cropTitle}>{data.crop} — {data.market}</Text>
          <Text style={styles.price}>Current: ₹{data.current_price} / {data.unit}</Text>
          <Text style={styles.disclaimer}>⚠️ {data.disclaimer}</Text>
          {data.predicted_prices?.map((p: any) => (
            <Text key={p.date} style={styles.rowText}>{p.date}: Est ₹{p.estimated_price}</Text>
          ))}
          <Text style={styles.guidance}>Guidance: {data.selling_guidance}</Text>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f7f2' },
  title: { fontSize: 20, fontWeight: '700', marginBottom: 12 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 },
  chip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20, backgroundColor: '#fff', borderWidth: 1, borderColor: '#dce5dc' },
  chipActive: { backgroundColor: '#2e7d32', borderColor: '#2e7d32' },
  card: { backgroundColor: '#fff', padding: 16, borderRadius: 12 },
  cropTitle: { fontSize: 17, fontWeight: '700' },
  price: { fontSize: 16, color: '#2e7d32', fontWeight: '600', marginVertical: 6 },
  disclaimer: { fontSize: 12, color: '#ef6c00', marginBottom: 10 },
  rowText: { color: '#526356', marginBottom: 4 },
  guidance: { marginTop: 10, fontWeight: '600', color: '#1b261d' },
});

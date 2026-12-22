import React, { useEffect, useState } from 'react';
import { ScrollView, View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { apiFetch } from '../../src/services/api';

export default function HomeDashboard() {
  const router = useRouter();
  const [weather, setWeather] = useState<any>(null);
  const [prices, setPrices] = useState<any[]>([]);

  useEffect(() => {
    apiFetch('/api/weather?location=Chennai').then(setWeather).catch(() => {});
    apiFetch('/api/market/prices').then((d) => setPrices(d.items?.slice(0, 3) || [])).catch(() => {});
  }, []);

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16 }}>
      <Text style={styles.heading}>Welcome to AgroTrade</Text>

      <View style={styles.row}>
        <TouchableOpacity style={styles.quickCard} onPress={() => router.push('/(tabs)/disease')}>
          <Text style={styles.quickTitle}>📷 Scan Crop</Text>
          <Text style={styles.quickSub}>AI Disease Check</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.quickCard} onPress={() => router.push('/(tabs)/marketplace')}>
          <Text style={styles.quickTitle}>🛒 Marketplace</Text>
          <Text style={styles.quickSub}>Buy & Sell Crops</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Local Weather</Text>
        {weather ? (
          <Text style={styles.body}>{weather.location}: {weather.temperature_c}°C • {weather.condition}</Text>
        ) : (
          <Text style={styles.body}>Loading weather...</Text>
        )}
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Today's Market Prices</Text>
        {prices.map((p) => (
          <Text key={p.crop} style={styles.body}>
            {p.crop}: ₹{p.current_price}/q (Est 7d: ₹{p.estimated_7d_price})
          </Text>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f7f2' },
  heading: { fontSize: 22, fontWeight: '700', color: '#1b261d', marginBottom: 14 },
  row: { flexDirection: 'row', gap: 12, marginBottom: 14 },
  quickCard: { flex: 1, backgroundColor: '#e8f3ea', padding: 14, borderRadius: 10 },
  quickTitle: { fontWeight: '700', color: '#163020', fontSize: 15 },
  quickSub: { color: '#526356', fontSize: 12, marginTop: 4 },
  card: { backgroundColor: '#fff', padding: 16, borderRadius: 12, marginBottom: 12, borderWidth: 1, borderColor: '#dce5dc' },
  cardTitle: { fontWeight: '700', fontSize: 16, marginBottom: 6, color: '#1b261d' },
  body: { color: '#526356', marginBottom: 4 },
});

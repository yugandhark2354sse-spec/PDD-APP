import React, { useEffect, useState } from 'react';
import { ScrollView, View, Text, TextInput, TouchableOpacity, StyleSheet } from 'react-native';
import * as Location from 'expo-location';
import { apiFetch } from '../../src/services/api';

export default function WeatherScreen() {
  const [city, setCity] = useState('Chennai, Tamil Nadu');
  const [weather, setWeather] = useState<any>(null);

  const loadCity = (loc: string) => {
    apiFetch(`/api/weather?location=${encodeURIComponent(loc)}`).then(setWeather).catch(() => {});
  };

  useEffect(() => {
    loadCity(city);
  }, []);

  const useGPS = async () => {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') return;
    const pos = await Location.getCurrentPositionAsync({});
    apiFetch(`/api/weather?lat=${pos.coords.latitude}&lon=${pos.coords.longitude}`).then(setWeather).catch(() => {});
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16 }}>
      <Text style={styles.title}>Weather Advisory</Text>
      <TextInput style={styles.input} value={city} onChangeText={setCity} placeholder="Enter city" />
      <View style={{ flexDirection: 'row', gap: 10, marginBottom: 14 }}>
        <TouchableOpacity style={styles.btn} onPress={() => loadCity(city)}>
          <Text style={styles.btnText}>Check City</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.btnOutline} onPress={useGPS}>
          <Text style={{ color: '#2e7d32', fontWeight: '600' }}>Use GPS</Text>
        </TouchableOpacity>
      </View>

      {weather && (
        <View style={styles.card}>
          <Text style={styles.temp}>{weather.temperature_c}°C — {weather.condition}</Text>
          <Text style={styles.meta}>{weather.location} • Humidity {weather.humidity}% • Wind {weather.wind_kmh} km/h</Text>
          {weather.farming_alerts?.map((a: string, i: number) => (
            <Text key={i} style={styles.alert}>• {a}</Text>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f7f2' },
  title: { fontSize: 20, fontWeight: '700', marginBottom: 12 },
  input: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#dce5dc', borderRadius: 8, padding: 12, marginBottom: 10 },
  btn: { flex: 1, backgroundColor: '#2e7d32', padding: 12, borderRadius: 8, alignItems: 'center' },
  btnOutline: { flex: 1, backgroundColor: '#fff', borderWidth: 1, borderColor: '#2e7d32', padding: 12, borderRadius: 8, alignItems: 'center' },
  btnText: { color: '#fff', fontWeight: '600' },
  card: { backgroundColor: '#fff', padding: 16, borderRadius: 12 },
  temp: { fontSize: 22, fontWeight: '700', color: '#163020' },
  meta: { color: '#526356', marginVertical: 6 },
  alert: { color: '#1b261d', marginTop: 6 },
});

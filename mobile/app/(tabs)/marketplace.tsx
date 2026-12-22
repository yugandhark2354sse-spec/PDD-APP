import React, { useEffect, useState } from 'react';
import { ScrollView, View, Text, TextInput, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { apiFetch } from '../../src/services/api';

export default function MarketplaceScreen() {
  const [items, setItems] = useState<any[]>([]);
  const [search, setSearch] = useState('');

  const load = (q = '') => {
    apiFetch(`/api/marketplace/products${q ? `?search=${encodeURIComponent(q)}` : ''}`)
      .then((d) => setItems(d.items || []))
      .catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const sendEnquiry = async (id: string) => {
    try {
      await apiFetch('/api/enquiries', {
        method: 'POST',
        body: JSON.stringify({ product_id: id, message: 'Interested in buying from mobile app.' }),
      });
      Alert.alert('Success', 'Enquiry sent to seller.');
    } catch (err: any) {
      Alert.alert('Error', err.message);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16 }}>
      <Text style={styles.title}>Agricultural Marketplace</Text>
      <View style={{ flexDirection: 'row', gap: 8, marginBottom: 14 }}>
        <TextInput style={styles.input} value={search} onChangeText={setSearch} placeholder="Search crops..." />
        <TouchableOpacity style={styles.btn} onPress={() => load(search)}>
          <Text style={{ color: '#fff', fontWeight: '600' }}>Search</Text>
        </TouchableOpacity>
      </View>

      {items.map((p) => (
        <View key={p.id} style={styles.card}>
          <Text style={styles.crop}>{p.crop_name}</Text>
          <Text style={styles.price}>₹{p.price_per_kg}/kg • {p.quantity_kg} kg</Text>
          <Text style={styles.meta}>{p.location} • Harvest: {p.harvest_date}</Text>
          <TouchableOpacity style={styles.enqBtn} onPress={() => sendEnquiry(p.id)}>
            <Text style={{ color: '#2e7d32', fontWeight: '600' }}>Send Enquiry</Text>
          </TouchableOpacity>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f7f2' },
  title: { fontSize: 20, fontWeight: '700', marginBottom: 12 },
  input: { flex: 1, backgroundColor: '#fff', borderWidth: 1, borderColor: '#dce5dc', borderRadius: 8, padding: 10 },
  btn: { backgroundColor: '#2e7d32', paddingHorizontal: 16, justifyContent: 'center', borderRadius: 8 },
  card: { backgroundColor: '#fff', padding: 16, borderRadius: 12, marginBottom: 12 },
  crop: { fontSize: 17, fontWeight: '700' },
  price: { color: '#2e7d32', fontWeight: '600', marginVertical: 4 },
  meta: { color: '#526356', fontSize: 13 },
  enqBtn: { marginTop: 10, borderWidth: 1, borderColor: '#2e7d32', padding: 10, borderRadius: 8, alignItems: 'center' },
});

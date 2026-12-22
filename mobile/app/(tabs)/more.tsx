import React from 'react';
import { ScrollView, View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { logoutFirebase } from '../../src/services/firebase';

export default function MoreScreen() {
  const router = useRouter();

  const handleLogout = async () => {
    await logoutFirebase();
    router.replace('/');
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16 }}>
      <Text style={styles.title}>Trade, Orders & Profile</Text>
      <View style={styles.card}>
        <Text style={styles.section}>Export & Import Management</Text>
        <Text style={styles.meta}>Track international trade listings, origin/destination, and shipment statuses.</Text>
      </View>
      <View style={styles.card}>
        <Text style={styles.section}>Orders & History</Text>
        <Text style={styles.meta}>View purchase requests, enquiries, disease scans, and price predictions.</Text>
      </View>
      <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
        <Text style={{ color: '#fff', fontWeight: '700' }}>Logout</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f7f2' },
  title: { fontSize: 20, fontWeight: '700', marginBottom: 14 },
  card: { backgroundColor: '#fff', padding: 16, borderRadius: 12, marginBottom: 12 },
  section: { fontSize: 16, fontWeight: '700', marginBottom: 4 },
  meta: { color: '#526356' },
  logoutBtn: { backgroundColor: '#c62828', padding: 14, borderRadius: 8, alignItems: 'center', marginTop: 10 },
});

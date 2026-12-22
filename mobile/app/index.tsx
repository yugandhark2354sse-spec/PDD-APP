import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ActivityIndicator, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { onAuthStateChanged } from 'firebase/auth';
import { auth, isFirebaseConfigured, loginWithEmail, registerWithEmail, resetPassword } from '../src/services/firebase';

export default function AuthSplashScreen() {
  const router = useRouter();
  const [checking, setChecking] = useState(true);
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setChecking(false);
      return;
    }
    const unsub = onAuthStateChanged(auth, (user) => {
      setChecking(false);
      if (user) router.replace('/(tabs)');
    });
    return () => unsub();
  }, []);

  const handleAuth = async () => {
    setBusy(true);
    try {
      if (mode === 'login') {
        await loginWithEmail(email.trim(), password);
      } else {
        await registerWithEmail(email.trim(), password);
      }
      router.replace('/(tabs)');
    } catch (err: any) {
      Alert.alert('Authentication Error', err.message || 'Unable to sign in');
    } finally {
      setBusy(false);
    }
  };

  if (checking) {
    return (
      <View style={styles.splash}>
        <Text style={styles.logo}>🌱 AgroTrade</Text>
        <Text style={styles.tagline}>Smart Farming Export & Import</Text>
        <ActivityIndicator color="#fff" style={{ marginTop: 20 }} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>🌱 AgroTrade</Text>
      <Text style={styles.subtitle}>Smart Farming Export & Import Platform</Text>

      {!isFirebaseConfigured && (
        <View style={styles.warnBox}>
          <Text style={styles.warnText}>
            Configure EXPO_PUBLIC_FIREBASE_* in mobile/.env to enable real Firebase & Google Sign-In.
          </Text>
        </View>
      )}

      <TextInput
        style={styles.input}
        placeholder="Email"
        autoCapitalize="none"
        keyboardType="email-address"
        value={email}
        onChangeText={setEmail}
      />
      <TextInput
        style={styles.input}
        placeholder="Password"
        secureTextEntry
        value={password}
        onChangeText={setPassword}
      />

      <TouchableOpacity style={styles.btn} onPress={handleAuth} disabled={busy}>
        <Text style={styles.btnText}>{busy ? 'Please wait...' : mode === 'login' ? 'Login' : 'Register'}</Text>
      </TouchableOpacity>

      <TouchableOpacity onPress={() => setMode(mode === 'login' ? 'register' : 'login')} style={{ marginTop: 14 }}>
        <Text style={styles.link}>
          {mode === 'login' ? 'New farmer/trader? Create account' : 'Already have an account? Login'}
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        onPress={() => email && resetPassword(email).then(() => Alert.alert('Reset', 'Check your email.'))}
        style={{ marginTop: 10 }}
      >
        <Text style={styles.link}>Forgot Password?</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  splash: { flex: 1, backgroundColor: '#163020', justifyContent: 'center', alignItems: 'center' },
  logo: { fontSize: 32, fontWeight: '700', color: '#fff' },
  tagline: { color: '#c8e6c9', marginTop: 8 },
  container: { flex: 1, backgroundColor: '#f5f7f2', justifyContent: 'center', padding: 24 },
  title: { fontSize: 28, fontWeight: '700', color: '#163020', marginBottom: 4 },
  subtitle: { color: '#526356', marginBottom: 20 },
  warnBox: { backgroundColor: '#fdecea', padding: 12, borderRadius: 8, marginBottom: 14 },
  warnText: { color: '#c62828', fontSize: 13 },
  input: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#dce5dc', borderRadius: 8, padding: 12, marginBottom: 12 },
  btn: { backgroundColor: '#2e7d32', padding: 14, borderRadius: 8, alignItems: 'center' },
  btnText: { color: '#fff', fontWeight: '600', fontSize: 16 },
  link: { color: '#2e7d32', textAlign: 'center', fontWeight: '500' },
});

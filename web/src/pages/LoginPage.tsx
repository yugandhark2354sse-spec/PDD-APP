import React, { useState } from 'react';
import { Sprout } from 'lucide-react';
import {
  isFirebaseConfigured,
  loginWithEmail,
  loginWithGoogle,
  registerWithEmail,
  resetPassword,
} from '../services/firebase';
import { apiFetch } from '../services/api';
import { useApp } from '../context/AppContext';

export const LoginPage: React.FC = () => {
  const { refreshProfile, t } = useApp();
  const [mode, setMode] = useState<'login' | 'register' | 'forgot'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<'farmer' | 'buyer' | 'exporter'>('farmer');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setBusy(true);
    try {
      if (mode === 'forgot') {
        await resetPassword(email);
        setInfo('Password reset email sent. Check your inbox.');
      } else if (mode === 'register') {
        if (password !== confirmPassword) {
          throw new Error('Passwords do not match.');
        }
        await registerWithEmail(email, password);
        await apiFetch('/api/users/me', {
          method: 'POST',
          body: JSON.stringify({
            full_name: fullName || 'AgroTrade User',
            email,
            phone,
            role,
          }),
        });
        await refreshProfile();
      } else {
        await loginWithEmail(email, password);
        await refreshProfile();
      }
    } catch (err: any) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleGoogle = async () => {
    setError('');
    setBusy(true);
    try {
      await loginWithGoogle();
      await refreshProfile();
    } catch (err: any) {
      setError(err.message || 'Google Sign-In failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 20 }}>
      <div className="card" style={{ maxWidth: 440, width: '100%' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
          <Sprout size={28} color="#2e7d32" />
          <h1 style={{ fontSize: '1.5rem', fontWeight: 700 }}>{t('appName')}</h1>
        </div>
        <p style={{ color: 'var(--text-secondary)', marginBottom: 18, fontSize: '0.92rem' }}>
          {t('tagline')}
        </p>

        {!isFirebaseConfigured && (
          <div className="alert alert-error">
            Firebase is not configured yet. Add your <code>VITE_FIREBASE_*</code> keys for project{' '}
            <code>agrotrade-edca1</code> in <code>web/.env</code>.
          </div>
        )}

        {error && <div className="alert alert-error">{error}</div>}
        {info && <div className="alert alert-info">{info}</div>}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {mode === 'register' && (
            <>
              <div>
                <label className="label">Full Name</label>
                <input
                  className="input"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                  placeholder="Enter your full name"
                />
              </div>
              <div>
                <label className="label">Mobile Number</label>
                <input
                  className="input"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  required
                  placeholder="+91 98765 43210"
                />
              </div>
              <div>
                <label className="label">Account Role</label>
                <select className="select" value={role} onChange={(e) => setRole(e.target.value as any)}>
                  <option value="farmer">Farmer</option>
                  <option value="buyer">Buyer</option>
                  <option value="exporter">Exporter / Trader</option>
                </select>
              </div>
            </>
          )}

          <div>
            <label className="label">Email Address</label>
            <input
              className="input"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="farmer@example.com"
            />
          </div>

          {mode !== 'forgot' && (
            <div>
              <label className="label">Password</label>
              <input
                className="input"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
                placeholder="Minimum 6 characters"
              />
            </div>
          )}

          {mode === 'register' && (
            <div>
              <label className="label">Confirm Password</label>
              <input
                className="input"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                minLength={6}
                placeholder="Re-enter password"
              />
            </div>
          )}

          <button className="btn btn-primary" type="submit" disabled={busy}>
            {busy
              ? 'Please wait...'
              : mode === 'login'
              ? 'Login'
              : mode === 'register'
              ? 'Create Account'
              : 'Send Reset Link'}
          </button>
        </form>

        <div style={{ margin: '14px 0', textAlign: 'center', color: 'var(--text-secondary)' }}>or</div>

        <button className="btn btn-outline" style={{ width: '100%' }} onClick={handleGoogle} disabled={busy}>
          Continue with Google
        </button>

        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 16, fontSize: '0.88rem' }}>
          {mode === 'login' ? (
            <>
              <button className="btn-outline" style={{ border: 'none', cursor: 'pointer' }} onClick={() => setMode('register')}>
                New user? Register
              </button>
              <button className="btn-outline" style={{ border: 'none', cursor: 'pointer' }} onClick={() => setMode('forgot')}>
                Forgot password?
              </button>
            </>
          ) : (
            <button className="btn-outline" style={{ border: 'none', cursor: 'pointer' }} onClick={() => setMode('login')}>
              Back to Login
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

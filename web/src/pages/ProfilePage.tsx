import React, { useState } from 'react';
import { apiFetch } from '../services/api';
import { useApp } from '../context/AppContext';
import type { Language } from '../i18n/translations';

export const ProfilePage: React.FC = () => {
  const { firebaseUser, profile, language, setLanguage, refreshProfile, logout, t } = useApp();
  const [fullName, setFullName] = useState(profile?.full_name || firebaseUser?.displayName || '');
  const [phone, setPhone] = useState((profile as any)?.phone || '');
  const [role, setRole] = useState<'farmer' | 'buyer' | 'exporter'>(profile?.role || 'farmer');
  const [location, setLocation] = useState(profile?.location || 'Chennai, Tamil Nadu');
  const [notifications, setNotifications] = useState(profile?.notifications_enabled ?? true);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg('');
    setError('');
    try {
      await apiFetch('/api/users/me', {
        method: 'PATCH',
        body: JSON.stringify({
          full_name: fullName,
          phone,
          role,
          location,
          language,
          notifications_enabled: notifications,
        }),
      });
      await refreshProfile();
      setMsg('Profile updated and saved to Firestore.');
    } catch (err: any) {
      setError(err.message || 'Failed to update profile.');
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">{t('profileSettings')}</h1>
      </div>

      {msg && <div className="alert alert-info">{msg}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      <div className="card" style={{ maxWidth: 560 }}>
        <div style={{ marginBottom: 16 }}>
          <h3>{profile?.full_name || firebaseUser?.displayName || 'AgroTrade User'}</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            {profile?.email || firebaseUser?.email || 'No email'} • <span className="badge">{profile?.role || 'farmer'}</span>
          </p>
        </div>

        <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>
            <label className="label">Full Name</label>
            <input className="input" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
          </div>
          <div>
            <label className="label">Mobile Number</label>
            <input className="input" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 98765 43210" />
          </div>
          <div>
            <label className="label">Account Role</label>
            <select className="select" value={role} onChange={(e) => setRole(e.target.value as any)}>
              <option value="farmer">Farmer</option>
              <option value="buyer">Buyer</option>
              <option value="exporter">Exporter / Trader</option>
            </select>
          </div>
          <div>
            <label className="label">Location</label>
            <input className="input" value={location} onChange={(e) => setLocation(e.target.value)} required />
          </div>
          <div>
            <label className="label">{t('language')}</label>
            <select
              className="select"
              value={language}
              onChange={(e) => setLanguage(e.target.value as Language)}
            >
              <option value="en">English</option>
              <option value="ta">தமிழ் (Tamil)</option>
              <option value="hi">हिन्दी (Hindi)</option>
            </select>
          </div>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <input
              type="checkbox"
              checked={notifications}
              onChange={(e) => setNotifications(e.target.checked)}
            />
            Enable weather & market notifications
          </label>
          <div style={{ display: 'flex', gap: 10 }}>
            <button className="btn btn-primary" type="submit">Save Changes</button>
            <button className="btn btn-danger" type="button" onClick={logout}>{t('logout')}</button>
          </div>
        </form>
      </div>
    </div>
  );
};

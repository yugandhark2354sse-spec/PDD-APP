import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Camera, CloudSun, ShoppingBag, TrendingUp } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiFetch } from '../services/api';

export const DashboardPage: React.FC = () => {
  const { profile, t } = useApp();
  const [weather, setWeather] = useState<any>(null);
  const [prices, setPrices] = useState<any[]>([]);

  useEffect(() => {
    const loc = profile?.location || 'Chennai, Tamil Nadu';
    apiFetch(`/api/weather?location=${encodeURIComponent(loc)}`).then(setWeather).catch(() => {});
    apiFetch('/api/market/prices').then((d) => setPrices(d.items?.slice(0, 4) || [])).catch(() => {});
  }, [profile?.location]);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">
            {t('welcome')}, {profile?.full_name || 'Farmer'}
          </h1>
          <p style={{ color: 'var(--text-secondary)' }}>
            Role: <span className="badge">{profile?.role || 'farmer'}</span> • {profile?.location || 'Chennai'}
          </p>
        </div>
      </div>

      <div className="grid-3" style={{ marginBottom: 20 }}>
        <Link to="/disease" className="card" style={{ textDecoration: 'none', color: 'inherit' }}>
          <Camera size={24} color="#2e7d32" />
          <h3 style={{ marginTop: 10 }}>{t('scanCrop')}</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            Upload a leaf photo for AI disease screening and treatment steps.
          </p>
        </Link>

        <Link to="/marketplace" className="card" style={{ textDecoration: 'none', color: 'inherit' }}>
          <ShoppingBag size={24} color="#2e7d32" />
          <h3 style={{ marginTop: 10 }}>{t('marketplace')}</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            List crops for sale or connect directly with buyers and traders.
          </p>
        </Link>

        <Link to="/market" className="card" style={{ textDecoration: 'none', color: 'inherit' }}>
          <TrendingUp size={24} color="#2e7d32" />
          <h3 style={{ marginTop: 10 }}>{t('marketIntelligence')}</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            View today's crop prices and ML-estimated future trends.
          </p>
        </Link>
      </div>

      <div className="grid-2">
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
            <CloudSun size={20} color="#2e7d32" />
            <h3>{t('weatherAdvisory')}</h3>
          </div>
          {weather ? (
            <>
              <p style={{ fontSize: '1.35rem', fontWeight: 700 }}>
                {weather.temperature_c}°C — {weather.condition}
              </p>
              <p style={{ color: 'var(--text-secondary)', marginBottom: 10 }}>
                {weather.location} • Humidity {weather.humidity}% • Wind {weather.wind_kmh} km/h
              </p>
              {weather.farming_alerts?.map((a: string, i: number) => (
                <div key={i} className="alert alert-info" style={{ marginBottom: 6 }}>
                  {a}
                </div>
              ))}
            </>
          ) : (
            <p style={{ color: 'var(--text-secondary)' }}>Loading local weather...</p>
          )}
        </div>

        <div className="card">
          <h3 style={{ marginBottom: 12 }}>Today's Market Snapshot</h3>
          {prices.length === 0 ? (
            <p style={{ color: 'var(--text-secondary)' }}>Loading market prices...</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {prices.map((p) => (
                <div
                  key={p.crop}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    borderBottom: '1px solid var(--border-light)',
                    paddingBottom: 8,
                  }}
                >
                  <strong>{p.crop}</strong>
                  <span>
                    ₹{p.current_price} / quintal{' '}
                    <span className="badge">Est 7d: ₹{p.estimated_7d_price}</span>
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

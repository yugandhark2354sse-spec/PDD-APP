import React, { useEffect, useState } from 'react';
import { apiFetch } from '../services/api';
import { useApp } from '../context/AppContext';

export const WeatherPage: React.FC = () => {
  const { profile, t } = useApp();
  const [location, setLocation] = useState(profile?.location || 'Chennai, Tamil Nadu');
  const [weather, setWeather] = useState<any>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const fetchByLocation = async (loc: string) => {
    setLoading(true);
    setError('');
    try {
      const data = await apiFetch(`/api/weather?location=${encodeURIComponent(loc)}`);
      setWeather(data);
    } catch (err: any) {
      setError(err.message || 'Failed to fetch weather');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchByLocation(location);
  }, []);

  const handleUseGPS = () => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported in this browser.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        setLoading(true);
        setError('');
        try {
          const data = await apiFetch(`/api/weather?lat=${pos.coords.latitude}&lon=${pos.coords.longitude}`);
          setWeather(data);
        } catch (err: any) {
          setError(err.message);
        } finally {
          setLoading(false);
        }
      },
      () => setError('Location permission denied. Please enter your city manually.')
    );
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">{t('weatherAdvisory')}</h1>
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <input
            className="input"
            style={{ maxWidth: 320 }}
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Enter city or district..."
          />
          <button className="btn btn-primary" onClick={() => fetchByLocation(location)} disabled={loading}>
            Check Weather
          </button>
          <button className="btn btn-outline" onClick={handleUseGPS} disabled={loading}>
            Use Current Location
          </button>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {weather && (
        <div className="card">
          <h3>{weather.location}</h3>
          <p style={{ fontSize: '1.8rem', fontWeight: 700, margin: '8px 0' }}>
            {weather.temperature_c}°C — {weather.condition}
          </p>
          <p style={{ color: 'var(--text-secondary)', marginBottom: 12 }}>
            Humidity: {weather.humidity}% • Wind: {weather.wind_kmh} km/h • Rain: {weather.rain_mm} mm
          </p>
          <h4 style={{ marginBottom: 8 }}>Farming Alerts</h4>
          {weather.farming_alerts?.map((a: string, i: number) => (
            <div key={i} className="alert alert-info">{a}</div>
          ))}
        </div>
      )}
    </div>
  );
};

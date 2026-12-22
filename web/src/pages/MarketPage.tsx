import React, { useEffect, useState } from 'react';
import { apiFetch } from '../services/api';
import { useApp } from '../context/AppContext';

export const MarketPage: React.FC = () => {
  const { t } = useApp();
  const [crops, setCrops] = useState<string[]>(['Rice', 'Wheat', 'Tomato', 'Potato', 'Onion', 'Cotton', 'Maize']);
  const [markets, setMarkets] = useState<string[]>(['Chennai, Tamil Nadu', 'Coimbatore, Tamil Nadu', 'Bengaluru, Karnataka']);
  const [crop, setCrop] = useState('Rice');
  const [market, setMarket] = useState('Chennai, Tamil Nadu');
  const [prediction, setPrediction] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    apiFetch('/api/market/prices')
      .then((d) => {
        if (d.supported_crops) setCrops(d.supported_crops);
        if (d.supported_markets) setMarkets(d.supported_markets);
      })
      .catch(() => {});
  }, []);

  const loadPrediction = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiFetch(
        `/api/market/predict?crop=${encodeURIComponent(crop)}&market=${encodeURIComponent(market)}&horizon_days=7`
      );
      setPrediction(data);
    } catch (err: any) {
      setError(err.message || 'Prediction failed');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPrediction();
  }, []);

  const renderChart = () => {
    if (!prediction) return null;
    const hist = prediction.historical_prices.slice(-14).map((p: any) => ({ label: p.date.slice(5), val: p.price, est: false }));
    const fut = prediction.predicted_prices.map((p: any) => ({ label: p.date.slice(5), val: p.estimated_price, est: true }));
    const pts = [...hist, ...fut];
    const minV = Math.min(...pts.map((p) => p.val)) * 0.96;
    const maxV = Math.max(...pts.map((p) => p.val)) * 1.04;
    const w = 620;
    const h = 200;

    const coords = pts.map((p, i) => {
      const x = 24 + (i / Math.max(1, pts.length - 1)) * (w - 48);
      const y = h - 24 - ((p.val - minV) / Math.max(1, maxV - minV)) * (h - 48);
      return { ...p, x, y };
    });

    const histPath = coords.filter((c) => !c.est).map((c, i) => `${i === 0 ? 'M' : 'L'}${c.x},${c.y}`).join(' ');
    const futStart = coords[hist.length - 1];
    const futPath = [futStart, ...coords.filter((c) => c.est)]
      .map((c, i) => `${i === 0 ? 'M' : 'L'}${c.x},${c.y}`)
      .join(' ');

    return (
      <svg viewBox={`0 0 ${w} ${h}`} style={{ width: '100%', height: 'auto', background: '#fafcf9', borderRadius: 8 }}>
        <path d={histPath} fill="none" stroke="#2e7d32" strokeWidth="2.5" />
        <path d={futPath} fill="none" stroke="#ef6c00" strokeWidth="2.5" strokeDasharray="5,5" />
        {coords.map((c, i) => (
          <circle key={i} cx={c.x} cy={c.y} r="3" fill={c.est ? '#ef6c00' : '#2e7d32'} />
        ))}
      </svg>
    );
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">{t('marketIntelligence')}</h1>
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <div className="grid-3">
          <div>
            <label className="label">Crop</label>
            <select className="select" value={crop} onChange={(e) => setCrop(e.target.value)}>
              {crops.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Market / Location</label>
            <select className="select" value={market} onChange={(e) => setMarket(e.target.value)}>
              {markets.map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          </div>
          <div style={{ display: 'flex', alignItems: 'flex-end' }}>
            <button className="btn btn-primary" onClick={loadPrediction} disabled={loading}>
              {loading ? 'Predicting...' : t('predictPrice')}
            </button>
          </div>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {prediction && (
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
            <div>
              <h3>{prediction.crop} — {prediction.market}</h3>
              <p style={{ color: 'var(--text-secondary)' }}>
                Current: <strong>₹{prediction.current_price}</strong> / {prediction.unit}
              </p>
            </div>
            <span className="badge">{t('estimateDisclaimer')}</span>
          </div>

          {renderChart()}

          <div className="alert alert-info" style={{ marginTop: 14 }}>
            <strong>Selling Guidance:</strong> {prediction.selling_guidance}
          </div>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
            Model: {prediction.model_info.algorithm} • MAE: {prediction.model_info.mae} • RMSE: {prediction.model_info.rmse} • R²: {prediction.model_info.r2}
          </p>
        </div>
      )}
    </div>
  );
};

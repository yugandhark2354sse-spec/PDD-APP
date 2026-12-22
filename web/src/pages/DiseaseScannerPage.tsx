import React, { useEffect, useState } from 'react';
import { apiFetch } from '../services/api';
import { useApp } from '../context/AppContext';

export const DiseaseScannerPage: React.FC = () => {
  const { t } = useApp();
  const [file, setFile] = useState<File | null>(null);
  const [result, setResult] = useState<any>(null);
  const [history, setHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const loadHistory = () => {
    apiFetch('/api/disease/history').then((d) => setHistory(d.items || [])).catch(() => {});
  };

  useEffect(() => {
    loadHistory();
  }, []);

  const handleScan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const form = new FormData();
      form.append('file', file);
      const data = await apiFetch('/api/disease/detect', { method: 'POST', body: form });
      setResult(data);
      loadHistory();
    } catch (err: any) {
      setError(err.message || 'Scan failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">{t('diseaseScanner')}</h1>
      </div>

      <div className="grid-2">
        <div className="card">
          <h3 style={{ marginBottom: 12 }}>Upload Crop Leaf Image</h3>
          <form onSubmit={handleScan} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="input"
            />
            <button className="btn btn-primary" type="submit" disabled={!file || loading}>
              {loading ? 'Analyzing...' : t('scanCrop')}
            </button>
          </form>

          {error && <div className="alert alert-error" style={{ marginTop: 12 }}>{error}</div>}

          {result && (
            <div style={{ marginTop: 16 }}>
              {!result.supported ? (
                <div className="alert alert-error">
                  <strong>{result.status}:</strong> {result.message}
                </div>
              ) : (
                <div className="alert alert-info">
                  <h4>{result.disease_name}</h4>
                  <p>
                    Crop: <strong>{result.crop}</strong> • Confidence:{' '}
                    <strong>{Math.round(result.confidence * 100)}%</strong>
                  </p>
                  <p style={{ marginTop: 8 }}><strong>Symptoms:</strong> {result.symptoms?.join('; ')}</p>
                  <p style={{ marginTop: 6 }}><strong>Treatment:</strong> {result.treatment?.join('; ')}</p>
                  <p style={{ marginTop: 6 }}><strong>Prevention:</strong> {result.prevention?.join('; ')}</p>
                  {result.disclaimer && (
                    <p style={{ marginTop: 8, fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                      ⚠️ {result.disclaimer}
                    </p>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="card">
          <h3 style={{ marginBottom: 12 }}>Previous Scans</h3>
          {history.length === 0 ? (
            <p style={{ color: 'var(--text-secondary)' }}>No scans recorded yet.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {history.map((h) => (
                <div key={h.id} style={{ borderBottom: '1px solid var(--border-light)', paddingBottom: 8 }}>
                  <strong>{h.disease_name}</strong> ({h.crop})
                  <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                    Confidence: {Math.round((h.confidence || 0) * 100)}%
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

import React, { useEffect, useState } from 'react';
import { apiFetch } from '../services/api';
import { useApp } from '../context/AppContext';

export const OrdersHistoryPage: React.FC = () => {
  const { t } = useApp();
  const [orders, setOrders] = useState<any[]>([]);
  const [enquiries, setEnquiries] = useState<any[]>([]);
  const [predictions, setPredictions] = useState<any[]>([]);

  const load = () => {
    apiFetch('/api/orders').then((d) => setOrders(d.items || [])).catch(() => {});
    apiFetch('/api/enquiries').then((d) => setEnquiries(d.items || [])).catch(() => {});
    apiFetch('/api/market/history').then((d) => setPredictions(d.items || [])).catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const updateOrderStatus = async (id: string, status: string) => {
    await apiFetch(`/api/orders/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    load();
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">{t('ordersHistory')}</h1>
      </div>

      <div className="grid-2">
        <div className="card">
          <h3 style={{ marginBottom: 12 }}>Orders</h3>
          {orders.length === 0 ? (
            <p style={{ color: 'var(--text-secondary)' }}>No orders yet.</p>
          ) : (
            orders.map((o) => (
              <div key={o.id} style={{ borderBottom: '1px solid var(--border-light)', padding: '10px 0' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <strong>{o.crop_name} ({o.quantity_kg} kg)</strong>
                  <span className="badge">{o.status}</span>
                </div>
                <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                  Total: ₹{o.total_price} • {o.delivery_address}
                </p>
                <div style={{ display: 'flex', gap: 6, marginTop: 6, flexWrap: 'wrap' }}>
                  {['Accepted', 'Shipped', 'Delivered', 'Cancelled'].map((s) => (
                    <button key={s} className="btn btn-outline" onClick={() => updateOrderStatus(o.id, s)}>
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>

        <div className="card">
          <h3 style={{ marginBottom: 12 }}>Enquiries & Price Prediction History</h3>
          {enquiries.map((e) => (
            <div key={e.id} style={{ borderBottom: '1px solid var(--border-light)', padding: '8px 0' }}>
              <strong>Enquiry: {e.crop_name}</strong>
              <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>{e.message}</p>
            </div>
          ))}
          {predictions.map((p) => (
            <div key={p.id} style={{ borderBottom: '1px solid var(--border-light)', padding: '8px 0' }}>
              <strong>Prediction: {p.crop} ({p.market})</strong>
              <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                Current ₹{p.current_price} → Est ₹{p.predicted_end_price} ({p.horizon_days}d)
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

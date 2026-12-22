import React, { useEffect, useState } from 'react';
import { apiFetch } from '../services/api';
import { useApp } from '../context/AppContext';

export const MarketplacePage: React.FC = () => {
  const { profile, t } = useApp();
  const [products, setProducts] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [cropName, setCropName] = useState('');
  const [qty, setQty] = useState('100');
  const [price, setPrice] = useState('45');
  const [location, setLocation] = useState(profile?.location || 'Chennai, Tamil Nadu');
  const [harvestDate, setHarvestDate] = useState('2026-12-20');
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  const loadProducts = (q = search) => {
    apiFetch(`/api/marketplace/products${q ? `?search=${encodeURIComponent(q)}` : ''}`)
      .then((d) => setProducts(d.items || []))
      .catch(() => {});
  };

  useEffect(() => {
    loadProducts();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMsg('');
    try {
      await apiFetch('/api/marketplace/products', {
        method: 'POST',
        body: JSON.stringify({
          crop_name: cropName,
          quantity_kg: Number(qty),
          price_per_kg: Number(price),
          location,
          harvest_date: harvestDate,
          availability: 'Available',
        }),
      });
      setCropName('');
      setMsg('Product listed successfully.');
      loadProducts();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleEnquiry = async (productId: string) => {
    try {
      await apiFetch('/api/enquiries', {
        method: 'POST',
        body: JSON.stringify({ product_id: productId, message: 'Interested in purchasing this harvest.' }),
      });
      setMsg('Enquiry sent to seller.');
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleOrder = async (productId: string) => {
    try {
      await apiFetch('/api/orders', {
        method: 'POST',
        body: JSON.stringify({
          product_id: productId,
          quantity_kg: 50,
          delivery_address: profile?.location || 'Chennai Market Hub',
        }),
      });
      setMsg('Purchase request submitted.');
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleDelete = async (productId: string) => {
    try {
      await apiFetch(`/api/marketplace/products/${productId}`, { method: 'DELETE' });
      loadProducts();
    } catch (err: any) {
      setError(err.message);
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">{t('marketplace')}</h1>
        <div style={{ display: 'flex', gap: 8 }}>
          <input
            className="input"
            placeholder={t('searchPlaceholder')}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <button className="btn btn-outline" onClick={() => loadProducts(search)}>Search</button>
        </div>
      </div>

      {msg && <div className="alert alert-info">{msg}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      <div className="card" style={{ marginBottom: 18 }}>
        <h3 style={{ marginBottom: 12 }}>{t('addProduct')}</h3>
        <form onSubmit={handleCreate} className="grid-3">
          <input className="input" placeholder="Crop Name (e.g. Basmati Rice)" value={cropName} onChange={(e) => setCropName(e.target.value)} required />
          <input className="input" type="number" placeholder="Quantity (kg)" value={qty} onChange={(e) => setQty(e.target.value)} required />
          <input className="input" type="number" placeholder="Price per kg (INR)" value={price} onChange={(e) => setPrice(e.target.value)} required />
          <input className="input" placeholder="Location" value={location} onChange={(e) => setLocation(e.target.value)} required />
          <input className="input" type="date" value={harvestDate} onChange={(e) => setHarvestDate(e.target.value)} required />
          <button className="btn btn-primary" type="submit">{t('addProduct')}</button>
        </form>
      </div>

      <div className="grid-3">
        {products.map((p) => (
          <div key={p.id} className="card">
            <h4>{p.crop_name}</h4>
            <p style={{ color: 'var(--brand-primary)', fontWeight: 700, margin: '6px 0' }}>
              ₹{p.price_per_kg} / kg • {p.quantity_kg} kg
            </p>
            <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
              {p.location} • Harvest: {p.harvest_date}
            </p>
            <div style={{ display: 'flex', gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
              <button className="btn btn-outline" onClick={() => handleEnquiry(p.id)}>Enquire</button>
              <button className="btn btn-primary" onClick={() => handleOrder(p.id)}>Request Order</button>
              {p.seller_id === profile?.id && (
                <button className="btn btn-danger" onClick={() => handleDelete(p.id)}>Delete</button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

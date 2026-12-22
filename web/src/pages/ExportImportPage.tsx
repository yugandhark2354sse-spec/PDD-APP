import React, { useEffect, useState } from 'react';
import { apiFetch } from '../services/api';
import { useApp } from '../context/AppContext';

export const ExportImportPage: React.FC = () => {
  const { t } = useApp();
  const [listings, setListings] = useState<any[]>([]);
  const [tradeType, setTradeType] = useState<'export' | 'import'>('export');
  const [productName, setProductName] = useState('');
  const [quantityTons, setQuantityTons] = useState('10');
  const [priceUsd, setPriceUsd] = useState('1200');
  const [origin, setOrigin] = useState('India');
  const [destination, setDestination] = useState('UAE');
  const [msg, setMsg] = useState('');

  const load = () => {
    apiFetch('/api/trade/listings').then((d) => setListings(d.items || [])).catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/api/trade/listings', {
      method: 'POST',
      body: JSON.stringify({
        trade_type: tradeType,
        product_name: productName,
        quantity_tons: Number(quantityTons),
        price_per_ton_usd: Number(priceUsd),
        origin_country: origin,
        destination_country: destination,
        incoterms: 'FOB',
        document_names: ['Phytosanitary Certificate', 'Commercial Invoice'],
      }),
    });
    setProductName('');
    setMsg('Trade listing created.');
    load();
  };

  const updateStatus = async (id: string, status: string) => {
    await apiFetch(`/api/trade/listings/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    load();
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">{t('exportImport')}</h1>
      </div>

      <div className="alert alert-info">
        Trade management & shipment tracking module. Customs clearance and international payments are managed externally.
      </div>
      {msg && <div className="alert alert-info">{msg}</div>}

      <div className="card" style={{ marginBottom: 16 }}>
        <h3 style={{ marginBottom: 12 }}>Create Export / Import Listing</h3>
        <form onSubmit={handleCreate} className="grid-3">
          <select className="select" value={tradeType} onChange={(e) => setTradeType(e.target.value as any)}>
            <option value="export">Export</option>
            <option value="import">Import</option>
          </select>
          <input className="input" placeholder="Product Name" value={productName} onChange={(e) => setProductName(e.target.value)} required />
          <input className="input" type="number" placeholder="Quantity (Tons)" value={quantityTons} onChange={(e) => setQuantityTons(e.target.value)} required />
          <input className="input" type="number" placeholder="USD / Ton" value={priceUsd} onChange={(e) => setPriceUsd(e.target.value)} required />
          <input className="input" placeholder="Origin Country" value={origin} onChange={(e) => setOrigin(e.target.value)} required />
          <input className="input" placeholder="Destination Country" value={destination} onChange={(e) => setDestination(e.target.value)} required />
          <button className="btn btn-primary" type="submit">Create Trade Listing</button>
        </form>
      </div>

      <div className="grid-2">
        {listings.map((item) => (
          <div key={item.id} className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span className="badge">{item.trade_type.toUpperCase()}</span>
              <span className="badge">{item.status}</span>
            </div>
            <h4 style={{ marginTop: 8 }}>{item.product_name}</h4>
            <p>{item.quantity_tons} Tons • ${item.price_per_ton_usd}/ton ({item.incoterms})</p>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem' }}>
              {item.origin_country} → {item.destination_country}
            </p>
            <div style={{ display: 'flex', gap: 6, marginTop: 10, flexWrap: 'wrap' }}>
              {['Accepted', 'Processing', 'Shipped', 'Delivered'].map((st) => (
                <button key={st} className="btn btn-outline" onClick={() => updateStatus(item.id, st)}>
                  {st}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

import React from 'react';
import { BrowserRouter, NavLink, Route, Routes } from 'react-router-dom';
import {
  Camera,
  CloudSun,
  Globe,
  History,
  Home,
  ShoppingBag,
  Sprout,
  TrendingUp,
  User,
} from 'lucide-react';
import { AppProvider, useApp } from './context/AppContext';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { DiseaseScannerPage } from './pages/DiseaseScannerPage';
import { MarketPage } from './pages/MarketPage';
import { WeatherPage } from './pages/WeatherPage';
import { MarketplacePage } from './pages/MarketplacePage';
import { ExportImportPage } from './pages/ExportImportPage';
import { OrdersHistoryPage } from './pages/OrdersHistoryPage';
import { ProfilePage } from './pages/ProfilePage';

const AppShell: React.FC = () => {
  const { firebaseUser, loading, t } = useApp();

  if (loading) {
    return <div style={{ padding: 40, textAlign: 'center' }}>Loading AgroTrade...</div>;
  }

  if (!firebaseUser) {
    return <LoginPage />;
  }

  const navItems = [
    { to: '/', label: t('dashboard'), icon: <Home size={18} /> },
    { to: '/disease', label: t('diseaseScanner'), icon: <Camera size={18} /> },
    { to: '/market', label: t('marketIntelligence'), icon: <TrendingUp size={18} /> },
    { to: '/weather', label: t('weatherAdvisory'), icon: <CloudSun size={18} /> },
    { to: '/marketplace', label: t('marketplace'), icon: <ShoppingBag size={18} /> },
    { to: '/trade', label: t('exportImport'), icon: <Globe size={18} /> },
    { to: '/orders', label: t('ordersHistory'), icon: <History size={18} /> },
    { to: '/profile', label: t('profileSettings'), icon: <User size={18} /> },
  ];

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand-title">
          <Sprout size={24} color="#81c784" />
          <span>{t('appName')}</span>
        </div>
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
          >
            {item.icon}
            <span>{item.label}</span>
          </NavLink>
        ))}
      </aside>
      <main className="main-content">
        <Routes>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/disease" element={<DiseaseScannerPage />} />
          <Route path="/market" element={<MarketPage />} />
          <Route path="/weather" element={<WeatherPage />} />
          <Route path="/marketplace" element={<MarketplacePage />} />
          <Route path="/trade" element={<ExportImportPage />} />
          <Route path="/orders" element={<OrdersHistoryPage />} />
          <Route path="/profile" element={<ProfilePage />} />
        </Routes>
      </main>
    </div>
  );
};

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <AppShell />
      </BrowserRouter>
    </AppProvider>
  );
}

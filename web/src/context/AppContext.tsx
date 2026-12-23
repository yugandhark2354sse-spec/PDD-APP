import React, { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { auth, completeGoogleRedirect, isFirebaseConfigured, logoutFirebase } from '../services/firebase';
import { apiFetch } from '../services/api';
import { translations, type Language } from '../i18n/translations';

export interface UserProfile {
  id: string;
  email?: string;
  full_name: string;
  role: 'farmer' | 'buyer' | 'exporter';
  location: string;
  language: Language;
  notifications_enabled: boolean;
}

interface AppContextType {
  firebaseUser: User | null;
  profile: UserProfile | null;
  loading: boolean;
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
  refreshProfile: () => Promise<void>;
  logout: () => Promise<void>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [language, setLanguageState] = useState<Language>(
    (localStorage.getItem('agrotrade_lang') as Language) || 'en'
  );

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    localStorage.setItem('agrotrade_lang', lang);
  };

  const t = (key: string) => translations[language]?.[key] || translations.en[key] || key;

  const refreshProfile = async () => {
    try {
      const data = await apiFetch<UserProfile>('/api/users/me');
      setProfile(data);
      if (data.language) setLanguage(data.language);
    } catch {
      setProfile(null);
    }
  };

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setLoading(false);
      return;
    }
    completeGoogleRedirect().catch(() => {});
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        await refreshProfile();
      } else {
        setProfile(null);
      }
      setLoading(false);
    });
    return () => unsub();
  }, []);

  const logout = async () => {
    await logoutFirebase();
    localStorage.removeItem('agrotrade_dev_uid');
    setFirebaseUser(null);
    setProfile(null);
  };

  return (
    <AppContext.Provider
      value={{ firebaseUser, profile, loading, language, setLanguage, t, refreshProfile, logout }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}

import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  login as apiLogin,
  register as apiRegister,
  logout as apiLogout,
  getStoredUser,
  getStoredToken,
  setStoredUser,
} from '@/services/services';
import { initApiBaseUrl } from '@/services/api';
import { useSubscriptionStore } from '@/store/useSubscriptionStore';

export interface AuthUser {
  id: string;
  fullName: string | null;
  primaryEmailAddress?: { emailAddress: string } | null;
  imageUrl?: string | null;
}

export function formatDisplayName(rawName?: string | null, email?: string | null): string {
  if (rawName && rawName.trim().length > 0) {
    return rawName.trim();
  }
  if (email && email.includes('@')) {
    const prefix = email.split('@')[0];
    const parts = prefix.split(/[._-]+/).filter(Boolean);
    if (parts.length > 0) {
      return parts.map((p) => p.charAt(0).toUpperCase() + p.slice(1)).join(' ');
    }
    return prefix.charAt(0).toUpperCase() + prefix.slice(1);
  }
  return 'Guest User';
}

interface AppAuthContextType {
  isLoaded: boolean;
  isSignedIn: boolean;
  user: AuthUser | null;
  isClerkConfigured: boolean;
  login: (email: string, password: string) => Promise<any>;
  register: (name: string, email: string, password: string) => Promise<any>;
  signOut: () => Promise<void>;
  signInAsGuest: () => void;
  setUserProfile: (profile: { name?: string; email?: string; isLoggedIn?: boolean }) => Promise<void>;
}

const AppAuthContext = createContext<AppAuthContextType>({
  isLoaded: false,
  isSignedIn: false,
  user: null,
  isClerkConfigured: false,
  login: async () => {},
  register: async () => {},
  signOut: async () => {},
  signInAsGuest: () => {},
  setUserProfile: async () => {},
});

export function AppAuthProvider({ children }: { children: React.ReactNode }) {
  const [isLoaded, setIsLoaded] = useState(false);
  const [isSignedIn, setIsSignedIn] = useState(false);
  const [user, setUser] = useState<AuthUser | null>(null);

  // Semak token & profil yang disimpan semasa apl dimulakan
  useEffect(() => {
    async function initAuth() {
      try {
        await initApiBaseUrl();
        const token = await getStoredToken();
        const stored = await getStoredUser();

        if (token && stored) {
          setUser({
            id: String(stored.id || 'user_1'),
            fullName: stored.name || formatDisplayName(null, stored.email),
            primaryEmailAddress: stored.email ? { emailAddress: stored.email } : null,
            imageUrl: null,
          });
          setIsSignedIn(true);

          // Sahkan token di latar belakang supaya token tamat tempoh tidak tunjuk data kosong
          import('@/services/api').then(({ api, setStoredToken, setStoredUser }) => {
            api.get('/user').then((res) => {
              if (res?.data?.id) {
                setStoredUser(res.data);
                setUser({
                  id: String(res.data.id),
                  fullName: res.data.name || formatDisplayName(null, res.data.email),
                  primaryEmailAddress: res.data.email ? { emailAddress: res.data.email } : null,
                  imageUrl: null,
                });
              }
            }).catch(async (err) => {
              if (err?.response?.status === 401) {
                await setStoredToken(null);
                await setStoredUser(null);
                useSubscriptionStore.getState().clearSubscriptions();
                setUser(null);
                setIsSignedIn(false);
              }
            });
          }).catch(() => {});
        } else if (stored && stored.isLoggedIn && stored.id === 'demo_user') {
          setUser({
            id: 'demo_user',
            fullName: stored.name || 'Demo Guest',
            primaryEmailAddress: stored.email ? { emailAddress: stored.email } : null,
            imageUrl: null,
          });
          setIsSignedIn(true);
        }
      } catch (err) {
        console.warn('Error restoring auth:', err);
      } finally {
        setIsLoaded(true);
      }
    }

    initAuth();
  }, []);

  const login = async (email: string, password: string) => {
    useSubscriptionStore.getState().clearSubscriptions();
    const result = await apiLogin(email, password);
    if (result.user) {
      const authUser: AuthUser = {
        id: String(result.user.id),
        fullName: result.user.name || formatDisplayName(null, result.user.email),
        primaryEmailAddress: { emailAddress: result.user.email },
        imageUrl: null,
      };
      setUser(authUser);
      setIsSignedIn(true);
    }
    return result;
  };

  // Register ke database MySQL tanpa log masuk automatik (ikut aliran Sign In selepas Create Account)
  const register = async (name: string, email: string, password: string) => {
    return await apiRegister(name, email, password, false);
  };

  const signOut = async () => {
    await apiLogout();
    useSubscriptionStore.getState().clearSubscriptions();
    setUser(null);
    setIsSignedIn(false);
  };

  const signInAsGuest = async () => {
    await apiLogout();
    useSubscriptionStore.getState().clearSubscriptions();
    const guest: AuthUser = {
      id: 'demo_user',
      fullName: 'Demo Guest',
      primaryEmailAddress: { emailAddress: 'guest@recurly.app' },
      imageUrl: null,
    };
    setUser(guest);
    setIsSignedIn(true);
    await setStoredUser({ id: 'demo_user', name: 'Demo Guest', email: 'guest@recurly.app', isLoggedIn: true });
  };

  const setUserProfile = async (profile: { name?: string; email?: string; isLoggedIn?: boolean }) => {
    setUser((prev) => ({
      id: prev?.id || 'user_1',
      fullName: profile.name || prev?.fullName || 'User',
      primaryEmailAddress: profile.email ? { emailAddress: profile.email } : prev?.primaryEmailAddress || null,
      imageUrl: null,
    }));
    if (typeof profile.isLoggedIn === 'boolean') {
      setIsSignedIn(profile.isLoggedIn);
    }
    await setStoredUser({
      name: profile.name,
      email: profile.email,
      isLoggedIn: profile.isLoggedIn,
    });
  };

  return (
    <AppAuthContext.Provider
      value={{
        isLoaded,
        isSignedIn,
        user,
        isClerkConfigured: false,
        login,
        register,
        signOut,
        signInAsGuest,
        setUserProfile,
      }}>
      {children}
    </AppAuthContext.Provider>
  );
}

export function useAppAuth() {
  return useContext(AppAuthContext);
}

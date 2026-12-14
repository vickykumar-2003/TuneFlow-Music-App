import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  TOKEN_STORAGE_KEY,
  getApiErrorMessage,
  setUnauthorizedHandler,
} from '../services/api';
import {
  fetchCurrentUser,
  loginUser,
  registerUser,
  updateUserProfile,
} from '../services/authService';
import { useUI } from './UIContext';

const AuthContext = createContext(null);

function readStoredToken() {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

function persistToken(token) {
  try {
    if (token) {
      localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export function AuthProvider({ children }) {
  const { showToast } = useUI();

  const [token, setToken] = useState(readStoredToken);
  const [user, setUser] = useState(null);
  const [isAuthLoading, setIsAuthLoading] = useState(() => Boolean(readStoredToken()));

  const clearSession = useCallback((toastMessage = null) => {
    persistToken(null);
    setToken(null);
    setUser(null);
    if (toastMessage) showToast(toastMessage, 'info');
  }, [showToast]);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      clearSession('Your session expired. Please sign in again.');
    });
    return () => setUnauthorizedHandler(null);
  }, [clearSession]);

  const refreshProfile = useCallback(async () => {
    const activeToken = readStoredToken();
    if (!activeToken) {
      setIsAuthLoading(false);
      setUser(null);
      return null;
    }

    try {
      const data = await fetchCurrentUser();
      setUser(data.user);
      return data.user;
    } catch (err) {
      if (err?.response?.status === 401) {
        clearSession();
      }
      return null;
    } finally {
      setIsAuthLoading(false);
    }
  }, [clearSession]);

  useEffect(() => {
    refreshProfile();
  }, [refreshProfile]);

  const login = useCallback(
    async ({ email, password }) => {
      const data = await loginUser({ email, password });
      persistToken(data.token);
      setToken(data.token);
      setUser(data.user);
      showToast(`Welcome back, ${data.user.name}!`, 'success');
      return data.user;
    },
    [showToast]
  );

  const register = useCallback(
    async ({ name, email, password }) => {
      const data = await registerUser({ name, email, password });
      persistToken(data.token);
      setToken(data.token);
      setUser(data.user);
      showToast(`Account created! Welcome to TuneFlow, ${data.user.name}.`, 'success');
      return data.user;
    },
    [showToast]
  );

  const logout = useCallback(() => {
    clearSession('Signed out of TuneFlow.');
  }, [clearSession]);

  const updateProfile = useCallback(
    async ({ name }) => {
      try {
        const data = await updateUserProfile({ name });
        setUser(data.user);
        showToast('Profile updated.', 'success');
        return { ok: true, user: data.user };
      } catch (err) {
        const message = getApiErrorMessage(err, 'Failed to update profile.');
        showToast(message, 'info');
        return { ok: false, error: message };
      }
    },
    [showToast]
  );

  const value = useMemo(
    () => ({
      user,
      token,
      isAuthenticated: Boolean(token && user),
      isAuthLoading,
      login,
      register,
      logout,
      updateProfile,
      refreshProfile,
    }),
    [user, token, isAuthLoading, login, register, logout, updateProfile, refreshProfile]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}

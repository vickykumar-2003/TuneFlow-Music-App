import { createContext, useCallback, useContext, useMemo, useState } from 'react';

const UIContext = createContext(null);

export function UIProvider({ children }) {
  const [toast, setToast] = useState(null);
  const [isCreatePlaylistOpen, setIsCreatePlaylistOpen] = useState(false);
  const [isFullPlayerOpen, setIsFullPlayerOpen] = useState(false);
  const [addToPlaylistTrack, setAddToPlaylistTrack] = useState(null);

  const showToast = useCallback((message, type = 'info') => {
    setToast({ id: Date.now(), message, type });
    window.clearTimeout(window.__tuneflowToastTimer);
    window.__tuneflowToastTimer = window.setTimeout(() => {
      setToast(null);
    }, 3200);
  }, []);

  const dismissToast = useCallback(() => setToast(null), []);

  const value = useMemo(
    () => ({
      toast,
      showToast,
      dismissToast,
      isCreatePlaylistOpen,
      setIsCreatePlaylistOpen,
      isFullPlayerOpen,
      setIsFullPlayerOpen,
      addToPlaylistTrack,
      setAddToPlaylistTrack,
    }),
    [
      toast,
      showToast,
      dismissToast,
      isCreatePlaylistOpen,
      isFullPlayerOpen,
      addToPlaylistTrack,
    ]
  );

  return <UIContext.Provider value={value}>{children}</UIContext.Provider>;
}

export function useUI() {
  const ctx = useContext(UIContext);
  if (!ctx) throw new Error('useUI must be used inside UIProvider');
  return ctx;
}

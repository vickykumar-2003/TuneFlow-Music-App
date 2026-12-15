import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Eye, EyeOff, Loader2, Radio, Server } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useUI } from '../context/UIContext';
import {
  getApiBaseUrl,
  getApiErrorMessage,
  setCustomApiBaseUrl,
} from '../services/api';

export default function AuthPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated, login, register } = useAuth();
  const { showToast } = useUI();

  const redirectTo = location.state?.from?.pathname || '/';

  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [showServerConfig, setShowServerConfig] = useState(false);
  const [apiUrlInput, setApiUrlInput] = useState(getApiBaseUrl);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (isAuthenticated) {
      navigate(redirectTo, { replace: true });
    }
  }, [isAuthenticated, navigate, redirectTo]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (mode === 'register' && name.trim().length < 2) {
      setError('Name must be at least 2 characters.');
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setError('');
    setSubmitting(true);

    try {
      if (mode === 'login') {
        await login({ email: email.trim(), password });
      } else {
        await register({ name: name.trim(), email: email.trim(), password });
      }
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Authentication failed. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: 'easeOut' }}
      className="max-w-md mx-auto py-4 sm:py-8"
    >
      <div className="rounded-3xl bg-tune-surface border border-tune-border p-6 sm:p-8 shadow-2xl space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-purple-600 to-green-500 flex items-center justify-center mx-auto shadow-lg shadow-purple-900/30">
            <Radio className="w-6 h-6 text-white" />
          </div>
          <AnimatePresence mode="wait">
            <motion.h1
              key={mode}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
              className="text-2xl font-extrabold text-white"
            >
              {mode === 'login' ? 'Sign in to TuneFlow' : 'Create your TuneFlow account'}
            </motion.h1>
          </AnimatePresence>
          <p className="text-xs sm:text-sm text-zinc-400">
            {location.state?.from
              ? 'Sign in to access your profile, playlists, and favourites.'
              : 'Save your playlists, favourites, and listening history.'}
          </p>
        </div>

        {/* Mode switch with animated pill */}
        <div className="grid grid-cols-2 p-1 rounded-xl bg-tune-bg border border-tune-border">
          {['login', 'register'].map((tabMode) => {
            const isActive = mode === tabMode;
            return (
              <button
                key={tabMode}
                type="button"
                disabled={submitting}
                onClick={() => {
                  setMode(tabMode);
                  setError('');
                }}
                className={`relative py-2 rounded-lg text-sm font-semibold transition-colors ${
                  isActive ? 'text-white' : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="auth-mode-pill"
                    transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                    className="absolute inset-0 rounded-lg bg-tune-elevated shadow-sm"
                  />
                )}
                <span className="relative z-10">
                  {tabMode === 'login' ? 'Sign In' : 'Register'}
                </span>
              </button>
            );
          })}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <AnimatePresence initial={false}>
            {mode === 'register' && (
              <motion.div
                key="register-name-field"
                initial={{ opacity: 0, height: 0, y: -6 }}
                animate={{ opacity: 1, height: 'auto', y: 0 }}
                exit={{ opacity: 0, height: 0, y: -6 }}
                transition={{ duration: 0.22 }}
                className="overflow-hidden"
              >
                <label htmlFor="auth-name" className="block text-xs font-medium text-zinc-300 mb-1.5">
                  Full name
                </label>
                <input
                  id="auth-name"
                  type="text"
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Alex Rivera"
                  className="w-full h-11 px-3.5 rounded-xl bg-tune-bg border border-tune-border text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-purple-500"
                />
              </motion.div>
            )}
          </AnimatePresence>

          <div>
            <label htmlFor="auth-email" className="block text-xs font-medium text-zinc-300 mb-1.5">
              Email address
            </label>
            <input
              id="auth-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full h-11 px-3.5 rounded-xl bg-tune-bg border border-tune-border text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-purple-500"
            />
          </div>

          <div>
            <label
              htmlFor="auth-password"
              className="block text-xs font-medium text-zinc-300 mb-1.5"
            >
              Password
            </label>
            <div className="relative">
              <input
                id="auth-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="w-full h-11 pl-3.5 pr-11 rounded-xl bg-tune-bg border border-tune-border text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-purple-500"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-zinc-400 hover:text-white"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {error && (
            <p role="alert" className="text-xs text-rose-400">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-11 rounded-full text-sm font-semibold bg-gradient-to-r from-purple-600 to-green-500 text-white hover:opacity-95 active:scale-[0.99] disabled:opacity-60 transition inline-flex items-center justify-center gap-2"
          >
            {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>
              {submitting
                ? mode === 'login'
                  ? 'Signing in...'
                  : 'Creating account...'
                : mode === 'login'
                  ? 'Sign In'
                  : 'Create Account'}
            </span>
          </button>
        </form>

        {/* Server connection settings for mobile LAN / Render switching */}
        <div className="pt-2 border-t border-tune-border/70">
          <button
            type="button"
            onClick={() => setShowServerConfig((prev) => !prev)}
            className="w-full flex items-center justify-center gap-1.5 text-xs text-zinc-400 hover:text-zinc-200 transition"
          >
            <Server className="w-3.5 h-3.5 text-purple-400" />
            <span>
              {showServerConfig ? 'Hide API Server Settings' : 'API Server Settings'}
            </span>
          </button>

          {showServerConfig && (
            <div className="mt-3 space-y-2">
              <label htmlFor="api-url-input" className="block text-[11px] text-zinc-400">
                Backend API URL (LAN IP or Render URL)
              </label>
              <input
                id="api-url-input"
                type="url"
                value={apiUrlInput}
                onChange={(e) => setApiUrlInput(e.target.value)}
                placeholder="https://tuneflow-music-app.onrender.com"
                className="w-full h-10 px-3 rounded-xl bg-tune-bg border border-tune-border text-xs text-white focus:outline-none focus:border-purple-500"
              />
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const reset = setCustomApiBaseUrl('');
                    setApiUrlInput(reset);
                    showToast(`Reset API URL to ${reset}`, 'info');
                  }}
                  className="px-3 py-1.5 rounded-full text-[11px] font-medium bg-white/5 text-zinc-300"
                >
                  Reset Default
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const updated = setCustomApiBaseUrl(apiUrlInput);
                    setApiUrlInput(updated);
                    showToast(`Saved API URL: ${updated}`, 'success');
                  }}
                  className="px-3.5 py-1.5 rounded-full text-[11px] font-semibold bg-purple-600 text-white"
                >
                  Save URL
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}

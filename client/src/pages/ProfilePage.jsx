import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  User,
  LogOut,
  ListMusic,
  Heart,
  ShieldCheck,
  Edit3,
  Check,
  X,
  Mail,
  Download,
  Smartphone,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLibrary } from '../context/LibraryContext';
import { usePWAInstall } from '../hooks/usePWAInstall';

export default function ProfilePage() {
  const navigate = useNavigate();
  const { user, logout, updateProfile } = useAuth();
  const { playlists, likedSongs } = useLibrary();
  const { isStandalone, canInstallPrompt, isIOSBanner, triggerInstall } = usePWAInstall();

  const [isEditing, setIsEditing] = useState(false);
  const [nameInput, setNameInput] = useState(user?.name || '');
  const [saving, setSaving] = useState(false);

  const initials = (user?.name || 'T')
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const handleSave = async (e) => {
    e.preventDefault();
    if (nameInput.trim().length < 2) return;
    setSaving(true);
    const res = await updateProfile({ name: nameInput.trim() });
    setSaving(false);
    if (res.ok) setIsEditing(false);
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
          Profile
        </h1>
        <p className="text-sm text-zinc-400 mt-1">
          Your TuneFlow account, personal stats, and session controls.
        </p>
      </div>

      {/* Profile card */}
      <div className="rounded-3xl bg-tune-surface border border-tune-border p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="flex items-center gap-4 min-w-0">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-purple-600 to-green-500 flex items-center justify-center shrink-0 text-xl font-extrabold text-white shadow-lg shadow-purple-900/30">
            {initials || <User className="w-8 h-8" />}
          </div>

          <div className="min-w-0 flex-1">
            {isEditing ? (
              <form onSubmit={handleSave} className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  aria-label="Full name"
                  className="h-9 px-3 rounded-xl bg-tune-bg border border-tune-border text-sm text-white focus:outline-none focus:border-purple-500"
                />
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold bg-green-500 text-black"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>{saving ? 'Saving' : 'Save'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold bg-white/10 text-zinc-200"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Cancel</span>
                </button>
              </form>
            ) : (
              <>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-bold text-white truncate">{user?.name}</h2>
                  <button
                    type="button"
                    onClick={() => {
                      setNameInput(user?.name || '');
                      setIsEditing(true);
                    }}
                    aria-label="Edit display name"
                    className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/5 transition"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <p className="text-sm text-zinc-400 flex items-center gap-1.5 truncate">
                  <Mail className="w-3.5 h-3.5 shrink-0 text-purple-400" />
                  <span className="truncate">{user?.email}</span>
                </p>
              </>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full text-sm font-semibold bg-tune-elevated border border-tune-border text-rose-400 hover:border-rose-500/50 transition shrink-0"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl bg-tune-surface border border-tune-border p-5 space-y-1">
          <div className="flex items-center gap-2 text-purple-400 text-xs font-semibold uppercase tracking-wider">
            <ListMusic className="w-4 h-4" />
            <span>Playlists</span>
          </div>
          <p className="text-2xl font-extrabold text-white">
            {user?.playlistsCount ?? playlists.length}
          </p>
        </div>

        <div className="rounded-2xl bg-tune-surface border border-tune-border p-5 space-y-1">
          <div className="flex items-center gap-2 text-green-400 text-xs font-semibold uppercase tracking-wider">
            <Heart className="w-4 h-4" />
            <span>Liked Songs</span>
          </div>
          <p className="text-2xl font-extrabold text-white">
            {user?.likedSongsCount ?? likedSongs.length}
          </p>
        </div>

        <div className="rounded-2xl bg-tune-surface border border-tune-border p-5 space-y-1">
          <div className="flex items-center gap-2 text-zinc-400 text-xs font-semibold uppercase tracking-wider">
            <ShieldCheck className="w-4 h-4" />
            <span>Audio Policy</span>
          </div>
          <p className="text-sm font-semibold text-zinc-200 pt-1">
            Verified Free &amp; Legal Only
          </p>
        </div>
      </div>

      {/* App Install Status */}
      <div className="rounded-2xl bg-tune-surface border border-tune-border p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-purple-600/20 border border-purple-500/30 flex items-center justify-center text-purple-300 shrink-0">
            <Smartphone className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-white">TuneFlow Mobile &amp; Desktop App</h3>
            <p className="text-xs text-zinc-400">
              {isStandalone
                ? 'Running in installed standalone app mode.'
                : isIOSBanner
                  ? 'On iPhone/iPad Safari: tap Share → Add to Home Screen.'
                  : 'Install TuneFlow for faster launch and standalone display mode.'}
            </p>
          </div>
        </div>

        {canInstallPrompt && (
          <button
            type="button"
            onClick={triggerInstall}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold bg-gradient-to-r from-purple-600 to-green-500 text-white hover:opacity-95 transition"
          >
            <Download className="w-4 h-4" />
            <span>Install App</span>
          </button>
        )}
      </div>
    </div>
  );
}

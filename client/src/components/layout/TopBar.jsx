import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Search, Radio, LogIn, LogOut, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function TopBar() {
  const navigate = useNavigate();
  const { user, isAuthenticated, logout } = useAuth();
  const [quickQuery, setQuickQuery] = useState('');

  const handleQuickSearch = (e) => {
    e.preventDefault();
    const q = quickQuery.trim();
    navigate(q ? `/search?q=${encodeURIComponent(q)}` : '/search');
  };

  return (
    <header className="sticky top-0 z-20 pt-safe bg-tune-bg/85 backdrop-blur-md border-b border-tune-border/60">
      <div className="flex items-center justify-between gap-3 px-4 sm:px-6 h-16">
        {/* Left: Mobile brand + desktop history controls */}
        <div className="flex items-center gap-2 min-w-0">
          <Link to="/" className="md:hidden flex items-center gap-2 shrink-0">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-600 to-green-500 flex items-center justify-center">
              <Radio className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold text-base tracking-tight text-white">TuneFlow</span>
          </Link>

          <div className="hidden md:flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => navigate(-1)}
              aria-label="Go back"
              className="w-8 h-8 rounded-full bg-tune-surface border border-tune-border flex items-center justify-center text-zinc-300 hover:text-white hover:bg-tune-elevated transition"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => navigate(1)}
              aria-label="Go forward"
              className="w-8 h-8 rounded-full bg-tune-surface border border-tune-border flex items-center justify-center text-zinc-300 hover:text-white hover:bg-tune-elevated transition"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Center: Quick search bar on tablet/desktop */}
        <form
          onSubmit={handleQuickSearch}
          className="hidden sm:flex items-center flex-1 max-w-md relative"
        >
          <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 pointer-events-none" />
          <input
            type="search"
            value={quickQuery}
            onChange={(e) => setQuickQuery(e.target.value)}
            placeholder="Search songs, artists, genres..."
            aria-label="Quick search"
            className="w-full h-10 pl-10 pr-9 rounded-full bg-tune-surface border border-tune-border text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-purple-500 transition"
          />
          {quickQuery && (
            <button
              type="button"
              onClick={() => setQuickQuery('')}
              aria-label="Clear search"
              className="absolute right-3 text-zinc-400 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </form>

        {/* Right: Auth / Profile shortcut */}
        <div className="flex items-center gap-2 shrink-0">
          {isAuthenticated ? (
            <>
              <Link
                to="/profile"
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs sm:text-sm font-semibold bg-tune-surface border border-tune-border text-zinc-100 hover:border-purple-500/60 hover:bg-tune-elevated transition"
              >
                <span className="w-6 h-6 rounded-full bg-gradient-to-br from-purple-600 to-green-500 text-[11px] font-bold text-white flex items-center justify-center">
                  {user.name?.[0]?.toUpperCase() || 'U'}
                </span>
                <span className="hidden sm:inline max-w-[120px] truncate">{user.name}</span>
              </Link>
              <button
                type="button"
                onClick={logout}
                aria-label="Sign out"
                className="p-2 rounded-full bg-tune-surface border border-tune-border text-zinc-400 hover:text-rose-400 hover:border-rose-500/40 transition"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </>
          ) : (
            <Link
              to="/auth"
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full text-xs sm:text-sm font-semibold bg-tune-surface border border-tune-border text-zinc-100 hover:border-purple-500/60 hover:bg-tune-elevated transition"
            >
              <LogIn className="w-4 h-4 text-green-400" />
              <span>Sign in</span>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}

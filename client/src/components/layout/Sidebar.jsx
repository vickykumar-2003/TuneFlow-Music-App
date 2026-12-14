import { NavLink, Link } from 'react-router-dom';
import { Home, Search, Library, ListMusic, User, Plus, Radio } from 'lucide-react';
import { useUI } from '../../context/UIContext';
import { useLibrary } from '../../context/LibraryContext';

const navItems = [
  { to: '/', label: 'Home', icon: Home, end: true },
  { to: '/search', label: 'Search', icon: Search },
  { to: '/library', label: 'Library', icon: Library },
  { to: '/playlists', label: 'Playlists', icon: ListMusic },
  { to: '/profile', label: 'Profile', icon: User },
];

export default function Sidebar() {
  const { setIsCreatePlaylistOpen } = useUI();
  const { playlists } = useLibrary();

  return (
    <aside className="hidden md:flex md:w-60 lg:w-64 shrink-0 flex-col bg-tune-surface border-r border-tune-border/80 h-full select-none">
      {/* Brand header */}
      <div className="px-5 pt-6 pb-5 flex items-center gap-3">
        <Link to="/" className="flex items-center gap-2.5 group">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-purple-600 to-green-500 flex items-center justify-center shadow-lg shadow-purple-900/30 group-hover:scale-105 transition">
            <Radio className="w-5 h-5 text-white" />
          </div>
          <div>
            <span className="text-lg font-extrabold tracking-tight text-white">TuneFlow</span>
            <span className="block text-[10px] font-medium uppercase tracking-widest text-purple-400">
              Free & Legal
            </span>
          </div>
        </Link>
      </div>

      {/* Primary navigation */}
      <nav aria-label="Primary navigation" className="px-3 space-y-1">
        {navItems.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                isActive
                  ? 'bg-gradient-to-r from-purple-600/20 to-green-500/10 text-white border border-purple-500/30'
                  : 'text-zinc-400 hover:text-white hover:bg-white/5 border border-transparent'
              }`
            }
          >
            <Icon className="w-5 h-5 shrink-0" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      {/* Quick playlists drawer inside sidebar */}
      <div className="mt-6 px-3 flex-1 min-h-0 flex flex-col">
        <div className="flex items-center justify-between px-2 mb-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
            Your Playlists
          </span>
          <button
            type="button"
            onClick={() => setIsCreatePlaylistOpen(true)}
            aria-label="Create playlist"
            className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 transition"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto space-y-1 pr-1">
          {playlists.length === 0 ? (
            <button
              type="button"
              onClick={() => setIsCreatePlaylistOpen(true)}
              className="w-full text-left px-3 py-2.5 rounded-xl border border-dashed border-tune-border text-xs text-zinc-400 hover:text-zinc-200 hover:border-purple-500/50 transition"
            >
              + Create your first playlist
            </button>
          ) : (
            playlists.map((pl) => {
              const plId = pl.id || pl._id;
              return (
                <Link
                  key={plId}
                  to={`/playlists/${plId}`}
                  className="block px-3 py-2 rounded-lg text-sm text-zinc-300 hover:text-white hover:bg-white/5 truncate transition"
                >
                  {pl.name}
                </Link>
              );
            })
          )}
        </div>
      </div>
    </aside>
  );
}

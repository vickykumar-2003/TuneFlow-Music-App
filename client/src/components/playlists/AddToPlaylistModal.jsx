import { X, ListMusic, Plus, Check } from 'lucide-react';
import { useUI } from '../../context/UIContext';
import { useLibrary } from '../../context/LibraryContext';

export default function AddToPlaylistModal() {
  const { addToPlaylistTrack, setAddToPlaylistTrack, setIsCreatePlaylistOpen } = useUI();
  const { playlists, addSongToPlaylist } = useLibrary();

  if (!addToPlaylistTrack) return null;

  const trackId = String(
    addToPlaylistTrack.id || addToPlaylistTrack.externalId || addToPlaylistTrack._id || ''
  );

  const handlePick = async (playlistId) => {
    await addSongToPlaylist(playlistId, addToPlaylistTrack);
    setAddToPlaylistTrack(null);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Add to playlist"
      className="fixed inset-0 z-[60] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div className="w-full max-w-md rounded-2xl bg-tune-elevated border border-tune-border p-6 shadow-2xl animate-slideUp space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-white">Add to Playlist</h2>
            <p className="text-xs text-zinc-400 truncate mt-0.5">
              {addToPlaylistTrack.title} — {addToPlaylistTrack.artist}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setAddToPlaylistTrack(null)}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/5 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            setAddToPlaylistTrack(null);
            setIsCreatePlaylistOpen(true);
          }}
          className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl border border-dashed border-purple-500/50 text-sm font-semibold text-purple-300 hover:bg-purple-500/10 transition"
        >
          <Plus className="w-4 h-4" />
          <span>Create New Playlist</span>
        </button>

        {playlists.length === 0 ? (
          <p className="text-sm text-zinc-400 text-center py-4">
            You don&apos;t have any playlists yet. Create one above first!
          </p>
        ) : (
          <ul className="max-h-64 overflow-y-auto space-y-2 pr-1">
            {playlists.map((pl) => {
              const plId = String(pl.id || pl._id);
              const alreadyIn = (pl.songs || []).some(
                (s) => String(s.id || s.externalId || s._id) === trackId
              );
              return (
                <li key={plId}>
                  <button
                    type="button"
                    onClick={() => handlePick(plId)}
                    className="w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-tune-bg border border-tune-border hover:border-purple-500/50 text-left transition"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <ListMusic className="w-4 h-4 text-purple-400 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-white truncate">{pl.name}</p>
                        <p className="text-xs text-zinc-400">
                          {(pl.songs || []).length} tracks
                        </p>
                      </div>
                    </div>
                    {alreadyIn && <Check className="w-4 h-4 text-green-400 shrink-0" />}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}

import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Edit3, Trash2, Play, ListMusic, Check, X } from 'lucide-react';
import { useLibrary } from '../context/LibraryContext';
import { useAudioPlayer } from '../hooks/useAudioPlayer';
import EmptyState from '../components/ui/EmptyState';
import TrackRow from '../components/cards/TrackRow';

export default function PlaylistDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const {
    playlists,
    renamePlaylist,
    deletePlaylist,
    removeSongFromPlaylist,
    isTrackLiked,
    toggleLike,
  } = useLibrary();
  const { currentTrack, isPlaying, playQueue, playTrack, addToQueue } = useAudioPlayer();

  const playlist = playlists.find((pl) => String(pl.id || pl._id) === String(id));

  const [isEditing, setIsEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [editName, setEditName] = useState(playlist?.name || '');
  const [editDesc, setEditDesc] = useState(playlist?.description || '');

  if (!playlist) {
    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={() => navigate('/playlists')}
          className="inline-flex items-center gap-2 text-sm text-zinc-400 hover:text-white transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Playlists</span>
        </button>

        <EmptyState
          icon={ListMusic}
          title="Playlist not found"
          description="This playlist may have been deleted or belongs to another account."
          actionLabel="View All Playlists"
          onAction={() => navigate('/playlists')}
        />
      </div>
    );
  }

  const plId = String(playlist.id || playlist._id);
  const songs = playlist.songs || [];
  const currentId = currentTrack?.id || currentTrack?.externalId || currentTrack?._id;

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editName.trim()) return;
    await renamePlaylist(plId, editName, editDesc);
    setIsEditing(false);
  };

  const handleDelete = async () => {
    const deleted = await deletePlaylist(plId);
    if (deleted) navigate('/playlists');
  };

  return (
    <div className="space-y-6">
      <button
        type="button"
        onClick={() => navigate('/playlists')}
        className="inline-flex items-center gap-2 text-sm text-zinc-400 hover:text-white transition"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>All Playlists</span>
      </button>

      {/* Playlist header */}
      <div className="rounded-3xl bg-gradient-to-br from-purple-900/40 via-tune-surface to-tune-elevated border border-tune-border p-6 flex flex-col sm:flex-row sm:items-end gap-6">
        <div className="w-36 h-36 sm:w-44 sm:h-44 rounded-2xl bg-gradient-to-br from-purple-600/30 to-green-500/20 border border-tune-border flex items-center justify-center shrink-0 overflow-hidden">
          {playlist.coverImage ? (
            <img
              src={playlist.coverImage}
              alt={playlist.name}
              className="w-full h-full object-cover"
            />
          ) : (
            <ListMusic className="w-16 h-16 text-purple-300/80" />
          )}
        </div>

        <div className="flex-1 min-w-0 space-y-3">
          {isEditing ? (
            <form onSubmit={handleSaveEdit} className="space-y-3 max-w-md">
              <input
                type="text"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                aria-label="Playlist name"
                className="w-full h-10 px-3 rounded-xl bg-tune-bg border border-tune-border text-white font-bold focus:outline-none focus:border-purple-500"
              />
              <input
                type="text"
                value={editDesc}
                onChange={(e) => setEditDesc(e.target.value)}
                placeholder="Add a description..."
                aria-label="Playlist description"
                className="w-full h-9 px-3 rounded-xl bg-tune-bg border border-tune-border text-sm text-zinc-300 focus:outline-none focus:border-purple-500"
              />
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-semibold bg-green-500 text-black"
                >
                  <Check className="w-3.5 h-3.5" />
                  Save
                </button>
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-semibold bg-white/10 text-zinc-200"
                >
                  <X className="w-3.5 h-3.5" />
                  Cancel
                </button>
              </div>
            </form>
          ) : (
            <>
              <span className="text-xs font-semibold uppercase tracking-widest text-purple-300">
                Playlist
              </span>
              <h1 className="text-2xl sm:text-4xl font-extrabold text-white break-words">
                {playlist.name}
              </h1>
              {playlist.description && (
                <p className="text-sm text-zinc-300">{playlist.description}</p>
              )}
              <p className="text-xs text-zinc-400">{songs.length} songs</p>
            </>
          )}

          {!isEditing && (
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => playQueue(songs, 0)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-semibold bg-green-500 text-black hover:opacity-95 transition"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Play</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setEditName(playlist.name);
                  setEditDesc(playlist.description || '');
                  setIsEditing(true);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-sm font-medium bg-tune-elevated border border-tune-border text-zinc-200 hover:border-purple-500/50 transition"
              >
                <Edit3 className="w-4 h-4" />
                <span>Rename</span>
              </button>

              {confirmDelete ? (
                <div className="inline-flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleDelete}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-sm font-semibold bg-rose-600 text-white hover:bg-rose-500 transition"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>Confirm Delete</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="px-4 py-2.5 rounded-full text-sm font-medium bg-tune-elevated border border-tune-border text-zinc-300 hover:text-white transition"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-sm font-medium bg-tune-elevated border border-tune-border text-rose-400 hover:border-rose-500/50 transition"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Delete</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Tracks list */}
      {songs.length > 0 ? (
        <div className="space-y-1 rounded-2xl bg-tune-surface/60 border border-tune-border p-2">
          {songs.map((track, idx) => {
            const trackId = track.id || track.externalId || track._id;
            return (
              <TrackRow
                key={trackId || idx}
                track={track}
                index={idx}
                isActive={Boolean(currentId && currentId === trackId)}
                isPlaying={isPlaying}
                isLiked={isTrackLiked(track)}
                onPlay={(t) => playTrack(t, songs)}
                onAddToQueue={addToQueue}
                onToggleLike={toggleLike}
                onRemoveFromPlaylist={(t) =>
                  removeSongFromPlaylist(plId, t._id || t.id || t.externalId)
                }
              />
            );
          })}
        </div>
      ) : (
        <EmptyState
          icon={ListMusic}
          title="No songs in this playlist yet"
          description="Use the Add to Playlist button on any song in Home, Search, or the full-screen player."
          actionLabel="Discover Music"
          onAction={() => navigate('/search')}
        />
      )}
    </div>
  );
}

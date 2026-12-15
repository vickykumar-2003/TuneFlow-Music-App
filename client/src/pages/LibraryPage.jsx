import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Heart,
  Clock,
  ListMusic,
  Users,
  Plus,
  Play,
  UserMinus,
  Upload,
} from 'lucide-react';
import { useUI } from '../context/UIContext';
import { useAuth } from '../context/AuthContext';
import { useLibrary } from '../context/LibraryContext';
import { useAudioPlayer } from '../hooks/useAudioPlayer';
import {
  deleteCustomSong,
  fetchMyUploadedSongs,
} from '../services/musicService';
import { getApiErrorMessage } from '../services/api';
import EmptyState from '../components/ui/EmptyState';
import MediaCard from '../components/cards/MediaCard';
import TrackRow from '../components/cards/TrackRow';
import { SkeletonRow } from '../components/ui/SkeletonCard';
import AddFullSongModal from '../components/songs/AddFullSongModal';

const LIBRARY_TABS = [
  { id: 'liked', label: 'Liked Songs', icon: Heart },
  { id: 'recent', label: 'Recently Played', icon: Clock },
  { id: 'playlists', label: 'Playlists', icon: ListMusic },
  { id: 'uploads', label: 'My Full Songs', icon: Upload },
  { id: 'artists', label: 'Followed Artists', icon: Users },
];

export default function LibraryPage() {
  const navigate = useNavigate();
  const { setIsCreatePlaylistOpen, showToast } = useUI();
  const { isAuthenticated } = useAuth();
  const {
    playlists,
    likedSongs,
    followedArtists,
    recentlyPlayed,
    isLibraryLoading,
    isTrackLiked,
    toggleLike,
    toggleFollowArtist,
    openAddToPlaylist,
  } = useLibrary();
  const { currentTrack, isPlaying, playTrack, playQueue, addToQueue } = useAudioPlayer();

  const [activeTab, setActiveTab] = useState('liked');
  const [uploadedSongs, setUploadedSongs] = useState([]);
  const [loadingUploads, setLoadingUploads] = useState(false);
  const [isAddSongOpen, setIsAddSongOpen] = useState(false);

  const loadUploads = useCallback(async () => {
    if (!isAuthenticated) {
      setUploadedSongs([]);
      return;
    }
    setLoadingUploads(true);
    try {
      const songs = await fetchMyUploadedSongs();
      setUploadedSongs(songs);
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not load your uploaded songs.'), 'info');
    } finally {
      setLoadingUploads(false);
    }
  }, [isAuthenticated, showToast]);

  useEffect(() => {
    loadUploads();
  }, [loadUploads]);

  const handleDeleteUpload = async (track) => {
    try {
      await deleteCustomSong(track._id || track.id);
      setUploadedSongs((prev) =>
        prev.filter((s) => (s.id || s._id) !== (track.id || track._id))
      );
      showToast(`Removed "${track.title}"`, 'info');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not delete song.'), 'info');
    }
  };

  const currentId = currentTrack?.id || currentTrack?.externalId || currentTrack?._id;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
            Your Library
          </h1>
          <p className="text-sm text-zinc-400 mt-1">
            Liked tracks, listening history, playlists, and full uploaded songs.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isAuthenticated && (
            <button
              type="button"
              onClick={() => setIsAddSongOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-sm font-semibold bg-tune-surface border border-purple-500/40 text-purple-200 hover:bg-purple-600/20 transition"
            >
              <Upload className="w-4 h-4" />
              <span>Add Full Song</span>
            </button>
          )}

          <button
            type="button"
            onClick={() =>
              isAuthenticated ? setIsCreatePlaylistOpen(true) : navigate('/auth')
            }
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-sm font-semibold bg-gradient-to-r from-purple-600 to-green-500 text-white hover:opacity-95 transition"
          >
            <Plus className="w-4 h-4" />
            <span>{isAuthenticated ? 'New Playlist' : 'Sign In to Sync'}</span>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {LIBRARY_TABS.map(({ id, label, icon: Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`shrink-0 inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition ${
                active
                  ? 'bg-purple-600 text-white'
                  : 'bg-tune-surface border border-tune-border text-zinc-300 hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      {!isAuthenticated ? (
        <EmptyState
          icon={Heart}
          title="Sign in to access your synced library"
          description="Your liked songs, playlists, uploaded full MP3s, and listening history are saved securely in your TuneFlow account."
          actionLabel="Sign In / Register"
          onAction={() => navigate('/auth')}
        />
      ) : isLibraryLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <SkeletonRow key={i} />
          ))}
        </div>
      ) : (
        <>
          {/* Liked Songs */}
          {activeTab === 'liked' &&
            (likedSongs.length > 0 ? (
              <div className="space-y-3">
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => playQueue(likedSongs, 0)}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs sm:text-sm font-semibold bg-green-500 text-black hover:opacity-95 transition"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>Play All ({likedSongs.length})</span>
                  </button>
                </div>
                <div className="space-y-1 rounded-2xl bg-tune-surface/60 border border-tune-border p-2">
                  {likedSongs.map((track, idx) => {
                    const trackId = track.id || track._id;
                    return (
                      <TrackRow
                        key={trackId || idx}
                        track={track}
                        index={idx}
                        isActive={Boolean(currentId && currentId === trackId)}
                        isPlaying={isPlaying}
                        isLiked={isTrackLiked(track)}
                        onPlay={(t) => playTrack(t, likedSongs)}
                        onAddToQueue={addToQueue}
                        onAddToPlaylist={openAddToPlaylist}
                        onToggleLike={toggleLike}
                      />
                    );
                  })}
                </div>
              </div>
            ) : (
              <EmptyState
                icon={Heart}
                title="No liked songs yet"
                description="Tap the heart icon on any track or inside the player to save it to your Liked Songs."
                actionLabel="Discover Music"
                onAction={() => navigate('/search')}
              />
            ))}

          {/* Recently Played */}
          {activeTab === 'recent' &&
            (recentlyPlayed.length > 0 ? (
              <div className="space-y-1 rounded-2xl bg-tune-surface/60 border border-tune-border p-2">
                {recentlyPlayed.map((track, idx) => {
                  const trackId = track.id || track._id;
                  return (
                    <TrackRow
                      key={`${trackId}-${idx}`}
                      track={track}
                      index={idx}
                      isActive={Boolean(currentId && currentId === trackId)}
                      isPlaying={isPlaying}
                      isLiked={isTrackLiked(track)}
                      onPlay={(t) => playTrack(t, recentlyPlayed)}
                      onAddToQueue={addToQueue}
                      onAddToPlaylist={openAddToPlaylist}
                      onToggleLike={toggleLike}
                    />
                  );
                })}
              </div>
            ) : (
              <EmptyState
                icon={Clock}
                title="No recently played tracks"
                description="Your recent listening history syncs here automatically when you stream music."
                actionLabel="Go to Home"
                onAction={() => navigate('/')}
              />
            ))}

          {/* Playlists */}
          {activeTab === 'playlists' &&
            (playlists.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                {playlists.map((pl) => {
                  const plId = pl.id || pl._id;
                  return (
                    <MediaCard
                      key={plId}
                      title={pl.name}
                      subtitle={`${(pl.songs || []).length} tracks`}
                      image={pl.coverImage}
                      badge="Playlist"
                      onClick={() => navigate(`/playlists/${plId}`)}
                    />
                  );
                })}
              </div>
            ) : (
              <EmptyState
                icon={ListMusic}
                title="No personal playlists yet"
                description="Create a playlist to group your favourite tracks together."
                actionLabel="Create Playlist"
                onAction={() => setIsCreatePlaylistOpen(true)}
              />
            ))}

          {/* My Full Songs / Personal Uploads */}
          {activeTab === 'uploads' &&
            (loadingUploads ? (
              <div className="space-y-2">
                {Array.from({ length: 3 }).map((_, i) => (
                  <SkeletonRow key={i} />
                ))}
              </div>
            ) : uploadedSongs.length > 0 ? (
              <div className="space-y-3">
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => playQueue(uploadedSongs, 0)}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs sm:text-sm font-semibold bg-green-500 text-black hover:opacity-95 transition"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>Play All ({uploadedSongs.length})</span>
                  </button>
                </div>
                <div className="space-y-1 rounded-2xl bg-tune-surface/60 border border-tune-border p-2">
                  {uploadedSongs.map((track, idx) => {
                    const trackId = track.id || track._id;
                    return (
                      <TrackRow
                        key={trackId || idx}
                        track={track}
                        index={idx}
                        isActive={Boolean(currentId && currentId === trackId)}
                        isPlaying={isPlaying}
                        isLiked={isTrackLiked(track)}
                        onPlay={(t) => playTrack(t, uploadedSongs)}
                        onAddToQueue={addToQueue}
                        onAddToPlaylist={openAddToPlaylist}
                        onToggleLike={toggleLike}
                        onRemoveFromPlaylist={handleDeleteUpload}
                      />
                    );
                  })}
                </div>
              </div>
            ) : (
              <EmptyState
                icon={Upload}
                title="No personal full-length songs added yet"
                description="Add your own authorized full MP3 URLs or Cloudinary audio uploads to stream complete 3–5 minute songs."
                actionLabel="Add Full Song"
                onAction={() => setIsAddSongOpen(true)}
              />
            ))}

          {/* Followed Artists */}
          {activeTab === 'artists' &&
            (followedArtists.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {followedArtists.map((artistName) => (
                  <div
                    key={artistName}
                    className="flex items-center justify-between gap-3 p-4 rounded-2xl bg-tune-surface border border-tune-border"
                  >
                    <button
                      type="button"
                      onClick={() => navigate(`/search?q=${encodeURIComponent(artistName)}`)}
                      className="flex items-center gap-3 min-w-0 text-left"
                    >
                      <div className="w-11 h-11 rounded-full bg-gradient-to-br from-purple-600/40 to-green-500/30 flex items-center justify-center text-white font-bold shrink-0">
                        {artistName[0]?.toUpperCase() || 'A'}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-white truncate">{artistName}</p>
                        <p className="text-xs text-zinc-400">Tap to search tracks</p>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => toggleFollowArtist(artistName)}
                      aria-label={`Unfollow ${artistName}`}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium bg-white/5 text-zinc-300 hover:text-rose-400 transition shrink-0"
                    >
                      <UserMinus className="w-3.5 h-3.5" />
                      <span>Unfollow</span>
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState
                icon={Users}
                title="No followed artists yet"
                description="Tap Follow inside the expanded player while listening to any artist."
                actionLabel="Explore Artists"
                onAction={() => navigate('/search?tab=artists')}
              />
            ))}
        </>
      )}

      <AddFullSongModal
        isOpen={isAddSongOpen}
        onClose={() => setIsAddSongOpen(false)}
        onCreated={(song) => {
          setUploadedSongs((prev) => [song, ...prev]);
          setActiveTab('uploads');
        }}
      />
    </div>
  );
}

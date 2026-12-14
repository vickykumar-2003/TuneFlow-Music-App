import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { useAuth } from './AuthContext';
import { useUI } from './UIContext';
import { getApiErrorMessage } from '../services/api';
import {
  addSongToPlaylistRequest,
  createPlaylistRequest,
  deletePlaylistRequest,
  fetchFavourites,
  fetchHistory,
  fetchPlaylists,
  recordHistoryRequest,
  removeSongFromPlaylistRequest,
  toggleFavouriteRequest,
  toggleFollowArtistRequest,
  updatePlaylistRequest,
} from '../services/libraryService';

const LibraryContext = createContext(null);

export function LibraryProvider({ children }) {
  const { isAuthenticated, refreshProfile } = useAuth();
  const { showToast, setAddToPlaylistTrack } = useUI();

  const [playlists, setPlaylists] = useState([]);
  const [likedSongs, setLikedSongs] = useState([]);
  const [followedArtists, setFollowedArtists] = useState([]);
  const [recentlyPlayed, setRecentlyPlayed] = useState([]);
  const [isLibraryLoading, setIsLibraryLoading] = useState(false);

  const loadLibrary = useCallback(async () => {
    if (!isAuthenticated) {
      setPlaylists([]);
      setLikedSongs([]);
      setFollowedArtists([]);
      setRecentlyPlayed([]);
      setIsLibraryLoading(false);
      return;
    }

    setIsLibraryLoading(true);
    try {
      const [pls, favs, hist] = await Promise.all([
        fetchPlaylists(),
        fetchFavourites(),
        fetchHistory(),
      ]);
      setPlaylists(pls);
      setLikedSongs(favs.likedSongs);
      setFollowedArtists(favs.followedArtists);
      setRecentlyPlayed(hist);
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to sync your library.'), 'info');
    } finally {
      setIsLibraryLoading(false);
    }
  }, [isAuthenticated, showToast]);

  useEffect(() => {
    loadLibrary();
  }, [loadLibrary]);

  const likedIds = useMemo(
    () =>
      likedSongs
        .map((song) => song.id || song.externalId || song._id)
        .filter(Boolean)
        .map(String),
    [likedSongs]
  );

  const isTrackLiked = useCallback(
    (trackOrId) => {
      if (!trackOrId) return false;
      const candidateIds =
        typeof trackOrId === 'string'
          ? [trackOrId]
          : [trackOrId.id, trackOrId.externalId, trackOrId._id].filter(Boolean).map(String);
      return candidateIds.some((id) => likedIds.includes(id));
    },
    [likedIds]
  );

  const createPlaylist = useCallback(
    async ({ name, description }) => {
      if (!isAuthenticated) {
        showToast('Sign in to create and save playlists.', 'info');
        return null;
      }
      try {
        const created = await createPlaylistRequest({ name, description });
        setPlaylists((prev) => [created, ...prev]);
        showToast(`Created playlist "${created.name}"`, 'success');
        refreshProfile();
        return created;
      } catch (err) {
        showToast(getApiErrorMessage(err, 'Could not create playlist.'), 'info');
        return null;
      }
    },
    [isAuthenticated, showToast, refreshProfile]
  );

  const renamePlaylist = useCallback(
    async (playlistId, name, description) => {
      if (!isAuthenticated) return null;
      try {
        const updated = await updatePlaylistRequest(playlistId, { name, description });
        setPlaylists((prev) =>
          prev.map((pl) => (String(pl.id || pl._id) === String(playlistId) ? updated : pl))
        );
        showToast(`Updated playlist "${updated.name}"`, 'success');
        return updated;
      } catch (err) {
        showToast(getApiErrorMessage(err, 'Could not update playlist.'), 'info');
        return null;
      }
    },
    [isAuthenticated, showToast]
  );

  const deletePlaylist = useCallback(
    async (playlistId) => {
      if (!isAuthenticated) return false;
      try {
        await deletePlaylistRequest(playlistId);
        setPlaylists((prev) =>
          prev.filter((pl) => String(pl.id || pl._id) !== String(playlistId))
        );
        showToast('Playlist deleted.', 'info');
        refreshProfile();
        return true;
      } catch (err) {
        showToast(getApiErrorMessage(err, 'Could not delete playlist.'), 'info');
        return false;
      }
    },
    [isAuthenticated, showToast, refreshProfile]
  );

  const addSongToPlaylist = useCallback(
    async (playlistId, track) => {
      if (!isAuthenticated) {
        showToast('Sign in to add songs to playlists.', 'info');
        return null;
      }
      if (!track?.audioUrl) {
        showToast('Only streamable catalog tracks can be saved to cloud playlists.', 'info');
        return null;
      }
      try {
        const res = await addSongToPlaylistRequest(playlistId, track);
        setPlaylists((prev) =>
          prev.map((pl) =>
            String(pl.id || pl._id) === String(playlistId) ? res.playlist : pl
          )
        );
        showToast(
          res.added
            ? `Added "${track.title}" to "${res.playlist.name}"`
            : `"${track.title}" is already in "${res.playlist.name}"`,
          res.added ? 'success' : 'info'
        );
        return res.playlist;
      } catch (err) {
        showToast(getApiErrorMessage(err, 'Could not add song to playlist.'), 'info');
        return null;
      }
    },
    [isAuthenticated, showToast]
  );

  const removeSongFromPlaylist = useCallback(
    async (playlistId, songId) => {
      if (!isAuthenticated) return null;
      try {
        const updated = await removeSongFromPlaylistRequest(playlistId, songId);
        setPlaylists((prev) =>
          prev.map((pl) =>
            String(pl.id || pl._id) === String(playlistId) ? updated : pl
          )
        );
        showToast('Removed song from playlist.', 'info');
        return updated;
      } catch (err) {
        showToast(getApiErrorMessage(err, 'Could not remove song.'), 'info');
        return null;
      }
    },
    [isAuthenticated, showToast]
  );

  const toggleLike = useCallback(
    async (trackOrId) => {
      if (!trackOrId) {
        showToast('Select a track first to favourite it.', 'info');
        return;
      }
      if (!isAuthenticated) {
        showToast('Sign in to save Liked Songs to your account.', 'info');
        return;
      }

      const songObj = typeof trackOrId === 'object' ? trackOrId : null;
      const songId =
        typeof trackOrId === 'string'
          ? trackOrId
          : trackOrId.id || trackOrId.externalId || trackOrId._id;

      if (songObj?.source === 'Local File') {
        showToast('Local device files cannot be synced to cloud favourites.', 'info');
        return;
      }

      try {
        const res = await toggleFavouriteRequest(songId, songObj);
        setLikedSongs(res.likedSongs);
        showToast(
          res.liked ? 'Added to Liked Songs' : 'Removed from Liked Songs',
          res.liked ? 'success' : 'info'
        );
        refreshProfile();
      } catch (err) {
        showToast(getApiErrorMessage(err, 'Could not update Liked Songs.'), 'info');
      }
    },
    [isAuthenticated, showToast, refreshProfile]
  );

  const toggleFollowArtist = useCallback(
    async (artistName) => {
      if (!artistName) return;
      if (!isAuthenticated) {
        showToast('Sign in to follow artists.', 'info');
        return;
      }
      try {
        const res = await toggleFollowArtistRequest(artistName);
        setFollowedArtists(res.followedArtists);
        showToast(
          res.following ? `Following ${artistName}` : `Unfollowed ${artistName}`,
          res.following ? 'success' : 'info'
        );
        refreshProfile();
      } catch (err) {
        showToast(getApiErrorMessage(err, 'Could not update followed artists.'), 'info');
      }
    },
    [isAuthenticated, showToast, refreshProfile]
  );

  const isArtistFollowed = useCallback(
    (artistName) =>
      Boolean(
        artistName &&
          followedArtists.some((a) => a.toLowerCase() === artistName.toLowerCase())
      ),
    [followedArtists]
  );

  const recordPlay = useCallback(
    async (track) => {
      if (!isAuthenticated || !track?.audioUrl || track.source === 'Local File') return;
      try {
        const history = await recordHistoryRequest(track);
        setRecentlyPlayed(history);
      } catch {
        // Non-critical background sync; avoid interrupting playback
      }
    },
    [isAuthenticated]
  );

  const openAddToPlaylist = useCallback(
    (track) => {
      if (!isAuthenticated) {
        showToast('Sign in to save tracks into playlists.', 'info');
        return;
      }
      if (!track || track.source === 'Local File') {
        showToast('Only online catalog tracks can be saved to playlists.', 'info');
        return;
      }
      setAddToPlaylistTrack(track);
    },
    [isAuthenticated, showToast, setAddToPlaylistTrack]
  );

  const value = useMemo(
    () => ({
      playlists,
      likedSongs,
      likedIds,
      followedArtists,
      recentlyPlayed,
      isLibraryLoading,
      loadLibrary,
      isTrackLiked,
      createPlaylist,
      renamePlaylist,
      deletePlaylist,
      addSongToPlaylist,
      removeSongFromPlaylist,
      toggleLike,
      toggleFollowArtist,
      isArtistFollowed,
      recordPlay,
      openAddToPlaylist,
    }),
    [
      playlists,
      likedSongs,
      likedIds,
      followedArtists,
      recentlyPlayed,
      isLibraryLoading,
      loadLibrary,
      isTrackLiked,
      createPlaylist,
      renamePlaylist,
      deletePlaylist,
      addSongToPlaylist,
      removeSongFromPlaylist,
      toggleLike,
      toggleFollowArtist,
      isArtistFollowed,
      recordPlay,
      openAddToPlaylist,
    ]
  );

  return <LibraryContext.Provider value={value}>{children}</LibraryContext.Provider>;
}

export function useLibrary() {
  const ctx = useContext(LibraryContext);
  if (!ctx) throw new Error('useLibrary must be used inside LibraryProvider');
  return ctx;
}

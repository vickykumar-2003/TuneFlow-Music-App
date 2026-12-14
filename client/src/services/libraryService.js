import api from './api';

export async function fetchPlaylists() {
  const { data } = await api.get('/playlists');
  return data.playlists || [];
}

export async function createPlaylistRequest({ name, description }) {
  const { data } = await api.post('/playlists', { name, description });
  return data.playlist;
}

export async function updatePlaylistRequest(playlistId, { name, description }) {
  const { data } = await api.put(`/playlists/${encodeURIComponent(playlistId)}`, {
    name,
    description,
  });
  return data.playlist;
}

export async function deletePlaylistRequest(playlistId) {
  await api.delete(`/playlists/${encodeURIComponent(playlistId)}`);
}

export async function addSongToPlaylistRequest(playlistId, track) {
  const { data } = await api.post(
    `/playlists/${encodeURIComponent(playlistId)}/songs`,
    { track }
  );
  return data;
}

export async function removeSongFromPlaylistRequest(playlistId, songId) {
  const { data } = await api.delete(
    `/playlists/${encodeURIComponent(playlistId)}/songs/${encodeURIComponent(songId)}`
  );
  return data.playlist;
}

export async function fetchFavourites() {
  const { data } = await api.get('/favourites');
  return {
    likedSongs: data.likedSongs || [],
    followedArtists: data.followedArtists || [],
  };
}

export async function toggleFavouriteRequest(songId, track = null) {
  const { data } = await api.post(
    `/favourites/${encodeURIComponent(songId)}`,
    track ? { track } : {}
  );
  return data;
}

export async function toggleFollowArtistRequest(artistName) {
  const { data } = await api.post('/favourites/artists', { artistName });
  return data;
}

export async function fetchHistory() {
  const { data } = await api.get('/history');
  return data.history || [];
}

export async function recordHistoryRequest(track) {
  const { data } = await api.post('/history', { track });
  return data.history || [];
}

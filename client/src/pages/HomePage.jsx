import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Sparkles,
  TrendingUp,
  Clock,
  Disc3,
  Users,
  ListMusic,
  Compass,
  Flame,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { getTimeGreeting } from '../utils/formatTime';
import { GENRES } from '../utils/genres';
import SectionHeader from '../components/ui/SectionHeader';
import EmptyState from '../components/ui/EmptyState';
import MediaCard from '../components/cards/MediaCard';
import TrackRow from '../components/cards/TrackRow';
import { SkeletonCard, SkeletonRow } from '../components/ui/SkeletonCard';
import { useUI } from '../context/UIContext';
import { useLibrary } from '../context/LibraryContext';
import { useAudioPlayer } from '../hooks/useAudioPlayer';
import { fetchDiscoverySection } from '../services/musicService';

export default function HomePage() {
  const navigate = useNavigate();
  const { setIsCreatePlaylistOpen } = useUI();
  const {
    playlists,
    recentlyPlayed,
    isTrackLiked,
    toggleLike,
    openAddToPlaylist,
  } = useLibrary();
  const { currentTrack, isPlaying, playTrack, addToQueue } = useAudioPlayer();
  const greeting = getTimeGreeting();

  const [trending, setTrending] = useState([]);
  const [newReleases, setNewReleases] = useState([]);
  const [recommended, setRecommended] = useState([]);
  const [providers, setProviders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [catalogError, setCatalogError] = useState(null);

  const loadCatalog = useCallback(async () => {
    setLoading(true);
    setCatalogError(null);

    const [trendRes, newRes, recRes] = await Promise.all([
      fetchDiscoverySection({ section: 'trending', limit: 8 }),
      fetchDiscoverySection({ section: 'new', limit: 6 }),
      fetchDiscoverySection({ section: 'recommended', limit: 6 }),
    ]);

    setTrending(trendRes.tracks);
    setNewReleases(newRes.tracks);
    setRecommended(recRes.tracks);
    setProviders(trendRes.providers.length ? trendRes.providers : newRes.providers);
    setCatalogError(trendRes.error || newRes.error || recRes.error || null);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadCatalog();
  }, [loadCatalog]);

  const allLoadedTracks = useMemo(
    () => [...trending, ...newReleases, ...recommended],
    [trending, newReleases, recommended]
  );

  // Derive unique popular artists and featured albums from verified catalog responses
  const popularArtists = useMemo(() => {
    const map = new Map();
    for (const track of allLoadedTracks) {
      if (!track.artist || map.has(track.artist)) continue;
      map.set(track.artist, {
        name: track.artist,
        source: track.source,
        coverImage: track.coverImage,
        sampleTrack: track,
      });
      if (map.size >= 5) break;
    }
    return Array.from(map.values());
  }, [allLoadedTracks]);

  const featuredAlbums = useMemo(() => {
    const map = new Map();
    for (const track of allLoadedTracks) {
      const key = `${track.album}-${track.artist}`;
      if (!track.album || map.has(key)) continue;
      map.set(key, {
        album: track.album,
        artist: track.artist,
        license: track.license,
        coverImage: track.coverImage,
        sampleTrack: track,
      });
      if (map.size >= 5) break;
    }
    return Array.from(map.values());
  }, [allLoadedTracks]);

  const currentId = currentTrack?.id || currentTrack?._id;

  return (
    <div className="space-y-9">
      {/* Hero / Welcome greeting */}
      <section className="rounded-3xl bg-gradient-to-br from-purple-900/45 via-tune-surface to-green-900/30 border border-tune-border p-5 sm:p-7 relative overflow-hidden">
        <div className="max-w-2xl space-y-3 relative z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-xs font-medium text-purple-300">
            <Sparkles className="w-3.5 h-3.5 text-green-400" />
            <span>100% Free &amp; Legal Music Discovery</span>
          </div>

          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-white">
            {greeting}, welcome to TuneFlow
          </h1>

          <p className="text-sm sm:text-base text-zinc-300 leading-relaxed">
            Stream Creative Commons, public domain, and independent artist releases across your
            phone, tablet, and desktop.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              to="/search"
              className="inline-flex items-center justify-center px-5 py-2.5 rounded-full text-sm font-semibold bg-gradient-to-r from-purple-600 to-green-500 text-white hover:opacity-95 active:scale-[0.98] transition"
            >
              Explore Catalog
            </Link>
            <button
              type="button"
              onClick={() => setIsCreatePlaylistOpen(true)}
              className="inline-flex items-center justify-center px-5 py-2.5 rounded-full text-sm font-semibold bg-tune-elevated border border-tune-border text-zinc-100 hover:border-purple-500/60 transition"
            >
              Create Playlist
            </button>
          </div>

          {providers.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 pt-2">
              {providers.map((p) => (
                <span
                  key={p.id}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium border ${
                    p.configured
                      ? 'bg-green-500/10 border-green-500/30 text-green-300'
                      : 'bg-zinc-800/70 border-zinc-700 text-zinc-400'
                  }`}
                >
                  <ShieldCheck className="w-3 h-3" />
                  <span>
                    {p.name}: {p.configured ? 'Connected' : 'Add API Key in server .env'}
                  </span>
                </span>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Catalog connection alert if backend isn't running yet */}
      {catalogError && !loading && (
        <div className="rounded-2xl bg-tune-surface border border-amber-500/30 px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs sm:text-sm text-amber-200">{catalogError}</p>
          <button
            type="button"
            onClick={loadCatalog}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-amber-500/20 text-amber-200 hover:bg-amber-500/30 transition"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Retry</span>
          </button>
        </div>
      )}

      {/* Browse by Genres */}
      <section>
        <SectionHeader
          title="Browse by Genres"
          subtitle="Pick a vibe to filter discovery"
          actionTo="/search"
          actionLabel="Open Search"
        />
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
          {GENRES.map((genre) => (
            <button
              key={genre.id}
              type="button"
              onClick={() => navigate(`/search?genre=${encodeURIComponent(genre.id)}`)}
              className={`group relative rounded-2xl p-4 text-left overflow-hidden bg-gradient-to-br ${genre.gradient} min-h-[104px] flex flex-col justify-between shadow-lg hover:scale-[1.02] active:scale-[0.99] transition`}
            >
              <span className="text-base sm:text-lg font-bold text-white tracking-tight">
                {genre.name}
              </span>
              <span className="text-xs text-white/80 line-clamp-2">{genre.description}</span>
            </button>
          ))}
        </div>
      </section>

      {/* Trending Songs */}
      <section>
        <SectionHeader
          title="Trending Songs"
          subtitle="Popular Creative Commons & open-archive tracks"
          actionTo="/search?tab=songs"
        />
        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        ) : trending.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
            {trending.map((track) => (
              <MediaCard
                key={track.id}
                title={track.title}
                subtitle={`${track.artist} · ${track.license}`}
                image={track.coverImage}
                badge={track.source}
                onClick={() => playTrack(track, trending)}
                onPlay={() => playTrack(track, trending)}
              />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={TrendingUp}
            title="No trending tracks loaded"
            description="Start the TuneFlow Express server to fetch live legal streams from Internet Archive and Jamendo."
            actionLabel="Retry Connection"
            onAction={loadCatalog}
          />
        )}
      </section>

      {/* New Releases & Recommended Music */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section>
          <SectionHeader title="New Releases" subtitle="Fresh additions to the open catalog" />
          {loading ? (
            <div className="space-y-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <SkeletonRow key={i} />
              ))}
            </div>
          ) : newReleases.length > 0 ? (
            <div className="space-y-1 rounded-2xl bg-tune-surface/60 border border-tune-border p-2">
              {newReleases.map((track, idx) => (
                <TrackRow
                  key={track.id}
                  track={track}
                  index={idx}
                  isActive={currentId === track.id}
                  isPlaying={isPlaying}
                  isLiked={isTrackLiked(track)}
                  onPlay={(t) => playTrack(t, newReleases)}
                  onAddToQueue={addToQueue}
                  onAddToPlaylist={openAddToPlaylist}
                  onToggleLike={toggleLike}
                />
              ))}
            </div>
          ) : (
            <EmptyState
              icon={Flame}
              title="New releases unavailable"
              description="Latest licensed tracks appear here once the API server is reachable."
            />
          )}
        </section>

        <section>
          <SectionHeader
            title="Recommended Music"
            subtitle="Curated picks with verified open licenses"
          />
          {loading ? (
            <div className="space-y-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <SkeletonRow key={i} />
              ))}
            </div>
          ) : recommended.length > 0 ? (
            <div className="space-y-1 rounded-2xl bg-tune-surface/60 border border-tune-border p-2">
              {recommended.map((track, idx) => (
                <TrackRow
                  key={track.id}
                  track={track}
                  index={idx}
                  isActive={currentId === track.id}
                  isPlaying={isPlaying}
                  isLiked={isTrackLiked(track)}
                  onPlay={(t) => playTrack(t, recommended)}
                  onAddToQueue={addToQueue}
                  onAddToPlaylist={openAddToPlaylist}
                  onToggleLike={toggleLike}
                />
              ))}
            </div>
          ) : (
            <EmptyState
              icon={Compass}
              title="Recommendations unavailable"
              description="Open-licensed highlights will load when the backend music service is running."
            />
          )}
        </section>
      </div>

      {/* Popular Artists */}
      <section>
        <SectionHeader
          title="Popular Artists"
          subtitle="Independent creators sharing open music"
          actionTo="/search?tab=artists"
        />
        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <SkeletonCard key={i} round />
            ))}
          </div>
        ) : popularArtists.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
            {popularArtists.map((artist) => (
              <MediaCard
                key={artist.name}
                title={artist.name}
                subtitle={artist.source}
                image={artist.coverImage}
                round
                onClick={() => navigate(`/search?q=${encodeURIComponent(artist.name)}`)}
                onPlay={() => playTrack(artist.sampleTrack, allLoadedTracks)}
              />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={Users}
            title="No artists loaded yet"
            description="Artist cards populate automatically from the legal catalog feed."
          />
        )}
      </section>

      {/* Recently Played */}
      <section>
        <SectionHeader
          title="Recently Played"
          subtitle="Jump back into your latest listens"
          actionTo="/library"
          actionLabel="View Library"
        />
        {recentlyPlayed.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {recentlyPlayed.slice(0, 5).map((track) => (
              <MediaCard
                key={track.id || track._id}
                title={track.title}
                subtitle={track.artist}
                image={track.coverImage}
                badge={track.source}
                onClick={() => playTrack(track, recentlyPlayed)}
                onPlay={() => playTrack(track, recentlyPlayed)}
              />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={Clock}
            title="No recently played tracks yet"
            description="Sign in and play tracks from Discovery or Search to build your cross-device listening history."
            actionLabel="Browse Genres"
            onAction={() => navigate('/search')}
          />
        )}
      </section>

      {/* Popular / Personal Playlists */}
      <section>
        <SectionHeader
          title="Popular Playlists"
          subtitle="Your custom mixes and collections"
          actionTo="/playlists"
          actionLabel="Manage Playlists"
        />
        {playlists.length > 0 ? (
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
            title="Start your first playlist"
            description="Organize your favourite free music into custom playlists for workouts, focus, or chill evenings."
            actionLabel="Create Playlist"
            onAction={() => setIsCreatePlaylistOpen(true)}
          />
        )}
      </section>

      {/* Featured Albums */}
      <section>
        <SectionHeader
          title="Featured Albums"
          subtitle="Releases with verified licensing & attribution"
          actionTo="/search?tab=albums"
        />
        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        ) : featuredAlbums.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
            {featuredAlbums.map((item) => (
              <MediaCard
                key={`${item.album}-${item.artist}`}
                title={item.album}
                subtitle={`${item.artist} · ${item.license}`}
                image={item.coverImage}
                onClick={() => playTrack(item.sampleTrack, allLoadedTracks)}
                onPlay={() => playTrack(item.sampleTrack, allLoadedTracks)}
              />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={Disc3}
            title="Featured albums unavailable"
            description="Album cards populate automatically from the connected legal music providers."
          />
        )}
      </section>
    </div>
  );
}

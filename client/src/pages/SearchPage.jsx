import { useEffect, useMemo, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Search as SearchIcon, X, Sparkles, RefreshCw } from 'lucide-react';
import { GENRES } from '../utils/genres';
import EmptyState from '../components/ui/EmptyState';
import { SkeletonCard, SkeletonRow } from '../components/ui/SkeletonCard';
import TrackRow from '../components/cards/TrackRow';
import MediaCard from '../components/cards/MediaCard';
import { useLibrary } from '../context/LibraryContext';
import { useAudioPlayer } from '../hooks/useAudioPlayer';
import { searchCatalog } from '../services/musicService';

const TABS = [
  { id: 'all', label: 'All' },
  { id: 'songs', label: 'Songs' },
  { id: 'artists', label: 'Artists' },
  { id: 'albums', label: 'Albums' },
  { id: 'genres', label: 'Genres' },
  { id: 'playlists', label: 'Playlists' },
];

const SUGGESTIONS = ['Ambient', 'Lo-Fi', 'Classical', 'Electronic', 'Jazz', 'Acoustic'];

export default function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { playlists, isTrackLiked, toggleLike, openAddToPlaylist } = useLibrary();
  const { currentTrack, isPlaying, playTrack, addToQueue } = useAudioPlayer();

  const initialQuery = searchParams.get('q') || '';
  const initialGenre = searchParams.get('genre') || '';
  const initialTab = searchParams.get('tab') || 'all';

  const [query, setQuery] = useState(initialQuery || initialGenre);
  const [activeTab, setActiveTab] = useState(initialTab);
  const [page, setPage] = useState(1);

  const [results, setResults] = useState([]);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const [searchError, setSearchError] = useState(null);

  useEffect(() => {
    const paramTerm = searchParams.get('q') || searchParams.get('genre') || '';
    const tab = searchParams.get('tab') || 'all';
    setQuery((prev) => (prev.trim() === paramTerm ? prev : paramTerm));
    setActiveTab(tab);
    setPage(1);
  }, [searchParams]);

  // Debounced live search against /api/songs/search
  useEffect(() => {
    const trimmed = query.trim();
    const genreParam = searchParams.get('genre') || '';

    if (!trimmed && !genreParam && activeTab === 'genres') {
      setResults([]);
      setHasMore(false);
      setLoading(false);
      return;
    }

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setSearchError(null);
      const limit = 12;
      const res = await searchCatalog({
        q: trimmed,
        genre: genreParam,
        page,
        limit,
      });

      if (cancelled) return;

      setResults((prev) => (page === 1 ? res.tracks : [...prev, ...res.tracks]));
      setHasMore(res.tracks.length >= limit);
      setSearchError(res.error);
      setLoading(false);
    }, 350);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [query, activeTab, page, searchParams]);

  const updateSearch = (nextQuery, nextTab = activeTab) => {
    setQuery(nextQuery);
    setPage(1);
    const params = {};
    if (nextQuery.trim()) params.q = nextQuery.trim();
    if (nextTab && nextTab !== 'all') params.tab = nextTab;
    setSearchParams(params, { replace: true });
  };

  const filteredGenres = useMemo(() => {
    if (!query.trim()) return GENRES;
    const term = query.toLowerCase();
    return GENRES.filter(
      (g) =>
        g.name.toLowerCase().includes(term) ||
        g.id.toLowerCase().includes(term) ||
        g.description.toLowerCase().includes(term)
    );
  }, [query]);

  const filteredPlaylists = useMemo(() => {
    if (!query.trim()) return playlists;
    const term = query.toLowerCase();
    return playlists.filter((pl) => pl.name.toLowerCase().includes(term));
  }, [playlists, query]);

  const matchedArtists = useMemo(() => {
    const map = new Map();
    for (const track of results) {
      if (!track.artist || map.has(track.artist)) continue;
      map.set(track.artist, track);
    }
    return Array.from(map.values());
  }, [results]);

  const matchedAlbums = useMemo(() => {
    const map = new Map();
    for (const track of results) {
      const key = `${track.album}-${track.artist}`;
      if (!track.album || map.has(key)) continue;
      map.set(key, track);
    }
    return Array.from(map.values());
  }, [results]);

  const currentId = currentTrack?.id || currentTrack?._id;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
          Search
        </h1>
        <p className="text-sm text-zinc-400 mt-1">
          Find songs, artists, albums, genres, and playlists across legal free sources.
        </p>
      </div>

      {/* Search input */}
      <div className="relative">
        <SearchIcon className="w-5 h-5 text-zinc-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="search"
          value={query}
          onChange={(e) => updateSearch(e.target.value)}
          placeholder="What do you want to listen to?"
          aria-label="Global search"
          className="w-full h-12 pl-12 pr-12 rounded-2xl bg-tune-surface border border-tune-border text-sm sm:text-base text-white placeholder:text-zinc-500 focus:outline-none focus:border-purple-500 transition"
        />
        {query && (
          <button
            type="button"
            onClick={() => updateSearch('')}
            aria-label="Clear search query"
            className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-full text-zinc-400 hover:text-white hover:bg-white/10 transition"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Search suggestions */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        <span className="text-xs font-medium text-zinc-500 shrink-0 flex items-center gap-1">
          <Sparkles className="w-3.5 h-3.5 text-purple-400" />
          Try:
        </span>
        {SUGGESTIONS.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => updateSearch(item)}
            className="shrink-0 px-3 py-1.5 rounded-full text-xs font-medium bg-tune-surface border border-tune-border text-zinc-300 hover:text-white hover:border-purple-500/50 transition"
          >
            {item}
          </button>
        ))}
      </div>

      {/* Category tabs */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {TABS.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveTab(tab.id);
                updateSearch(query, tab.id);
              }}
              className={`shrink-0 px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition ${
                active
                  ? 'bg-purple-600 text-white shadow-md shadow-purple-900/40'
                  : 'bg-tune-surface border border-tune-border text-zinc-300 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Error banner */}
      {searchError && (
        <div className="rounded-2xl bg-tune-surface border border-amber-500/30 px-4 py-3 flex items-center justify-between gap-3">
          <p className="text-xs sm:text-sm text-amber-200">{searchError}</p>
          <button
            type="button"
            onClick={() => updateSearch(query)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-amber-500/20 text-amber-200"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Retry</span>
          </button>
        </div>
      )}

      {/* Results area */}
      <div className="space-y-8">
        {/* Songs */}
        {(activeTab === 'all' || activeTab === 'songs') && (
          <section>
            <h2 className="text-base font-bold text-white mb-3">
              {query.trim() ? `Songs for "${query.trim()}"` : 'Discover Songs'}
            </h2>

            {loading && page === 1 ? (
              <div className="space-y-2">
                {Array.from({ length: 5 }).map((_, idx) => (
                  <SkeletonRow key={idx} />
                ))}
              </div>
            ) : results.length > 0 ? (
              <div className="space-y-3">
                <div className="space-y-1 rounded-2xl bg-tune-surface/60 border border-tune-border p-2">
                  {results.map((track, idx) => (
                    <TrackRow
                      key={`${track.id}-${idx}`}
                      track={track}
                      index={idx}
                      isActive={currentId === track.id}
                      isPlaying={isPlaying}
                      isLiked={isTrackLiked(track)}
                      onPlay={(t) => playTrack(t, results)}
                      onAddToQueue={addToQueue}
                      onAddToPlaylist={openAddToPlaylist}
                      onToggleLike={toggleLike}
                    />
                  ))}
                </div>

                {hasMore && (
                  <div className="flex justify-center">
                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => setPage((p) => p + 1)}
                      className="px-5 py-2 rounded-full text-xs sm:text-sm font-semibold bg-tune-surface border border-tune-border text-zinc-200 hover:border-purple-500/60 disabled:opacity-50 transition"
                    >
                      {loading ? 'Loading more...' : 'Load More Results'}
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <EmptyState
                icon={SearchIcon}
                title="No tracks matched"
                description="Try another keyword, pick a genre chip above, or ensure the TuneFlow backend server is running."
                actionLabel="Clear Search"
                onAction={() => updateSearch('')}
              />
            )}
          </section>
        )}

        {/* Artists */}
        {(activeTab === 'all' || activeTab === 'artists') && (
          <section>
            <h2 className="text-base font-bold text-white mb-3">Artists</h2>
            {loading && page === 1 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                {Array.from({ length: 4 }).map((_, idx) => (
                  <SkeletonCard key={idx} round />
                ))}
              </div>
            ) : matchedArtists.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
                {matchedArtists.map((track) => (
                  <MediaCard
                    key={track.artist}
                    title={track.artist}
                    subtitle={track.source}
                    image={track.coverImage}
                    round
                    onClick={() => playTrack(track, results)}
                    onPlay={() => playTrack(track, results)}
                  />
                ))}
              </div>
            ) : (
              <EmptyState
                icon={SearchIcon}
                title="No matching artists"
                description="Search by artist name or genre to discover independent creators."
              />
            )}
          </section>
        )}

        {/* Albums */}
        {(activeTab === 'all' || activeTab === 'albums') && (
          <section>
            <h2 className="text-base font-bold text-white mb-3">Albums</h2>
            {matchedAlbums.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
                {matchedAlbums.map((track) => (
                  <MediaCard
                    key={`${track.album}-${track.artist}`}
                    title={track.album}
                    subtitle={`${track.artist} · ${track.license}`}
                    image={track.coverImage}
                    onClick={() => playTrack(track, results)}
                    onPlay={() => playTrack(track, results)}
                  />
                ))}
              </div>
            ) : (
              <EmptyState
                icon={SearchIcon}
                title="No matching albums"
                description="Albums from matching search results appear here."
              />
            )}
          </section>
        )}

        {/* Genres */}
        {(activeTab === 'all' || activeTab === 'genres') && (
          <section>
            <h2 className="text-base font-bold text-white mb-3">
              {query.trim() ? `Matching Genres for "${query.trim()}"` : 'Browse All Genres'}
            </h2>
            {filteredGenres.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
                {filteredGenres.map((genre) => (
                  <button
                    key={genre.id}
                    type="button"
                    onClick={() => updateSearch(genre.name, 'songs')}
                    className={`rounded-2xl p-4 text-left bg-gradient-to-br ${genre.gradient} min-h-[96px] flex flex-col justify-between hover:scale-[1.02] transition`}
                  >
                    <span className="text-base font-bold text-white">{genre.name}</span>
                    <span className="text-xs text-white/80 line-clamp-2">
                      {genre.description}
                    </span>
                  </button>
                ))}
              </div>
            ) : (
              <EmptyState
                icon={SearchIcon}
                title="No matching genres"
                description={`No genre categories matched "${query.trim()}".`}
              />
            )}
          </section>
        )}

        {/* Playlists */}
        {(activeTab === 'all' || activeTab === 'playlists') && (
          <section>
            <h2 className="text-base font-bold text-white mb-3">Your Playlists</h2>
            {filteredPlaylists.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
                {filteredPlaylists.map((pl) => {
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
                icon={SearchIcon}
                title="No matching playlists"
                description="Create playlists from the Playlists page to see them here."
              />
            )}
          </section>
        )}
      </div>
    </div>
  );
}

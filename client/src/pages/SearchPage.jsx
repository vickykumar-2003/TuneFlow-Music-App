import { useEffect, useMemo, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import {
  Search as SearchIcon,
  X,
  Sparkles,
  RefreshCw,
  Languages,
  History,
  Calendar,
} from 'lucide-react';
import { GENRES, LANGUAGES } from '../utils/genres';
import EmptyState from '../components/ui/EmptyState';
import AnimatedCarouselRow from '../components/ui/AnimatedCarouselRow';
import { SkeletonCard, SkeletonRow } from '../components/ui/SkeletonCard';
import TrackRow from '../components/cards/TrackRow';
import MediaCard from '../components/cards/MediaCard';
import { useLibrary } from '../context/LibraryContext';
import { useAudioPlayer } from '../hooks/useAudioPlayer';
import { searchCatalog } from '../services/musicService';

const SEARCH_HISTORY_KEY = 'tuneflow_search_history';
const MAX_HISTORY_ITEMS = 8;

const TABS = [
  { id: 'all', label: 'All' },
  { id: 'songs', label: 'Songs' },
  { id: 'artists', label: 'Singers' },
  { id: 'albums', label: 'Albums' },
  { id: 'genres', label: 'Categories' },
  { id: 'playlists', label: 'Playlists' },
];

const SUGGESTIONS = [
  'Arijit Singh',
  'Kumar Sanu',
  'Tum Hi Ho',
  'Sidhu Moose Wala',
  'Pawan Singh',
  'Brown Munde',
  '295',
  'Bhojpuri Songs',
  'Punjabi Songs',
];

const ERA_CHIPS = [
  '1990s Songs',
  '1999 Songs',
  '2000s Songs',
  '2010 Songs',
  '2020 Songs',
  'Latest Songs',
];

function readSearchHistory() {
  try {
    const raw = localStorage.getItem(SEARCH_HISTORY_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function saveSearchHistory(items) {
  try {
    localStorage.setItem(SEARCH_HISTORY_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage errors
  }
}

export default function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { playlists, isTrackLiked, toggleLike, openAddToPlaylist } = useLibrary();
  const { currentTrack, isPlaying, playTrack, addToQueue } = useAudioPlayer();

  const initialQuery = searchParams.get('q') || '';
  const initialCategory = searchParams.get('category') || searchParams.get('genre') || '';
  const initialLanguage = searchParams.get('language') || 'all';
  const initialTab = searchParams.get('tab') || 'all';
  const initialFullOnly = searchParams.get('fullOnly') === '1';

  const [query, setQuery] = useState(initialQuery);
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [selectedLanguage, setSelectedLanguage] = useState(initialLanguage);
  const [fullOnly, setFullOnly] = useState(initialFullOnly);
  const [activeTab, setActiveTab] = useState(initialTab);
  const [page, setPage] = useState(1);

  const [searchHistory, setSearchHistory] = useState(readSearchHistory);
  const [results, setResults] = useState([]);
  const [hasMore, setHasMore] = useState(false);
  const [totalResults, setTotalResults] = useState(0);
  const [parsedMeta, setParsedMeta] = useState(null);
  const [loading, setLoading] = useState(false);
  const [searchError, setSearchError] = useState(null);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    const paramQ = searchParams.get('q') || '';
    const paramCat = searchParams.get('category') || searchParams.get('genre') || '';
    const paramLang = searchParams.get('language') || 'all';
    const paramTab = searchParams.get('tab') || 'all';
    const paramFull = searchParams.get('fullOnly') === '1';

    setQuery((prev) => (prev.trim() === paramQ ? prev : paramQ));
    setSelectedCategory(paramCat);
    setSelectedLanguage(paramLang);
    setFullOnly(paramFull);
    setActiveTab(paramTab);
    setPage(1);
  }, [searchParams]);

  const recordSearchTerm = (term) => {
    const clean = String(term || '').trim().replace(/\s+/g, ' ');
    if (clean.length < 2) return;
    setSearchHistory((prev) => {
      const next = [
        clean,
        ...prev.filter((item) => item.toLowerCase() !== clean.toLowerCase()),
      ].slice(0, MAX_HISTORY_ITEMS);
      saveSearchHistory(next);
      return next;
    });
  };

  // Debounced live search against /api/songs/search
  useEffect(() => {
    const trimmed = query.trim().replace(/\s+/g, ' ');

    if (!trimmed && !selectedCategory && selectedLanguage === 'all' && activeTab === 'genres') {
      setResults([]);
      setHasMore(false);
      setTotalResults(0);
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
        category: selectedCategory,
        language: selectedLanguage === 'all' ? '' : selectedLanguage,
        fullOnly,
        page,
        limit,
      });

      if (cancelled) return;

      if (page === 1 && trimmed) {
        recordSearchTerm(trimmed);
      }

      setResults((prev) => (page === 1 ? res.tracks : [...prev, ...res.tracks]));
      setHasMore(res.hasMore);
      setTotalResults(res.total || res.tracks.length);
      setParsedMeta(res.parsedQuery);
      setSearchError(res.error);
      setLoading(false);
    }, 350);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [query, selectedCategory, selectedLanguage, fullOnly, activeTab, page, retryCount]);

  const syncUrlParams = ({
    nextQuery = query,
    nextCategory = selectedCategory,
    nextLanguage = selectedLanguage,
    nextFullOnly = fullOnly,
    nextTab = activeTab,
  }) => {
    const params = {};
    if (nextQuery.trim()) params.q = nextQuery.trim();
    if (nextCategory) params.category = nextCategory;
    if (nextLanguage && nextLanguage !== 'all') params.language = nextLanguage;
    if (nextFullOnly) params.fullOnly = '1';
    if (nextTab && nextTab !== 'all') params.tab = nextTab;
    setSearchParams(params, { replace: true });
  };

  const handleQueryChange = (nextQuery) => {
    setQuery(nextQuery);
    setPage(1);
    syncUrlParams({ nextQuery });
  };

  const handleLanguageSelect = (langId) => {
    setSelectedLanguage(langId);
    setPage(1);
    syncUrlParams({ nextLanguage: langId });
  };

  const handleCategorySelect = (catId) => {
    const nextCat = selectedCategory === catId ? '' : catId;
    setSelectedCategory(nextCat);
    setPage(1);
    syncUrlParams({ nextCategory: nextCat, nextTab: 'songs' });
  };

  const handleClearAll = () => {
    setQuery('');
    setSelectedCategory('');
    setSelectedLanguage('all');
    setFullOnly(false);
    setPage(1);
    setSearchParams({}, { replace: true });
  };

  const removeHistoryItem = (termToRemove) => {
    setSearchHistory((prev) => {
      const next = prev.filter((item) => item !== termToRemove);
      saveSearchHistory(next);
      return next;
    });
  };

  const clearHistory = () => {
    setSearchHistory([]);
    saveSearchHistory([]);
  };

  const filteredCategories = useMemo(() => {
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

  const currentId = currentTrack?.id || currentTrack?.externalId || currentTrack?._id;
  const activeCategoryObj = GENRES.find((g) => g.id === selectedCategory);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
          Search
        </h1>
        <p className="text-sm text-zinc-400 mt-1">
          Search songs by title, singer, album, release year/decade, category, or language.
        </p>
      </div>

      {/* Search input */}
      <div className="relative">
        <SearchIcon className="w-5 h-5 text-zinc-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="search"
          value={query}
          onChange={(e) => handleQueryChange(e.target.value)}
          placeholder="Try: Arijit Singh, Tum Hi Ho, 1999 Songs, Pawan Singh, Sidhu Moose Wala..."
          aria-label="Global search"
          className="w-full h-12 pl-12 pr-12 rounded-2xl bg-tune-surface border border-tune-border text-sm sm:text-base text-white placeholder:text-zinc-500 focus:outline-none focus:border-purple-500 transition"
        />
        {(query || selectedCategory || selectedLanguage !== 'all') && (
          <button
            type="button"
            onClick={handleClearAll}
            aria-label="Clear search filters"
            className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-full text-zinc-400 hover:text-white hover:bg-white/10 transition"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Recent Search History */}
      {searchHistory.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          <span className="text-xs font-medium text-zinc-500 shrink-0 flex items-center gap-1">
            <History className="w-3.5 h-3.5 text-zinc-400" />
            Recent:
          </span>
          {searchHistory.map((term) => (
            <span
              key={term}
              className="shrink-0 inline-flex items-center gap-1 pl-3 pr-1.5 py-1 rounded-full text-xs font-medium bg-tune-elevated border border-tune-border text-zinc-200"
            >
              <button
                type="button"
                onClick={() => handleQueryChange(term)}
                className="hover:text-purple-300 transition"
              >
                {term}
              </button>
              <button
                type="button"
                onClick={() => removeHistoryItem(term)}
                aria-label={`Remove "${term}" from history`}
                className="p-0.5 rounded-full text-zinc-400 hover:text-white"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}
          <button
            type="button"
            onClick={clearHistory}
            className="shrink-0 text-[11px] text-zinc-500 hover:text-zinc-300 underline ml-1"
          >
            Clear
          </button>
        </div>
      )}

      {/* Search Suggestions (Singers, Songs, Languages) */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        <span className="text-xs font-medium text-zinc-500 shrink-0 flex items-center gap-1">
          <Sparkles className="w-3.5 h-3.5 text-purple-400" />
          Popular:
        </span>
        {SUGGESTIONS.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => handleQueryChange(item)}
            className="shrink-0 px-3 py-1.5 rounded-full text-xs font-medium bg-tune-surface border border-tune-border text-zinc-300 hover:text-white hover:border-purple-500/50 transition"
          >
            {item}
          </button>
        ))}
      </div>

      {/* Year & Decade Quick Filters */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        <span className="text-xs font-medium text-zinc-500 shrink-0 flex items-center gap-1">
          <Calendar className="w-3.5 h-3.5 text-purple-400" />
          Era:
        </span>
        {ERA_CHIPS.map((era) => {
          const active = query.trim().toLowerCase() === era.toLowerCase();
          return (
            <button
              key={era}
              type="button"
              onClick={() => handleQueryChange(era)}
              className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-medium transition ${
                active
                  ? 'bg-purple-600 text-white'
                  : 'bg-tune-surface border border-tune-border text-zinc-300 hover:text-white hover:border-purple-500/50'
              }`}
            >
              {era}
            </button>
          );
        })}
      </div>

      {/* Language filter bar */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        <span className="text-xs font-medium text-zinc-500 shrink-0 flex items-center gap-1">
          <Languages className="w-3.5 h-3.5 text-green-400" />
          Language:
        </span>
        {LANGUAGES.map((lang) => {
          const active = selectedLanguage === lang.id;
          return (
            <button
              key={lang.id}
              type="button"
              onClick={() => handleLanguageSelect(lang.id)}
              className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold transition ${
                active
                  ? 'bg-green-500 text-black'
                  : 'bg-tune-surface border border-tune-border text-zinc-300 hover:text-white'
              }`}
            >
              {lang.label}
            </button>
          );
        })}
      </div>

      {/* Category tabs + Full Songs Only filter */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveTab(tab.id);
                  syncUrlParams({ nextTab: tab.id });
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

        <button
          type="button"
          onClick={() => {
            const next = !fullOnly;
            setFullOnly(next);
            setPage(1);
            syncUrlParams({ nextFullOnly: next });
          }}
          className={`shrink-0 px-3.5 py-2 rounded-full text-xs font-semibold border transition ${
            fullOnly
              ? 'bg-green-500/20 border-green-500/50 text-green-300'
              : 'bg-tune-surface border-tune-border text-zinc-300 hover:text-white'
          }`}
        >
          {fullOnly ? '✓ Full Songs Only' : 'Full Songs Only'}
        </button>
      </div>

      {/* Active filters indicator */}
      {(activeCategoryObj || parsedMeta?.year || parsedMeta?.yearRange) && (
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {activeCategoryObj && (
            <button
              type="button"
              onClick={() => handleCategorySelect(activeCategoryObj.id)}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-semibold bg-purple-600/25 border border-purple-500/40 text-purple-200"
            >
              <span>Category: {activeCategoryObj.name}</span>
              <X className="w-3.5 h-3.5" />
            </button>
          )}
          {parsedMeta?.year && (
            <span className="px-3 py-1 rounded-full font-semibold bg-green-500/15 border border-green-500/30 text-green-300">
              Release Year: {parsedMeta.year}
            </span>
          )}
          {parsedMeta?.yearRange && (
            <span className="px-3 py-1 rounded-full font-semibold bg-green-500/15 border border-green-500/30 text-green-300">
              Decade: {parsedMeta.yearRange.from}–{parsedMeta.yearRange.to}
            </span>
          )}
        </div>
      )}

      {/* Error banner */}
      {searchError && (
        <div className="rounded-2xl bg-tune-surface border border-amber-500/30 px-4 py-3 flex items-center justify-between gap-3">
          <p className="text-xs sm:text-sm text-amber-200">{searchError}</p>
          <button
            type="button"
            onClick={() => setRetryCount((c) => c + 1)}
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
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-base font-bold text-white">
                {activeCategoryObj
                  ? activeCategoryObj.name
                  : query.trim()
                    ? `Songs for "${query.trim()}"`
                    : selectedLanguage !== 'all'
                      ? `${selectedLanguage} Songs`
                      : 'Discover Songs'}
              </h2>
              {!loading && results.length > 0 && (
                <span className="text-xs text-zinc-400">
                  Showing {results.length} of {totalResults}
                </span>
              )}
            </div>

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
                title="No matching songs found"
                description="No authorized tracks or metadata matched this song, singer, year, or language filter. Try partial words or clear filters."
                actionLabel="Reset Search"
                onAction={handleClearAll}
              />
            )}
          </section>
        )}

        {/* Singers / Artists */}
        {(activeTab === 'all' || activeTab === 'artists') && (
          <section>
            <h2 className="text-base font-bold text-white mb-3">Singers &amp; Artists</h2>
            {loading && page === 1 ? (
              <div className="flex items-stretch gap-3.5 sm:gap-4 overflow-x-auto no-scrollbar py-1">
                {Array.from({ length: 5 }).map((_, idx) => (
                  <div key={idx} className="shrink-0 w-[152px] sm:w-[176px] md:w-[188px]">
                    <SkeletonCard round />
                  </div>
                ))}
              </div>
            ) : matchedArtists.length > 0 ? (
              <AnimatedCarouselRow
                items={matchedArtists}
                getKey={(track, idx) => `${track.artist}-${idx}`}
                renderItem={(track) => (
                  <MediaCard
                    title={track.artist}
                    subtitle={track.source}
                    image={track.coverImage}
                    round
                    onClick={() => playTrack(track, results)}
                    onPlay={() => playTrack(track, results)}
                  />
                )}
              />
            ) : (
              <EmptyState
                icon={SearchIcon}
                title="No matching singers"
                description="Search by singer name, song title, or language to discover artists."
              />
            )}
          </section>
        )}

        {/* Albums */}
        {(activeTab === 'all' || activeTab === 'albums') && (
          <section>
            <h2 className="text-base font-bold text-white mb-3">Albums</h2>
            {matchedAlbums.length > 0 ? (
              <AnimatedCarouselRow
                items={matchedAlbums}
                getKey={(track, idx) => `${track.album}-${track.artist}-${idx}`}
                renderItem={(track) => (
                  <MediaCard
                    title={track.album}
                    subtitle={`${track.artist}${track.releaseYear ? ` · ${track.releaseYear}` : ''}`}
                    image={track.coverImage}
                    badge={track.source}
                    onClick={() => playTrack(track, results)}
                    onPlay={() => playTrack(track, results)}
                  />
                )}
              />
            ) : (
              <EmptyState
                icon={SearchIcon}
                title="No matching albums"
                description="Albums from matching search results appear here."
              />
            )}
          </section>
        )}

        {/* Categories */}
        {(activeTab === 'all' || activeTab === 'genres') && (
          <section>
            <h2 className="text-base font-bold text-white mb-3">
              {query.trim() ? `Matching Categories for "${query.trim()}"` : 'All 10 Categories'}
            </h2>
            {filteredCategories.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
                {filteredCategories.map((category) => (
                  <button
                    key={category.id}
                    type="button"
                    onClick={() => handleCategorySelect(category.id)}
                    className={`rounded-2xl p-4 text-left bg-gradient-to-br ${category.gradient} min-h-[96px] flex flex-col justify-between hover:scale-[1.02] transition`}
                  >
                    <span className="text-sm sm:text-base font-bold text-white">
                      {category.name}
                    </span>
                    <span className="text-xs text-white/80 line-clamp-2">
                      {category.description}
                    </span>
                  </button>
                ))}
              </div>
            ) : (
              <EmptyState
                icon={SearchIcon}
                title="No matching categories"
                description={`No music categories matched "${query.trim()}".`}
              />
            )}
          </section>
        )}

        {/* Playlists */}
        {(activeTab === 'all' || activeTab === 'playlists') && (
          <section>
            <h2 className="text-base font-bold text-white mb-3">Your Playlists</h2>
            {filteredPlaylists.length > 0 ? (
              <AnimatedCarouselRow
                items={filteredPlaylists}
                getKey={(pl) => pl.id || pl._id}
                renderItem={(pl) => {
                  const plId = pl.id || pl._id;
                  return (
                    <MediaCard
                      title={pl.name}
                      subtitle={`${(pl.songs || []).length} tracks`}
                      image={pl.coverImage}
                      badge="Playlist"
                      onClick={() => navigate(`/playlists/${plId}`)}
                    />
                  );
                }}
              />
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

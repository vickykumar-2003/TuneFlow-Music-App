import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Sparkles,
  TrendingUp,
  Clock,
  Disc3,
  ListMusic,
  Heart,
  Flame,
  RefreshCw,
  ShieldCheck,
  Music2,
  Play,
} from 'lucide-react';
import { getTimeGreeting } from '../utils/formatTime';
import { GENRES } from '../utils/genres';
import SectionHeader from '../components/ui/SectionHeader';
import EmptyState from '../components/ui/EmptyState';
import AnimatedCarouselRow from '../components/ui/AnimatedCarouselRow';
import MediaCard from '../components/cards/MediaCard';
import TrackRow from '../components/cards/TrackRow';
import { SkeletonCard, SkeletonRow } from '../components/ui/SkeletonCard';
import { useUI } from '../context/UIContext';
import { useLibrary } from '../context/LibraryContext';
import { useAudioPlayer } from '../hooks/useAudioPlayer';
import { fetchHomeFeed } from '../services/musicService';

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
  const { currentTrack, isPlaying, playTrack, playQueue, addToQueue } = useAudioPlayer();
  const greeting = getTimeGreeting();

  const [feed, setFeed] = useState({
    trendingHindi: [],
    punjabiCollection: [],
    bhojpuriHits: [],
    bollywoodHits: [],
    romanticAndSad: [],
    newReleases: [],
    recommended: [],
    providers: [],
  });
  const [loading, setLoading] = useState(true);
  const [catalogError, setCatalogError] = useState(null);

  const loadCatalog = useCallback(async () => {
    setLoading(true);
    setCatalogError(null);
    const data = await fetchHomeFeed();
    setFeed({
      trendingHindi: data.trendingHindi,
      punjabiCollection: data.punjabiCollection,
      bhojpuriHits: data.bhojpuriHits,
      bollywoodHits: data.bollywoodHits,
      romanticAndSad: data.romanticAndSad,
      newReleases: data.newReleases,
      recommended: data.recommended,
      providers: data.providers,
    });
    setCatalogError(data.error);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadCatalog();
  }, [loadCatalog]);

  const currentId = currentTrack?.id || currentTrack?.externalId || currentTrack?._id;

  const curatedMixes = [
    {
      id: 'mix-hindi',
      title: 'Hindi Hits Mix',
      subtitle: `${feed.trendingHindi.length} authorized tracks`,
      tracks: feed.trendingHindi,
      category: 'hindi',
      gradient: 'from-purple-600/40 to-indigo-900/60',
    },
    {
      id: 'mix-punjabi',
      title: 'Punjabi Beats Mix',
      subtitle: `${feed.punjabiCollection.length} authorized tracks`,
      tracks: feed.punjabiCollection,
      category: 'punjabi',
      gradient: 'from-emerald-600/40 to-teal-900/60',
    },
    {
      id: 'mix-bollywood',
      title: 'Bollywood Vibes',
      subtitle: `${feed.bollywoodHits.length} authorized tracks`,
      tracks: feed.bollywoodHits,
      category: 'bollywood',
      gradient: 'from-fuchsia-600/40 to-purple-900/60',
    },
    {
      id: 'mix-romantic-sad',
      title: 'Romantic & Soulful',
      subtitle: `${feed.romanticAndSad.length} authorized tracks`,
      tracks: feed.romanticAndSad,
      category: 'romantic',
      gradient: 'from-rose-600/40 to-slate-900/60',
    },
  ];

  const renderTrackGridSection = ({
    title,
    subtitle,
    tracks,
    actionTo,
    emptyIcon,
    emptyTitle,
    emptyDescription,
  }) => (
    <section>
      <SectionHeader title={title} subtitle={subtitle} actionTo={actionTo} />
      {loading ? (
        <div className="flex items-stretch gap-3.5 sm:gap-4 overflow-x-auto no-scrollbar py-1">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="shrink-0 w-[152px] sm:w-[176px] md:w-[188px]">
              <SkeletonCard />
            </div>
          ))}
        </div>
      ) : tracks.length > 0 ? (
        <AnimatedCarouselRow
          items={tracks}
          getKey={(track) => track.id}
          renderItem={(track) => (
            <MediaCard
              title={track.title}
              subtitle={`${track.artist} · ${track.source}`}
              image={track.coverImage}
              badge={track.language || track.license}
              onClick={() => playTrack(track, tracks)}
              onPlay={() => playTrack(track, tracks)}
            />
          )}
        />
      ) : (
        <EmptyState
          icon={emptyIcon}
          title={emptyTitle}
          description={emptyDescription}
          actionLabel="Search Catalog"
          onAction={() => navigate(actionTo || '/search')}
        />
      )}
    </section>
  );

  return (
    <div className="space-y-9">
      {/* Hero / Welcome greeting */}
      <section className="rounded-3xl bg-gradient-to-br from-purple-900/45 via-tune-surface to-green-900/30 border border-tune-border p-5 sm:p-7 relative overflow-hidden">
        <div className="max-w-2xl space-y-3 relative z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-xs font-medium text-purple-300">
            <Sparkles className="w-3.5 h-3.5 text-green-400" />
            <span>Hindi, Punjabi, Bhojpuri, Bollywood &amp; Global Free Music</span>
          </div>

          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-white">
            {greeting}, welcome to TuneFlow
          </h1>

          <p className="text-sm sm:text-base text-zinc-300 leading-relaxed">
            Discover and stream music from authorized open-streaming sources across mobile phones,
            tablets, and laptops.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              to="/search"
              className="inline-flex items-center justify-center px-5 py-2.5 rounded-full text-sm font-semibold bg-gradient-to-r from-purple-600 to-green-500 text-white hover:opacity-95 active:scale-[0.98] transition"
            >
              Explore Categories
            </Link>
            <button
              type="button"
              onClick={() => setIsCreatePlaylistOpen(true)}
              className="inline-flex items-center justify-center px-5 py-2.5 rounded-full text-sm font-semibold bg-tune-elevated border border-tune-border text-zinc-100 hover:border-purple-500/60 transition"
            >
              Create Playlist
            </button>
          </div>

          {feed.providers.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 pt-2">
              {feed.providers.map((p) => (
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

      {/* 10 Music Categories */}
      <section>
        <SectionHeader
          title="Browse Categories"
          subtitle="Hindi, Punjabi, Bhojpuri, Bollywood, moods & classics"
          actionTo="/search"
          actionLabel="Search All"
        />
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4">
          {GENRES.map((category) => (
            <button
              key={category.id}
              type="button"
              onClick={() => navigate(`/search?category=${encodeURIComponent(category.id)}`)}
              className={`group relative rounded-2xl p-4 text-left overflow-hidden bg-gradient-to-br ${category.gradient} min-h-[100px] flex flex-col justify-between shadow-lg hover:scale-[1.02] active:scale-[0.99] transition`}
            >
              <span className="text-sm sm:text-base font-bold text-white tracking-tight">
                {category.name}
              </span>
              <span className="text-xs text-white/80 line-clamp-2">{category.description}</span>
            </button>
          ))}
        </div>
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
          <AnimatedCarouselRow
            items={recentlyPlayed.slice(0, 10)}
            getKey={(track, idx) => track.id || track._id || idx}
            renderItem={(track) => (
              <MediaCard
                title={track.title}
                subtitle={track.artist}
                image={track.coverImage}
                badge={track.language || track.source}
                onClick={() => playTrack(track, recentlyPlayed)}
                onPlay={() => playTrack(track, recentlyPlayed)}
              />
            )}
          />
        ) : (
          <EmptyState
            icon={Clock}
            title="No recently played songs yet"
            description="Sign in and play tracks from any category to build your personal listening history."
            actionLabel="Browse Categories"
            onAction={() => navigate('/search')}
          />
        )}
      </section>

      {/* Trending Hindi Songs */}
      {renderTrackGridSection({
        title: 'Trending Hindi Songs',
        subtitle: 'Popular authorized Hindi tracks & indie releases',
        tracks: feed.trendingHindi,
        actionTo: '/search?category=hindi',
        emptyIcon: TrendingUp,
        emptyTitle: 'No Hindi songs returned by providers right now',
        emptyDescription:
          'Connected legal providers currently have no authorized Hindi matches for this query. Try searching by artist or title.',
      })}

      {/* Punjabi Music Collection */}
      {renderTrackGridSection({
        title: 'Punjabi Music Collection',
        subtitle: 'Punjabi beats, folk & urban tracks',
        tracks: feed.punjabiCollection,
        actionTo: '/search?category=punjabi',
        emptyIcon: Music2,
        emptyTitle: 'No Punjabi songs available in this batch',
        emptyDescription:
          'Authorized providers returned empty results for Punjabi right now. Try searching directly or checking back shortly.',
      })}

      {/* Bhojpuri Hits */}
      {renderTrackGridSection({
        title: 'Bhojpuri Hits',
        subtitle: 'Regional Bhojpuri melodies & folk audio',
        tracks: feed.bhojpuriHits,
        actionTo: '/search?category=bhojpuri',
        emptyIcon: Disc3,
        emptyTitle: 'No Bhojpuri songs found on connected legal providers',
        emptyDescription:
          'Free legal APIs currently do not list authorized Bhojpuri tracks for this query. No fake audio is shown.',
      })}

      {/* Bollywood Hits */}
      {renderTrackGridSection({
        title: 'Bollywood Hits',
        subtitle: 'Bollywood-inspired & cinematic soundtrack streams',
        tracks: feed.bollywoodHits,
        actionTo: '/search?category=bollywood',
        emptyIcon: Flame,
        emptyTitle: 'No Bollywood songs returned right now',
        emptyDescription:
          'Connected providers returned zero authorized Bollywood tracks. Use Search to explore specific artists or titles.',
      })}

      {/* Romantic & Sad Songs */}
      <section>
        <SectionHeader
          title="Romantic & Sad Songs"
          subtitle="Soft love ballads and soulful tracks"
          actionTo="/search?category=romantic"
        />
        {loading ? (
          <div className="space-y-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <SkeletonRow key={i} />
            ))}
          </div>
        ) : feed.romanticAndSad.length > 0 ? (
          <div className="space-y-1 rounded-2xl bg-tune-surface/60 border border-tune-border p-2">
            {feed.romanticAndSad.map((track, idx) => (
              <TrackRow
                key={track.id}
                track={track}
                index={idx}
                isActive={currentId === track.id}
                isPlaying={isPlaying}
                isLiked={isTrackLiked(track)}
                onPlay={(t) => playTrack(t, feed.romanticAndSad)}
                onAddToQueue={addToQueue}
                onAddToPlaylist={openAddToPlaylist}
                onToggleLike={toggleLike}
              />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={Heart}
            title="No Romantic or Sad songs loaded"
            description="Try filtering by Romantic or Sad Songs in Search to query all providers."
            actionLabel="Explore Romantic Songs"
            onAction={() => navigate('/search?category=romantic')}
          />
        )}
      </section>

      {/* Recommended Playlists */}
      <section>
        <SectionHeader
          title="Recommended Playlists"
          subtitle="Quick mixes & your personal playlists"
          actionTo="/playlists"
          actionLabel="Manage Playlists"
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-5">
          {curatedMixes.map((mix) => (
            <div
              key={mix.id}
              className={`rounded-2xl bg-gradient-to-br ${mix.gradient} border border-tune-border p-4 flex items-center justify-between gap-3`}
            >
              <button
                type="button"
                onClick={() => navigate(`/search?category=${mix.category}`)}
                className="min-w-0 text-left flex-1"
              >
                <p className="text-sm font-bold text-white truncate">{mix.title}</p>
                <p className="text-xs text-zinc-300 mt-0.5">{mix.subtitle}</p>
              </button>
              <button
                type="button"
                onClick={() =>
                  mix.tracks.length > 0
                    ? playQueue(mix.tracks, 0)
                    : navigate(`/search?category=${mix.category}`)
                }
                aria-label={`Play ${mix.title}`}
                className="w-10 h-10 rounded-full bg-green-500 text-black flex items-center justify-center shrink-0 hover:scale-105 active:scale-95 transition"
              >
                <Play className="w-4 h-4 fill-current ml-0.5" />
              </button>
            </div>
          ))}
        </div>

        {playlists.length > 0 ? (
          <AnimatedCarouselRow
            items={playlists}
            getKey={(pl) => pl.id || pl._id}
            renderItem={(pl) => {
              const plId = pl.id || pl._id;
              return (
                <MediaCard
                  title={pl.name}
                  subtitle={`${(pl.songs || []).length} tracks`}
                  image={pl.coverImage}
                  badge="Your Playlist"
                  onClick={() => navigate(`/playlists/${plId}`)}
                />
              );
            }}
          />
        ) : (
          <EmptyState
            icon={ListMusic}
            title="Create your own personal playlists"
            description="Save Hindi, Punjabi, Bollywood, or devotional favourites into custom playlists."
            actionLabel="Create Playlist"
            onAction={() => setIsCreatePlaylistOpen(true)}
          />
        )}
      </section>

      {/* New Releases */}
      <section>
        <SectionHeader
          title="New Releases"
          subtitle="Freshly added open-licensed tracks"
          actionTo="/search?tab=songs"
        />
        {loading ? (
          <div className="space-y-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <SkeletonRow key={i} />
            ))}
          </div>
        ) : feed.newReleases.length > 0 ? (
          <div className="space-y-1 rounded-2xl bg-tune-surface/60 border border-tune-border p-2">
            {feed.newReleases.map((track, idx) => (
              <TrackRow
                key={track.id}
                track={track}
                index={idx}
                isActive={currentId === track.id}
                isPlaying={isPlaying}
                isLiked={isTrackLiked(track)}
                onPlay={(t) => playTrack(t, feed.newReleases)}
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
            description="Latest licensed tracks appear here when providers are reachable."
          />
        )}
      </section>
    </div>
  );
}

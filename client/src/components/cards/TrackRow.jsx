import { memo } from 'react';
import {
  ExternalLink,
  FolderPlus,
  Heart,
  Info,
  ListPlus,
  Music2,
  Pause,
  Play,
  Trash2,
} from 'lucide-react';
import { formatDuration } from '../../utils/formatTime';

function TrackRow({
  track,
  index,
  isLiked = false,
  isActive = false,
  isPlaying = false,
  onPlay,
  onAddToQueue,
  onAddToPlaylist,
  onRemoveFromPlaylist,
  onToggleLike,
}) {
  const isPlayable = Boolean(track.audioUrl && track.isPlayable !== false);
  const isPreview = track.streamType === 'preview';

  return (
    <div
      className={`group flex items-center gap-3 px-3 py-2.5 rounded-xl transition ${
        isActive
          ? 'bg-purple-600/15 border border-purple-500/30'
          : 'hover:bg-white/5 border border-transparent'
      }`}
    >
      {/* Play / index control */}
      <button
        type="button"
        onClick={() => onPlay?.(track)}
        aria-label={
          !isPlayable
            ? `${track.title} metadata only`
            : isActive && isPlaying
              ? `Pause ${track.title}`
              : `Play ${track.title}`
        }
        title={!isPlayable ? 'Metadata only — no authorized stream' : undefined}
        className={`w-8 h-8 flex items-center justify-center text-xs font-medium shrink-0 ${
          isPlayable
            ? 'text-zinc-400 hover:text-white'
            : 'text-zinc-600 cursor-not-allowed'
        }`}
      >
        {!isPlayable ? (
          <Info className="w-4 h-4 text-zinc-500" />
        ) : isActive && isPlaying ? (
          <>
            <span className="group-hover:hidden flex items-end gap-0.5 h-3.5">
              <span className="w-0.5 h-full bg-green-400 rounded-full animate-eqBar" />
              <span className="w-0.5 h-full bg-purple-400 rounded-full animate-eqBar [animation-delay:0.2s]" />
              <span className="w-0.5 h-full bg-green-400 rounded-full animate-eqBar [animation-delay:0.4s]" />
            </span>
            <Pause className="w-4 h-4 hidden group-hover:block text-green-400 fill-current" />
          </>
        ) : (
          <>
            <span className="group-hover:hidden">{index + 1}</span>
            <Play className="w-4 h-4 hidden group-hover:block text-green-400 fill-current" />
          </>
        )}
      </button>

      {/* Cover image */}
      <div className="w-12 h-12 rounded-lg overflow-hidden bg-tune-elevated flex items-center justify-center shrink-0">
        {track.coverImage ? (
          <img
            src={track.coverImage}
            alt={track.title}
            loading="lazy"
            decoding="async"
            className="w-full h-full object-cover"
          />
        ) : (
          <Music2 className="w-5 h-5 text-purple-400/70" />
        )}
      </div>

      {/* Title, singer, album, release year, language, source */}
      <div className="flex-1 min-w-0 space-y-0.5">
        <div className="flex items-center gap-2 min-w-0">
          <p
            className={`text-sm font-semibold truncate ${
              isActive ? 'text-purple-300' : 'text-zinc-100'
            }`}
          >
            {track.title}
          </p>
          {isPlayable && !isPreview && (
            <span className="shrink-0 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-green-500/15 text-green-300 border border-green-500/30">
              Full Song
            </span>
          )}
          {isPreview && (
            <span className="shrink-0 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-purple-500/20 text-purple-300 border border-purple-500/30">
              30s Preview
            </span>
          )}
          {!isPlayable && (
            <span className="shrink-0 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-zinc-800 text-zinc-400 border border-zinc-700">
              Metadata
            </span>
          )}
        </div>

        <p className="text-xs text-zinc-400 truncate">
          <span className="text-zinc-300">{track.artist}</span>
          {track.album && track.album !== 'Single' ? ` · ${track.album}` : ''}
        </p>

        <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-zinc-400">
          {track.releaseYear && (
            <span className="px-1.5 py-0.5 rounded bg-white/5 text-zinc-300 font-medium">
              {track.releaseYear}
            </span>
          )}
          {track.language && (
            <span className="px-1.5 py-0.5 rounded bg-green-500/10 text-green-300 border border-green-500/20 font-medium">
              {track.language}
            </span>
          )}
          {track.source && <span className="text-zinc-500">{track.source}</span>}
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-0.5 shrink-0">
        {isPlayable && onAddToQueue && (
          <button
            type="button"
            onClick={() => onAddToQueue(track)}
            aria-label={`Add ${track.title} to queue`}
            title="Add to queue"
            className="p-2 rounded-full text-zinc-500 hover:text-purple-300 transition"
          >
            <ListPlus className="w-4 h-4" />
          </button>
        )}

        {isPlayable && onAddToPlaylist && (
          <button
            type="button"
            onClick={() => onAddToPlaylist(track)}
            aria-label={`Add ${track.title} to playlist`}
            title="Add to playlist"
            className="hidden sm:inline-flex p-2 rounded-full text-zinc-500 hover:text-green-300 transition"
          >
            <FolderPlus className="w-4 h-4" />
          </button>
        )}

        {isPlayable && onToggleLike && (
          <button
            type="button"
            onClick={() => onToggleLike(track)}
            aria-label={isLiked ? 'Remove from favourites' : 'Add to favourites'}
            className={`p-2 rounded-full transition ${
              isLiked
                ? 'text-green-400 hover:text-green-300'
                : 'text-zinc-500 hover:text-zinc-200'
            }`}
          >
            <Heart className={`w-4 h-4 ${isLiked ? 'fill-current' : ''}`} />
          </button>
        )}

        {!isPlayable && track.externalUrl && (
          <a
            href={track.externalUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`View ${track.title} source`}
            title={`Open on ${track.source}`}
            className="p-2 rounded-full text-zinc-400 hover:text-purple-300 transition"
          >
            <ExternalLink className="w-4 h-4" />
          </a>
        )}

        {onRemoveFromPlaylist && (
          <button
            type="button"
            onClick={() => onRemoveFromPlaylist(track)}
            aria-label={`Remove ${track.title} from playlist`}
            title="Remove from playlist"
            className="p-2 rounded-full text-zinc-500 hover:text-rose-400 transition"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}

        {isPlayable && (
          <button
            type="button"
            onClick={() => onPlay?.(track)}
            aria-label={isActive && isPlaying ? `Pause ${track.title}` : `Play ${track.title}`}
            className="ml-1 w-8 h-8 rounded-full bg-green-500 text-black flex items-center justify-center hover:scale-105 active:scale-95 transition"
          >
            {isActive && isPlaying ? (
              <Pause className="w-4 h-4 fill-current" />
            ) : (
              <Play className="w-4 h-4 fill-current ml-0.5" />
            )}
          </button>
        )}
      </div>

      <span className="hidden sm:inline-block text-xs text-zinc-400 tabular-nums shrink-0 w-10 text-right">
        {formatDuration(track.duration)}
      </span>
    </div>
  );
}

export default memo(TrackRow);

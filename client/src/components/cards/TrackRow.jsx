import { memo } from 'react';
import { FolderPlus, Heart, ListPlus, Music2, Pause, Play, Trash2 } from 'lucide-react';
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
  return (
    <div
      className={`group flex items-center gap-3 px-3 py-2.5 rounded-xl transition ${
        isActive
          ? 'bg-purple-600/15 border border-purple-500/30'
          : 'hover:bg-white/5 border border-transparent'
      }`}
    >
      <button
        type="button"
        onClick={() => onPlay?.(track)}
        aria-label={isActive && isPlaying ? `Pause ${track.title}` : `Play ${track.title}`}
        className="w-8 h-8 flex items-center justify-center text-xs font-medium text-zinc-400 hover:text-white shrink-0"
      >
        {isActive && isPlaying ? (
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

      <div className="w-11 h-11 rounded-lg overflow-hidden bg-tune-elevated flex items-center justify-center shrink-0">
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

      <div className="flex-1 min-w-0">
        <p
          className={`text-sm font-medium truncate ${
            isActive ? 'text-purple-300' : 'text-zinc-100'
          }`}
        >
          {track.title}
        </p>
        <p className="text-xs text-zinc-400 truncate">
          {track.artist}
          {track.license ? ` · ${track.license}` : ''}
        </p>
      </div>

      {onAddToQueue && (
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

      {onAddToPlaylist && (
        <button
          type="button"
          onClick={() => onAddToPlaylist(track)}
          aria-label={`Add ${track.title} to playlist`}
          title="Add to playlist"
          className="p-2 rounded-full text-zinc-500 hover:text-green-300 transition"
        >
          <FolderPlus className="w-4 h-4" />
        </button>
      )}

      {onToggleLike && (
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

      <span className="text-xs text-zinc-400 tabular-nums shrink-0 w-10 text-right">
        {formatDuration(track.duration)}
      </span>
    </div>
  );
}

export default memo(TrackRow);

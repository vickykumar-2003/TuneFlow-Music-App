import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Shuffle,
  Repeat,
  Repeat1,
  Volume2,
  VolumeX,
  Heart,
  Maximize2,
  Music2,
  ListMusic,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { useUI } from '../../context/UIContext';
import { useLibrary } from '../../context/LibraryContext';
import { useAudioPlayer, useAudioTime } from '../../hooks/useAudioPlayer';
import { formatDuration } from '../../utils/formatTime';

export default function PlayerBar() {
  const { setIsFullPlayerOpen } = useUI();
  const { isTrackLiked, toggleLike } = useLibrary();
  const { currentTime, duration } = useAudioTime();
  const {
    currentTrack,
    isPlaying,
    isBuffering,
    volume,
    isMuted,
    isShuffle,
    repeatMode,
    playbackError,
    queue,
    togglePlay,
    nextTrack,
    prevTrack,
    seek,
    setVolume,
    toggleMute,
    toggleShuffle,
    cycleRepeat,
  } = useAudioPlayer();

  const isLiked = isTrackLiked(currentTrack);
  const RepeatIcon = repeatMode === 'one' ? Repeat1 : Repeat;
  const progressPct =
    duration > 0 ? Math.min(100, Math.max(0, (currentTime / duration) * 100)) : 0;

  return (
    <div
      role="region"
      aria-label="Music player"
      className="fixed z-30 left-0 right-0 bottom-[calc(4rem+env(safe-area-inset-bottom,0px))] mx-2 mb-1.5 rounded-2xl border border-tune-border shadow-xl shadow-black/60 md:mx-0 md:mb-0 md:rounded-none md:border-x-0 md:border-b-0 md:shadow-none md:bottom-0 bg-tune-surface/95 backdrop-blur-xl overflow-hidden"
    >
      {/* Mobile mini-player progress strip */}
      <div className="md:hidden h-0.5 w-full bg-zinc-800 overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-purple-500 to-green-400 transition-[width] duration-200"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Mobile Mini Player (< md) */}
      <div
        onClick={() => setIsFullPlayerOpen(true)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setIsFullPlayerOpen(true);
          }
        }}
        className="md:hidden flex items-center gap-3 px-3 h-16 cursor-pointer active:bg-white/5 transition"
      >
        <div className="w-11 h-11 rounded-lg bg-gradient-to-br from-purple-600/30 to-green-500/20 border border-tune-border flex items-center justify-center shrink-0 overflow-hidden">
          {currentTrack?.coverImage ? (
            <img
              src={currentTrack.coverImage}
              alt={currentTrack.title}
              className="w-full h-full object-cover"
            />
          ) : (
            <Music2 className="w-5 h-5 text-purple-300" />
          )}
        </div>

        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-white truncate">
            {currentTrack ? currentTrack.title : 'Ready to play'}
          </p>
          <p
            className={`text-xs truncate ${
              playbackError ? 'text-rose-400' : 'text-zinc-400'
            }`}
          >
            {playbackError
              ? playbackError
              : currentTrack
                ? currentTrack.artist
                : 'Tap to expand player or load audio'}
          </p>
        </div>

        <div
          className="flex items-center gap-1 shrink-0"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={() => toggleLike(currentTrack)}
            aria-label="Favourite track"
            className={`w-10 h-10 rounded-full flex items-center justify-center ${
              isLiked ? 'text-green-400' : 'text-zinc-400'
            }`}
          >
            <Heart className={`w-5 h-5 ${isLiked ? 'fill-current' : ''}`} />
          </button>

          <button
            type="button"
            onClick={togglePlay}
            aria-label={isPlaying ? 'Pause' : 'Play'}
            className="w-10 h-10 rounded-full bg-white text-black flex items-center justify-center active:scale-95 transition"
          >
            {isBuffering ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : isPlaying ? (
              <Pause className="w-5 h-5 fill-current" />
            ) : (
              <Play className="w-5 h-5 fill-current ml-0.5" />
            )}
          </button>
        </div>
      </div>

      {/* Desktop Fixed Player Bar (>= md) */}
      <div className="hidden md:grid grid-cols-3 items-center gap-4 px-5 h-20">
        {/* Left: Track info */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setIsFullPlayerOpen(true)}
            aria-label="Expand player"
            className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-600/30 to-green-500/20 border border-tune-border flex items-center justify-center shrink-0 overflow-hidden hover:border-purple-500/50 transition"
          >
            {currentTrack?.coverImage ? (
              <img
                src={currentTrack.coverImage}
                alt={currentTrack.title}
                className="w-full h-full object-cover"
              />
            ) : (
              <Music2 className="w-5 h-5 text-purple-300" />
            )}
          </button>

          <div className="min-w-0">
            <p className="text-sm font-semibold text-white truncate flex items-center gap-1.5">
              <span className="truncate">
                {currentTrack ? currentTrack.title : 'No track selected'}
              </span>
              {currentTrack?.streamType === 'preview' && (
                <span className="shrink-0 px-1.5 py-0.5 rounded text-[9px] font-semibold bg-purple-500/20 text-purple-300 border border-purple-500/30">
                  30s Preview
                </span>
              )}
              {playbackError && (
                <AlertCircle
                  className="w-4 h-4 text-rose-400 shrink-0"
                  title={playbackError}
                />
              )}
            </p>
            <p
              className={`text-xs truncate ${
                playbackError ? 'text-rose-400' : 'text-zinc-400'
              }`}
            >
              {playbackError
                ? playbackError
                : currentTrack
                  ? currentTrack.artist
                  : 'Open player to load audio or wait for Phase 4 catalog'}
            </p>
          </div>

          <button
            type="button"
            onClick={() => toggleLike(currentTrack)}
            aria-label="Toggle favourite"
            className={`p-2 rounded-full transition shrink-0 ${
              isLiked ? 'text-green-400' : 'text-zinc-400 hover:text-white'
            }`}
          >
            <Heart className={`w-4 h-4 ${isLiked ? 'fill-current' : ''}`} />
          </button>
        </div>

        {/* Center: Playback controls & seekable progress */}
        <div className="flex flex-col items-center gap-1.5 max-w-lg w-full mx-auto">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={toggleShuffle}
              aria-label="Toggle shuffle"
              className={`p-1.5 rounded-full transition ${
                isShuffle ? 'text-green-400' : 'text-zinc-400 hover:text-white'
              }`}
            >
              <Shuffle className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={prevTrack}
              aria-label="Previous track"
              className="p-1.5 text-zinc-300 hover:text-white transition"
            >
              <SkipBack className="w-5 h-5 fill-current" />
            </button>

            <button
              type="button"
              onClick={togglePlay}
              aria-label={isPlaying ? 'Pause' : 'Play'}
              className="w-9 h-9 rounded-full bg-white text-black flex items-center justify-center hover:scale-105 active:scale-95 transition"
            >
              {isBuffering ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : isPlaying ? (
                <Pause className="w-4 h-4 fill-current" />
              ) : (
                <Play className="w-4 h-4 fill-current ml-0.5" />
              )}
            </button>

            <button
              type="button"
              onClick={() => nextTrack({ auto: false })}
              aria-label="Next track"
              className="p-1.5 text-zinc-300 hover:text-white transition"
            >
              <SkipForward className="w-5 h-5 fill-current" />
            </button>

            <button
              type="button"
              onClick={cycleRepeat}
              aria-label={`Repeat mode: ${repeatMode}`}
              className={`p-1.5 rounded-full transition ${
                repeatMode !== 'off'
                  ? 'text-purple-400'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <RepeatIcon className="w-4 h-4" />
            </button>
          </div>

          <div className="w-full flex items-center gap-2 text-[11px] text-zinc-400 tabular-nums">
            <span className="w-9 text-right">{formatDuration(currentTime)}</span>
            <input
              type="range"
              min="0"
              max={duration || 0}
              step="0.5"
              value={Math.min(currentTime, duration || 0)}
              disabled={!currentTrack || duration <= 0}
              onChange={(e) => seek(Number(e.target.value))}
              aria-label="Playback progress"
              className="flex-1 h-1 accent-purple-500 cursor-pointer disabled:opacity-40 disabled:cursor-default bg-zinc-700 rounded-lg"
            />
            <span className="w-9">{formatDuration(duration)}</span>
          </div>
        </div>

        {/* Right: Queue, Volume, Expand */}
        <div className="flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={() => setIsFullPlayerOpen(true)}
            aria-label="Open queue and expanded player"
            className="relative p-2 rounded-lg text-zinc-400 hover:text-white hover:bg-white/5 transition"
          >
            <ListMusic className="w-4 h-4" />
            {queue.length > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-purple-600 text-[10px] font-bold text-white flex items-center justify-center">
                {queue.length}
              </span>
            )}
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleMute}
              aria-label={isMuted ? 'Unmute' : 'Mute'}
              className="p-1.5 text-zinc-400 hover:text-white transition"
            >
              {isMuted || volume === 0 ? (
                <VolumeX className="w-4 h-4" />
              ) : (
                <Volume2 className="w-4 h-4" />
              )}
            </button>
            <input
              type="range"
              min="0"
              max="1"
              step="0.01"
              value={isMuted ? 0 : volume}
              onChange={(e) => setVolume(Number(e.target.value))}
              aria-label="Volume"
              className="w-24 h-1 accent-green-500 cursor-pointer bg-zinc-700 rounded-lg"
            />
          </div>

          <button
            type="button"
            onClick={() => setIsFullPlayerOpen(true)}
            aria-label="Expand full-screen player"
            className="p-2 rounded-lg text-zinc-400 hover:text-white hover:bg-white/5 transition"
          >
            <Maximize2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

import { useRef, useState } from 'react';
import {
  ChevronDown,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Shuffle,
  Repeat,
  Repeat1,
  Heart,
  ListMusic,
  Music2,
  Loader2,
  Trash2,
  X,
  Upload,
  Volume2,
  VolumeX,
  AlertCircle,
  FolderPlus,
  UserPlus,
  UserCheck,
} from 'lucide-react';
import { useUI } from '../../context/UIContext';
import { useLibrary } from '../../context/LibraryContext';
import { useAudioPlayer, useAudioTime } from '../../hooks/useAudioPlayer';
import { formatDuration } from '../../utils/formatTime';

export default function FullScreenPlayer() {
  const { isFullPlayerOpen, setIsFullPlayerOpen } = useUI();
  const {
    isTrackLiked,
    toggleLike,
    openAddToPlaylist,
    isArtistFollowed,
    toggleFollowArtist,
  } = useLibrary();
  const { currentTime, duration } = useAudioTime();
  const {
    queue,
    currentIndex,
    currentTrack,
    isPlaying,
    isBuffering,
    volume,
    isMuted,
    isShuffle,
    repeatMode,
    playbackError,
    togglePlay,
    nextTrack,
    prevTrack,
    seek,
    setVolume,
    toggleMute,
    toggleShuffle,
    cycleRepeat,
    jumpToQueueIndex,
    removeFromQueue,
    clearQueue,
    loadLocalFiles,
  } = useAudioPlayer();

  const [showQueue, setShowQueue] = useState(false);
  const fileInputRef = useRef(null);

  if (!isFullPlayerOpen) return null;

  const isLiked = isTrackLiked(currentTrack);
  const isFollowing = isArtistFollowed(currentTrack?.artist);
  const RepeatIcon = repeatMode === 'one' ? Repeat1 : Repeat;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Expanded music player"
      className="fixed inset-0 z-[60] bg-gradient-to-b from-[#1a132c] via-tune-bg to-black flex flex-col pt-safe pb-safe animate-slideUp"
    >
      {/* Hidden local audio picker for instant Phase 3 player testing */}
      <input
        ref={fileInputRef}
        type="file"
        accept="audio/*"
        multiple
        onChange={(e) => {
          loadLocalFiles(e.target.files);
          e.target.value = '';
        }}
        className="hidden"
      />

      {/* Top header */}
      <div className="flex items-center justify-between px-5 h-16 shrink-0">
        <button
          type="button"
          onClick={() => setIsFullPlayerOpen(false)}
          aria-label="Collapse player"
          className="w-11 h-11 rounded-full flex items-center justify-center text-zinc-300 hover:text-white hover:bg-white/10 transition"
        >
          <ChevronDown className="w-6 h-6" />
        </button>

        <div className="text-center min-w-0 px-2">
          <p className="text-[11px] uppercase tracking-widest text-purple-300 font-semibold">
            {showQueue ? 'Playback Queue' : 'Now Playing'}
          </p>
          <p className="text-xs text-zinc-400 truncate">
            {currentTrack?.source || 'TuneFlow Audio Engine'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowQueue((prev) => !prev)}
          aria-label="Toggle queue view"
          className={`relative w-11 h-11 rounded-full flex items-center justify-center transition ${
            showQueue
              ? 'bg-purple-600/30 text-purple-300'
              : 'text-zinc-300 hover:text-white hover:bg-white/10'
          }`}
        >
          <ListMusic className="w-5 h-5" />
          {queue.length > 0 && (
            <span className="absolute top-1.5 right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-purple-600 text-[10px] font-bold text-white flex items-center justify-center">
              {queue.length}
            </span>
          )}
        </button>
      </div>

      {/* Body: Artwork or Queue */}
      <div className="flex-1 min-h-0 overflow-y-auto px-6 py-4 flex flex-col items-center justify-center max-w-lg w-full mx-auto">
        {showQueue ? (
          <div className="w-full h-full flex flex-col">
            <div className="flex items-center justify-between gap-2 mb-4">
              <h2 className="text-base font-bold text-white">
                Up Next ({queue.length})
              </h2>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-purple-600/25 border border-purple-500/40 text-purple-200 hover:bg-purple-600/35 transition"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Add Audio</span>
                </button>
                {queue.length > 0 && (
                  <button
                    type="button"
                    onClick={clearQueue}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium bg-white/5 text-zinc-300 hover:text-rose-400 transition"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Clear</span>
                  </button>
                )}
              </div>
            </div>

            {queue.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center text-zinc-400 text-sm px-4 gap-3">
                <ListMusic className="w-10 h-10 text-purple-400/60" />
                <p>Your queue is currently empty.</p>
                <p className="text-xs text-zinc-500">
                  Load local audio files to test playback right away, or wait for Phase 4 legal
                  catalog streams.
                </p>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold bg-gradient-to-r from-purple-600 to-green-500 text-white"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Load Local Audio Files</span>
                </button>
              </div>
            ) : (
              <ul className="space-y-2 pb-6">
                {queue.map((item, idx) => {
                  const active = idx === currentIndex;
                  return (
                    <li
                      key={`${item.id || item._id || idx}-${idx}`}
                      className={`flex items-center gap-3 px-3 py-2.5 rounded-xl border transition ${
                        active
                          ? 'bg-purple-600/20 border-purple-500/40'
                          : 'bg-tune-surface border-tune-border hover:border-zinc-700'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => jumpToQueueIndex(idx)}
                        className="flex-1 min-w-0 text-left"
                      >
                        <p
                          className={`text-sm font-medium truncate ${
                            active ? 'text-purple-300' : 'text-white'
                          }`}
                        >
                          {item.title}
                        </p>
                        <p className="text-xs text-zinc-400 truncate">{item.artist}</p>
                      </button>

                      {item.duration > 0 && (
                        <span className="text-xs text-zinc-400 tabular-nums">
                          {formatDuration(item.duration)}
                        </span>
                      )}

                      <button
                        type="button"
                        onClick={() => removeFromQueue(idx)}
                        aria-label={`Remove ${item.title} from queue`}
                        className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-400 hover:bg-white/5 transition"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        ) : (
          <div className="w-full flex flex-col items-center">
            {/* Large album artwork */}
            <div className="w-full max-w-[300px] sm:max-w-[320px] aspect-square rounded-3xl bg-gradient-to-br from-purple-600/30 via-tune-surface to-green-500/20 border border-tune-border shadow-2xl shadow-purple-950/50 flex items-center justify-center overflow-hidden mb-6 relative">
              {currentTrack?.coverImage ? (
                <img
                  src={currentTrack.coverImage}
                  alt={currentTrack.title}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="flex flex-col items-center gap-3 px-6 text-center">
                  <Music2 className="w-16 h-16 text-purple-300/60" />
                  {!currentTrack && (
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold bg-white/10 hover:bg-white/15 border border-white/15 text-zinc-100 transition"
                    >
                      <Upload className="w-3.5 h-3.5 text-green-400" />
                      <span>Test with Local Audio</span>
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Playback error banner */}
            {playbackError && (
              <div className="w-full mb-4 flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-200 text-xs">
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                <span className="flex-1">{playbackError}</span>
              </div>
            )}

            {/* Song & artist info + Actions */}
            <div className="w-full flex items-center justify-between gap-3 mb-5">
              <div className="min-w-0 flex-1">
                <h2 className="text-xl font-bold text-white truncate">
                  {currentTrack ? currentTrack.title : 'Ready to Stream'}
                </h2>
                <div className="flex items-center gap-2 mt-0.5">
                  <p className="text-sm text-zinc-400 truncate">
                    {currentTrack
                      ? `${currentTrack.artist}${currentTrack.album && currentTrack.album !== 'Single' ? ` · ${currentTrack.album}` : ''}${currentTrack.releaseYear ? ` (${currentTrack.releaseYear})` : ''}`
                      : 'Load a local audio file or search songs'}
                  </p>
                  {currentTrack?.artist && currentTrack.source !== 'Local File' && (
                    <button
                      type="button"
                      onClick={() => toggleFollowArtist(currentTrack.artist)}
                      className={`shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold border transition ${
                        isFollowing
                          ? 'bg-purple-600/25 border-purple-500/40 text-purple-200'
                          : 'bg-white/5 border-white/10 text-zinc-300 hover:text-white'
                      }`}
                    >
                      {isFollowing ? (
                        <>
                          <UserCheck className="w-3 h-3" />
                          <span>Following</span>
                        </>
                      ) : (
                        <>
                          <UserPlus className="w-3 h-3" />
                          <span>Follow</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
                {currentTrack?.license && (
                  <p className="text-[11px] text-green-400 mt-1 truncate">
                    License:{' '}
                    {currentTrack.licenseUrl ? (
                      <a
                        href={currentTrack.licenseUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="underline hover:text-green-300"
                      >
                        {currentTrack.license}
                      </a>
                    ) : (
                      currentTrack.license
                    )}
                    {currentTrack.source ? ` · ${currentTrack.source}` : ''}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-1 shrink-0">
                {currentTrack && currentTrack.source !== 'Local File' && (
                  <button
                    type="button"
                    onClick={() => openAddToPlaylist(currentTrack)}
                    aria-label="Add to playlist"
                    className="w-11 h-11 rounded-full flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/10 transition"
                  >
                    <FolderPlus className="w-5 h-5" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => toggleLike(currentTrack)}
                  aria-label={isLiked ? 'Unlike song' : 'Like song'}
                  className={`w-11 h-11 rounded-full flex items-center justify-center transition ${
                    isLiked
                      ? 'text-green-400 bg-green-500/10'
                      : 'text-zinc-400 hover:text-white hover:bg-white/10'
                  }`}
                >
                  <Heart className={`w-6 h-6 ${isLiked ? 'fill-current' : ''}`} />
                </button>
              </div>
            </div>

            {/* Seekable progress bar */}
            <div className="w-full space-y-1.5 mb-5">
              <input
                type="range"
                min="0"
                max={duration || 0}
                step="0.5"
                value={Math.min(currentTime, duration || 0)}
                disabled={!currentTrack || duration <= 0}
                onChange={(e) => seek(Number(e.target.value))}
                aria-label="Playback progress"
                className="w-full h-1.5 accent-purple-500 cursor-pointer disabled:opacity-40 disabled:cursor-default bg-zinc-700 rounded-lg"
              />
              <div className="flex justify-between text-xs text-zinc-400 tabular-nums">
                <span>{formatDuration(currentTime)}</span>
                <span>{formatDuration(duration)}</span>
              </div>
            </div>

            {/* Touch-friendly playback controls */}
            <div className="w-full flex items-center justify-between max-w-xs mb-5">
              <button
                type="button"
                onClick={toggleShuffle}
                aria-label="Shuffle"
                className={`w-11 h-11 rounded-full flex items-center justify-center transition ${
                  isShuffle ? 'text-green-400' : 'text-zinc-400 hover:text-white'
                }`}
              >
                <Shuffle className="w-5 h-5" />
              </button>

              <button
                type="button"
                onClick={prevTrack}
                aria-label="Previous"
                className="w-12 h-12 rounded-full flex items-center justify-center text-white hover:bg-white/10 transition"
              >
                <SkipBack className="w-7 h-7 fill-current" />
              </button>

              <button
                type="button"
                onClick={togglePlay}
                aria-label={isPlaying ? 'Pause' : 'Play'}
                className="w-16 h-16 rounded-full bg-white text-black flex items-center justify-center shadow-xl hover:scale-105 active:scale-95 transition"
              >
                {isBuffering ? (
                  <Loader2 className="w-7 h-7 animate-spin" />
                ) : isPlaying ? (
                  <Pause className="w-7 h-7 fill-current" />
                ) : (
                  <Play className="w-7 h-7 fill-current ml-1" />
                )}
              </button>

              <button
                type="button"
                onClick={() => nextTrack({ auto: false })}
                aria-label="Next"
                className="w-12 h-12 rounded-full flex items-center justify-center text-white hover:bg-white/10 transition"
              >
                <SkipForward className="w-7 h-7 fill-current" />
              </button>

              <button
                type="button"
                onClick={cycleRepeat}
                aria-label={`Repeat: ${repeatMode}`}
                className={`w-11 h-11 rounded-full flex items-center justify-center transition ${
                  repeatMode !== 'off'
                    ? 'text-purple-400'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                <RepeatIcon className="w-5 h-5" />
              </button>
            </div>

            {/* Volume slider */}
            <div className="w-full max-w-xs flex items-center gap-3">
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
                className="flex-1 h-1 accent-green-500 cursor-pointer bg-zinc-700 rounded-lg"
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

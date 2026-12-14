import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useUI } from './UIContext';
import { useLibrary } from './LibraryContext';

const AudioPlayerContext = createContext(null);
const AudioTimeContext = createContext(null);

const VOLUME_STORAGE_KEY = 'tuneflow_volume';

function getInitialVolume() {
  try {
    const saved = localStorage.getItem(VOLUME_STORAGE_KEY);
    if (saved !== null) {
      const parsed = Number(saved);
      if (Number.isFinite(parsed) && parsed >= 0 && parsed <= 1) return parsed;
    }
  } catch {
    // Ignore storage access errors in private browsing modes
  }
  return 0.8;
}

function getMediaErrorMessage(mediaError) {
  if (!mediaError) return 'Unable to play this audio source.';
  switch (mediaError.code) {
    case MediaError.MEDIA_ERR_ABORTED:
      return 'Audio playback was interrupted.';
    case MediaError.MEDIA_ERR_NETWORK:
      return 'Network error interrupted audio streaming. Check your connection.';
    case MediaError.MEDIA_ERR_DECODE:
      return 'This audio file could not be decoded by your browser.';
    case MediaError.MEDIA_ERR_SRC_NOT_SUPPORTED:
      return 'Audio source is unavailable or format is unsupported.';
    default:
      return 'Playback failed for this track.';
  }
}

export function AudioPlayerProvider({ children }) {
  const { showToast } = useUI();
  const { recordPlay } = useLibrary();

  const audioRef = useRef(null);
  const objectUrlsRef = useRef([]);
  const lastRecordedTrackIdRef = useRef(null);

  const [queue, setQueue] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(-1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolumeState] = useState(getInitialVolume);
  const [isMuted, setIsMuted] = useState(false);
  const [isShuffle, setIsShuffle] = useState(false);
  const [repeatMode, setRepeatMode] = useState('off'); // 'off' | 'all' | 'one'
  const [playbackError, setPlaybackError] = useState(null);

  const currentTrack =
    currentIndex >= 0 && currentIndex < queue.length ? queue[currentIndex] : null;

  // Keep latest state in refs so native Audio & MediaSession event listeners never read stale closures
  const stateRef = useRef({
    queue,
    currentIndex,
    isShuffle,
    repeatMode,
    currentTrack,
  });
  stateRef.current = { queue, currentIndex, isShuffle, repeatMode, currentTrack };

  // Create persistent HTML5 Audio element once
  if (!audioRef.current && typeof Audio !== 'undefined') {
    audioRef.current = new Audio();
    audioRef.current.preload = 'metadata';
  }

  const attemptPlay = useCallback(async (trackOverride = null) => {
    const audio = audioRef.current;
    if (!audio || !audio.src) return;
    try {
      setPlaybackError(null);
      await audio.play();
      const activeTrack = trackOverride || stateRef.current.currentTrack;
      const trackKey = activeTrack?.id || activeTrack?._id;
      if (activeTrack && trackKey && lastRecordedTrackIdRef.current !== trackKey) {
        lastRecordedTrackIdRef.current = trackKey;
        recordPlay(activeTrack);
      }
    } catch (err) {
      if (err?.name === 'AbortError') return; // Rapid track switch; safe to ignore
      const message =
        err?.name === 'NotAllowedError'
          ? 'Browser blocked playback. Tap Play to start audio.'
          : 'Could not start playback for this track.';
      setIsPlaying(false);
      setIsBuffering(false);
      setPlaybackError(message);
      showToast(message, 'info');
    }
  }, [recordPlay, showToast]);

  const loadAndPlayIndex = useCallback(
    (nextQueue, nextIndex, shouldAutoplay = true) => {
      const audio = audioRef.current;
      const track = nextQueue[nextIndex];
      if (!audio || !track) return;

      if (!track.audioUrl || track.isPlayable === false) {
        const msg = `"${track.title}" is metadata-only (${track.source || 'Catalog'}) and has no authorized audio stream.`;
        showToast(msg, 'info');
        return;
      }

      setPlaybackError(null);
      setCurrentTime(0);
      setDuration(Number.isFinite(track.duration) ? track.duration : 0);
      setIsBuffering(true);
      setCurrentIndex(nextIndex);

      if (audio.src !== track.audioUrl) {
        audio.src = track.audioUrl;
        audio.load();
      } else {
        audio.currentTime = 0;
      }

      if (shouldAutoplay) {
        attemptPlay(track);
      }
    },
    [attemptPlay, showToast]
  );

  const playTrack = useCallback(
    (track, trackList = null) => {
      if (!track) return;
      if (!track.audioUrl || track.isPlayable === false) {
        showToast(
          `"${track.title}" is metadata-only (${track.source || 'Catalog'}) — no authorized audio stream is available.`,
          'info'
        );
        return;
      }

      if (Array.isArray(trackList) && trackList.length > 0) {
        const playableList = trackList.filter(
          (item) => Boolean(item?.audioUrl && item.isPlayable !== false)
        );
        const foundIndex = playableList.findIndex(
          (item) => (item.id || item._id) === (track.id || track._id)
        );
        const finalQueue = foundIndex >= 0 ? playableList : [track, ...playableList];
        const startIndex = foundIndex >= 0 ? foundIndex : 0;
        setQueue(finalQueue);
        loadAndPlayIndex(finalQueue, startIndex, true);
        return;
      }

      const existingIdx = queue.findIndex(
        (item) => (item.id || item._id) === (track.id || track._id)
      );
      if (existingIdx >= 0) {
        loadAndPlayIndex(queue, existingIdx, true);
      } else {
        const nextQueue = [...queue, track];
        setQueue(nextQueue);
        loadAndPlayIndex(nextQueue, nextQueue.length - 1, true);
      }
    },
    [queue, loadAndPlayIndex]
  );

  const playQueue = useCallback(
    (trackList, startIndex = 0) => {
      if (!Array.isArray(trackList) || trackList.length === 0) {
        showToast('No playable tracks in this collection yet.', 'info');
        return;
      }
      const safeIndex = Math.max(0, Math.min(startIndex, trackList.length - 1));
      setQueue(trackList);
      loadAndPlayIndex(trackList, safeIndex, true);
    },
    [loadAndPlayIndex, showToast]
  );

  const addToQueue = useCallback(
    (track) => {
      if (!track) return;
      const { queue: prevQueue, currentIndex: idx } = stateRef.current;
      const next = [...prevQueue, track];
      setQueue(next);

      if (idx === -1) {
        const audio = audioRef.current;
        if (audio && track.audioUrl) {
          audio.src = track.audioUrl;
          audio.load();
        }
        setCurrentIndex(0);
        setDuration(Number.isFinite(track.duration) ? track.duration : 0);
      }
      showToast(`Added "${track.title}" to queue`, 'success');
    },
    [showToast]
  );

  const playNextInQueue = useCallback(
    (track) => {
      if (!track) return;
      const { queue: prevQueue, currentIndex: idx } = stateRef.current;
      if (prevQueue.length === 0 || idx < 0) {
        const next = [track];
        setQueue(next);
        loadAndPlayIndex(next, 0, true);
      } else {
        const copy = [...prevQueue];
        copy.splice(idx + 1, 0, track);
        setQueue(copy);
      }
      showToast(`"${track.title}" will play next`, 'success');
    },
    [loadAndPlayIndex, showToast]
  );

  const removeFromQueue = useCallback(
    (indexToRemove) => {
      const { queue: prevQueue, currentIndex: prevIdx } = stateRef.current;
      if (indexToRemove < 0 || indexToRemove >= prevQueue.length) return;

      const next = prevQueue.filter((_, idx) => idx !== indexToRemove);
      setQueue(next);

      if (next.length === 0) {
        const audio = audioRef.current;
        if (audio) {
          audio.pause();
          audio.removeAttribute('src');
          audio.load();
        }
        setCurrentIndex(-1);
        setIsPlaying(false);
        setIsBuffering(false);
        setCurrentTime(0);
        setDuration(0);
        setPlaybackError(null);
        return;
      }

      if (indexToRemove < prevIdx) {
        setCurrentIndex(prevIdx - 1);
      } else if (indexToRemove === prevIdx) {
        const clamped = Math.min(prevIdx, next.length - 1);
        const wasPlaying = Boolean(audioRef.current && !audioRef.current.paused);
        loadAndPlayIndex(next, clamped, wasPlaying);
      }
    },
    [loadAndPlayIndex]
  );

  const clearQueue = useCallback(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
    }
    setQueue([]);
    setCurrentIndex(-1);
    setIsPlaying(false);
    setIsBuffering(false);
    setCurrentTime(0);
    setDuration(0);
    setPlaybackError(null);
  }, []);

  const jumpToQueueIndex = useCallback(
    (index) => {
      if (index < 0 || index >= queue.length) return;
      loadAndPlayIndex(queue, index, true);
    },
    [queue, loadAndPlayIndex]
  );

  const togglePlay = useCallback(() => {
    const audio = audioRef.current;
    if (!currentTrack || !audio) {
      showToast('Select a track or load audio files in the player to start.', 'info');
      return;
    }
    if (audio.paused) {
      attemptPlay();
    } else {
      audio.pause();
    }
  }, [currentTrack, attemptPlay, showToast]);

  const nextTrack = useCallback(
    (options = { auto: false }) => {
      const { queue: q, currentIndex: idx, isShuffle: shuffle, repeatMode: repeat } =
        stateRef.current;
      if (q.length === 0) {
        if (!options.auto) showToast('Queue is empty.', 'info');
        return;
      }

      if (options.auto && repeat === 'one') {
        const audio = audioRef.current;
        if (audio) {
          audio.currentTime = 0;
          attemptPlay();
        }
        return;
      }

      let nextIdx = idx + 1;

      if (shuffle && q.length > 1) {
        let candidate = idx;
        while (candidate === idx) {
          candidate = Math.floor(Math.random() * q.length);
        }
        nextIdx = candidate;
      } else if (nextIdx >= q.length) {
        if (repeat === 'all' || !options.auto) {
          nextIdx = 0;
        } else {
          // Reached end of queue with repeat off
          setIsPlaying(false);
          setCurrentTime(0);
          return;
        }
      }

      loadAndPlayIndex(q, nextIdx, true);
    },
    [attemptPlay, loadAndPlayIndex, showToast]
  );

  const prevTrack = useCallback(() => {
    const audio = audioRef.current;
    const { queue: q, currentIndex: idx, repeatMode: repeat } = stateRef.current;
    if (q.length === 0) {
      showToast('Queue is empty.', 'info');
      return;
    }

    // Standard music-player UX: restart current song if more than 3 seconds elapsed
    if (audio && audio.currentTime > 3) {
      audio.currentTime = 0;
      setCurrentTime(0);
      return;
    }

    let prevIdx = idx - 1;
    if (prevIdx < 0) {
      prevIdx = repeat === 'all' ? q.length - 1 : 0;
    }
    loadAndPlayIndex(q, prevIdx, true);
  }, [loadAndPlayIndex, showToast]);

  const seek = useCallback((timeSeconds) => {
    const audio = audioRef.current;
    if (!audio || !Number.isFinite(timeSeconds)) return;
    const maxDuration = Number.isFinite(audio.duration) ? audio.duration : 0;
    const clamped = Math.max(0, Math.min(timeSeconds, maxDuration || timeSeconds));
    audio.currentTime = clamped;
    setCurrentTime(clamped);
  }, []);

  const setVolume = useCallback((nextVolume) => {
    const clamped = Math.max(0, Math.min(1, Number(nextVolume)));
    setVolumeState(clamped);
    if (clamped > 0) setIsMuted(false);
    try {
      localStorage.setItem(VOLUME_STORAGE_KEY, String(clamped));
    } catch {
      // Ignore storage errors
    }
  }, []);

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => !prev);
  }, []);

  const toggleShuffle = useCallback(() => {
    setIsShuffle((prev) => !prev);
  }, []);

  const cycleRepeat = useCallback(() => {
    setRepeatMode((prev) => (prev === 'off' ? 'all' : prev === 'all' ? 'one' : 'off'));
  }, []);

  // Allows users to load local audio files from their device to test playback/queue in Phase 3
  const loadLocalFiles = useCallback(
    (fileList) => {
      const files = Array.from(fileList || []).filter(
        (file) =>
          file.type.startsWith('audio/') ||
          /\.(mp3|wav|ogg|m4a|aac|flac|opus|webm)$/i.test(file.name)
      );
      if (files.length === 0) {
        showToast('Please select valid audio files (MP3, WAV, OGG, M4A).', 'info');
        return;
      }

      const localTracks = files.map((file, idx) => {
        const objectUrl = URL.createObjectURL(file);
        objectUrlsRef.current.push(objectUrl);
        const cleanTitle = file.name.replace(/\.[^/.]+$/, '');
        return {
          id: `local-${Date.now()}-${idx}`,
          title: cleanTitle,
          artist: 'Local Device Audio',
          album: 'Local Files',
          coverImage: null,
          audioUrl: objectUrl,
          duration: 0,
          genre: 'Local',
          source: 'Local File',
          license: 'Personal Device File',
        };
      });

      const { queue: prevQueue, currentIndex: idx } = stateRef.current;
      const startIdx = prevQueue.length;
      const combined = [...prevQueue, ...localTracks];
      setQueue(combined);
      if (idx === -1) {
        loadAndPlayIndex(combined, startIdx, true);
      }
      showToast(`Added ${localTracks.length} local track(s) to queue`, 'success');
    },
    [loadAndPlayIndex, showToast]
  );

  // Sync volume & mute to HTML5 Audio element
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = isMuted ? 0 : volume;
    audio.muted = isMuted;
  }, [volume, isMuted]);

  // Attach native HTML5 Audio event listeners once
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const handleTimeUpdate = () => setCurrentTime(audio.currentTime || 0);
    const handleLoadedMetadata = () => {
      if (Number.isFinite(audio.duration)) setDuration(audio.duration);
    };
    const handlePlay = () => {
      setIsPlaying(true);
      setIsBuffering(false);
    };
    const handlePause = () => setIsPlaying(false);
    const handleWaiting = () => setIsBuffering(true);
    const handleStalled = () => setIsBuffering(true);
    const handleCanPlay = () => {
      setIsBuffering(false);
      setPlaybackError(null);
    };
    const handleEnded = () => nextTrack({ auto: true });
    const handleError = () => {
      const msg = getMediaErrorMessage(audio.error);
      setIsPlaying(false);
      setIsBuffering(false);
      setPlaybackError(msg);
      showToast(msg, 'info');
    };

    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('loadedmetadata', handleLoadedMetadata);
    audio.addEventListener('play', handlePlay);
    audio.addEventListener('pause', handlePause);
    audio.addEventListener('waiting', handleWaiting);
    audio.addEventListener('stalled', handleStalled);
    audio.addEventListener('canplay', handleCanPlay);
    audio.addEventListener('ended', handleEnded);
    audio.addEventListener('error', handleError);

    return () => {
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
      audio.removeEventListener('play', handlePlay);
      audio.removeEventListener('pause', handlePause);
      audio.removeEventListener('waiting', handleWaiting);
      audio.removeEventListener('stalled', handleStalled);
      audio.removeEventListener('canplay', handleCanPlay);
      audio.removeEventListener('ended', handleEnded);
      audio.removeEventListener('error', handleError);
    };
  }, [nextTrack, showToast]);

  // Revoke any created ObjectURLs on unmount
  useEffect(() => {
    return () => {
      objectUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
      objectUrlsRef.current = [];
      if (audioRef.current) {
        audioRef.current.pause();
      }
    };
  }, []);

  // Media Session API for mobile background/lock-screen controls
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    const ms = navigator.mediaSession;

    if (currentTrack && typeof window !== 'undefined' && 'MediaMetadata' in window) {
      ms.metadata = new window.MediaMetadata({
        title: currentTrack.title || 'TuneFlow Track',
        artist: currentTrack.artist || 'Unknown Artist',
        album: currentTrack.album || 'TuneFlow',
        artwork: currentTrack.coverImage
          ? [{ src: currentTrack.coverImage, sizes: '512x512', type: 'image/jpeg' }]
          : [],
      });
    } else {
      ms.metadata = null;
    }

    ms.playbackState = isPlaying ? 'playing' : 'paused';
  }, [currentTrack, isPlaying]);

  useEffect(() => {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    const ms = navigator.mediaSession;

    const handlers = [
      ['play', () => attemptPlay()],
      ['pause', () => audioRef.current?.pause()],
      ['previoustrack', () => prevTrack()],
      ['nexttrack', () => nextTrack({ auto: false })],
      [
        'seekto',
        (details) => {
          if (typeof details.seekTime === 'number') seek(details.seekTime);
        },
      ],
      [
        'seekbackward',
        (details) => {
          const offset = details.seekOffset || 10;
          seek((audioRef.current?.currentTime || 0) - offset);
        },
      ],
      [
        'seekforward',
        (details) => {
          const offset = details.seekOffset || 10;
          seek((audioRef.current?.currentTime || 0) + offset);
        },
      ],
    ];

    handlers.forEach(([action, handler]) => {
      try {
        ms.setActionHandler(action, handler);
      } catch {
        // Unsupported action on this browser/OS
      }
    });

    return () => {
      handlers.forEach(([action]) => {
        try {
          ms.setActionHandler(action, null);
        } catch {
          // Ignore cleanup errors
        }
      });
    };
  }, [attemptPlay, prevTrack, nextTrack, seek]);

  // Keep MediaSession position bar synced when supported
  useEffect(() => {
    if (
      typeof navigator === 'undefined' ||
      !('mediaSession' in navigator) ||
      typeof navigator.mediaSession.setPositionState !== 'function'
    ) {
      return;
    }
    if (!currentTrack || !Number.isFinite(duration) || duration <= 0) return;

    try {
      navigator.mediaSession.setPositionState({
        duration,
        playbackRate: audioRef.current?.playbackRate || 1,
        position: Math.min(currentTime, duration),
      });
    } catch {
      // Ignore invalid position errors during transitions
    }
  }, [currentTrack, currentTime, duration]);

  const value = useMemo(
    () => ({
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
      playTrack,
      playQueue,
      addToQueue,
      playNextInQueue,
      removeFromQueue,
      clearQueue,
      jumpToQueueIndex,
      togglePlay,
      nextTrack,
      prevTrack,
      seek,
      setVolume,
      toggleMute,
      toggleShuffle,
      cycleRepeat,
      loadLocalFiles,
    }),
    [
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
      playTrack,
      playQueue,
      addToQueue,
      playNextInQueue,
      removeFromQueue,
      clearQueue,
      jumpToQueueIndex,
      togglePlay,
      nextTrack,
      prevTrack,
      seek,
      setVolume,
      toggleMute,
      toggleShuffle,
      cycleRepeat,
      loadLocalFiles,
    ]
  );

  const timeValue = useMemo(
    () => ({ currentTime, duration }),
    [currentTime, duration]
  );

  return (
    <AudioPlayerContext.Provider value={value}>
      <AudioTimeContext.Provider value={timeValue}>
        {children}
      </AudioTimeContext.Provider>
    </AudioPlayerContext.Provider>
  );
}

export function useAudioPlayer() {
  const ctx = useContext(AudioPlayerContext);
  if (!ctx) throw new Error('useAudioPlayer must be used inside AudioPlayerProvider');
  return ctx;
}

export function useAudioTime() {
  const ctx = useContext(AudioTimeContext);
  if (!ctx) throw new Error('useAudioTime must be used inside AudioPlayerProvider');
  return ctx;
}

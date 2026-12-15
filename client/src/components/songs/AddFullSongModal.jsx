import { useEffect, useState } from 'react';
import { X, Upload, Loader2, Music } from 'lucide-react';
import { GENRES, LANGUAGES } from '../../utils/genres';
import {
  createCustomSong,
  fetchUploadConfig,
  uploadAudioToCloudinary,
} from '../../services/musicService';
import { getApiErrorMessage } from '../../services/api';
import { useUI } from '../../context/UIContext';

export default function AddFullSongModal({ isOpen, onClose, onCreated }) {
  const { showToast } = useUI();

  const [title, setTitle] = useState('');
  const [artist, setArtist] = useState('');
  const [album, setAlbum] = useState('');
  const [language, setLanguage] = useState('Hindi');
  const [genre, setGenre] = useState('Hindi Songs');
  const [releaseYear, setReleaseYear] = useState('');
  const [coverImage, setCoverImage] = useState('');
  const [audioUrl, setAudioUrl] = useState('');
  const [duration, setDuration] = useState(0);

  const [uploadConfig, setUploadConfig] = useState({ cloudinaryConfigured: false });
  const [uploadingFile, setUploadingFile] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    fetchUploadConfig().then(setUploadConfig);
  }, [isOpen]);

  if (!isOpen) return null;

  const handleClose = () => {
    setError('');
    onClose?.();
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!uploadConfig.cloudinaryConfigured) {
      setError('Cloudinary is not configured in server .env. Paste a direct MP3 URL below instead.');
      return;
    }

    setError('');
    setUploadingFile(true);
    try {
      const uploaded = await uploadAudioToCloudinary(
        file,
        uploadConfig.cloudName,
        uploadConfig.uploadPreset
      );
      setAudioUrl(uploaded.audioUrl);
      if (uploaded.duration > 0) setDuration(uploaded.duration);
      if (!title.trim()) {
        setTitle(file.name.replace(/\.[^/.]+$/, ''));
      }
      showToast('MP3 uploaded to Cloudinary! Fill details and save.', 'success');
    } catch (err) {
      setError(err.message || 'Audio upload failed.');
    } finally {
      setUploadingFile(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim() || !artist.trim() || !audioUrl.trim()) {
      setError('Song title, singer/artist, and full MP3 URL are required.');
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      const created = await createCustomSong({
        title: title.trim(),
        artist: artist.trim(),
        album: album.trim() || 'Single',
        language: language === 'all' ? null : language,
        genre,
        releaseYear: releaseYear ? Number(releaseYear) : null,
        coverImage: coverImage.trim() || null,
        audioUrl: audioUrl.trim(),
        duration,
      });

      showToast(`Added full track "${created.title}"!`, 'success');
      setTitle('');
      setArtist('');
      setAlbum('');
      setReleaseYear('');
      setCoverImage('');
      setAudioUrl('');
      setDuration(0);
      onCreated?.(created);
      onClose?.();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not save full song.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Add full-length MP3 song"
      className="fixed inset-0 z-[60] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl bg-tune-elevated border border-tune-border p-6 shadow-2xl animate-slideUp space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-green-500/20 border border-green-500/30 flex items-center justify-center text-green-300">
              <Music className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">Add Full-Length Song</h2>
              <p className="text-xs text-zinc-400">
                Save an authorized MP3 or Cloudinary audio URL to play full 3–5 min tracks
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/5 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {uploadConfig.cloudinaryConfigured && (
          <label className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-dashed border-purple-500/50 bg-purple-600/10 text-sm font-semibold text-purple-200 cursor-pointer hover:bg-purple-600/20 transition">
            {uploadingFile ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Upload className="w-4 h-4" />
            )}
            <span>
              {uploadingFile ? 'Uploading MP3 to Cloudinary...' : 'Upload MP3 File to Cloudinary'}
            </span>
            <input
              type="file"
              accept="audio/*"
              disabled={uploadingFile}
              onChange={handleFileUpload}
              className="hidden"
            />
          </label>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="song-title" className="block text-xs font-medium text-zinc-300 mb-1">
                Song Title *
              </label>
              <input
                id="song-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Tum Hi Ho (Personal Cover)"
                className="w-full h-10 px-3 rounded-xl bg-tune-bg border border-tune-border text-sm text-white focus:outline-none focus:border-purple-500"
              />
            </div>

            <div>
              <label htmlFor="song-artist" className="block text-xs font-medium text-zinc-300 mb-1">
                Singer / Artist *
              </label>
              <input
                id="song-artist"
                type="text"
                value={artist}
                onChange={(e) => setArtist(e.target.value)}
                placeholder="e.g. Arijit Singh"
                className="w-full h-10 px-3 rounded-xl bg-tune-bg border border-tune-border text-sm text-white focus:outline-none focus:border-purple-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="song-album" className="block text-xs font-medium text-zinc-300 mb-1">
                Album
              </label>
              <input
                id="song-album"
                type="text"
                value={album}
                onChange={(e) => setAlbum(e.target.value)}
                placeholder="Single"
                className="w-full h-10 px-3 rounded-xl bg-tune-bg border border-tune-border text-sm text-white focus:outline-none focus:border-purple-500"
              />
            </div>

            <div>
              <label htmlFor="song-language" className="block text-xs font-medium text-zinc-300 mb-1">
                Language
              </label>
              <select
                id="song-language"
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-tune-bg border border-tune-border text-sm text-white focus:outline-none focus:border-purple-500"
              >
                {LANGUAGES.filter((l) => l.id !== 'all').map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="song-year" className="block text-xs font-medium text-zinc-300 mb-1">
                Release Year
              </label>
              <input
                id="song-year"
                type="number"
                min="1900"
                max="2030"
                value={releaseYear}
                onChange={(e) => setReleaseYear(e.target.value)}
                placeholder="2024"
                className="w-full h-10 px-3 rounded-xl bg-tune-bg border border-tune-border text-sm text-white focus:outline-none focus:border-purple-500"
              />
            </div>
          </div>

          <div>
            <label htmlFor="song-genre" className="block text-xs font-medium text-zinc-300 mb-1">
              Category
            </label>
            <select
              id="song-genre"
              value={genre}
              onChange={(e) => setGenre(e.target.value)}
              className="w-full h-10 px-3 rounded-xl bg-tune-bg border border-tune-border text-sm text-white focus:outline-none focus:border-purple-500"
            >
              {GENRES.map((g) => (
                <option key={g.id} value={g.name}>
                  {g.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="song-audio-url" className="block text-xs font-medium text-zinc-300 mb-1">
              Full MP3 / Cloudinary Audio URL *
            </label>
            <input
              id="song-audio-url"
              type="url"
              value={audioUrl}
              onChange={(e) => setAudioUrl(e.target.value)}
              placeholder="https://res.cloudinary.com/.../song.mp3"
              className="w-full h-10 px-3 rounded-xl bg-tune-bg border border-tune-border text-sm text-white focus:outline-none focus:border-purple-500"
            />
          </div>

          <div>
            <label htmlFor="song-cover-url" className="block text-xs font-medium text-zinc-300 mb-1">
              Cover Image URL (optional)
            </label>
            <input
              id="song-cover-url"
              type="url"
              value={coverImage}
              onChange={(e) => setCoverImage(e.target.value)}
              placeholder="https://..."
              className="w-full h-10 px-3 rounded-xl bg-tune-bg border border-tune-border text-sm text-white focus:outline-none focus:border-purple-500"
            />
          </div>

          {error && (
            <p role="alert" className="text-xs text-rose-400">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={handleClose}
              className="px-4 py-2 rounded-full text-sm font-medium text-zinc-300 hover:bg-white/5"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || uploadingFile}
              className="px-5 py-2 rounded-full text-sm font-semibold bg-gradient-to-r from-purple-600 to-green-500 text-white disabled:opacity-60 inline-flex items-center gap-2"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{submitting ? 'Verifying & Saving...' : 'Save Full Song'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

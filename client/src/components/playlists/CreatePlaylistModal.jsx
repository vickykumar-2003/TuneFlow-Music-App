import { useState } from 'react';
import { X, ListPlus, Loader2 } from 'lucide-react';
import { useUI } from '../../context/UIContext';
import { useLibrary } from '../../context/LibraryContext';

export default function CreatePlaylistModal() {
  const { isCreatePlaylistOpen, setIsCreatePlaylistOpen } = useUI();
  const { createPlaylist } = useLibrary();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!isCreatePlaylistOpen) return null;

  const handleClose = () => {
    setError('');
    setName('');
    setDescription('');
    setIsCreatePlaylistOpen(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Please enter a playlist name.');
      return;
    }
    setSubmitting(true);
    const created = await createPlaylist({ name, description });
    setSubmitting(false);
    if (created) {
      handleClose();
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Create playlist"
      className="fixed inset-0 z-[60] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div className="w-full max-w-md rounded-2xl bg-tune-elevated border border-tune-border p-6 shadow-2xl animate-slideUp">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-purple-600/20 border border-purple-500/30 flex items-center justify-center text-purple-300">
              <ListPlus className="w-5 h-5" />
            </div>
            <h2 className="text-lg font-bold text-white">New Playlist</h2>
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

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="playlist-name" className="block text-xs font-medium text-zinc-300 mb-1.5">
              Playlist name
            </label>
            <input
              id="playlist-name"
              type="text"
              maxLength={60}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError('');
              }}
              placeholder="e.g. Late Night Synth"
              autoFocus
              className="w-full h-11 px-3.5 rounded-xl bg-tune-bg border border-tune-border text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-purple-500 transition"
            />
            {error && <p className="text-xs text-rose-400 mt-1">{error}</p>}
          </div>

          <div>
            <label htmlFor="playlist-desc" className="block text-xs font-medium text-zinc-300 mb-1.5">
              Description (optional)
            </label>
            <textarea
              id="playlist-desc"
              rows={3}
              maxLength={200}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What mood or vibe is this playlist for?"
              className="w-full px-3.5 py-2.5 rounded-xl bg-tune-bg border border-tune-border text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-purple-500 transition resize-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={handleClose}
              className="px-4 py-2.5 rounded-full text-sm font-medium text-zinc-300 hover:text-white hover:bg-white/5 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 rounded-full text-sm font-semibold bg-gradient-to-r from-purple-600 to-green-500 text-white hover:opacity-95 active:scale-[0.98] disabled:opacity-60 transition inline-flex items-center gap-2"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{submitting ? 'Creating...' : 'Create Playlist'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

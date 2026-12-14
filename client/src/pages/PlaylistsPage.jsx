import { useNavigate } from 'react-router-dom';
import { ListMusic, Plus } from 'lucide-react';
import { useUI } from '../context/UIContext';
import { useAuth } from '../context/AuthContext';
import { useLibrary } from '../context/LibraryContext';
import MediaCard from '../components/cards/MediaCard';
import EmptyState from '../components/ui/EmptyState';
import { SkeletonCard } from '../components/ui/SkeletonCard';

export default function PlaylistsPage() {
  const navigate = useNavigate();
  const { setIsCreatePlaylistOpen } = useUI();
  const { isAuthenticated } = useAuth();
  const { playlists, isLibraryLoading } = useLibrary();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
            Playlists
          </h1>
          <p className="text-sm text-zinc-400 mt-1">
            Create, rename, and organize your personal collections.
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            isAuthenticated ? setIsCreatePlaylistOpen(true) : navigate('/auth')
          }
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-sm font-semibold bg-gradient-to-r from-purple-600 to-green-500 text-white hover:opacity-95 transition"
        >
          <Plus className="w-4 h-4" />
          <span>{isAuthenticated ? 'Create Playlist' : 'Sign In to Create'}</span>
        </button>
      </div>

      {!isAuthenticated ? (
        <EmptyState
          icon={ListMusic}
          title="Sign in to build and save playlists"
          description="Your personal playlists are saved securely in MongoDB so you can access them on any phone or computer."
          actionLabel="Sign In / Register"
          onAction={() => navigate('/auth')}
        />
      ) : isLibraryLoading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      ) : playlists.length > 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {playlists.map((pl) => {
            const plId = pl.id || pl._id;
            return (
              <MediaCard
                key={plId}
                title={pl.name}
                subtitle={pl.description || `${(pl.songs || []).length} tracks`}
                image={pl.coverImage}
                badge="Playlist"
                onClick={() => navigate(`/playlists/${plId}`)}
              />
            );
          })}
        </div>
      ) : (
        <EmptyState
          icon={ListMusic}
          title="No playlists created yet"
          description="Build your first custom playlist now and add your favourite legal tracks."
          actionLabel="Create Playlist"
          onAction={() => setIsCreatePlaylistOpen(true)}
        />
      )}
    </div>
  );
}

import Sidebar from './Sidebar';
import TopBar from './TopBar';
import MobileNav from './MobileNav';
import PlayerBar from '../player/PlayerBar';
import FullScreenPlayer from '../player/FullScreenPlayer';
import CreatePlaylistModal from '../playlists/CreatePlaylistModal';
import AddToPlaylistModal from '../playlists/AddToPlaylistModal';
import OfflineBanner from '../pwa/OfflineBanner';
import InstallPromptBanner from '../pwa/InstallPromptBanner';
import Toast from '../ui/Toast';
import { useUI } from '../../context/UIContext';

export default function AppShell({ children }) {
  const { toast, dismissToast } = useUI();

  return (
    <div className="h-screen w-full overflow-hidden bg-tune-bg text-zinc-100 flex flex-col">
      {/* Main desktop row: Sidebar + Content */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        <Sidebar />

        <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
          <OfflineBanner />
          <TopBar />

          {/* Main scrollable page area; extra bottom padding clears mobile floating mini player + nav or desktop player bar */}
          <main className="flex-1 overflow-y-auto overflow-x-hidden px-4 sm:px-6 lg:px-8 pt-5 pb-[calc(9.5rem+env(safe-area-inset-bottom,0px))] md:pb-28">
            <div className="max-w-7xl mx-auto">
              <InstallPromptBanner />
              {children}
            </div>
          </main>
        </div>
      </div>

      {/* Persistent Player Bar (Desktop bottom fixed / Mobile mini player above MobileNav) */}
      <PlayerBar />

      {/* Mobile Bottom Navigation */}
      <MobileNav />

      {/* Modals & Overlays */}
      <FullScreenPlayer />
      <CreatePlaylistModal />
      <AddToPlaylistModal />
      <Toast toast={toast} onDismiss={dismissToast} />
    </div>
  );
}

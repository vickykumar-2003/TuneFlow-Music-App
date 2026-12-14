import { Download, Share, X, Smartphone } from 'lucide-react';
import { usePWAInstall } from '../../hooks/usePWAInstall';

export default function InstallPromptBanner() {
  const {
    shouldShowBanner,
    canInstallPrompt,
    isIOSBanner,
    triggerInstall,
    dismissInstallBanner,
  } = usePWAInstall();

  if (!shouldShowBanner) return null;

  return (
    <div className="mb-5 rounded-2xl bg-gradient-to-r from-purple-900/50 via-tune-elevated to-green-900/30 border border-purple-500/40 px-4 py-3.5 flex flex-wrap items-center justify-between gap-3 animate-slideUp">
      <div className="flex items-center gap-3 min-w-0 flex-1">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-600 to-green-500 flex items-center justify-center shrink-0">
          <Smartphone className="w-5 h-5 text-white" />
        </div>
        <div className="min-w-0">
          <p className="text-sm font-bold text-white">Install TuneFlow App</p>
          {isIOSBanner ? (
            <p className="text-xs text-zinc-300 flex items-center gap-1 flex-wrap">
              <span>Tap</span>
              <Share className="w-3.5 h-3.5 text-purple-300 inline" />
              <span>Share, then &ldquo;Add to Home Screen&rdquo; for full-screen app mode.</span>
            </p>
          ) : (
            <p className="text-xs text-zinc-300 truncate">
              Add TuneFlow to your home screen for quick launch and standalone playback.
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {canInstallPrompt && (
          <button
            type="button"
            onClick={triggerInstall}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-gradient-to-r from-purple-600 to-green-500 text-white hover:opacity-95 transition"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Install</span>
          </button>
        )}

        <button
          type="button"
          onClick={dismissInstallBanner}
          aria-label="Dismiss install banner"
          className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 transition"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

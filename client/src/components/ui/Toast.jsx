import { CheckCircle2, Info, X } from 'lucide-react';

export default function Toast({ toast, onDismiss }) {
  if (!toast) return null;

  const isSuccess = toast.type === 'success';
  const Icon = isSuccess ? CheckCircle2 : Info;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed z-50 bottom-[calc(9rem+env(safe-area-inset-bottom,0px))] md:bottom-24 left-1/2 -translate-x-1/2 w-[calc(100%-2rem)] max-w-sm animate-slideUp"
    >
      <div className="flex items-center gap-3 rounded-xl bg-tune-elevated/95 backdrop-blur-md border border-tune-border px-4 py-3 shadow-2xl shadow-black/60">
        <Icon
          className={`w-5 h-5 shrink-0 ${
            isSuccess ? 'text-green-400' : 'text-purple-400'
          }`}
        />
        <p className="text-sm text-zinc-100 flex-1">{toast.message}</p>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="p-1 rounded-lg text-zinc-400 hover:text-white hover:bg-white/5 transition"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

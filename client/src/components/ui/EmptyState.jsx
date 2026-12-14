export default function EmptyState({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
}) {
  return (
    <div className="rounded-2xl border border-dashed border-tune-border bg-tune-surface/60 px-6 py-10 text-center flex flex-col items-center justify-center gap-3">
      {Icon && (
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-purple-500/20 to-green-500/20 border border-purple-500/30 flex items-center justify-center text-purple-300">
          <Icon className="w-6 h-6" />
        </div>
      )}
      <div className="space-y-1 max-w-md">
        <h3 className="text-base font-semibold text-zinc-100">{title}</h3>
        <p className="text-sm text-zinc-400 leading-relaxed">{description}</p>
      </div>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-1 inline-flex items-center justify-center px-4 py-2 rounded-full text-sm font-semibold bg-gradient-to-r from-purple-600 to-green-500 text-white hover:opacity-95 active:scale-[0.98] transition"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

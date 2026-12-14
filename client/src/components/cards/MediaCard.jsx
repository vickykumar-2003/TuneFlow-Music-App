import { memo } from 'react';
import { Play, Music2 } from 'lucide-react';

function MediaCard({
  title,
  subtitle,
  image,
  round = false,
  badge,
  onClick,
  onPlay,
}) {
  return (
    <div
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={(e) => {
        if (onClick && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          onClick();
        }
      }}
      className={`group rounded-2xl bg-tune-card/90 border border-tune-border/70 hover:border-purple-500/40 hover:bg-tune-elevated/90 p-3.5 transition duration-200 ${
        onClick ? 'cursor-pointer' : ''
      }`}
    >
      <div className="relative mb-3">
        <div
          className={`w-full aspect-square overflow-hidden bg-gradient-to-br from-purple-900/50 via-tune-elevated to-green-900/40 flex items-center justify-center ${
            round ? 'rounded-full' : 'rounded-xl'
          }`}
        >
          {image ? (
            <img
              src={image}
              alt={title}
              loading="lazy"
              decoding="async"
              className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
            />
          ) : (
            <Music2 className="w-10 h-10 text-purple-300/70" />
          )}
        </div>

        {badge && (
          <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-black/70 text-green-400 border border-green-500/30 backdrop-blur-sm">
            {badge}
          </span>
        )}

        {onPlay && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onPlay();
            }}
            aria-label={`Play ${title}`}
            className="absolute bottom-2 right-2 w-10 h-10 rounded-full bg-green-500 text-black flex items-center justify-center shadow-lg shadow-black/50 opacity-100 md:opacity-0 md:translate-y-1 md:group-hover:opacity-100 md:group-hover:translate-y-0 hover:scale-105 active:scale-95 transition"
          >
            <Play className="w-5 h-5 fill-current ml-0.5" />
          </button>
        )}
      </div>

      <h3
        className={`text-sm font-semibold text-zinc-100 truncate ${
          round ? 'text-center' : ''
        }`}
      >
        {title}
      </h3>
      {subtitle && (
        <p
          className={`text-xs text-zinc-400 truncate mt-0.5 ${
            round ? 'text-center' : ''
          }`}
        >
          {subtitle}
        </p>
      )}
    </div>
  );
}

export default memo(MediaCard);

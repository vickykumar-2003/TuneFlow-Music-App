import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';

export default function SectionHeader({ title, subtitle, actionTo, actionLabel = 'See all' }) {
  return (
    <div className="flex items-end justify-between gap-4 mb-4">
      <div className="min-w-0">
        <h2 className="text-lg sm:text-xl font-bold tracking-tight text-white truncate">
          {title}
        </h2>
        {subtitle && (
          <p className="text-xs sm:text-sm text-zinc-400 mt-0.5 truncate">{subtitle}</p>
        )}
      </div>
      {actionTo && (
        <Link
          to={actionTo}
          className="shrink-0 inline-flex items-center gap-1 text-xs sm:text-sm font-medium text-purple-400 hover:text-purple-300 transition"
        >
          <span>{actionLabel}</span>
          <ChevronRight className="w-4 h-4" />
        </Link>
      )}
    </div>
  );
}

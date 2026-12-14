import { Radio } from 'lucide-react';

export default function PageLoader() {
  return (
    <div className="min-h-[45vh] flex flex-col items-center justify-center gap-3 text-zinc-400">
      <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-purple-600/30 to-green-500/20 border border-purple-500/30 flex items-center justify-center animate-pulse">
        <Radio className="w-6 h-6 text-purple-300" />
      </div>
      <p className="text-xs sm:text-sm font-medium">Loading TuneFlow...</p>
    </div>
  );
}

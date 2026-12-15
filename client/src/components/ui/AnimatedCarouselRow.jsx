import { useRef } from 'react';
import { motion } from 'framer-motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';

/**
 * Reusable horizontal carousel row with snap-scrolling, staggered spring
 * entrance animations, hover/tap motion, and optional desktop arrow controls.
 */
export default function AnimatedCarouselRow({
  items = [],
  renderItem,
  getKey,
  itemClassName = 'w-[152px] sm:w-[176px] md:w-[188px]',
  showControls = true,
}) {
  const trackRef = useRef(null);

  const scrollByAmount = (direction) => {
    const el = trackRef.current;
    if (!el) return;
    const distance = Math.max(240, Math.round(el.clientWidth * 0.75));
    el.scrollBy({
      left: direction * distance,
      behavior: 'smooth',
    });
  };

  if (!items || items.length === 0) return null;

  return (
    <div className="relative group/carousel">
      {showControls && items.length > 2 && (
        <>
          <button
            type="button"
            onClick={() => scrollByAmount(-1)}
            aria-label="Scroll left"
            className="hidden md:flex items-center justify-center w-9 h-9 rounded-full bg-tune-elevated/90 border border-tune-border text-zinc-200 hover:text-white hover:border-purple-500/60 shadow-lg opacity-0 group-hover/carousel:opacity-100 focus:opacity-100 transition-opacity absolute left-1 top-1/2 -translate-y-1/2 z-20 backdrop-blur-md"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => scrollByAmount(1)}
            aria-label="Scroll right"
            className="hidden md:flex items-center justify-center w-9 h-9 rounded-full bg-tune-elevated/90 border border-tune-border text-zinc-200 hover:text-white hover:border-purple-500/60 shadow-lg opacity-0 group-hover/carousel:opacity-100 focus:opacity-100 transition-opacity absolute right-1 top-1/2 -translate-y-1/2 z-20 backdrop-blur-md"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </>
      )}

      <div
        ref={trackRef}
        className="flex items-stretch gap-3.5 sm:gap-4 overflow-x-auto snap-x snap-mandatory scroll-smooth no-scrollbar py-1 px-0.5"
      >
        {items.map((item, idx) => {
          const key = getKey ? getKey(item, idx) : item?.id || item?._id || idx;
          const delay = Math.min(idx * 0.04, 0.28);

          return (
            <motion.div
              key={key}
              initial={{ opacity: 0, x: 30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{
                type: 'spring',
                stiffness: 260,
                damping: 24,
                delay,
              }}
              whileHover={{ scale: 1.04, y: -4 }}
              whileTap={{ scale: 0.96 }}
              className={`shrink-0 snap-start ${itemClassName}`}
            >
              {renderItem(item, idx)}
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

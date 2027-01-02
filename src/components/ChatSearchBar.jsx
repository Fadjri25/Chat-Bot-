import { useEffect, useRef } from 'react';
import { ChevronDown, ChevronUp, Search, X } from 'lucide-react';

export default function ChatSearchBar({
  query,
  onQueryChange,
  matchCount,
  activeIndex,
  onPrev,
  onNext,
  onClose,
}) {
  const inputRef = useRef(null);

  useEffect(() => {
    inputRef.current?.focus();
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'Enter' && matchCount > 0) {
        if (e.shiftKey) {
          onNext();
        } else {
          onPrev();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [matchCount, onPrev, onNext, onClose]);

  const countLabel =
    query.trim().length === 0
      ? ''
      : matchCount === 0
        ? '0/0'
        : `${activeIndex + 1}/${matchCount}`;

  return (
    <div className="animate-message absolute inset-x-0 top-0 z-30 flex items-center gap-2 px-3 pt-[max(0.5rem,env(safe-area-inset-top))] pb-2 md:static md:border-b md:border-[#222e35] md:bg-[#202c33] md:px-4 md:py-2.5">
      <div className="flex min-w-0 flex-1 items-center gap-2 rounded-full border border-white/10 bg-[#1f2428]/95 px-3.5 py-2 shadow-lg backdrop-blur-md md:border-0 md:bg-[#2a3942] md:shadow-none md:backdrop-blur-none">
        <Search className="h-4 w-4 shrink-0 text-[#8696a0]" />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          placeholder="Cari pesan..."
          className="min-w-0 flex-1 bg-transparent text-base text-[#e9edef] placeholder-[#8696a0] outline-none sm:text-[14.5px]"
        />
        {countLabel && (
          <span className="shrink-0 text-xs font-medium text-[#8696a0] tabular-nums">
            {countLabel}
          </span>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-0.5 rounded-full border border-white/10 bg-[#1f2428]/95 p-1 shadow-lg backdrop-blur-md md:border-0 md:bg-transparent md:p-0 md:shadow-none md:backdrop-blur-none">
        <button
          type="button"
          onClick={onPrev}
          disabled={matchCount === 0}
          title="Hasil sebelumnya"
          aria-label="Hasil sebelumnya"
          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-[#e9edef] transition hover:bg-white/10 active:scale-95 disabled:opacity-35"
        >
          <ChevronUp className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={onNext}
          disabled={matchCount === 0}
          title="Hasil berikutnya"
          aria-label="Hasil berikutnya"
          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-[#e9edef] transition hover:bg-white/10 active:scale-95 disabled:opacity-35"
        >
          <ChevronDown className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={onClose}
          title="Tutup pencarian"
          aria-label="Tutup pencarian"
          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-[#aebac1] transition hover:bg-white/10 hover:text-[#e9edef] active:scale-95"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

import { useState } from 'react';
import { ChevronLeft, Phone, Video } from 'lucide-react';

export default function Header({
  isTyping,
  statusText,
  displayName = 'Ahyeon',
  onOpenContactInfo,
  onVideoCallClick,
  onCallClick,
}) {
  const [imgError, setImgError] = useState(false);
  const displayStatus = statusText || (isTyping ? 'mengetik...' : 'online');
  const isTypingStatus = displayStatus === 'mengetik...';

  return (
    <>
      {/* Mobile Floating Pill Header (< md) */}
      <header className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-center gap-2 px-3 pt-[max(0.5rem,env(safe-area-inset-top))] pb-2 select-none md:hidden">
        <button
          type="button"
          onClick={onOpenContactInfo}
          title="Info kontak"
          aria-label="Buka info kontak"
          className="pointer-events-auto flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/10 bg-[#1f2428]/85 text-[#e9edef] backdrop-blur-md transition active:scale-95"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>

        <button
          type="button"
          onClick={onOpenContactInfo}
          aria-label={`Info kontak ${displayName}`}
          className="pointer-events-auto flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 rounded-full border border-white/10 bg-[#1f2428]/85 px-2.5 py-1.5 text-left backdrop-blur-md transition active:scale-[0.99]"
        >
          <div className="relative flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#374248]">
            {!imgError ? (
              <img
                src="/ahyeon.jpg"
                alt={displayName}
                onError={() => setImgError(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#00a884] to-[#005c4b] text-xs font-semibold text-[#e9edef]">
                {(displayName || 'A').charAt(0).toUpperCase()}
              </div>
            )}
          </div>

          <div className="min-w-0 flex-1 leading-tight">
            <h1 className="truncate text-[14.5px] font-medium text-[#e9edef]">
              {displayName}
            </h1>
            <p
              className={`truncate text-[11px] ${
                isTypingStatus ? 'text-[#00a884]' : 'text-[#aebac1]'
              }`}
            >
              {displayStatus}
            </p>
          </div>
        </button>

        <div className="pointer-events-auto flex shrink-0 items-center gap-0.5 rounded-full border border-white/10 bg-[#1f2428]/85 px-2 py-1 backdrop-blur-md">
          <button
            type="button"
            onClick={onVideoCallClick}
            title="Video call"
            aria-label="Video call"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-[#e9edef] transition active:scale-95"
          >
            <Video className="h-[18px] w-[18px]" />
          </button>
          <button
            type="button"
            onClick={onCallClick}
            title="Voice call"
            aria-label="Voice call"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-[#e9edef] transition active:scale-95"
          >
            <Phone className="h-[17px] w-[17px]" />
          </button>
        </div>
      </header>

      {/* Desktop WhatsApp Web Header (>= md) */}
      <header className="z-10 hidden items-center justify-between border-b border-[#222e35] bg-[#202c33] px-4 py-2.5 select-none md:flex">
        <button
          type="button"
          onClick={onOpenContactInfo}
          aria-label={`Info kontak ${displayName}`}
          className="flex cursor-pointer items-center gap-3 text-left transition hover:opacity-90"
        >
          <div className="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#374248]">
            {!imgError ? (
              <img
                src="/ahyeon.jpg"
                alt={displayName}
                onError={() => setImgError(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#00a884] to-[#005c4b] text-sm font-semibold text-[#e9edef]">
                {(displayName || 'A').charAt(0).toUpperCase()}
              </div>
            )}
          </div>

          <div className="leading-tight">
            <h1 className="text-[15px] font-medium text-[#e9edef]">
              {displayName}
            </h1>
            <p
              className={`text-xs ${
                isTypingStatus ? 'text-[#00a884]' : 'text-[#8696a0]'
              }`}
            >
              {displayStatus}
            </p>
          </div>
        </button>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onVideoCallClick}
            title="Video call"
            aria-label="Video call"
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-[#aebac1] transition hover:bg-[#374248]/60 hover:text-[#e9edef] active:scale-95"
          >
            <Video className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={onCallClick}
            title="Voice call"
            aria-label="Voice call"
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-[#aebac1] transition hover:bg-[#374248]/60 hover:text-[#e9edef] active:scale-95"
          >
            <Phone className="h-[18px] w-[18px]" />
          </button>
        </div>
      </header>
    </>
  );
}

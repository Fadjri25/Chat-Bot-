import { useEffect, useState } from 'react';
import {
  Brain,
  ChevronLeft,
  Phone,
  RotateCcw,
  Video,
  X,
} from 'lucide-react';

export default function Header({
  isTyping,
  isSyncingMemory,
  onSyncMemoryClick,
  onVideoCallClick,
  onCallClick,
  onResetClick,
}) {
  const [imgError, setImgError] = useState(false);
  const [isAvatarOpen, setIsAvatarOpen] = useState(false);

  useEffect(() => {
    if (!isAvatarOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setIsAvatarOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isAvatarOpen]);

  return (
    <>
      {/* Mobile Floating Pill Header (< md) */}
      <header className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-center gap-2 px-3 pt-[max(0.5rem,env(safe-area-inset-top))] pb-2 select-none md:hidden">
        <button
          type="button"
          onClick={() => setIsAvatarOpen(false)}
          title="Kembali"
          aria-label="Kembali"
          className="pointer-events-auto flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/10 bg-[#1f2428]/85 text-[#e9edef] backdrop-blur-md transition active:scale-95"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>

        <div className="pointer-events-auto flex min-w-0 flex-1 items-center gap-2.5 rounded-full border border-white/10 bg-[#1f2428]/85 px-2.5 py-1.5 backdrop-blur-md">
          <button
            type="button"
            onClick={() => {
              if (!imgError) setIsAvatarOpen(true);
            }}
            title="Lihat foto profil"
            aria-label="Lihat foto profil Ahyeon"
            className="relative flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-full bg-[#374248] transition active:scale-95"
          >
            {!imgError ? (
              <img
                src="/ahyeon.jpg"
                alt="Ahyeon"
                onError={() => setImgError(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#00a884] to-[#005c4b] text-xs font-semibold text-[#e9edef]">
                A
              </div>
            )}
          </button>

          <div className="min-w-0 flex-1 leading-tight">
            <h1 className="truncate text-[14.5px] font-medium text-[#e9edef]">
              Ahyeon
            </h1>
            <p
              className={`truncate text-[11.5px] ${
                isTyping ? 'text-[#00a884]' : 'text-[#aebac1]'
              }`}
            >
              {isTyping ? 'mengetik...' : 'online'}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-0.5">
            <button
              type="button"
              onClick={onSyncMemoryClick}
              disabled={isSyncingMemory}
              title="Sync Memory"
              aria-label="Sync Memory"
              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-[#aebac1] transition hover:text-[#00a884] active:scale-95 disabled:opacity-50"
            >
              <Brain
                className={`h-4 w-4 ${
                  isSyncingMemory ? 'animate-pulse text-[#00a884]' : ''
                }`}
              />
            </button>
            <button
              type="button"
              onClick={onResetClick}
              title="Reset chat"
              aria-label="Reset chat"
              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-[#aebac1] transition hover:text-rose-400 active:scale-95"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>
        </div>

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
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              if (!imgError) setIsAvatarOpen(true);
            }}
            title="Lihat foto profil"
            aria-label="Lihat foto profil Ahyeon"
            className="relative flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-full bg-[#374248] transition hover:opacity-90 active:scale-95"
          >
            {!imgError ? (
              <img
                src="/ahyeon.jpg"
                alt="Ahyeon"
                onError={() => setImgError(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#00a884] to-[#005c4b] text-sm font-semibold text-[#e9edef]">
                A
              </div>
            )}
          </button>

          <div className="leading-tight">
            <h1 className="text-[15px] font-medium text-[#e9edef]">Ahyeon</h1>
            <p
              className={`text-xs ${
                isTyping ? 'text-[#00a884]' : 'text-[#8696a0]'
              }`}
            >
              {isTyping ? 'mengetik...' : 'online'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onSyncMemoryClick}
            disabled={isSyncingMemory}
            title="Sync Memory"
            aria-label="Sync Memory"
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-[#aebac1] transition hover:bg-[#374248]/60 hover:text-[#00a884] active:scale-95 disabled:opacity-50"
          >
            <Brain
              className={`h-[18px] w-[18px] ${
                isSyncingMemory ? 'animate-pulse text-[#00a884]' : ''
              }`}
            />
          </button>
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
          <button
            type="button"
            onClick={onResetClick}
            title="Reset chat"
            aria-label="Reset chat"
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-[#aebac1] transition hover:bg-[#374248]/60 hover:text-rose-400 active:scale-95"
          >
            <RotateCcw className="h-[18px] w-[18px]" />
          </button>
        </div>
      </header>

      {isAvatarOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Foto profil Ahyeon"
          onClick={() => setIsAvatarOpen(false)}
          className="fixed inset-0 z-50 flex flex-col bg-[#0b141a]/95 backdrop-blur-sm"
        >
          <div className="flex items-center justify-between bg-[#111b21]/80 px-5 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3">
            <div className="flex items-center gap-3">
              <img
                src="/ahyeon.jpg"
                alt="Ahyeon"
                className="h-9 w-9 rounded-full object-cover"
              />
              <span className="text-[15px] font-medium text-[#e9edef]">
                Ahyeon
              </span>
            </div>
            <button
              type="button"
              onClick={() => setIsAvatarOpen(false)}
              title="Tutup"
              aria-label="Tutup foto profil"
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-[#aebac1] transition hover:bg-[#374248]/60 hover:text-[#e9edef]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div
            className="flex flex-1 items-center justify-center p-4"
            onClick={() => setIsAvatarOpen(false)}
          >
            <img
              src="/ahyeon.jpg"
              alt="Foto profil Ahyeon"
              onClick={(e) => e.stopPropagation()}
              className="animate-message max-h-[82vh] max-w-[90vw] rounded-lg object-contain shadow-2xl"
            />
          </div>
        </div>
      )}
    </>
  );
}

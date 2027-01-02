import { useEffect, useState } from 'react';
import { CheckCheck, X } from 'lucide-react';

function renderFormattedText(text) {
  const parts = text.split(/(\*[^*]+\*)/g);
  return parts.map((part, index) => {
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return (
        <em key={index} className="italic">
          {part.slice(1, -1)}
        </em>
      );
    }
    return part;
  });
}

export default function MessageBubble({ message, showTail = true }) {
  const isUser = message.sender === 'user';
  const [isImageOpen, setIsImageOpen] = useState(false);
  const [imgError, setImgError] = useState(false);

  const showImage = Boolean(message.imageUrl) && !imgError;

  useEffect(() => {
    if (!isImageOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setIsImageOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isImageOpen]);

  return (
    <>
      <div
        className={`animate-message flex w-full ${
          isUser ? 'justify-end' : 'justify-start'
        }`}
      >
        <div
          className={`relative max-w-[82%] rounded-lg px-3.5 py-2 text-[14.2px] leading-relaxed text-[#e9edef] shadow-[0_1px_0.5px_rgba(11,20,26,0.13)] md:max-w-[70%] ${
            isUser
              ? `${showTail ? 'rounded-tr-none' : ''} bg-[#005c4b]`
              : `${showTail ? 'rounded-tl-none' : ''} bg-[#202c33]`
          }`}
        >
          {/* Small WhatsApp bubble tail (only on first bubble of a burst) */}
          {showTail &&
            (isUser ? (
              <svg
                viewBox="0 0 8 13"
                width="8"
                height="13"
                aria-hidden="true"
                className="pointer-events-none absolute top-0 -right-2 text-[#005c4b]"
              >
                <path
                  fill="currentColor"
                  d="M5.188 1H0v11.193l6.467-8.625C7.526 2.156 6.958 1 5.188 1z"
                />
              </svg>
            ) : (
              <svg
                viewBox="0 0 8 13"
                width="8"
                height="13"
                aria-hidden="true"
                className="pointer-events-none absolute top-0 -left-2 text-[#202c33]"
              >
                <path
                  fill="currentColor"
                  d="M1.533 3.568L8 12.193V1H2.812C1.042 1 .474 2.156 1.533 3.568z"
                />
              </svg>
            ))}

          {showImage && (
            <button
              type="button"
              onClick={() => setIsImageOpen(true)}
              className="mb-2 block w-full cursor-pointer overflow-hidden rounded-lg bg-[#111b21]/50 text-left focus:outline-none"
              aria-label="Lihat foto penuh"
            >
              <img
                src={message.imageUrl}
                alt="PAP dari Ahyeon"
                onError={() => setImgError(true)}
                className="max-h-64 w-full rounded-lg object-cover transition hover:opacity-95"
              />
            </button>
          )}

          <div className="flex flex-wrap items-end justify-end gap-x-3 gap-y-0.5">
            <span className="min-w-0 flex-1 break-words whitespace-pre-wrap">
              {renderFormattedText(message.text)}
            </span>
            <span
              className={`ml-auto flex shrink-0 translate-y-[2px] items-center gap-0.5 text-[11px] leading-none select-none ${
                isUser ? 'text-[#ffffff99]' : 'text-[#8696a0]'
              }`}
            >
              <span>{message.timestamp}</span>
              {isUser && (
                <CheckCheck className="h-[15px] w-[15px] text-[#53bdeb]" />
              )}
            </span>
          </div>
        </div>
      </div>

      {isImageOpen && showImage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Preview foto"
          onClick={() => setIsImageOpen(false)}
          className="fixed inset-0 z-50 flex flex-col bg-[#0b141a]/95 backdrop-blur-sm"
        >
          <div className="flex items-center justify-end bg-[#111b21]/80 px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3">
            <button
              type="button"
              onClick={() => setIsImageOpen(false)}
              title="Tutup"
              aria-label="Tutup preview foto"
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-[#aebac1] transition hover:bg-[#374248]/60 hover:text-[#e9edef]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <div
            className="flex flex-1 items-center justify-center p-4"
            onClick={() => setIsImageOpen(false)}
          >
            <img
              src={message.imageUrl}
              alt="PAP dari Ahyeon"
              onClick={(e) => e.stopPropagation()}
              className="animate-message max-h-[85vh] max-w-[92vw] rounded-lg object-contain shadow-2xl"
            />
          </div>
        </div>
      )}
    </>
  );
}

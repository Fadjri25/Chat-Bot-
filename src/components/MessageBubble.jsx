import { useEffect, useRef, useState } from 'react';
import { Check, CheckCheck, Reply, X } from 'lucide-react';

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

function renderStatusIcon(status) {
  const resolved = status || 'read';
  if (resolved === 'sent') {
    return <Check className="h-[14px] w-[14px] text-[#ffffff99]" />;
  }
  if (resolved === 'delivered') {
    return <CheckCheck className="h-[15px] w-[15px] text-[#ffffff99]" />;
  }
  return <CheckCheck className="h-[15px] w-[15px] text-[#53bdeb]" />;
}

export default function MessageBubble({ message, showTail = true, onReply }) {
  const isUser = message.sender === 'user';
  const [isImageOpen, setIsImageOpen] = useState(false);
  const [imgError, setImgError] = useState(false);
  const [swipeX, setSwipeX] = useState(0);

  const touchStartRef = useRef({ x: 0, y: 0, tracking: false, swiping: false });
  const showImage = Boolean(message.imageUrl) && !imgError;

  useEffect(() => {
    if (!isImageOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setIsImageOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isImageOpen]);

  const handleTouchStart = (e) => {
    if (!onReply || e.touches.length !== 1) return;
    const touch = e.touches[0];
    touchStartRef.current = {
      x: touch.clientX,
      y: touch.clientY,
      tracking: true,
      swiping: false,
    };
  };

  const handleTouchMove = (e) => {
    const state = touchStartRef.current;
    if (!state.tracking || e.touches.length !== 1) return;
    const touch = e.touches[0];
    const dx = touch.clientX - state.x;
    const dy = touch.clientY - state.y;

    if (!state.swiping) {
      if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) {
        state.tracking = false;
        return;
      }
      if (dx > 8) {
        state.swiping = true;
      }
    }

    if (state.swiping && dx > 0) {
      setSwipeX(Math.min(68, dx * 0.72));
    }
  };

  const handleTouchEnd = () => {
    const state = touchStartRef.current;
    if (state.swiping && swipeX >= 42) {
      onReply?.(message);
    }
    touchStartRef.current = { x: 0, y: 0, tracking: false, swiping: false };
    setSwipeX(0);
  };

  const replyLabel =
    message.replyTo?.sender === 'user' ? 'Kamu' : 'Ahyeon';
  const replyIsUser = message.replyTo?.sender === 'user';

  return (
    <>
      <div
        className={`animate-message group relative flex w-full items-center gap-1.5 ${
          isUser ? 'justify-end' : 'justify-start'
        } ${message.reaction ? 'mb-3' : ''}`}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchEnd}
      >
        {/* Swipe-right reply indicator */}
        {swipeX > 12 && (
          <div
            style={{ opacity: Math.min(1, swipeX / 42) }}
            className="pointer-events-none absolute left-1 flex h-7 w-7 items-center justify-center rounded-full bg-[#1f2428]/90 text-[#e9edef] shadow"
          >
            <Reply className="h-3.5 w-3.5" />
          </div>
        )}

        {/* Reply icon button on left for user messages */}
        {isUser && onReply && (
          <button
            type="button"
            onClick={() => onReply(message)}
            title="Balas pesan"
            aria-label="Balas pesan"
            className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#1f2428]/75 text-[#aebac1] opacity-0 transition hover:bg-[#374248] hover:text-[#e9edef] focus:opacity-100 group-hover:opacity-100 active:scale-95"
          >
            <Reply className="h-3.5 w-3.5" />
          </button>
        )}

        <div
          style={{
            transform: swipeX > 0 ? `translateX(${swipeX}px)` : undefined,
            transition: swipeX === 0 ? 'transform 160ms ease-out' : 'none',
          }}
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

          {/* Quoted / replied message preview inside bubble */}
          {message.replyTo?.text && (
            <div
              className={`mb-1.5 overflow-hidden rounded-md border-l-4 px-2.5 py-1.5 text-xs ${
                isUser ? 'bg-[#025144]' : 'bg-[#182229]'
              } ${replyIsUser ? 'border-[#53bdeb]' : 'border-[#00a884]'}`}
            >
              <p
                className={`mb-0.5 text-[11px] font-semibold leading-tight ${
                  replyIsUser ? 'text-[#53bdeb]' : 'text-[#00a884]'
                }`}
              >
                {replyLabel}
              </p>
              <p className="line-clamp-2 break-words leading-snug text-[#d1d7db]/85">
                {message.replyTo.text}
              </p>
            </div>
          )}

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
              {isUser && renderStatusIcon(message.status)}
            </span>
          </div>

          {/* Optional emoji reaction badge */}
          {message.reaction && (
            <span
              aria-label={`Reaksi ${message.reaction}`}
              className={`absolute -bottom-3 z-10 rounded-full border border-white/10 bg-[#202c33] px-1.5 py-0.5 text-xs leading-none shadow select-none ${
                isUser ? 'right-2' : 'left-2'
              }`}
            >
              {message.reaction}
            </span>
          )}
        </div>

        {/* Reply icon button on right for bot messages */}
        {!isUser && onReply && (
          <button
            type="button"
            onClick={() => onReply(message)}
            title="Balas pesan"
            aria-label="Balas pesan"
            className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#1f2428]/75 text-[#aebac1] opacity-0 transition hover:bg-[#374248] hover:text-[#e9edef] focus:opacity-100 group-hover:opacity-100 active:scale-95"
          >
            <Reply className="h-3.5 w-3.5" />
          </button>
        )}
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

import { Fragment, useEffect, useRef } from 'react';
import MessageBubble from './MessageBubble.jsx';
import {
  formatDateDividerLabel,
  getDateKey,
} from '../services/presenceStore.js';

export default function MessageList({
  messages,
  isTyping,
  displayName = 'Ahyeon',
  searchQuery = '',
  activeMatchId = null,
  onReply,
}) {
  const endRef = useRef(null);
  const todayKey = getDateKey(new Date());

  useEffect(() => {
    if (activeMatchId) return;
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping, activeMatchId]);

  useEffect(() => {
    if (!activeMatchId) return;
    const target = document.getElementById(`msg-${activeMatchId}`);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [activeMatchId]);

  const getMessageDateKey = (msg) => {
    if (typeof msg?.createdAt === 'number') {
      return getDateKey(new Date(msg.createdAt));
    }
    return todayKey;
  };

  return (
    <div className="wa-wallpaper chat-scroll flex-1 overflow-y-auto overscroll-contain px-4 pt-[calc(4.75rem+env(safe-area-inset-top))] pb-[calc(4.75rem+env(safe-area-inset-bottom))] sm:px-[8%] md:py-4">
      {messages.length === 0 ? (
        <>
          <div className="mb-4 flex justify-center">
            <span className="rounded-lg bg-[#182229]/90 px-3 py-1 text-[11.5px] font-medium tracking-wide text-[#8696a0] shadow-sm backdrop-blur-sm select-none">
              Hari ini
            </span>
          </div>
          <div className="flex h-[70%] flex-col items-center justify-center text-center">
            <div className="rounded-lg bg-[#182229]/90 px-4 py-2 text-xs text-[#8696a0] shadow-sm">
              Belum ada pesan. Mulai obrolan dengan Ahyeon di bawah.
            </div>
          </div>
        </>
      ) : (
        <div className="flex flex-col pb-3">
          {messages.map((msg, index) => {
            const prevMsg = index > 0 ? messages[index - 1] : null;
            const dateKey = getMessageDateKey(msg);
            const prevDateKey = prevMsg ? getMessageDateKey(prevMsg) : null;
            const showDateDivider = index === 0 || dateKey !== prevDateKey;

            const isSameSender =
              !showDateDivider && prevMsg && prevMsg.sender === msg.sender;
            const isSameMinute =
              isSameSender && prevMsg.timestamp === msg.timestamp;
            const showTail = !isSameMinute;

            const spacingClass =
              showDateDivider
                ? ''
                : isSameMinute
                  ? 'mt-0.5'
                  : isSameSender
                    ? 'mt-2'
                    : 'mt-3.5';

            return (
              <Fragment key={msg.id}>
                {showDateDivider && (
                  <div
                    className={`flex justify-center ${
                      index === 0 ? 'mb-3.5' : 'mt-4 mb-3.5'
                    }`}
                  >
                    <span className="rounded-lg bg-[#182229]/90 px-3 py-1 text-[11.5px] font-medium tracking-wide text-[#8696a0] shadow-sm backdrop-blur-sm select-none">
                      {formatDateDividerLabel(dateKey)}
                    </span>
                  </div>
                )}
                <div className={spacingClass}>
                  <MessageBubble
                    message={msg}
                    showTail={showTail}
                    displayName={displayName}
                    searchQuery={searchQuery}
                    isSearchActiveMatch={Boolean(
                      activeMatchId && msg.id === activeMatchId
                    )}
                    onReply={onReply}
                  />
                </div>
              </Fragment>
            );
          })}

          {isTyping && (
            <div className="animate-message mt-3.5 flex justify-start">
              <div className="relative flex items-center gap-1 rounded-lg rounded-tl-none bg-[#202c33] px-3.5 py-2.5 shadow-[0_1px_0.5px_rgba(11,20,26,0.13)]">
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
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#8696a0] [animation-delay:-0.3s]" />
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#8696a0] [animation-delay:-0.15s]" />
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#8696a0]" />
              </div>
            </div>
          )}

          <div ref={endRef} />
        </div>
      )}
    </div>
  );
}

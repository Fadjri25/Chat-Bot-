import { useEffect, useRef } from 'react';
import MessageBubble from './MessageBubble.jsx';

export default function MessageList({ messages, isTyping }) {
  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  return (
    <div className="wa-wallpaper chat-scroll flex-1 overflow-y-auto overscroll-contain px-4 pt-[calc(4.75rem+env(safe-area-inset-top))] pb-[calc(4.75rem+env(safe-area-inset-bottom))] sm:px-[8%] md:py-4">
      {/* Date Pill */}
      <div className="mb-4 flex justify-center">
        <span className="rounded-lg bg-[#182229] px-3 py-1 text-[11.5px] font-medium tracking-wide text-[#8696a0] uppercase shadow-sm select-none">
          HARI INI
        </span>
      </div>

      {messages.length === 0 ? (
        <div className="flex h-[70%] flex-col items-center justify-center text-center">
          <div className="rounded-lg bg-[#182229]/90 px-4 py-2 text-xs text-[#8696a0] shadow-sm">
            Belum ada pesan. Mulai obrolan dengan Ahyeon di bawah.
          </div>
        </div>
      ) : (
        <div className="flex flex-col pb-3">
          {messages.map((msg, index) => {
            const prevMsg = index > 0 ? messages[index - 1] : null;
            const isSenderChanged = prevMsg && prevMsg.sender !== msg.sender;
            const spacingClass =
              index === 0 ? '' : isSenderChanged ? 'mt-4' : 'mt-2';

            return (
              <div key={msg.id} className={spacingClass}>
                <MessageBubble message={msg} />
              </div>
            );
          })}

          {isTyping && (
            <div className="animate-message mt-4 flex justify-start">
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

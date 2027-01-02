import { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Mic,
  Plus,
  SendHorizontal,
  Smile,
  Square,
  X,
} from 'lucide-react';
import { triggerHaptic } from '../utils/haptics.js';

export default function ChatInput({
  onSendMessage,
  onDummyFeatureClick,
  displayName = 'Ahyeon',
  replyingTo,
  onCancelReply,
  disabled,
}) {
  const [text, setText] = useState('');
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef(null);
  const inputRef = useRef(null);

  const hasText = text.trim().length > 0;

  useEffect(() => {
    if (replyingTo) {
      inputRef.current?.focus();
    }
  }, [replyingTo]);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // Ignore stop errors on unmount
        }
      }
    };
  }, []);

  const stopListening = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore if already stopped
      }
    }
    setIsListening(false);
  };

  const handleToggleMic = () => {
    if (isListening) {
      stopListening();
      return;
    }

    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      onDummyFeatureClick?.(
        'Browser ini belum mendukung Speech-to-Text. Coba gunakan Chrome atau Edge.'
      );
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.lang = 'en-US';
      recognition.interimResults = true;
      recognition.continuous = false;

      recognition.onstart = () => {
        setIsListening(true);
      };

      recognition.onresult = (event) => {
        let transcript = '';
        for (let i = 0; i < event.results.length; i++) {
          transcript += event.results[i][0].transcript;
        }
        setText(transcript);
      };

      recognition.onerror = (event) => {
        if (
          event.error === 'not-allowed' ||
          event.error === 'service-not-allowed'
        ) {
          onDummyFeatureClick?.(
            'Izin mikrofon ditolak. Aktifkan akses mic di browser dulu ya.'
          );
        } else if (event.error === 'no-speech') {
          onDummyFeatureClick?.('Tidak ada suara terdeteksi. Coba lagi ya.');
        } else if (event.error !== 'aborted') {
          onDummyFeatureClick?.('Gagal mengenali suara. Coba lagi sebentar ya.');
        }
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      setIsListening(false);
      onDummyFeatureClick?.('Tidak dapat mengaktifkan mikrofon di browser ini.');
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (isListening) stopListening();
    const trimmed = text.trim();
    if (!trimmed || disabled) return;
    triggerHaptic(10);
    onSendMessage(trimmed);
    setText('');
  };

  const replyIsUser = replyingTo?.sender === 'user';

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex flex-col gap-1.5 px-2.5 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] md:pointer-events-auto md:static md:gap-0 md:bg-[#202c33] md:px-0 md:pt-0 md:pb-0">
      {/* Slim reply quote preview above input pill */}
      {replyingTo && (
        <div className="animate-message pointer-events-auto mx-1 flex items-center gap-2 rounded-2xl border border-white/10 bg-[#1f2428]/95 px-3 py-2 shadow-lg backdrop-blur-md md:mx-0 md:rounded-none md:border-x-0 md:border-t md:border-b-0 md:border-[#2a3942] md:bg-[#202c33] md:px-4 md:shadow-none md:backdrop-blur-none">
          <div
            className={`min-w-0 flex-1 rounded-md border-l-4 bg-[#182229]/90 px-2.5 py-1.5 ${
              replyIsUser ? 'border-[#53bdeb]' : 'border-[#00a884]'
            }`}
          >
            <p
              className={`text-[11.5px] font-semibold leading-tight ${
                replyIsUser ? 'text-[#53bdeb]' : 'text-[#00a884]'
              }`}
            >
              {replyIsUser ? 'Kamu' : displayName}
            </p>
            <p className="truncate text-xs text-[#aebac1]">
              {replyingTo.text}
            </p>
          </div>
          <button
            type="button"
            onClick={onCancelReply}
            title="Batal balas"
            aria-label="Batal balas pesan"
            className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full text-[#aebac1] transition hover:bg-[#374248]/70 hover:text-[#e9edef] active:scale-95"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="flex items-center gap-2 md:px-4 md:py-2.5"
      >
        {/* Left '+' button */}
        <button
          type="button"
          onClick={() => onDummyFeatureClick?.('Segera hadir')}
          title="Tambah / Lampirkan"
          aria-label="Tambah lampiran"
          className="pointer-events-auto flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/10 bg-[#1f2428]/90 text-[#e9edef] backdrop-blur-md transition active:scale-95 md:h-9 md:w-9 md:border-0 md:bg-transparent md:text-[#8696a0] md:backdrop-blur-none md:hover:bg-[#374248]/60 md:hover:text-[#e9edef]"
        >
          <Plus className="h-5 w-5" />
        </button>

        {/* Center elongated input pill */}
        <div className="pointer-events-auto flex min-w-0 flex-1 items-center gap-2 rounded-full border border-white/10 bg-[#1f2428]/90 px-4 py-1.5 backdrop-blur-md md:border-0 md:bg-[#2a3942] md:py-2 md:backdrop-blur-none">
          <input
            ref={inputRef}
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={isListening ? 'Mendengarkan...' : 'Ketik pesan'}
            disabled={disabled}
            className="min-w-0 flex-1 bg-transparent py-1 text-base text-[#e9edef] placeholder-[#aebac1]/80 outline-none disabled:opacity-60 sm:text-[15px] md:py-0 md:text-[#d1d7db] md:placeholder-[#8696a0]"
          />
          <button
            type="button"
            onClick={() => onDummyFeatureClick?.('Segera hadir')}
            title="Emoji / Stiker"
            aria-label="Emoji"
            className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full text-[#aebac1] transition hover:text-[#e9edef] active:scale-95 md:text-[#8696a0]"
          >
            <Smile className="h-5 w-5" />
          </button>
        </div>

        {/* Right Camera button */}
        {!hasText && !isListening && (
          <button
            type="button"
            onClick={() => onDummyFeatureClick?.('Segera hadir')}
            title="Kamera"
            aria-label="Kamera"
            className="pointer-events-auto flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/10 bg-[#1f2428]/90 text-[#e9edef] backdrop-blur-md transition active:scale-95 md:hidden"
          >
            <Camera className="h-5 w-5" />
          </button>
        )}

        {/* Right Mic / Send circular button */}
        {isListening ? (
          <button
            type="button"
            onClick={handleToggleMic}
            title="Berhenti merekam"
            aria-label="Berhenti merekam"
            className="pointer-events-auto flex h-11 w-11 shrink-0 animate-pulse cursor-pointer items-center justify-center rounded-full bg-rose-500/90 text-white shadow-sm transition hover:bg-rose-500 active:scale-95 md:h-10 md:w-10"
          >
            <Square className="h-4 w-4 fill-current" />
          </button>
        ) : hasText ? (
          <button
            type="submit"
            disabled={disabled}
            aria-label="Kirim pesan"
            className="pointer-events-auto flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#00a884] text-[#111b21] shadow-sm transition hover:bg-[#06cf9c] active:scale-95 disabled:opacity-50 md:h-10 md:w-10"
          >
            <SendHorizontal className="h-[19px] w-[19px]" />
          </button>
        ) : (
          <button
            type="button"
            onClick={handleToggleMic}
            title="Rekam suara"
            aria-label="Rekam suara"
            className="pointer-events-auto flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/10 bg-[#1f2428]/90 text-[#e9edef] backdrop-blur-md transition active:scale-95 md:h-10 md:w-10 md:border-0 md:bg-transparent md:text-[#8696a0] md:backdrop-blur-none md:hover:bg-[#374248]/60 md:hover:text-[#e9edef]"
          >
            <Mic className="h-[21px] w-[21px]" />
          </button>
        )}
      </form>
    </div>
  );
}

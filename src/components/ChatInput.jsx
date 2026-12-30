import { useEffect, useRef, useState } from 'react';
import { Mic, Paperclip, SendHorizontal, Smile, Square } from 'lucide-react';

export default function ChatInput({
  onSendMessage,
  onDummyFeatureClick,
  disabled,
}) {
  const [text, setText] = useState('');
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef(null);

  const hasText = text.trim().length > 0;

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
    onSendMessage(trimmed);
    setText('');
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="flex items-center gap-1.5 bg-[#202c33] px-2.5 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] sm:gap-2 sm:px-4 sm:py-2.5"
    >
      <div className="flex items-center gap-0.5">
        <button
          type="button"
          onClick={() => onDummyFeatureClick?.('Segera hadir')}
          title="Emoji"
          aria-label="Emoji"
          className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-[#8696a0] transition hover:bg-[#374248]/60 hover:text-[#e9edef] active:scale-95"
        >
          <Smile className="h-[22px] w-[22px]" />
        </button>
        <button
          type="button"
          onClick={() => onDummyFeatureClick?.('Segera hadir')}
          title="Lampirkan file"
          aria-label="Lampirkan file"
          className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-[#8696a0] transition hover:bg-[#374248]/60 hover:text-[#e9edef] active:scale-95"
        >
          <Paperclip className="h-[20px] w-[20px]" />
        </button>
      </div>

      <input
        type="text"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={isListening ? 'Mendengarkan...' : 'Ketik pesan'}
        disabled={disabled}
        className="min-w-0 flex-1 rounded-full bg-[#2a3942] px-4 py-2 text-base text-[#d1d7db] placeholder-[#8696a0] transition outline-none focus:ring-1 focus:ring-[#00a884]/50 disabled:opacity-60 sm:text-[15px]"
      />

      {isListening ? (
        <button
          type="button"
          onClick={handleToggleMic}
          title="Berhenti merekam"
          aria-label="Berhenti merekam"
          className="flex h-10 w-10 shrink-0 animate-pulse cursor-pointer items-center justify-center rounded-full bg-rose-500/90 text-white shadow-sm transition hover:bg-rose-500 active:scale-95"
        >
          <Square className="h-4 w-4 fill-current" />
        </button>
      ) : hasText ? (
        <button
          type="submit"
          disabled={disabled}
          aria-label="Kirim pesan"
          className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#00a884] text-[#111b21] shadow-sm transition hover:bg-[#06cf9c] active:scale-95 disabled:opacity-50"
        >
          <SendHorizontal className="h-[19px] w-[19px]" />
        </button>
      ) : (
        <button
          type="button"
          onClick={handleToggleMic}
          title="Rekam suara"
          aria-label="Rekam suara"
          className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full text-[#8696a0] transition hover:bg-[#374248]/60 hover:text-[#e9edef] active:scale-95"
        >
          <Mic className="h-[21px] w-[21px]" />
        </button>
      )}
    </form>
  );
}

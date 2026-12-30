import { useEffect, useRef, useState } from 'react';
import Header from './components/Header.jsx';
import MessageList from './components/MessageList.jsx';
import ChatInput from './components/ChatInput.jsx';

import { sendMessageToGemini } from './services/gemini.js';
import { getRandomPapByCategory } from './data/papCatalog.js';

const STORAGE_KEY = 'ahyeon_dm_chat_messages';

function formatTime(date = new Date()) {
  return date.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function createInitialMessages() {
  return [
    {
      id: `welcome-${Date.now()}`,
      sender: 'bot',
      text: 'Hai! Aku Ahyeon 👋 Ada yang mau kita obrolin hari ini?',
      timestamp: formatTime(),
    },
  ];
}

function loadMessages() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // Fallback to initial message if localStorage is unavailable or corrupted
  }
  return createInitialMessages();
}

export default function App() {
  const [messages, setMessages] = useState(loadMessages);
  const [isTyping, setIsTyping] = useState(false);
  const [toast, setToast] = useState(null);
  const [viewportStyle, setViewportStyle] = useState({});
  const toastTimerRef = useRef(null);

  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;

    const updateViewport = () => {
      // Only lock height/offset dynamically on mobile (< 768px)
      if (window.innerWidth >= 768) {
        setViewportStyle({});
        return;
      }
      setViewportStyle({
        height: `${vv.height}px`,
        top: `${vv.offsetTop}px`,
      });
    };

    updateViewport();
    vv.addEventListener('resize', updateViewport);
    vv.addEventListener('scroll', updateViewport);
    window.addEventListener('resize', updateViewport);

    return () => {
      vv.removeEventListener('resize', updateViewport);
      vv.removeEventListener('scroll', updateViewport);
      window.removeEventListener('resize', updateViewport);
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
    } catch {
      // Ignore storage quota errors
    }
  }, [messages]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const showToast = (message) => {
    setToast(message);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
    }, 2500);
  };

  const handleSendMessage = async (text) => {
    const userMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text,
      timestamp: formatTime(),
    };

    const updatedMessages = [...messages, userMessage];
    setMessages(updatedMessages);
    setIsTyping(true);

    try {
      const result = await sendMessageToGemini(updatedMessages);
      const replyText = typeof result === 'string' ? result : result.text;
      const papCategory =
        typeof result === 'object' && result ? result.papCategory : null;

      let selectedPap = null;
      if (papCategory) {
        const recentPapIds = updatedMessages
          .filter((msg) => msg.papId)
          .map((msg) => msg.papId);
        selectedPap = getRandomPapByCategory(papCategory, recentPapIds);
      }

      const botMessage = {
        id: `bot-${Date.now()}`,
        sender: 'bot',
        text: replyText,
        timestamp: formatTime(),
        ...(selectedPap
          ? { imageUrl: selectedPap.src, papId: selectedPap.id }
          : {}),
      };
      setMessages((prev) => [...prev, botMessage]);
    } catch (error) {
      const friendlyMessage =
        error?.message || 'Oops, ada kendala saat menghubungi Ahyeon. Coba lagi ya!';
      showToast(friendlyMessage);
      const errorBubble = {
        id: `err-${Date.now()}`,
        sender: 'bot',
        text: `Maaf, koneksiku lagi bermasalah nih 😅 (${friendlyMessage})`,
        timestamp: formatTime(),
      };
      setMessages((prev) => [...prev, errorBubble]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleResetChat = () => {
    const confirmed = window.confirm('Hapus semua riwayat chat dengan Ahyeon?');
    if (!confirmed) return;

    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }

    setIsTyping(false);
    setMessages(createInitialMessages());
    showToast('Riwayat chat direset');
  };

  const handleCallClick = () => {
    showToast('Fitur voice call segera hadir');
  };

  const handleVideoCallClick = () => {
    showToast('Fitur video call segera hadir');
  };

  const handleDummyFeatureClick = (message) => {
    showToast(message || 'Segera hadir');
  };

  return (
    <div
      style={viewportStyle}
      className="fixed inset-0 flex w-full items-center justify-center overflow-hidden bg-[#111b21] md:static md:h-[100dvh] md:p-4"
    >
      <div className="relative flex h-full w-full flex-col overflow-hidden bg-[#0b141a] md:h-[min(900px,95dvh)] md:max-w-4xl md:rounded-lg md:border md:border-[#222e35] md:shadow-2xl md:shadow-black/60">
        <Header
          isTyping={isTyping}
          onVideoCallClick={handleVideoCallClick}
          onCallClick={handleCallClick}
          onResetClick={handleResetChat}
        />

        {toast && (
          <div
            role="status"
            className="animate-message absolute top-16 left-1/2 z-20 -translate-x-1/2 rounded-full border border-[#2a3942] bg-[#182229]/95 px-4 py-1.5 text-xs font-medium text-[#e9edef] shadow-lg backdrop-blur-md"
          >
            {toast}
          </div>
        )}

        <MessageList messages={messages} isTyping={isTyping} />
        <ChatInput
          onSendMessage={handleSendMessage}
          onDummyFeatureClick={handleDummyFeatureClick}
          disabled={false}
        />
      </div>
    </div>
  );
}

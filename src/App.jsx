import { useEffect, useRef, useState } from 'react';
import Header from './components/Header.jsx';
import MessageList from './components/MessageList.jsx';
import ChatInput from './components/ChatInput.jsx';

import {
  extractMemoryUpdates,
  sendMessageToGemini,
} from './services/gemini.js';
import {
  formatMemoryForPrompt,
  loadMemoryVault,
  mergeMemoryUpdates,
} from './services/memoryStore.js';
import {
  findBestPapByQuery,
  getPapById,
  getRandomPapByCategory,
} from './data/papCatalog.js';

const STORAGE_KEY = 'ahyeon_dm_chat_messages';
const MEMORY_SYNC_INTERVAL_TURNS = 8;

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
  const [memoryVault, setMemoryVault] = useState(loadMemoryVault);
  const [isSyncingMemory, setIsSyncingMemory] = useState(false);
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

  const syncMemory = async (targetMessages, { silent = true } = {}) => {
    if (isSyncingMemory || targetMessages.length < 2) {
      if (!silent) showToast('Obrolan masih terlalu sedikit untuk disimpan');
      return;
    }

    setIsSyncingMemory(true);
    try {
      const updates = await extractMemoryUpdates(targetMessages, memoryVault);
      if (updates) {
        const hasNewItems =
          updates.userFacts.length > 0 ||
          updates.sharedLore.length > 0 ||
          updates.openThreads.length > 0;
        if (hasNewItems) {
          const nextVault = mergeMemoryUpdates(memoryVault, updates);
          setMemoryVault(nextVault);
          if (!silent) showToast('Memori Ahyeon diperbarui');
        } else if (!silent) {
          showToast('Belum ada info baru untuk disimpan');
        }
      } else if (!silent) {
        showToast('Gagal sinkron memori, coba lagi ya');
      }
    } finally {
      setIsSyncingMemory(false);
    }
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
      const memorySummary = formatMemoryForPrompt(memoryVault);
      const result = await sendMessageToGemini(updatedMessages, memorySummary);
      const replyText = typeof result === 'string' ? result : result.text;
      const papCategory =
        typeof result === 'object' && result ? result.papCategory : null;
      const papId =
        typeof result === 'object' && result ? result.papId : null;

      let selectedPap = null;
      if (papId || papCategory) {
        const recentPapIds = updatedMessages
          .filter((msg) => msg.papId)
          .map((msg) => msg.papId);

        if (papId) {
          selectedPap = getPapById(papId);
        }
        if (!selectedPap && papCategory) {
          selectedPap =
            findBestPapByQuery(text, papCategory, recentPapIds) ||
            getRandomPapByCategory(papCategory, recentPapIds);
        }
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
      const nextMessages = [...updatedMessages, botMessage];
      setMessages(nextMessages);

      // Auto-sync memori setiap 8 turn user
      const userTurnCount = nextMessages.filter(
        (msg) => msg.sender === 'user'
      ).length;
      if (userTurnCount > 0 && userTurnCount % MEMORY_SYNC_INTERVAL_TURNS === 0) {
        syncMemory(nextMessages, { silent: true });
      }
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
          isSyncingMemory={isSyncingMemory}
          onSyncMemoryClick={() => syncMemory(messages, { silent: false })}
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

import { useEffect, useRef, useState } from 'react';
import Header from './components/Header.jsx';
import MessageList from './components/MessageList.jsx';
import ChatInput from './components/ChatInput.jsx';

import {
  extractMemoryUpdates,
  generateProactiveMessage,
  sendMessageToGemini,
} from './services/gemini.js';
import {
  formatMemoryForPrompt,
  loadMemoryVault,
  mergeMemoryUpdates,
} from './services/memoryStore.js';
import {
  formatTimeContextForPrompt,
  getTemporalContext,
  loadPresenceMeta,
  recordBotInteraction,
  recordUserInteraction,
  requestNotificationPermissionSafe,
  shouldTriggerProactiveNudge,
  showProactiveNotificationSafe,
} from './services/presenceStore.js';
import {
  findBestPapByQuery,
  getPapById,
  getRandomPapByCategory,
} from './data/papCatalog.js';

const STORAGE_KEY = 'ahyeon_dm_chat_messages';
const MEMORY_SYNC_INTERVAL_TURNS = 8;
const PROACTIVE_CHECK_INTERVAL_MS = 10 * 60 * 1000;

function formatTime(date = new Date()) {
  return date.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function getBubbleDelayMs(text) {
  const length = String(text || '').length;
  return Math.min(1600, Math.max(600, 480 + length * 15));
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function createInitialMessages() {
  const now = new Date();
  return [
    {
      id: `welcome-${now.getTime()}`,
      sender: 'bot',
      text: 'Hai! Aku Ahyeon 👋 Ada yang mau kita obrolin hari ini?',
      timestamp: formatTime(now),
      createdAt: now.getTime(),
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
  const [presenceMeta, setPresenceMeta] = useState(loadPresenceMeta);
  const [isSyncingMemory, setIsSyncingMemory] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [toast, setToast] = useState(null);
  const [viewportStyle, setViewportStyle] = useState({});

  const toastTimerRef = useRef(null);
  const deliveryTokenRef = useRef(0);
  const isNudgeInFlightRef = useRef(false);
  const hasRequestedNotifRef = useRef(false);

  // Refs for latest state inside timers / visibility listeners
  const messagesRef = useRef(messages);
  const memoryVaultRef = useRef(memoryVault);
  const presenceMetaRef = useRef(presenceMeta);
  const isTypingRef = useRef(isTyping);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  useEffect(() => {
    memoryVaultRef.current = memoryVault;
  }, [memoryVault]);

  useEffect(() => {
    presenceMetaRef.current = presenceMeta;
  }, [presenceMeta]);

  useEffect(() => {
    isTypingRef.current = isTyping;
  }, [isTyping]);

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
      deliveryTokenRef.current += 1;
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
      const updates = await extractMemoryUpdates(
        targetMessages,
        memoryVaultRef.current
      );
      if (updates) {
        const hasNewItems =
          updates.userFacts.length > 0 ||
          updates.sharedLore.length > 0 ||
          updates.openThreads.length > 0;
        if (hasNewItems) {
          const nextVault = mergeMemoryUpdates(memoryVaultRef.current, updates);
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

  const deliverBotBubbles = async (
    bubbles,
    token,
    { selectedPap = null, isNudge = false } = {}
  ) => {
    const cleanBubbles = Array.isArray(bubbles)
      ? bubbles.map((b) => String(b || '').trim()).filter(Boolean)
      : [];

    if (cleanBubbles.length === 0) {
      if (token === deliveryTokenRef.current) setIsTyping(false);
      return [];
    }

    const appended = [];

    for (let i = 0; i < cleanBubbles.length; i++) {
      if (token !== deliveryTokenRef.current) break;

      if (i > 0) {
        setIsTyping(true);
        await sleep(getBubbleDelayMs(cleanBubbles[i]));
        if (token !== deliveryTokenRef.current) break;
      }

      const now = new Date();
      const isLast = i === cleanBubbles.length - 1;
      const botMessage = {
        id: `${isNudge ? 'nudge' : 'bot'}-${now.getTime()}-${i}`,
        sender: 'bot',
        text: cleanBubbles[i],
        timestamp: formatTime(now),
        createdAt: now.getTime(),
        ...(isNudge ? { isNudge: true } : {}),
        ...(isLast && selectedPap
          ? { imageUrl: selectedPap.src, papId: selectedPap.id }
          : {}),
      };

      appended.push(botMessage);
      setMessages((prev) => [...prev, botMessage]);

      const nextPresence = recordBotInteraction(
        presenceMetaRef.current,
        {
          isNudge: isNudge && i === 0,
          messageText: cleanBubbles[i],
        },
        now.getTime()
      );
      presenceMetaRef.current = nextPresence;
      setPresenceMeta(nextPresence);

      if (isLast) {
        setIsTyping(false);
      }
    }

    if (token === deliveryTokenRef.current) {
      setIsTyping(false);
    }

    return appended;
  };

  const evaluateProactiveNudge = async () => {
    if (isNudgeInFlightRef.current || isTypingRef.current) return;

    const currentMessages = messagesRef.current;
    const currentPresence = loadPresenceMeta();
    const currentVault = memoryVaultRef.current;
    const timeCtx = getTemporalContext(
      currentPresence,
      currentVault,
      currentMessages
    );

    if (!shouldTriggerProactiveNudge(currentPresence, timeCtx, currentMessages)) {
      return;
    }

    isNudgeInFlightRef.current = true;
    const token = ++deliveryTokenRef.current;

    try {
      setIsTyping(true);
      const memorySummary = formatMemoryForPrompt(currentVault);
      const timeBlock = formatTimeContextForPrompt(timeCtx);
      const result = await generateProactiveMessage(
        currentMessages,
        memorySummary,
        timeBlock
      );

      if (token !== deliveryTokenRef.current || !result?.messages?.length) {
        if (token === deliveryTokenRef.current) setIsTyping(false);
        return;
      }

      const appended = await deliverBotBubbles(result.messages, token, {
        isNudge: true,
      });

      if (appended.length > 0 && document.visibilityState === 'hidden') {
        await showProactiveNotificationSafe('Ahyeon', result.messages.join(' '));
      }
    } finally {
      isNudgeInFlightRef.current = false;
      if (token === deliveryTokenRef.current) setIsTyping(false);
    }
  };

  useEffect(() => {
    // Cek nudge saat aplikasi pertama kali dibuka (jeda ringan agar UI siap)
    const initialTimer = setTimeout(() => {
      evaluateProactiveNudge();
    }, 1500);

    // Cek berkala selama sesi terbuka
    const intervalId = setInterval(() => {
      evaluateProactiveNudge();
    }, PROACTIVE_CHECK_INTERVAL_MS);

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        evaluateProactiveNudge();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      clearTimeout(initialTimer);
      clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  const handleSendMessage = async (text) => {
    // Cancel any ongoing multi-bubble delivery or proactive nudge safely
    const token = ++deliveryTokenRef.current;
    isNudgeInFlightRef.current = false;

    // Request notification permission safely once on a user interaction
    if (!hasRequestedNotifRef.current) {
      hasRequestedNotifRef.current = true;
      requestNotificationPermissionSafe().catch(() => {
        // Ignore unsupported browsers
      });
    }

    const now = new Date();
    const userMessage = {
      id: `user-${now.getTime()}`,
      sender: 'user',
      text,
      timestamp: formatTime(now),
      createdAt: now.getTime(),
    };

    const updatedMessages = [...messagesRef.current, userMessage];
    setMessages(updatedMessages);
    setIsTyping(true);

    const nextPresence = recordUserInteraction(
      presenceMetaRef.current,
      text,
      now.getTime()
    );
    presenceMetaRef.current = nextPresence;
    setPresenceMeta(nextPresence);

    try {
      const memorySummary = formatMemoryForPrompt(memoryVaultRef.current);
      const timeCtx = getTemporalContext(
        nextPresence,
        memoryVaultRef.current,
        messagesRef.current,
        now
      );
      const timeBlock = formatTimeContextForPrompt(timeCtx);

      const result = await sendMessageToGemini(
        updatedMessages,
        memorySummary,
        timeBlock
      );

      // Abort if user already sent a newer message while awaiting API
      if (token !== deliveryTokenRef.current) return;

      const replyBubbles =
        Array.isArray(result?.messages) && result.messages.length > 0
          ? result.messages
          : [typeof result === 'string' ? result : result?.text || ''].filter(
              Boolean
            );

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

      const delivered = await deliverBotBubbles(replyBubbles, token, {
        selectedPap,
        isNudge: false,
      });

      if (token !== deliveryTokenRef.current) return;

      // Auto-sync memori setiap 8 turn user
      const finalMessages = [...updatedMessages, ...delivered];
      const userTurnCount = finalMessages.filter(
        (msg) => msg.sender === 'user'
      ).length;
      if (userTurnCount > 0 && userTurnCount % MEMORY_SYNC_INTERVAL_TURNS === 0) {
        syncMemory(finalMessages, { silent: true });
      }
    } catch (error) {
      if (token !== deliveryTokenRef.current) return;
      const friendlyMessage =
        error?.message ||
        'Oops, ada kendala saat menghubungi Ahyeon. Coba lagi ya!';
      showToast(friendlyMessage);
      const errNow = new Date();
      const errorBubble = {
        id: `err-${errNow.getTime()}`,
        sender: 'bot',
        text: `Maaf, koneksiku lagi bermasalah nih 😅 (${friendlyMessage})`,
        timestamp: formatTime(errNow),
        createdAt: errNow.getTime(),
      };
      setMessages((prev) => [...prev, errorBubble]);
      setIsTyping(false);
    }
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

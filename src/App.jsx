import { useEffect, useMemo, useRef, useState } from 'react';
import Header from './components/Header.jsx';
import MessageList from './components/MessageList.jsx';
import ChatInput from './components/ChatInput.jsx';
import ContactInfoModal from './components/ContactInfoModal.jsx';
import ChatSearchBar from './components/ChatSearchBar.jsx';

import {
  extractMemoryUpdates,
  generateProactiveMessage,
  sendMessageToGemini,
} from './services/gemini.js';
import {
  formatMemoryForPrompt,
  isTopicClosed,
  loadMemoryVault,
  mergeMemoryUpdates,
} from './services/memoryStore.js';
import {
  clearOpenThread,
  formatLastSeenLabel,
  formatTimeContextForPrompt,
  getMoodForTime,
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
const NICKNAME_STORAGE_KEY = 'ahyeon_contact_nickname_v1';
const MEMORY_SYNC_INTERVAL_TURNS = 8;
const PROACTIVE_CHECK_INTERVAL_MS = 10 * 60 * 1000;
const ONLINE_IDLE_DROP_MS = 7000;

function loadContactNickname() {
  try {
    const saved = localStorage.getItem(NICKNAME_STORAGE_KEY);
    if (saved && saved.trim()) return saved.trim().slice(0, 28);
  } catch {
    // Ignore storage errors
  }
  return 'Ahyeon';
}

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

function getRandomBetween(min, max) {
  return Math.floor(min + Math.random() * (max - min));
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
      if (Array.isArray(parsed)) {
        return parsed.map((msg, index) => ({
          ...msg,
          id: msg?.id || `legacy-${index}-${msg?.createdAt || 0}`,
          ...(msg?.sender === 'user' && !msg?.status ? { status: 'read' } : {}),
        }));
      }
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
  const [activityStatus, setActivityStatus] = useState('last_seen'); // 'last_seen' | 'online' | 'typing'
  const [replyingTo, setReplyingTo] = useState(null);
  const [displayName, setDisplayName] = useState(loadContactNickname);
  const [isContactInfoOpen, setIsContactInfoOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeSearchIndex, setActiveSearchIndex] = useState(0);
  const [lastSeenTick, setLastSeenTick] = useState(0);
  const [toast, setToast] = useState(null);
  const [viewportStyle, setViewportStyle] = useState({});

  const toastTimerRef = useRef(null);
  const deliveryTokenRef = useRef(0);
  const isNudgeInFlightRef = useRef(false);
  const hasRequestedNotifRef = useRef(false);
  const statusTimersRef = useRef([]);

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

  const clearStatusTimers = () => {
    for (const id of statusTimersRef.current) {
      clearTimeout(id);
    }
    statusTimersRef.current = [];
  };

  const scheduleOnlineCooldown = () => {
    clearStatusTimers();
    setActivityStatus('online');
    const dropTimer = setTimeout(() => {
      if (!isTypingRef.current) {
        setActivityStatus('last_seen');
      }
    }, ONLINE_IDLE_DROP_MS);
    statusTimersRef.current.push(dropTimer);
  };

  const updateMessageById = (messageId, patch) => {
    setMessages((prev) =>
      prev.map((msg) => (msg.id === messageId ? { ...msg, ...patch } : msg))
    );
  };

  // Refresh "terakhir dilihat" label periodically (e.g. crossing midnight)
  useEffect(() => {
    const id = setInterval(() => {
      setLastSeenTick((t) => t + 1);
    }, 60 * 1000);
    return () => clearInterval(id);
  }, []);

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
      clearStatusTimers();
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const lastBotActivityMs = useMemo(() => {
    const lastBotMsg = [...messages]
      .reverse()
      .find((m) => m.sender === 'bot' && typeof m.createdAt === 'number');
    const fromMeta =
      typeof presenceMeta?.lastBotAt === 'number'
        ? presenceMeta.lastBotAt
        : null;
    const fromMsg = lastBotMsg?.createdAt ?? null;
    if (fromMeta && fromMsg) return Math.max(fromMeta, fromMsg);
    return fromMeta || fromMsg || null;
  }, [messages, presenceMeta?.lastBotAt]);

  const headerStatusText = useMemo(() => {
    if (activityStatus === 'typing' || isTyping) return 'mengetik...';
    if (activityStatus === 'online') return 'online';
    if (lastBotActivityMs) return formatLastSeenLabel(lastBotActivityMs);
    return 'online';
  }, [activityStatus, isTyping, lastBotActivityMs, lastSeenTick]);

  const currentStatusNote = useMemo(
    () => getMoodForTime(new Date()).statusNote,
    [lastSeenTick]
  );

  const searchMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return messages
      .filter((msg) => String(msg.text || '').toLowerCase().includes(q))
      .map((msg) => msg.id);
  }, [messages, searchQuery]);

  useEffect(() => {
    if (searchMatches.length === 0) {
      setActiveSearchIndex(0);
    } else {
      // Jump to latest match by default
      setActiveSearchIndex(searchMatches.length - 1);
    }
  }, [searchQuery, searchMatches.length]);

  const activeMatchId =
    isSearchOpen && searchMatches.length > 0
      ? searchMatches[Math.min(activeSearchIndex, searchMatches.length - 1)]
      : null;

  const handleUpdateDisplayName = (newName) => {
    const cleaned = String(newName || '').trim().slice(0, 28) || 'Ahyeon';
    setDisplayName(cleaned);
    try {
      localStorage.setItem(NICKNAME_STORAGE_KEY, cleaned);
    } catch {
      // Ignore storage errors
    }
  };

  const handleSearchPrev = () => {
    if (searchMatches.length === 0) return;
    setActiveSearchIndex((prev) =>
      prev <= 0 ? searchMatches.length - 1 : prev - 1
    );
  };

  const handleSearchNext = () => {
    if (searchMatches.length === 0) return;
    setActiveSearchIndex((prev) =>
      prev >= searchMatches.length - 1 ? 0 : prev + 1
    );
  };

  const handleCloseSearch = () => {
    setIsSearchOpen(false);
    setSearchQuery('');
    setActiveSearchIndex(0);
  };

  const handleManualNotifRequest = async () => {
    const result = await requestNotificationPermissionSafe();
    if (result === 'granted') {
      showToast('Notifikasi aktif');
    } else if (result === 'denied') {
      showToast('Notifikasi diblokir di pengaturan browser');
    } else {
      showToast('Browser ini belum mendukung notifikasi web');
    }
  };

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
          updates.openThreads.length > 0 ||
          (updates.closedTopics?.length || 0) > 0;
        if (hasNewItems) {
          const nextVault = mergeMemoryUpdates(memoryVaultRef.current, updates);
          setMemoryVault(nextVault);
          if (
            presenceMetaRef.current?.lastOpenThread &&
            isTopicClosed(
              presenceMetaRef.current.lastOpenThread,
              nextVault.closedTopics
            )
          ) {
            const cleared = clearOpenThread(presenceMetaRef.current);
            presenceMetaRef.current = cleared;
            setPresenceMeta(cleared);
          }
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
      if (token === deliveryTokenRef.current) {
        setIsTyping(false);
        scheduleOnlineCooldown();
      }
      return [];
    }

    const appended = [];

    for (let i = 0; i < cleanBubbles.length; i++) {
      if (token !== deliveryTokenRef.current) break;

      if (i > 0) {
        setIsTyping(true);
        setActivityStatus('typing');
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
        scheduleOnlineCooldown();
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
      clearStatusTimers();
      setActivityStatus('online');
      await sleep(500);
      if (token !== deliveryTokenRef.current) return;

      setIsTyping(true);
      setActivityStatus('typing');
      const memorySummary = formatMemoryForPrompt(currentVault);
      const timeBlock = formatTimeContextForPrompt(timeCtx);
      const result = await generateProactiveMessage(
        currentMessages,
        memorySummary,
        timeBlock
      );

      if (token !== deliveryTokenRef.current || !result?.messages?.length) {
        if (token === deliveryTokenRef.current) {
          setIsTyping(false);
          setActivityStatus('last_seen');
        }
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

  const handleSelectReply = (message) => {
    if (!message) return;
    setReplyingTo({
      id: message.id,
      sender: message.sender,
      text: message.text,
    });
  };

  const handleSendMessage = async (text) => {
    // Cancel any ongoing multi-bubble delivery or proactive nudge safely
    const token = ++deliveryTokenRef.current;
    isNudgeInFlightRef.current = false;
    clearStatusTimers();

    // Request notification permission safely once on a user interaction
    if (!hasRequestedNotifRef.current) {
      hasRequestedNotifRef.current = true;
      requestNotificationPermissionSafe().catch(() => {
        // Ignore unsupported browsers
      });
    }

    const now = new Date();
    const userMsgId = `user-${now.getTime()}-${Math.floor(Math.random() * 1000)}`;
    const activeReply = replyingTo
      ? {
          id: replyingTo.id,
          sender: replyingTo.sender,
          text: replyingTo.text,
        }
      : null;

    const userMessage = {
      id: userMsgId,
      sender: 'user',
      text,
      timestamp: formatTime(now),
      createdAt: now.getTime(),
      status: 'sent',
      ...(activeReply ? { replyTo: activeReply } : {}),
    };

    setReplyingTo(null);
    const updatedMessages = [...messagesRef.current, userMessage];
    setMessages(updatedMessages);

    const nextPresence = recordUserInteraction(
      presenceMetaRef.current,
      text,
      now.getTime()
    );
    presenceMetaRef.current = nextPresence;
    setPresenceMeta(nextPresence);

    // Stage 1: 'sent' -> 'delivered' (~450-750ms)
    const deliveredDelay = getRandomBetween(420, 720);
    // Stage 2: Ahyeon comes 'online' & marks message 'read' (~650-1350ms)
    const onlineDelay = Math.max(deliveredDelay + 220, getRandomBetween(650, 1300));

    let didMarkRead = false;
    const markReadAndOnline = () => {
      if (token !== deliveryTokenRef.current || didMarkRead) return;
      didMarkRead = true;
      updateMessageById(userMsgId, { status: 'read' });
      setActivityStatus('online');
    };

    const deliveredTimer = setTimeout(() => {
      if (token !== deliveryTokenRef.current || didMarkRead) return;
      updateMessageById(userMsgId, { status: 'delivered' });
    }, deliveredDelay);

    const onlineTimer = setTimeout(() => {
      if (token !== deliveryTokenRef.current) return;
      markReadAndOnline();
      const typingTimer = setTimeout(() => {
        if (token !== deliveryTokenRef.current) return;
        setIsTyping(true);
        setActivityStatus('typing');
      }, 250);
      statusTimersRef.current.push(typingTimer);
    }, onlineDelay);

    statusTimersRef.current.push(deliveredTimer, onlineTimer);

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

      clearStatusTimers();
      markReadAndOnline();

      // Attach optional emoji reaction to this latest user message
      if (result?.reaction) {
        updateMessageById(userMsgId, { reaction: result.reaction });
      }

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

      // Brief natural typing indicator before showing the first reply bubble
      setIsTyping(true);
      setActivityStatus('typing');
      await sleep(getRandomBetween(450, 850));
      if (token !== deliveryTokenRef.current) return;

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
      clearStatusTimers();
      markReadAndOnline();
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
      scheduleOnlineCooldown();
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
        {isSearchOpen ? (
          <ChatSearchBar
            query={searchQuery}
            onQueryChange={setSearchQuery}
            matchCount={searchMatches.length}
            activeIndex={activeSearchIndex}
            onPrev={handleSearchPrev}
            onNext={handleSearchNext}
            onClose={handleCloseSearch}
          />
        ) : (
          <Header
            isTyping={isTyping}
            statusText={headerStatusText}
            displayName={displayName}
            onOpenContactInfo={() => setIsContactInfoOpen(true)}
            onVideoCallClick={handleVideoCallClick}
            onCallClick={handleCallClick}
          />
        )}

        {toast && (
          <div
            role="status"
            className="animate-message absolute top-16 left-1/2 z-40 -translate-x-1/2 rounded-full border border-[#2a3942] bg-[#182229]/95 px-4 py-1.5 text-xs font-medium text-[#e9edef] shadow-lg backdrop-blur-md"
          >
            {toast}
          </div>
        )}

        <MessageList
          messages={messages}
          isTyping={isTyping}
          displayName={displayName}
          searchQuery={isSearchOpen ? searchQuery : ''}
          activeMatchId={activeMatchId}
          onReply={handleSelectReply}
        />
        <ChatInput
          onSendMessage={handleSendMessage}
          onDummyFeatureClick={handleDummyFeatureClick}
          displayName={displayName}
          replyingTo={replyingTo}
          onCancelReply={() => setReplyingTo(null)}
          disabled={false}
        />

        <ContactInfoModal
          isOpen={isContactInfoOpen}
          onClose={() => setIsContactInfoOpen(false)}
          displayName={displayName}
          onUpdateDisplayName={handleUpdateDisplayName}
          statusNote={currentStatusNote}
          messages={messages}
          onVoiceCallClick={handleCallClick}
          onVideoCallClick={handleVideoCallClick}
          onSearchClick={() => setIsSearchOpen(true)}
          onRequestNotifications={handleManualNotifRequest}
        />
      </div>
    </div>
  );
}

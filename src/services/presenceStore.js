import { isTopicClosed } from './memoryStore.js';

const PRESENCE_STORAGE_KEY = 'ahyeon_presence_meta_v1';
const MAX_NUDGES_PER_DAY = 2;
const MIN_NUDGE_IDLE_HOURS = 2.5;
const MIN_NEW_DAY_GAP_HOURS = 1.5;
const MIN_NUDGE_COOLDOWN_HOURS = 2;

const DAYS_ID = [
  'Minggu',
  'Senin',
  'Selasa',
  'Rabu',
  'Kamis',
  'Jumat',
  'Sabtu',
];

const MONTHS_SHORT_ID = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

function createEmptyPresence() {
  return {
    lastUserAt: null,
    lastBotAt: null,
    lastNudgeAt: null,
    lastOpenThread: null,
    nudgesSentToday: 0,
    nudgeDateKey: getDateKey(new Date()),
  };
}

export function getDateKey(input = new Date()) {
  const date = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(date.getTime())) return getDateKey(new Date());
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatDateDividerLabel(dateKey, now = new Date()) {
  const todayKey = getDateKey(now);
  if (dateKey === todayKey) return 'Hari ini';

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (dateKey === getDateKey(yesterday)) return 'Kemarin';

  const parts = String(dateKey || '').split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) {
    return 'Hari ini';
  }
  const [y, m, d] = parts;
  const date = new Date(y, m - 1, d);
  const monthLabel = MONTHS_SHORT_ID[date.getMonth()] || '';
  if (y === now.getFullYear()) {
    return `${d} ${monthLabel}`;
  }
  return `${d} ${monthLabel} ${y}`;
}

export function formatLastSeenLabel(timestampMs, now = new Date()) {
  if (typeof timestampMs !== 'number' || Number.isNaN(timestampMs)) {
    return 'online';
  }
  const date = new Date(timestampMs);
  if (Number.isNaN(date.getTime())) {
    return 'online';
  }

  const timeStr = date
    .toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
    })
    .replace(':', '.');

  const dateKey = getDateKey(date);
  const todayKey = getDateKey(now);

  if (dateKey === todayKey) {
    return `terakhir dilihat hari ini pukul ${timeStr}`;
  }

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (dateKey === getDateKey(yesterday)) {
    return `terakhir dilihat kemarin pukul ${timeStr}`;
  }

  const shortDate = formatDateDividerLabel(dateKey, now);
  return `terakhir dilihat ${shortDate} pukul ${timeStr}`;
}

function getPartOfDay(hour) {
  if (hour >= 4 && hour < 11) return 'pagi';
  if (hour >= 11 && hour < 15) return 'siang';
  if (hour >= 15 && hour < 18) return 'sore';
  if (hour >= 18 && hour < 23) return 'malam';
  return 'dini hari';
}

export function getMoodForTime(now = new Date()) {
  const hour = now.getHours();
  const day = now.getDay();
  const isWeekend = day === 0 || day === 6;

  if (hour >= 5 && hour < 11) {
    return {
      moodHint: isWeekend
        ? 'santai banget, baru bangun di akhir pekan dan masih agak ngantuk'
        : 'baru bangun/pagi santai, energi pelan tapi ramah',
      statusNote: isWeekend
        ? 'weekend, masih rebahan ☕'
        : 'pagi, masih ngantuk dikit',
    };
  }
  if (hour >= 11 && hour < 15) {
    return {
      moodHint: isWeekend
        ? 'cukup luang dan santai di siang hari'
        : 'agak sibuk dikit di sela aktivitas/latihan siang, balas to-the-point tapi tetap akrab',
      statusNote: isWeekend ? 'lagi nyantai siang ini' : 'sela latihan siang 🎧',
    };
  }
  if (hour >= 15 && hour < 18) {
    return {
      moodHint: 'mulai rileks sore hari, suasana hati ringan dan cukup antusias',
      statusNote: 'break sore bentar ✨',
    };
  }
  if (hour >= 18 && hour < 23) {
    return {
      moodHint:
        'lebih talkative, ekspresif, dan excited buat ngobrol santai malam ini',
      statusNote: 'lagi santai, gas ngobrol',
    };
  }
  return {
    moodHint:
      'larut malam, lebih chill, pelan, sedikit ngantuk tapi tetap hangat menemani ngobrol',
    statusNote: 'lowkey ngantuk 🌙',
  };
}

function isLikelyUnfinishedMessage(text) {
  const trimmed = String(text || '').trim().toLowerCase();
  if (!trimmed) return false;
  if (trimmed.endsWith('?')) return true;
  const cueWords = [
    'nanti',
    'besok',
    'lanjut',
    'bentar',
    'tunggu',
    'btw',
    'mau cerita',
    'belum selesai',
    'otw',
    'deadline',
    'ujian',
    'kelas',
  ];
  return cueWords.some((cue) => trimmed.includes(cue));
}

export function loadPresenceMeta() {
  try {
    const raw = localStorage.getItem(PRESENCE_STORAGE_KEY);
    if (!raw) return createEmptyPresence();
    const parsed = JSON.parse(raw);
    const todayKey = getDateKey(new Date());
    const storedDateKey =
      typeof parsed?.nudgeDateKey === 'string' ? parsed.nudgeDateKey : todayKey;

    return {
      lastUserAt:
        typeof parsed?.lastUserAt === 'number' ? parsed.lastUserAt : null,
      lastBotAt:
        typeof parsed?.lastBotAt === 'number' ? parsed.lastBotAt : null,
      lastNudgeAt:
        typeof parsed?.lastNudgeAt === 'number' ? parsed.lastNudgeAt : null,
      lastOpenThread:
        typeof parsed?.lastOpenThread === 'string'
          ? parsed.lastOpenThread
          : null,
      nudgesSentToday:
        storedDateKey === todayKey && typeof parsed?.nudgesSentToday === 'number'
          ? parsed.nudgesSentToday
          : 0,
      nudgeDateKey: todayKey,
    };
  } catch {
    return createEmptyPresence();
  }
}

export function savePresenceMeta(meta) {
  const todayKey = getDateKey(new Date());
  const normalized = {
    lastUserAt: typeof meta?.lastUserAt === 'number' ? meta.lastUserAt : null,
    lastBotAt: typeof meta?.lastBotAt === 'number' ? meta.lastBotAt : null,
    lastNudgeAt:
      typeof meta?.lastNudgeAt === 'number' ? meta.lastNudgeAt : null,
    lastOpenThread:
      typeof meta?.lastOpenThread === 'string' ? meta.lastOpenThread : null,
    nudgesSentToday:
      meta?.nudgeDateKey === todayKey &&
      typeof meta?.nudgesSentToday === 'number'
        ? meta.nudgesSentToday
        : 0,
    nudgeDateKey: todayKey,
  };

  try {
    localStorage.setItem(PRESENCE_STORAGE_KEY, JSON.stringify(normalized));
  } catch {
    // Abaikan error quota localStorage
  }

  return normalized;
}

function isClosingMessage(text) {
  const normalized = String(text || '')
    .trim()
    .toLowerCase()
    .replace(/[!.,?~]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!normalized) return false;

  const exactClosers = [
    'udah',
    'udeh',
    'udahh',
    'done',
    'aman',
    'sip',
    'siap',
    'ok',
    'oke',
    'okay',
    'kelar',
    'beres',
    'lanjut nanti',
    'nanti aja',
    'gitu aja',
    'gapapa',
    'gpp',
    'makasih',
    'thanks',
    'thx',
    'iya udah',
    'udah kelar',
    'udah beres',
    'aman kok',
    'sip deh',
    'oke deh',
    'gaada',
    'gak ada',
    'nggak ada',
    'belum ada',
  ];
  if (exactClosers.includes(normalized)) return true;

  const wordCount = normalized.split(' ').length;
  if (wordCount <= 5) {
    return /\b(udah|done|aman|sip|kelar|beres|lanjut nanti)\b/.test(normalized);
  }
  return false;
}

function hasTopicOverlap(prevText, nextText) {
  const tokenize = (s) =>
    new Set(
      String(s || '')
        .toLowerCase()
        .split(/[^a-z0-9]+/)
        .filter((w) => w.length >= 4)
    );
  const a = tokenize(prevText);
  const b = tokenize(nextText);
  if (a.size === 0 || b.size === 0) return false;
  for (const word of b) {
    if (a.has(word)) return true;
  }
  return false;
}

export function clearOpenThread(meta) {
  const base = meta || loadPresenceMeta();
  return savePresenceMeta({
    ...base,
    lastOpenThread: null,
  });
}

export function recordUserInteraction(meta, messageText = '', nowMs = Date.now()) {
  const base = meta || loadPresenceMeta();
  const trimmed = String(messageText || '').trim();
  const wordCount = trimmed ? trimmed.split(/\s+/).length : 0;

  let nextOpenThread = base.lastOpenThread;
  if (isClosingMessage(trimmed)) {
    nextOpenThread = null;
  } else if (isLikelyUnfinishedMessage(trimmed)) {
    nextOpenThread = trimmed.slice(0, 120);
  } else if (
    base.lastOpenThread &&
    wordCount >= 3 &&
    !hasTopicOverlap(base.lastOpenThread, trimmed)
  ) {
    // User sudah berpindah topik — bersihkan thread lama agar tidak diulang
    nextOpenThread = null;
  }

  return savePresenceMeta({
    ...base,
    lastUserAt: nowMs,
    lastOpenThread: nextOpenThread,
  });
}

export function recordBotInteraction(
  meta,
  { isNudge = false, messageText = '' } = {},
  nowMs = Date.now()
) {
  const base = meta || loadPresenceMeta();
  const todayKey = getDateKey(new Date(nowMs));
  const currentCount =
    base.nudgeDateKey === todayKey ? base.nudgesSentToday || 0 : 0;

  const nextOpenThread = isLikelyUnfinishedMessage(messageText)
    ? String(messageText).trim().slice(0, 120)
    : base.lastOpenThread;

  return savePresenceMeta({
    ...base,
    lastBotAt: nowMs,
    lastNudgeAt: isNudge ? nowMs : base.lastNudgeAt,
    nudgesSentToday: isNudge ? currentCount + 1 : currentCount,
    nudgeDateKey: todayKey,
    lastOpenThread: nextOpenThread,
  });
}

export function getTemporalContext(
  presenceMeta = null,
  memoryVault = null,
  messages = [],
  now = new Date()
) {
  const meta = presenceMeta || loadPresenceMeta();
  const nowMs = now.getTime();
  const todayKey = getDateKey(now);
  const dayName = DAYS_ID[now.getDay()] || '';
  const timeStr = now.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  });
  const dateStr = `${now.getDate()} ${MONTHS_SHORT_ID[now.getMonth()] || ''} ${now.getFullYear()}`;
  const partOfDay = getPartOfDay(now.getHours());
  const { moodHint, statusNote } = getMoodForTime(now);
  const timezone =
    Intl.DateTimeFormat().resolvedOptions().timeZone || 'local';

  // Determine last interaction timestamp from presence meta or latest message
  const lastMsgWithTime = [...(messages || [])]
    .reverse()
    .find((m) => typeof m.createdAt === 'number');
  const lastInteractionAt =
    Math.max(meta.lastUserAt || 0, meta.lastBotAt || 0, lastMsgWithTime?.createdAt || 0) ||
    null;

  const elapsedMs = lastInteractionAt ? Math.max(0, nowMs - lastInteractionAt) : null;
  const elapsedHours = elapsedMs !== null ? elapsedMs / (1000 * 60 * 60) : null;
  const elapsedDays = elapsedHours !== null ? elapsedHours / 24 : null;

  const lastInteractionKey = lastInteractionAt
    ? getDateKey(new Date(lastInteractionAt))
    : null;
  const isNewDay = Boolean(lastInteractionKey && lastInteractionKey !== todayKey);

  const closedTopics = Array.isArray(memoryVault?.closedTopics)
    ? memoryVault.closedTopics.filter(Boolean)
    : [];
  const openThreads = Array.isArray(memoryVault?.openThreads)
    ? memoryVault.openThreads.filter(
        (t) => Boolean(t) && !isTopicClosed(t, closedTopics)
      )
    : [];
  const safeMetaThread =
    meta.lastOpenThread && !isTopicClosed(meta.lastOpenThread, closedTopics)
      ? meta.lastOpenThread
      : '';

  const lastMsg = messages?.length ? messages[messages.length - 1] : null;
  const lastMsgIsClosing = Boolean(
    lastMsg?.sender === 'user' && isClosingMessage(lastMsg.text)
  );
  const unfinishedFromChat = Boolean(
    !lastMsgIsClosing &&
      lastMsg &&
      isLikelyUnfinishedMessage(lastMsg.text) &&
      !isTopicClosed(lastMsg.text, closedTopics)
  );

  const hasUnfinishedThread = Boolean(
    !lastMsgIsClosing &&
      (openThreads.length > 0 || safeMetaThread || unfinishedFromChat)
  );

  const activeThreadHint = lastMsgIsClosing
    ? ''
    : openThreads[openThreads.length - 1] ||
      safeMetaThread ||
      (unfinishedFromChat ? String(lastMsg.text).slice(0, 120) : '');

  return {
    nowMs,
    todayKey,
    dayName,
    dateStr,
    timeStr,
    partOfDay,
    moodHint,
    statusNote,
    timezone,
    lastInteractionAt,
    elapsedHours,
    elapsedDays,
    isNewDay,
    hasUnfinishedThread,
    activeThreadHint,
  };
}

export function formatTimeContextForPrompt(ctx) {
  if (!ctx) return '';

  let gapDesc = 'belum ada interaksi sebelumnya di sesi ini';
  if (ctx.elapsedHours !== null) {
    if (ctx.elapsedHours < 1) {
      const mins = Math.max(1, Math.round(ctx.elapsedHours * 60));
      gapDesc = `${mins} menit lalu`;
    } else if (ctx.elapsedDays >= 1) {
      const days = Math.floor(ctx.elapsedDays);
      gapDesc = `${days} hari lalu`;
    } else {
      const hours = Math.round(ctx.elapsedHours * 10) / 10;
      gapDesc = `${hours} jam lalu`;
    }
  }

  const lines = [
    `<TIME_CONTEXT>`,
    `- Waktu sekarang: ${ctx.dayName}, ${ctx.dateStr} pukul ${ctx.timeStr} (${ctx.partOfDay}, zona ${ctx.timezone})`,
    `- Interaksi terakhir: ${gapDesc}`,
    `- Status ganti hari: ${ctx.isNewDay ? 'YA (sudah ganti hari sejak chat terakhir)' : 'TIDAK (masih hari yang sama)'}`,
    `- Obrolan gantung / belum kelar: ${ctx.hasUnfinishedThread ? `YA${ctx.activeThreadHint ? ` ("${ctx.activeThreadHint}")` : ''}` : 'TIDAK'}`,
    ...(ctx.moodHint ? [`- Energi / mood saat ini: ${ctx.moodHint}`] : []),
    `</TIME_CONTEXT>`,
  ];

  return `\n\n${lines.join('\n')}`;
}

export function shouldTriggerProactiveNudge(meta, ctx, messages = []) {
  if (!meta || !ctx || !ctx.lastInteractionAt) return false;
  if (!Array.isArray(messages) || messages.length < 2) return false;

  // Batas maksimal nudge harian
  const todayCount =
    meta.nudgeDateKey === ctx.todayKey ? meta.nudgesSentToday || 0 : 0;
  if (todayCount >= MAX_NUDGES_PER_DAY) return false;

  // Jangan menumpuk jika pesan terakhir adalah nudge yang belum dibalas user
  const hasUnansweredNudge = Boolean(
    meta.lastNudgeAt && (!meta.lastUserAt || meta.lastNudgeAt >= meta.lastUserAt)
  );
  if (hasUnansweredNudge) return false;

  const lastMsg = messages[messages.length - 1];
  if (lastMsg?.isNudge) return false;

  // Cooldown antar nudge
  if (meta.lastNudgeAt) {
    const hoursSinceNudge = (ctx.nowMs - meta.lastNudgeAt) / (1000 * 60 * 60);
    if (hoursSinceNudge < MIN_NUDGE_COOLDOWN_HOURS) return false;
  }

  // Jeda minimal sejak interaksi terakhir + kondisi pemicu (ganti hari atau topik gantung)
  const enoughIdle =
    (ctx.elapsedHours ?? 0) >= MIN_NUDGE_IDLE_HOURS ||
    (ctx.isNewDay && (ctx.elapsedHours ?? 0) >= MIN_NEW_DAY_GAP_HOURS);
  if (!enoughIdle) return false;

  return ctx.isNewDay || ctx.hasUnfinishedThread;
}

export async function requestNotificationPermissionSafe() {
  try {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      return 'unsupported';
    }
    if (Notification.permission === 'granted') return 'granted';
    if (Notification.permission === 'denied') return 'denied';
    const result = await Notification.requestPermission();
    return result;
  } catch {
    return 'unsupported';
  }
}

export async function showProactiveNotificationSafe(title, body) {
  try {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    if (Notification.permission !== 'granted') return;
    if (document.visibilityState === 'visible') return;

    const options = {
      body: String(body || '').slice(0, 140),
      icon: '/ahyeon.jpg',
      badge: '/ahyeon.jpg',
      tag: 'ahyeon-proactive-nudge',
      renotify: true,
    };

    if ('serviceWorker' in navigator) {
      const registration = await navigator.serviceWorker.getRegistration();
      if (registration && typeof registration.showNotification === 'function') {
        await registration.showNotification(title, options);
        return;
      }
    }

    new Notification(title, options);
  } catch {
    // Fallback diam-diam di iOS / browser yang membatasi Notification API
  }
}

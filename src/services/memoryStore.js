const MEMORY_STORAGE_KEY = 'ahyeon_memory_vault_v1';
const MAX_ITEMS_PER_BUCKET = 20;
const MAX_CLOSED_TOPICS = 15;

function createEmptyVault() {
  return {
    userFacts: [],
    sharedLore: [],
    openThreads: [],
    closedTopics: [],
    updatedAt: null,
  };
}

function normalizeList(list, maxItems = MAX_ITEMS_PER_BUCKET) {
  if (!Array.isArray(list)) return [];
  const seen = new Set();
  const result = [];

  for (const item of list) {
    if (typeof item !== 'string') continue;
    const cleaned = item.trim();
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(cleaned);
  }

  return result.slice(-maxItems);
}

export function isTopicClosed(topic, closedTopics = []) {
  if (!topic || !Array.isArray(closedTopics) || closedTopics.length === 0) {
    return false;
  }
  const needle = String(topic).trim().toLowerCase();
  if (!needle) return false;
  return closedTopics.some((closed) => {
    const c = String(closed || '').trim().toLowerCase();
    if (!c) return false;
    return c === needle || (c.length >= 4 && needle.includes(c)) || (needle.length >= 4 && c.includes(needle));
  });
}

export function loadMemoryVault() {
  try {
    const raw = localStorage.getItem(MEMORY_STORAGE_KEY);
    if (!raw) return createEmptyVault();
    const parsed = JSON.parse(raw);
    const closedTopics = normalizeList(parsed?.closedTopics, MAX_CLOSED_TOPICS);
    const openThreads = normalizeList(parsed?.openThreads).filter(
      (item) => !isTopicClosed(item, closedTopics)
    );
    return {
      userFacts: normalizeList(parsed?.userFacts),
      sharedLore: normalizeList(parsed?.sharedLore),
      openThreads,
      closedTopics,
      updatedAt:
        typeof parsed?.updatedAt === 'string' ? parsed.updatedAt : null,
    };
  } catch {
    return createEmptyVault();
  }
}

export function saveMemoryVault(vault) {
  const closedTopics = normalizeList(vault?.closedTopics, MAX_CLOSED_TOPICS);
  const openThreads = normalizeList(vault?.openThreads).filter(
    (item) => !isTopicClosed(item, closedTopics)
  );
  const normalized = {
    userFacts: normalizeList(vault?.userFacts),
    sharedLore: normalizeList(vault?.sharedLore),
    openThreads,
    closedTopics,
    updatedAt: vault?.updatedAt || new Date().toISOString(),
  };

  try {
    localStorage.setItem(MEMORY_STORAGE_KEY, JSON.stringify(normalized));
  } catch {
    // Abaikan jika quota localStorage penuh atau tidak tersedia
  }

  return normalized;
}

export function mergeMemoryUpdates(currentVault, updates) {
  const base = currentVault || createEmptyVault();
  const closedTopics = normalizeList(
    [
      ...(base.closedTopics || []),
      ...(Array.isArray(updates?.closedTopics) ? updates.closedTopics : []),
    ],
    MAX_CLOSED_TOPICS
  );

  const openThreads = normalizeList([
    ...(base.openThreads || []),
    ...(Array.isArray(updates?.openThreads) ? updates.openThreads : []),
  ]).filter((item) => !isTopicClosed(item, closedTopics));

  const merged = {
    userFacts: normalizeList([
      ...(base.userFacts || []),
      ...(Array.isArray(updates?.userFacts) ? updates.userFacts : []),
    ]),
    sharedLore: normalizeList([
      ...(base.sharedLore || []),
      ...(Array.isArray(updates?.sharedLore) ? updates.sharedLore : []),
    ]),
    openThreads,
    closedTopics,
    updatedAt: new Date().toISOString(),
  };

  return saveMemoryVault(merged);
}

export function formatMemoryForPrompt(vault) {
  if (!vault) return '';
  const sections = [];

  if (vault.userFacts?.length) {
    sections.push(`- Fakta tentang user: ${vault.userFacts.join('; ')}`);
  }
  if (vault.sharedLore?.length) {
    sections.push(`- Inside jokes / shared lore: ${vault.sharedLore.join('; ')}`);
  }
  if (vault.openThreads?.length) {
    sections.push(`- Topik gantung / belum selesai: ${vault.openThreads.join('; ')}`);
  }
  if (vault.closedTopics?.length) {
    sections.push(
      `- Topik SUDAH SELESAI (JANGAN ditanyakan atau dibahas ulang): ${vault.closedTopics.join('; ')}`
    );
  }

  if (sections.length === 0) return '';

  return `\n\nMEMORY VAULT (ingatanmu tentang user — pakai sesekali secara natural kalau relevan, jangan dipaksakan atau dibacakan kaku):\n${sections.join('\n')}`;
}

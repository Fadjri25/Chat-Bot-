const MEMORY_STORAGE_KEY = 'ahyeon_memory_vault_v1';
const MAX_ITEMS_PER_BUCKET = 20;

function createEmptyVault() {
  return {
    userFacts: [],
    sharedLore: [],
    openThreads: [],
    updatedAt: null,
  };
}

function normalizeList(list) {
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

  return result.slice(-MAX_ITEMS_PER_BUCKET);
}

export function loadMemoryVault() {
  try {
    const raw = localStorage.getItem(MEMORY_STORAGE_KEY);
    if (!raw) return createEmptyVault();
    const parsed = JSON.parse(raw);
    return {
      userFacts: normalizeList(parsed?.userFacts),
      sharedLore: normalizeList(parsed?.sharedLore),
      openThreads: normalizeList(parsed?.openThreads),
      updatedAt:
        typeof parsed?.updatedAt === 'string' ? parsed.updatedAt : null,
    };
  } catch {
    return createEmptyVault();
  }
}

export function saveMemoryVault(vault) {
  const normalized = {
    userFacts: normalizeList(vault?.userFacts),
    sharedLore: normalizeList(vault?.sharedLore),
    openThreads: normalizeList(vault?.openThreads),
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
  const merged = {
    userFacts: normalizeList([
      ...(base.userFacts || []),
      ...(Array.isArray(updates?.userFacts) ? updates.userFacts : []),
    ]),
    sharedLore: normalizeList([
      ...(base.sharedLore || []),
      ...(Array.isArray(updates?.sharedLore) ? updates.sharedLore : []),
    ]),
    openThreads: normalizeList([
      ...(base.openThreads || []),
      ...(Array.isArray(updates?.openThreads) ? updates.openThreads : []),
    ]),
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
    sections.push(`- Topik gantung / rencana: ${vault.openThreads.join('; ')}`);
  }

  if (sections.length === 0) return '';

  return `\n\nMEMORY VAULT (ingatanmu tentang user — pakai sesekali secara natural kalau relevan, jangan dipaksakan atau dibacakan kaku):\n${sections.join('\n')}`;
}

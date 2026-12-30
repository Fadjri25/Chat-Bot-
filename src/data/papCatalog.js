const subfolderModules = import.meta.glob(
  '../assets/pap/*/*.{jpg,jpeg,png,webp}',
  {
    eager: true,
    import: 'default',
  }
);

const rootModules = import.meta.glob('../assets/pap/*.{jpg,jpeg,png,webp}', {
  eager: true,
  import: 'default',
});

const VALID_CATEGORIES = ['selfie', 'vibe', 'studio', 'food'];

function buildSlug(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/\.[^/.]+$/, '') // remove extension
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function buildTags(fileName, category) {
  const base = String(fileName || '')
    .toLowerCase()
    .replace(/\.[^/.]+$/, '');
  const words = base
    .split(/[^a-z0-9]+/)
    .map((w) => w.trim())
    .filter((w) => w.length > 1 && !/^\d+$/.test(w));

  return Array.from(new Set([category, ...words]));
}

function createItem(fileName, category, src) {
  const nameSlug = buildSlug(fileName);
  const id = nameSlug.startsWith(`${category}-`)
    ? nameSlug
    : `${category}-${nameSlug}`;

  return {
    id,
    fileName,
    category,
    tags: buildTags(fileName, category),
    src,
  };
}

const subfolderItems = Object.entries(subfolderModules)
  .map(([path, src]) => {
    const parts = path.split('/');
    const fileName = parts[parts.length - 1] || '';
    const folderName = (parts[parts.length - 2] || '').toLowerCase();

    if (!VALID_CATEGORIES.includes(folderName)) return null;
    return createItem(fileName, folderName, src);
  })
  .filter(Boolean);

const rootItems = Object.entries(rootModules)
  .map(([path, src]) => {
    const fileName = path.split('/').pop() || '';
    const lowerName = fileName.toLowerCase();
    const category = VALID_CATEGORIES.find((cat) =>
      lowerName.startsWith(`${cat}-`)
    );

    if (!category) return null;
    return createItem(fileName, category, src);
  })
  .filter(Boolean);

const papItems = [...subfolderItems, ...rootItems];

export function getPapById(id) {
  if (!id) return null;
  const normalized = String(id).trim().toLowerCase();
  return papItems.find((item) => item.id === normalized) || null;
}

export function getRandomPapByCategory(category, excludeIds = []) {
  const normalized = String(category || '').toLowerCase();
  const matches = papItems.filter((item) => item.category === normalized);

  if (matches.length === 0) {
    return null;
  }

  const excludedSet = new Set(excludeIds);
  const available = matches.filter((item) => !excludedSet.has(item.id));
  const pool = available.length > 0 ? available : matches;

  return pool[Math.floor(Math.random() * pool.length)];
}

export function findBestPapByQuery(query, category = null, excludeIds = []) {
  const tokens = String(query || '')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 1 && w !== 'pap' && w !== 'foto');

  const pool = category
    ? papItems.filter((item) => item.category === String(category).toLowerCase())
    : papItems;

  if (pool.length === 0) return null;
  if (tokens.length === 0) {
    return category ? getRandomPapByCategory(category, excludeIds) : null;
  }

  const excludedSet = new Set(excludeIds);
  let best = null;
  let bestScore = 0;

  for (const item of pool) {
    let score = 0;
    for (const token of tokens) {
      if (item.tags.includes(token)) {
        score += 3;
      } else if (item.id.includes(token)) {
        score += 1;
      }
    }
    if (score > 0 && !excludedSet.has(item.id)) {
      score += 0.5;
    }
    if (score > bestScore) {
      bestScore = score;
      best = item;
    }
  }

  return best;
}

export function getPapIndexForPrompt() {
  if (papItems.length === 0) return '';
  return papItems
    .map((item) => `${item.id}: ${item.tags.join(', ')}`)
    .join('\n');
}

export function getPapCatalog() {
  return papItems;
}

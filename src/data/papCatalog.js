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

const subfolderItems = Object.entries(subfolderModules)
  .map(([path, src]) => {
    const parts = path.split('/');
    const fileName = parts[parts.length - 1] || '';
    const folderName = (parts[parts.length - 2] || '').toLowerCase();

    if (!VALID_CATEGORIES.includes(folderName)) return null;

    return {
      id: `${folderName}/${fileName}`,
      category: folderName,
      src,
    };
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

    return {
      id: fileName,
      category,
      src,
    };
  })
  .filter(Boolean);

const papItems = [...subfolderItems, ...rootItems];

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

export function getPapCatalog() {
  return papItems;
}

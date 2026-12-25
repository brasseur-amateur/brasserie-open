/** Catalogue des auxiliaires, sels, acides et ingrédients divers de brassage. */
export type MiscUnit = 'g' | 'ml' | 'unité';
export interface MiscIngredient { id: string; name: string; category: string; unit: MiscUnit; note?: string; custom?: boolean }

const BUILTIN: MiscIngredient[] = [
  { id: 'gypsum', name: 'Sulfate de calcium (gypse)', category: 'Sels et minéraux', unit: 'g' },
  { id: 'calcium-chloride', name: 'Chlorure de calcium', category: 'Sels et minéraux', unit: 'g' },
  { id: 'epsom', name: 'Sulfate de magnésium (sel d’Epsom)', category: 'Sels et minéraux', unit: 'g' },
  { id: 'nacl', name: 'Chlorure de sodium (sel)', category: 'Sels et minéraux', unit: 'g' },
  { id: 'bicarbonate', name: 'Bicarbonate de sodium', category: 'Sels et minéraux', unit: 'g' },
  { id: 'calcium-carbonate', name: 'Carbonate de calcium (craie)', category: 'Sels et minéraux', unit: 'g' },
  { id: 'lactic-acid', name: 'Acide lactique (80 %)', category: 'Acides', unit: 'ml' },
  { id: 'phosphoric-acid', name: 'Acide phosphorique (75–85 %)', category: 'Acides', unit: 'ml' },
  { id: 'citric-acid', name: 'Acide citrique', category: 'Acides', unit: 'g' },
  { id: 'ascorbic-acid', name: 'Acide ascorbique (vitamine C)', category: 'Acides', unit: 'g' },
  { id: 'irish-moss', name: 'Irish moss (mousse irlandaise)', category: 'Clarifiants', unit: 'g' },
  { id: 'whirlfloc', name: 'Whirlfloc', category: 'Clarifiants', unit: 'unité' },
  { id: 'protafloc', name: 'Protafloc', category: 'Clarifiants', unit: 'g' },
  { id: 'gelatin', name: 'Gélatine alimentaire', category: 'Clarifiants', unit: 'g' },
  { id: 'biofine', name: 'Biofine Clear', category: 'Clarifiants', unit: 'ml' },
  { id: 'orange-sweet', name: 'Écorces d’orange douce', category: 'Épices et aromates', unit: 'g' },
  { id: 'orange-bitter', name: 'Écorces d’orange amère', category: 'Épices et aromates', unit: 'g' },
  { id: 'coriander', name: 'Graines de coriandre', category: 'Épices et aromates', unit: 'g' },
  { id: 'cinnamon', name: 'Cannelle', category: 'Épices et aromates', unit: 'g' },
  { id: 'clove', name: 'Clou de girofle', category: 'Épices et aromates', unit: 'g' },
  { id: 'licorice', name: 'Réglisse', category: 'Épices et aromates', unit: 'g' },
  { id: 'vanilla', name: 'Vanille', category: 'Épices et aromates', unit: 'g' },
  { id: 'coffee', name: 'Café', category: 'Autres ingrédients', unit: 'g' },
  { id: 'cocoa', name: 'Cacao', category: 'Autres ingrédients', unit: 'g' },
  { id: 'lactose', name: 'Lactose', category: 'Autres ingrédients', unit: 'g' },
  { id: 'sugar', name: 'Sucre / saccharose', category: 'Autres ingrédients', unit: 'g' },
  { id: 'honey', name: 'Miel', category: 'Autres ingrédients', unit: 'g' },
];

export const MISC_INGREDIENTS: MiscIngredient[] = BUILTIN.map((x) => ({ ...x }));
const STORAGE_KEY = 'brasserie-open:misc-ingredients';
const makeId = () => `misc-${Math.random().toString(36).slice(2, 9)}`;
const clean = (x: unknown): x is MiscIngredient => {
  if (!x || typeof x !== 'object') return false;
  const v = x as Record<string, unknown>;
  return typeof v.id === 'string' && typeof v.name === 'string' && !!v.name.trim()
    && typeof v.category === 'string' && !!v.category.trim() && ['g', 'ml', 'unité'].includes(String(v.unit));
};
const ORIGINALS = new Map(BUILTIN.map((x) => [x.id, { ...x }]));
function save(): void {
  try {
    const overrides: Record<string, { name: string; category: string; unit: MiscUnit }> = {};
    for (const x of MISC_INGREDIENTS) {
      const original = ORIGINALS.get(x.id);
      if (original && (x.name !== original.name || x.category !== original.category || x.unit !== original.unit)) {
        overrides[x.id] = { name: x.name, category: x.category, unit: x.unit };
      }
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ custom: MISC_INGREDIENTS.filter((x) => x.custom), overrides }));
  } catch { /* stockage local indisponible */ }
}
function load(): void {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}');
    if (!stored || typeof stored !== 'object') return;
    const data = stored as { custom?: unknown; overrides?: Record<string, Partial<MiscIngredient>> };
    for (const [id, patch] of Object.entries(data.overrides ?? {})) {
      const item = MISC_INGREDIENTS.find((x) => x.id === id);
      if (item && typeof patch.name === 'string' && typeof patch.category === 'string' && ['g', 'ml', 'unité'].includes(String(patch.unit))) {
        Object.assign(item, { name: patch.name, category: patch.category, unit: patch.unit });
      }
    }
    if (!Array.isArray(data.custom)) return;
    for (const raw of data.custom) if (clean(raw) && !MISC_INGREDIENTS.some((x) => x.id === raw.id || (x.name.toLowerCase() === raw.name.trim().toLowerCase() && x.category === raw.category))) {
      MISC_INGREDIENTS.push({ ...raw, name: raw.name.trim(), category: raw.category.trim(), custom: true });
    }
  } catch { /* données locales illisibles : le catalogue de départ reste disponible */ }
}
load();

export function addMiscIngredient(item: Omit<MiscIngredient, 'id' | 'custom'>): string {
  const id = makeId();
  MISC_INGREDIENTS.push({ ...item, id, name: item.name.trim(), category: item.category.trim(), custom: true });
  save();
  return id;
}
export function updateMiscIngredient(id: string, item: Omit<MiscIngredient, 'id' | 'custom'>): boolean {
  const found = MISC_INGREDIENTS.find((x) => x.id === id);
  if (!found || !item.name.trim() || !item.category.trim()) return false;
  Object.assign(found, item, { name: item.name.trim(), category: item.category.trim() });
  save();
  return true;
}
export function isModifiedMisc(id: string): boolean {
  const item = MISC_INGREDIENTS.find((x) => x.id === id);
  const original = ORIGINALS.get(id);
  return !!item && !!original && (item.name !== original.name || item.category !== original.category || item.unit !== original.unit);
}
export function resetMiscIngredient(id: string): void {
  const item = MISC_INGREDIENTS.find((x) => x.id === id);
  const original = ORIGINALS.get(id);
  if (item && original) { Object.assign(item, original); save(); }
}
export function removeMiscIngredient(id: string): void {
  const i = MISC_INGREDIENTS.findIndex((x) => x.id === id && x.custom);
  if (i >= 0) { MISC_INGREDIENTS.splice(i, 1); save(); }
}

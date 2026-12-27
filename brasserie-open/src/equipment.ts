/** Profils de matériel de brassage, enregistrés dans le navigateur. */
import type { WaterParams } from './library';

export interface EquipmentProfile {
  id: string;
  name: string;
  capacityL: string;
  water: WaterParams;
}

export const EQUIPMENT_KEY = 'brasserie-open:materiels';
export const DEFAULT_EQUIPMENT_ID = 'materiel-defaut';
export const DEFAULT_EQUIPMENT: EquipmentProfile = {
  id: DEFAULT_EQUIPMENT_ID,
  name: 'Matériel par défaut',
  capacityL: '30',
  water: { ratio: '3', absorb: '1', evap: '3', boil: '60', loss: '1,5', grainTemp: '20' },
};

const isText = (v: unknown): v is string => typeof v === 'string';
function clean(raw: unknown): EquipmentProfile | null {
  if (!raw || typeof raw !== 'object') return null;
  const o = raw as Record<string, unknown>;
  const w = o.water && typeof o.water === 'object' ? o.water as Record<string, unknown> : {};
  if (!isText(o.id) || !isText(o.name) || !o.name.trim()) return null;
  const d = DEFAULT_EQUIPMENT.water;
  return {
    id: o.id, name: o.name.trim(), capacityL: isText(o.capacityL) ? o.capacityL : '30',
    water: {
      ratio: isText(w.ratio) ? w.ratio : d.ratio, absorb: isText(w.absorb) ? w.absorb : d.absorb,
      evap: isText(w.evap) ? w.evap : d.evap, boil: isText(w.boil) ? w.boil : d.boil,
      loss: isText(w.loss) ? w.loss : d.loss, grainTemp: isText(w.grainTemp) ? w.grainTemp : d.grainTemp,
    },
  };
}

export function loadEquipment(): EquipmentProfile[] {
  try {
    const raw = JSON.parse(localStorage.getItem(EQUIPMENT_KEY) ?? 'null');
    if (Array.isArray(raw)) {
      const rows = raw.map(clean).filter((x): x is EquipmentProfile => !!x);
      if (rows.length) return rows.some((x) => x.id === DEFAULT_EQUIPMENT_ID) ? rows : [DEFAULT_EQUIPMENT, ...rows];
    }
  } catch { /* catalogue absent ou illisible */ }
  return [DEFAULT_EQUIPMENT];
}

export function saveEquipment(rows: EquipmentProfile[]): void {
  try { localStorage.setItem(EQUIPMENT_KEY, JSON.stringify(rows)); } catch { /* stockage indisponible */ }
}

export const newEquipmentId = () => `mat-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

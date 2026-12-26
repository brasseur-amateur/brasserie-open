import { useState } from 'react';
import { DEFAULT_EQUIPMENT, loadEquipment, newEquipmentId, saveEquipment, type EquipmentProfile } from './equipment';
import type { WaterParams } from './library';

const FIELDS: [keyof WaterParams, string, string][] = [
  ['ratio', 'Eau/grain', 'L/kg'], ['absorb', 'Absorption des drêches', 'L/kg'],
  ['evap', 'Évaporation', 'L/h'], ['boil', 'Durée d’ébullition de référence', 'min'],
  ['loss', 'Pertes (cuve, transfert, fond)', 'L'], ['grainTemp', 'Température du grain', '°C'],
];
const copy = (p: EquipmentProfile): EquipmentProfile => ({ ...p, water: { ...p.water } });

export default function EquipmentTab() {
  const [rows, setRows] = useState<EquipmentProfile[]>(() => loadEquipment());
  const [selected, setSelected] = useState(rows[0]?.id ?? DEFAULT_EQUIPMENT.id);
  const [message, setMessage] = useState('');
  const current = rows.find((x) => x.id === selected) ?? rows[0];
  const update = (patch: Partial<EquipmentProfile>) => {
    if (!current) return;
    const next = rows.map((x) => x.id === current.id ? { ...x, ...patch } : x);
    setRows(next); saveEquipment(next); setMessage('Matériel enregistré automatiquement.');
  };
  const updateWater = (key: keyof WaterParams, value: string) => {
    if (!current) return;
    update({ water: { ...current.water, [key]: value } });
  };
  const add = () => {
    const p: EquipmentProfile = { ...copy(DEFAULT_EQUIPMENT), id: newEquipmentId(), name: `Nouveau matériel ${rows.length}` };
    const next = [...rows, p]; setRows(next); saveEquipment(next); setSelected(p.id); setMessage('Nouveau matériel créé.');
  };
  const remove = () => {
    if (!current || current.id === DEFAULT_EQUIPMENT.id) { setMessage('Le matériel par défaut ne peut pas être supprimé.'); return; }
    if (!window.confirm(`Supprimer le matériel « ${current.name} » ?`)) return;
    const next = rows.filter((x) => x.id !== current.id); setRows(next); saveEquipment(next); setSelected(next[0].id); setMessage('Matériel supprimé.');
  };
  return <div className="wide"><section>
    <div className="top"><h2>Matériel de brassage</h2><button className="add" onClick={add}>+ Ajouter un matériel</button></div>
    <p className="hint">Crée un profil pour chaque installation. Les paramètres du profil sélectionné seront repris dans les calculs d’empâtage et de volumes de la recette.</p>
    <label className="field"><span>Matériel à configurer</span><select value={current?.id ?? ''} onChange={(e) => setSelected(e.target.value)}>{rows.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
    {current && <>
      <label className="field"><span>Nom du matériel</span><input value={current.name} onChange={(e) => update({ name: e.target.value })} /></label>
      <label className="field"><span>Capacité utile maximale</span><div><input inputMode="decimal" value={current.capacityL} onChange={(e) => update({ capacityL: e.target.value })} /><em>L</em></div></label>
      <h3>Paramètres de calcul des volumes</h3>
      <div className="two">{FIELDS.map(([key, label, unit]) => <label className="field" key={key}><span>{label}</span><div><input inputMode="decimal" value={current.water[key]} onChange={(e) => updateWater(key, e.target.value)} /><em>{unit}</em></div></label>)}</div>
      <p className="hint">La capacité maximale est informative pour le moment. Les six paramètres ci-dessus alimentent les calculs de la recette.</p>
      <button className="add" onClick={remove} disabled={current.id === DEFAULT_EQUIPMENT.id}>Supprimer ce matériel</button>
    </>}
    {message && <p className="hint" role="status">{message}</p>}
  </section></div>;
}

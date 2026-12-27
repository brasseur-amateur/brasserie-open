import { useState } from 'react';
import { DEFAULT_EQUIPMENT, loadEquipment, newEquipmentId, saveEquipment, type EquipmentProfile } from './equipment';
import type { WaterParams } from './library';

const FIELDS: [keyof WaterParams, string, string][] = [
  ['ratio', 'Eau / grain', 'L/kg'], ['absorb', 'Absorption des drêches', 'L/kg'],
  ['evap', 'Évaporation', 'L/h'], ['boil', 'Durée d’ébullition', 'min'],
  ['loss', 'Pertes', 'L'], ['grainTemp', 'Température du grain', '°C'],
];
const copy = (p: EquipmentProfile): EquipmentProfile => ({ ...p, water: { ...p.water } });
const display = (value: string, unit: string) => `${value || '—'} ${unit}`;

export default function EquipmentTab() {
  const [rows, setRows] = useState<EquipmentProfile[]>(() => loadEquipment());
  const [selected, setSelected] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const current = rows.find((x) => x.id === selected);
  const persist = (next: EquipmentProfile[]) => { setRows(next); saveEquipment(next); };
  const update = (patch: Partial<EquipmentProfile>) => {
    if (!current) return;
    persist(rows.map((x) => x.id === current.id ? { ...x, ...patch } : x));
    setMessage('Matériel enregistré automatiquement.');
  };
  const updateWater = (key: keyof WaterParams, value: string) => {
    if (current) update({ water: { ...current.water, [key]: value } });
  };
  const add = () => {
    const p: EquipmentProfile = { ...copy(DEFAULT_EQUIPMENT), id: newEquipmentId(), name: `Nouveau matériel ${rows.length}` };
    persist([...rows, p]); setSelected(p.id); setMessage('Nouveau matériel créé.');
  };
  const duplicate = (source: EquipmentProfile) => {
    const p = { ...copy(source), id: newEquipmentId(), name: `${source.name} (copie)` };
    persist([...rows, p]); setSelected(p.id); setMessage('Profil dupliqué.');
  };
  const remove = (profile: EquipmentProfile) => {
    if (profile.id === DEFAULT_EQUIPMENT.id) { setMessage('Le matériel par défaut ne peut pas être supprimé.'); return; }
    if (!window.confirm(`Supprimer le matériel « ${profile.name} » ?`)) return;
    const next = rows.filter((x) => x.id !== profile.id); persist(next);
    if (selected === profile.id) setSelected(null);
    setMessage('Matériel supprimé.');
  };

  return <div className="wide equipment-page"><div className="top"><h2>Matériel</h2><button className="add" onClick={add}>+ Nouveau profil</button></div>
    <p className="hint">Un aperçu de chaque installation. Les paramètres du profil choisi sont repris dans les calculs de la recette.</p>
    <div className="equipment-grid">
      {rows.map((p) => <article className="equipment-card" key={p.id}>
        <h3>{p.name}</h3>
        <dl>
          <div><dt>Capacité utile</dt><dd>{display(p.capacityL, 'L')}</dd></div>
          <div><dt>Ébullition</dt><dd>{display(p.water.boil, 'min')}</dd></div>
          <div><dt>Évaporation</dt><dd>{display(p.water.evap, 'L/h')}</dd></div>
          <div><dt>Pertes</dt><dd>{display(p.water.loss, 'L')}</dd></div>
          <div><dt>Eau / grain</dt><dd>{display(p.water.ratio, 'L/kg')}</dd></div>
          <div><dt>Absorption drêches</dt><dd>{display(p.water.absorb, 'L/kg')}</dd></div>
          <div><dt>Température grain</dt><dd>{display(p.water.grainTemp, '°C')}</dd></div>
        </dl>
        <div className="equipment-actions">
          <button className="equipment-btn" onClick={() => setSelected(selected === p.id ? null : p.id)}>{selected === p.id ? 'Fermer' : 'Modifier'}</button>
          <button className="equipment-btn" onClick={() => duplicate(p)}>Dupliquer</button>
          <button className="equipment-btn danger" onClick={() => remove(p)} disabled={p.id === DEFAULT_EQUIPMENT.id}>Supprimer</button>
        </div>
      </article>)}
    </div>
    {current && <section className="equipment-editor">
      <div className="top"><h3>Modifier : {current.name}</h3><button className="equipment-btn" onClick={() => setSelected(null)}>Fermer</button></div>
      <label className="field"><span>Nom du matériel</span><input value={current.name} onChange={(e) => update({ name: e.target.value })} /></label>
      <label className="field"><span>Capacité utile maximale</span><div><input inputMode="decimal" value={current.capacityL} onChange={(e) => update({ capacityL: e.target.value })} /><em>L</em></div></label>
      <h3>Paramètres de calcul des volumes</h3>
      <div className="two">{FIELDS.map(([key, label, unit]) => <label className="field" key={key}><span>{label}</span><div><input inputMode="decimal" value={current.water[key]} onChange={(e) => updateWater(key, e.target.value)} /><em>{unit}</em></div></label>)}</div>
      <p className="hint">La capacité maximale est informative. Les paramètres d’eau ci-dessus alimentent les calculs de la recette.</p>
    </section>}
    {message && <p className="hint" role="status">{message}</p>}
  </div>;
}

import { Component, type ReactNode } from 'react';

const PREFIX = 'brasserie-open:';

/** Toutes les données de l'application dans ce navigateur, en texte (pour une sauvegarde brute avant de tout réinitialiser). */
export function dumpData(): string {
  const out: Record<string, string> = {};
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(PREFIX)) out[k] = localStorage.getItem(k) ?? '';
    }
  } catch { /* stockage indisponible */ }
  return JSON.stringify(out, null, 2);
}

export function downloadText(text: string, filename: string): void {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Supprime l'application hors connexion (service worker et copies en mémoire) sans toucher aux recettes ni aux autres données. */
export async function clearAppCache(): Promise<void> {
  try {
    const regs = (await navigator.serviceWorker?.getRegistrations?.()) ?? [];
    await Promise.all(regs.map((r) => r.unregister()));
    const keys = (await globalThis.caches?.keys?.()) ?? [];
    await Promise.all(keys.map((k) => globalThis.caches.delete(k)));
  } catch { /* sans effet */ }
}

export function eraseData(): void {
  try {
    for (const k of Object.keys(localStorage)) if (k.startsWith(PREFIX)) localStorage.removeItem(k);
  } catch { /* stockage indisponible */ }
}

/** Écran affiché quand l'application plante : explique la situation et propose des réparations qui ne détruisent rien par défaut. */
export function CrashPanel({ error }: { error: unknown }) {
  const e = error instanceof Error ? error : new Error(String(error));
  const reload = () => location.reload();
  return (
    <div className="crash" role="alert">
      <h1>L’application n’a pas pu démarrer</h1>
      <p>Vos recettes ne sont pas effacées : elles restent dans ce navigateur. Essayez d’abord <b>Recharger</b>, puis <b>Vider le cache de l’application</b>.</p>
      <div className="crash-btns">
        <button className="save" onClick={reload}>Recharger</button>
        <button className="add" onClick={() => { void clearAppCache().then(reload); }}>Vider le cache de l’application</button>
        <button className="add" onClick={() => downloadText(dumpData(), 'brasserie-open-donnees.json')}>Télécharger mes données</button>
        <button className="add" onClick={() => { if (window.confirm('Effacer toutes les données de l’application dans ce navigateur ? Téléchargez-les d’abord.')) { eraseData(); reload(); } }}>Effacer mes données</button>
      </div>
      <p className="hint">À communiquer si le problème persiste :</p>
      <pre>{`${e.name}: ${e.message}\n${(e.stack ?? '').split('\n').slice(0, 4).join('\n')}\n${navigator.userAgent}`}</pre>
    </div>
  );
}

export class ErrorBoundary extends Component<{ children: ReactNode }, { error: unknown }> {
  state = { error: null as unknown };
  static getDerivedStateFromError(error: unknown) { return { error }; }
  render() { return this.state.error ? <CrashPanel error={this.state.error} /> : this.props.children; }
}

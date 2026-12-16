// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CrashPanel, ErrorBoundary, clearAppCache, dumpData, eraseData } from './ErrorScreen';

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const click = (el: Element) => el.dispatchEvent(new MouseEvent('click', { bubbles: true }));

describe('écran d’aide quand l’application plante', () => {
  afterEach(() => { localStorage.clear(); vi.restoreAllMocks(); });

  it('dumpData ne reprend que les données de l’application', () => {
    localStorage.setItem('brasserie-open:bibliotheque', '{"a":1}');
    localStorage.setItem('theme', 'dark');
    expect(JSON.parse(dumpData())).toEqual({ 'brasserie-open:bibliotheque': '{"a":1}' });
    eraseData();
    expect(localStorage.getItem('brasserie-open:bibliotheque')).toBeNull();
    expect(localStorage.getItem('theme')).toBe('dark');
  });

  it('l’ErrorBoundary affiche l’erreur et les réparations au lieu d’une page blanche', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const Boom = () => { throw new Error('quelque chose a cassé'); };
    const host = document.createElement('div');
    document.body.appendChild(host);
    const root = createRoot(host);
    await act(async () => { root.render(<ErrorBoundary><Boom /></ErrorBoundary>); });
    expect(host.querySelector('[role="alert"]')!.textContent).toContain('n’a pas pu démarrer');
    expect(host.querySelector('pre')!.textContent).toContain('quelque chose a cassé');
    expect([...host.querySelectorAll('button')].map((b) => b.textContent)).toEqual(['Recharger', 'Vider le cache de l’application', 'Télécharger mes données', 'Effacer mes données']);
    await act(async () => { root.unmount(); });
  });

  it('laisse l’application s’afficher normalement quand il n’y a pas d’erreur', async () => {
    const host = document.createElement('div');
    document.body.appendChild(host);
    const root = createRoot(host);
    await act(async () => { root.render(<ErrorBoundary><p>tout va bien</p></ErrorBoundary>); });
    expect(host.textContent).toBe('tout va bien');
    await act(async () => { root.unmount(); });
  });

  it('télécharge les données, efface après confirmation, et vide le cache sans toucher aux données', async () => {
    localStorage.setItem('brasserie-open:stock', '{"malts":[]}');
    const created: Blob[] = [];
    URL.createObjectURL = (b: Blob | MediaSource) => { created.push(b as Blob); return 'blob:x'; };
    URL.revokeObjectURL = () => {};
    const clicks = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    const host = document.createElement('div');
    document.body.appendChild(host);
    const root = createRoot(host);
    await act(async () => { root.render(<CrashPanel error={new Error('x')} />); });
    const btn = (t: string) => [...host.querySelectorAll('button')].find((b) => b.textContent === t)!;
    await act(async () => { click(btn('Télécharger mes données')); });
    expect(clicks).toHaveBeenCalledTimes(1);
    expect(await created[0].text()).toContain('brasserie-open:stock');
    window.confirm = () => false;
    await act(async () => { click(btn('Effacer mes données')); });
    expect(localStorage.getItem('brasserie-open:stock')).not.toBeNull();
    const unregister = vi.fn(async () => true);
    Object.defineProperty(navigator, 'serviceWorker', { value: { getRegistrations: async () => [{ unregister }] }, configurable: true });
    const deleted: string[] = [];
    Object.defineProperty(globalThis, 'caches', { value: { keys: async () => ['a', 'b'], delete: async (k: string) => { deleted.push(k); return true; } }, configurable: true });
    await clearAppCache();
    expect(unregister).toHaveBeenCalled();
    expect(deleted).toEqual(['a', 'b']);
    expect(localStorage.getItem('brasserie-open:stock')).not.toBeNull();
    await act(async () => { root.unmount(); });
  });

  it('le garde-fou de index.html affiche l’aide si rien ne s’est affiché, et seulement dans ce cas', () => {
    vi.useFakeTimers();
    const code = /<script id="bo-watchdog">([\s\S]*?)<\/script>/.exec(readFileSync('index.html', 'utf8'))![1];
    document.body.innerHTML = '<div id="root"></div>';
    new Function(code)();
    window.dispatchEvent(new Event('load'));
    vi.advanceTimersByTime(4100);
    const box = document.getElementById('bo-crash')!;
    expect(box.textContent).toContain('n’a pas pu démarrer');
    expect(box.querySelectorAll('button')).toHaveLength(3);
    document.body.innerHTML = '<div id="root"><p>app</p></div>';
    (window as unknown as { __boShowCrash: () => void }).__boShowCrash();
    expect(document.getElementById('bo-crash')).toBeNull();
    vi.useRealTimers();
  });
});

// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { beforeEach, describe, expect, it } from 'vitest';
import { defaultRecipe } from './library';
import StockTab from './StockTab';
import { loadStock } from './stock';

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
function type(input: HTMLInputElement, value: string) {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, value);
  input.dispatchEvent(new Event('input', { bubbles: true }));
}
const click = (el: Element) => el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
const KEY = 'brasserie-open:stock';

describe('stock : levures', () => {
  beforeEach(() => localStorage.clear());

  it('charge un ancien stock sans levures et convertit les anciens identifiants de levure', () => {
    localStorage.setItem(KEY, JSON.stringify({ malts: [], hops: [] }));
    expect(loadStock().yeasts).toEqual([]);
    localStorage.setItem(KEY, JSON.stringify({ malts: [], hops: [], yeasts: [{ id: 'l1', ingredientId: 'us05', name: 'US-05', quantity: '3', log: [] }] }));
    expect(loadStock().yeasts[0].ingredientId).toBe('fermentis-safale-us-05');
  });

  it('affiche une section Levures : on choisit la levure, on compte en sachets et on retire', async () => {
    const host = document.createElement('div');
    document.body.appendChild(host);
    const root = createRoot(host);
    await act(async () => { root.render(<StockTab recipe={null} />); });
    expect([...host.querySelectorAll('h2')].map((h) => h.textContent)).toEqual(['Stock', 'Malts', 'Houblons', 'Levures']);
    expect(host.textContent).toContain('Quantité (sachets)');
    expect(host.textContent).toContain('Atténuation (%)');
    const add = [...host.querySelectorAll('button')].filter((b) => b.textContent === '+ Lot')[2];
    await act(async () => { click(add); });
    const name = host.querySelector<HTMLInputElement>('input[aria-label="Levures : nom"]')!;
    await act(async () => { name.focus(); name.dispatchEvent(new FocusEvent('focusin', { bubbles: true })); });
    await act(async () => { type(name, 'us-05'); });
    await act(async () => { host.querySelector('.pick-list li[role="option"]')!.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true })); });
    expect(name.value).toBe('SafAle US-05');
    expect(host.querySelector<HTMLInputElement>('input[aria-label="Atténuation (%)"]')!.value).toBe('80');
    const qty = () => host.querySelectorAll<HTMLInputElement>('input[aria-label="Quantité"]')[0];
    await act(async () => { type(qty(), '3'); });
    await act(async () => { type(host.querySelector<HTMLInputElement>('input[aria-label="Retrait"]')!, '1'); });
    await act(async () => { click([...host.querySelectorAll('button')].find((b) => b.textContent === 'Retirer')!); });
    expect(qty().value).toBe('2');
    expect(host.textContent).toContain('Total en stock : 2 sachets');
    const saved = JSON.parse(localStorage.getItem(KEY)!);
    expect(saved.yeasts[0]).toMatchObject({ ingredientId: 'fermentis-safale-us-05', name: 'SafAle US-05', quantity: '2' });
    await act(async () => { root.unmount(); });
  });

  it('« Déduire la recette en cours » retire un sachet par levure', async () => {
    localStorage.setItem(KEY, JSON.stringify({ malts: [], hops: [], yeasts: [{ id: 'l1', ingredientId: 'fermentis-safale-us-05', name: 'SafAle US-05', value: '80', date: '2026-01-01', quantity: '3', log: [] }] }));
    window.confirm = () => true;
    const host = document.createElement('div');
    document.body.appendChild(host);
    const root = createRoot(host);
    await act(async () => { root.render(<StockTab recipe={{ ...defaultRecipe('Test'), yeastId: 'fermentis-safale-us-05', extraYeasts: ['fermentis-safale-s-04'] }} />); });
    await act(async () => { click([...host.querySelectorAll('button')].find((b) => b.textContent === 'Déduire la recette en cours')!); });
    expect(JSON.parse(localStorage.getItem(KEY)!).yeasts[0].quantity).toBe('2');
    expect(host.textContent).toContain('SafAle S-04 (1 sachet)'); // pas de stock pour la deuxième levure
    expect(host.textContent).not.toContain('SafAle US-05 (1 sachet)');
    await act(async () => { root.unmount(); });
  });
});

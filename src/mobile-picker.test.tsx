// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { beforeEach, describe, expect, it } from 'vitest';
import RecipeBuilder from './RecipeBuilder';

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
function type(input: HTMLInputElement, value: string) {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, value);
  input.dispatchEvent(new Event('input', { bubbles: true }));
}
const click = (el: Element) => el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
const rect = (r: Partial<DOMRect>) => () => ({ x: 0, y: 0, left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0, toJSON: () => ({}), ...r }) as DOMRect;

describe('ajout de houblons sur téléphone', () => {
  beforeEach(() => localStorage.clear());
  const mount = async () => {
    const host = document.createElement('div');
    document.body.appendChild(host);
    const root = createRoot(host);
    await act(async () => { root.render(<RecipeBuilder />); });
    return { host, root };
  };
  const focus = async (input: HTMLInputElement) => { await act(async () => { input.focus(); input.dispatchEvent(new FocusEvent('focusin', { bubbles: true })); }); };

  it('chaque ligne de houblon a huit cellules, dont six légendées pour l’affichage compact', async () => {
    const { host, root } = await mount();
    const row = host.querySelector('.row.hrow:not(.head)')!;
    expect(row.children).toHaveLength(8);
    expect([...row.querySelectorAll(':scope > .hf')].map((c) => c.getAttribute('data-cap'))).toEqual(['% alpha', 'Grammes', 'Usage', 'Min', '°C', 'IBU']);
    expect(row.querySelector('.hf select[aria-label="Usage"]')).not.toBeNull();
    expect(row.querySelector('.hf output[aria-label="IBU de la ligne"]')).not.toBeNull();
    await act(async () => { root.unmount(); });
  });

  it('la liste de recherche s’ouvre en position fixe, sous le champ quand la place le permet', async () => {
    const { host, root } = await mount();
    await act(async () => { click([...host.querySelectorAll('button')].find((b) => b.textContent === '+ Houblon')!); });
    const inputs = host.querySelectorAll<HTMLInputElement>('input[aria-label="Houblon"]');
    const input = inputs[inputs.length - 1];
    input.getBoundingClientRect = rect({ left: 20, top: 300, bottom: 336, width: 200, height: 36 });
    await focus(input);
    const list = host.querySelector<HTMLElement>('.pick-list')!;
    expect(list.style.position).toBe('fixed');
    expect(list.style.top).toBe('338px');
    expect(list.style.left).toBe('20px');
    expect(list.style.width).toBe('260px'); // au moins la largeur d'un nom de houblon, même dans une cellule étroite
    await act(async () => { root.unmount(); });
  });

  it('passe au-dessus du champ quand le clavier laisse trop peu de place en dessous', async () => {
    const { host, root } = await mount();
    await act(async () => { click([...host.querySelectorAll('button')].find((b) => b.textContent === '+ Houblon')!); });
    const inputs = host.querySelectorAll<HTMLInputElement>('input[aria-label="Houblon"]');
    const input = inputs[inputs.length - 1];
    Object.defineProperty(window, 'innerHeight', { value: 700, configurable: true });
    Object.defineProperty(window, 'visualViewport', { value: { offsetTop: 0, height: 380, width: 360, addEventListener() {}, removeEventListener() {} }, configurable: true });
    input.getBoundingClientRect = rect({ left: 10, top: 300, bottom: 336, width: 300, height: 36 });
    await focus(input);
    const list = host.querySelector<HTMLElement>('.pick-list')!;
    expect(list.style.position).toBe('fixed');
    expect(list.style.bottom).toBe('402px'); // 700 - 300 + 2 : la liste se termine juste au-dessus du champ
    expect(list.style.top).toBe('auto');
    Object.defineProperty(window, 'visualViewport', { value: undefined, configurable: true });
    await act(async () => { root.unmount(); });
  });

  it('permet de chercher, choisir un houblon et remplit son alpha-acide', async () => {
    const { host, root } = await mount();
    await act(async () => { click([...host.querySelectorAll('button')].find((b) => b.textContent === '+ Houblon')!); });
    const inputs = host.querySelectorAll<HTMLInputElement>('input[aria-label="Houblon"]');
    const input = inputs[inputs.length - 1];
    await focus(input);
    await act(async () => { type(input, 'mosaic'); });
    const option = [...host.querySelectorAll('.pick-list li[role="option"]')].find((li) => li.textContent === 'MosaicÉtats-Unis' || li.textContent === 'Mosaic États-Unis')!;
    expect(option).toBeDefined();
    await act(async () => { option.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true })); });
    expect(input.value).toBe('Mosaic');
    const aa = host.querySelectorAll<HTMLInputElement>('input[aria-label="Alpha-acides en %"]');
    expect(parseFloat(aa[aa.length - 1].value.replace(',', '.'))).toBeGreaterThan(5);
    await act(async () => { root.unmount(); });
  });
});

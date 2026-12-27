// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { describe, expect, it } from 'vitest';
import App from './App';
import { abvSimple, refractometerFg } from './engine';

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
function type(input: HTMLInputElement, value: string) {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, value);
  input.dispatchEvent(new Event('input', { bubbles: true }));
}
const fr = (x: number, d: number) => x.toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d });

describe('réfractomètre : facteur de correction à l’ouverture', () => {
  localStorage.clear();
  const host = document.createElement('div');
  document.body.appendChild(host);
  const root = createRoot(host);
  const factor = () => [...host.querySelectorAll('label.field')].find((l) => l.textContent!.startsWith('Facteur de correction moût'))!.querySelector('input')!;
  const result = (label: string) => [...host.querySelectorAll('.result')].find((r) => r.textContent!.startsWith(label))!.textContent!;

  it('vaut 1 au départ et le calcul n’applique alors aucune correction', async () => {
    await act(async () => { root.render(<App />); });
    expect(factor().value).toBe('1');
    const fg = refractometerFg(1.05, 7, 1);
    expect(result('Densité actuelle estimée')).toContain(fr(fg, 3));
    expect(result('Alcool estimé')).toContain(fr(abvSimple(1.05, fg), 1));
  });

  it('reste modifiable : 1,04 redonne l’ancien calcul', async () => {
    await act(async () => { type(factor(), '1,04'); });
    expect(factor().value).toBe('1,04');
    expect(result('Densité actuelle estimée')).toContain(fr(refractometerFg(1.05, 7, 1.04), 3));
    expect(refractometerFg(1.05, 7, 1.04)).not.toBeCloseTo(refractometerFg(1.05, 7, 1), 4);
    await act(async () => { root.unmount(); });
  });
});

import { Window } from 'happy-dom';
import * as matchers from '@testing-library/jest-dom/matchers';
import { expect, afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';

const win = new Window({ url: 'http://localhost:5173/' });

const domKeys = [
  'window',
  'document',
  'navigator',
  'location',
  'HTMLElement',
  'HTMLInputElement',
  'HTMLSelectElement',
  'HTMLButtonElement',
  'Element',
  'Node',
  'Text',
  'Event',
  'CustomEvent',
  'KeyboardEvent',
  'MouseEvent',
  'FocusEvent',
  'InputEvent',
  'MutationObserver',
  'getComputedStyle',
];

for (const key of domKeys) {
  const val = key === 'window' ? win : win[key];
  if (val === undefined) continue;
  const boundVal = typeof val === 'function' && key === 'getComputedStyle' ? val.bind(win) : val;
  Object.defineProperty(globalThis, key, {
    value: boundVal,
    writable: true,
    configurable: true,
  });
}

expect.extend(matchers);

afterEach(() => {
  cleanup();
});

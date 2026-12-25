import { Window } from 'happy-dom';
import * as matchers from '@testing-library/jest-dom/matchers';
import { expect, beforeAll, afterEach, afterAll } from 'vitest';

let win;
let rtlCleanup;
const savedGlobals = new Map();

beforeAll(async () => {
  win = new Window({ url: 'http://localhost:5173/' });

  const domKeys = [
    'window',
    'document',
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
    if (key in globalThis) {
      savedGlobals.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
    }
    const val = key === 'window' ? win : win[key];
    if (val === undefined) continue;
    const boundVal =
      typeof val === 'function' && key === 'getComputedStyle'
        ? val.bind(win)
        : val;
    Object.defineProperty(globalThis, key, {
      value: boundVal,
      writable: true,
      configurable: true,
    });
  }

  const rtl = await import('@testing-library/react');
  rtlCleanup = rtl.cleanup;
});

expect.extend(matchers);

afterEach(() => {
  if (rtlCleanup) rtlCleanup();
});

afterAll(async () => {
  for (const [key, desc] of savedGlobals.entries()) {
    if (desc) Object.defineProperty(globalThis, key, desc);
  }
  delete globalThis.window;
  delete globalThis.document;
  if (win) {
    await win.close();
  }
});

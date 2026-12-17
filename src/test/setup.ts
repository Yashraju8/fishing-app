import '@testing-library/jest-dom/vitest';
import 'fake-indexeddb/auto';
import { afterEach, vi } from 'vitest';
import { cleanup } from '@testing-library/react';

// MapLibre needs WebGL, which jsdom lacks; components are tested without the real map.
vi.mock('../map/MapView', () => ({ MapView: () => null }));

// near.json (Phase 6) isn't served in tests: answer 404 so the app shows its "not available yet" state.
const realFetch = globalThis.fetch;
globalThis.fetch = ((input: RequestInfo | URL, init?: RequestInit) =>
  (String(input instanceof Request ? input.url : input).includes('data/near.json')
    ? Promise.resolve(new Response('', { status: 404 }))
    : realFetch(input, init))) as typeof fetch;

afterEach(() => cleanup());

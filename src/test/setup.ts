import '@testing-library/jest-dom/vitest';
import 'fake-indexeddb/auto';
import { afterEach, vi } from 'vitest';
import { cleanup } from '@testing-library/react';

// MapLibre needs WebGL, which jsdom lacks; components are tested without the real map.
vi.mock('../map/MapView', () => ({ MapView: () => null }));

afterEach(() => cleanup());

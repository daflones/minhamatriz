import '@testing-library/jest-dom/vitest';
import { vi } from 'vitest';

// jsdom não implementa IntersectionObserver (usado por motion whileInView)
class IO {
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() { return []; }
}
vi.stubGlobal('IntersectionObserver', IO);

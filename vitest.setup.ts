import { afterEach } from 'vitest';

// Em ambiente jsdom, limpa a árvore renderizada entre os testes.
afterEach(async () => {
  if (typeof document !== 'undefined') {
    const { cleanup } = await import('@testing-library/react');
    cleanup();
  }
});

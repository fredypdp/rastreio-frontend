import { afterEach, vi } from 'vitest';

// O SearchableSelect (o único seletor) lê o tema; os testes de tela não precisam do ThemeProvider.
vi.mock('@/context/ThemeContext', () => ({
  useTheme: () => ({ theme: 'light', toggleTheme: () => {} }),
  ThemeProvider: ({ children }: { children: unknown }) => children,
}));

// Em ambiente jsdom, limpa a árvore renderizada entre os testes.
afterEach(async () => {
  if (typeof document !== 'undefined') {
    const { cleanup } = await import('@testing-library/react');
    cleanup();
  }
});

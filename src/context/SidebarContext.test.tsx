// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { SidebarProvider, useSidebar } from './SidebarContext';

describe('SidebarContext', () => {
  it('closeMobileSidebar tem identidade estável: o AppSidebar o usa como dependência de efeito e fecha o menu a cada rota', () => {
    const { result } = renderHook(() => useSidebar(), { wrapper: SidebarProvider });
    const antes = result.current.closeMobileSidebar;
    act(() => result.current.toggleMobileSidebar());
    expect(result.current.isMobileOpen).toBe(true);
    // Depois de re-renderizar, a função é a mesma. Se mudasse a cada render, o efeito por rota fecharia o
    // menu mobile logo depois de abrir e ele nunca ficaria aberto.
    expect(result.current.closeMobileSidebar).toBe(antes);
    act(() => result.current.closeMobileSidebar());
    expect(result.current.isMobileOpen).toBe(false);
  });
});

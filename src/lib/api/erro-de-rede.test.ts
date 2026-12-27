// @vitest-environment jsdom
import { describe, expect, it, vi, afterEach } from 'vitest';
import { api, formatApiError, MENSAGEM_SEM_LIGACAO } from './client';

// A URL é lida quando o módulo carrega: define-se antes dos imports.
vi.hoisted(() => { process.env.NEXT_PUBLIC_API_URL = 'http://api.teste'; });

describe('falha de ligação', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('o pedido sai pela rede e a resposta chega a quem pediu', async () => {
    const rede = vi.fn().mockResolvedValue(new Response('{"ok":true}', { status: 200, headers: { 'Content-Type': 'application/json' } }));
    vi.stubGlobal('fetch', rede);
    await expect(api.get('/qualquer')).resolves.toEqual({ ok: true });
    expect(rede).toHaveBeenCalledTimes(1);
  });

  it('não mostra o texto cru do navegador', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    const rede = vi.mocked(fetch);
    const erro = await api.get('/qualquer').catch((e) => e);
    expect(rede).toHaveBeenCalledTimes(1);
    expect(formatApiError(erro, 'x')).toBe(MENSAGEM_SEM_LIGACAO);
  });
});

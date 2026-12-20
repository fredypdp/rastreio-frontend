// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import AvisoCredenciaisConta from './AvisoCredenciaisConta';

describe('AvisoCredenciaisConta', () => {
  it('não renderiza sem resultado', () => {
    const { container } = render(<AvisoCredenciaisConta quem="Ana" />);
    expect(container.innerHTML).toBe("");
  });

  it('enviada por SMS ou por e-mail diz o canal verdadeiro', () => {
    const { rerender } = render(<AvisoCredenciaisConta quem="Ana" credenciais={{ canal: 'sms', enviada: true }} />);
    expect(screen.getByText(/enviadas por SMS/)).toBeTruthy();
    rerender(<AvisoCredenciaisConta quem="Ana" credenciais={{ canal: 'email', enviada: true }} />);
    expect(screen.getByText(/enviadas por e-mail/)).toBeTruthy();
  });

  it('falha de envio: a conta fica, e o caminho é reenviar (nunca excluir e recriar)', () => {
    render(<AvisoCredenciaisConta quem="Ana" credenciais={{ canal: 'sms', enviada: false, motivo: 'falha_envio' }} />);
    const texto = screen.getByText(/continua ativa/).textContent ?? '';
    expect(texto).toContain('Reenviar credenciais');
    expect(texto).toContain('não é preciso excluir');
    expect(texto).not.toMatch(/exclua esta conta/i);
  });

  it('e-mail não configurado tem texto próprio', () => {
    render(<AvisoCredenciaisConta quem="Ana" credenciais={{ canal: 'email', enviada: false, motivo: 'canal_email_indisponivel' }} />);
    expect(screen.getByText(/envio de e-mail não está configurado/i)).toBeTruthy();
  });
});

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
    // Por e-mail nunca vai senha (Parte 48): só o link para a definir.
    expect(screen.getByText(/por e-mail um link para definir a senha/)).toBeTruthy();
    expect(screen.queryByText(/temporária/)).toBeNull();
  });

  it('falha de envio: a conta fica, e o caminho é reenviar (nunca excluir e recriar)', () => {
    render(<AvisoCredenciaisConta quem="Ana" credenciais={{ canal: 'sms', enviada: false, motivo: 'falha_envio' }} />);
    const texto = screen.getByText(/continua ativa/).textContent ?? '';
    expect(texto).toContain('Reenviar credenciais');
    expect(texto).toContain('não é preciso excluir');
    expect(texto).not.toMatch(/exclua esta conta/i);
  });

  it('nenhum motivo interno chega à tela, mesmo que o servidor o mande', () => {
    for (const motivo of ['ambiente_nao_producao', 'provedor_nao_configurado', 'canal_email_indisponivel']) {
      const { container, unmount } = render(
        <AvisoCredenciaisConta quem="Ana" credenciais={{ canal: 'email', enviada: false, motivo: motivo as never }} />,
      );
      expect(container.textContent).toContain('Não foi possível enviar o e-mail');
      expect(container.textContent).not.toMatch(/ambiente|produção|provedor|configurad/i);
      unmount();
    }
  });
});

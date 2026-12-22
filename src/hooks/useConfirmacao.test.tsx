// @vitest-environment jsdom
import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, screen, cleanup, fireEvent, act } from '@testing-library/react';
import { useConfirmacao } from './useConfirmacao';
import SubtelaDeTexto from '@/components/common/SubtelaDeTexto';

afterEach(cleanup);

function Tela({ onResposta }: { onResposta: (ok: boolean) => void }) {
  const { confirmar, dialogo } = useConfirmacao();
  return (
    <>
      <button onClick={async () => onResposta(await confirmar({ titulo: 'Apagar', mensagem: 'Apagar isto?', confirmar: 'Apagar agora' }))}>abrir</button>
      {dialogo}
    </>
  );
}

async function abrirE(acao: () => void) {
  const resposta = vi.fn();
  render(<Tela onResposta={resposta} />);
  fireEvent.click(screen.getByText('abrir'));
  await act(async () => acao());
  return resposta;
}

describe('useConfirmacao', () => {
  it('só o botão que nomeia a ação responde sim', async () => {
    expect(await abrirE(() => fireEvent.click(screen.getByText('Apagar agora')))).toHaveBeenCalledWith(true);
  });
  it('Cancelar responde não', async () => {
    expect(await abrirE(() => fireEvent.click(screen.getByText('Cancelar')))).toHaveBeenCalledWith(false);
  });
  it('Esc responde não', async () => {
    expect(await abrirE(() => fireEvent.keyDown(document, { key: 'Escape' }))).toHaveBeenCalledWith(false);
  });
});

describe('SubtelaDeTexto', () => {
  it('obrigatório: não confirma sem texto; Cancelar não confirma', () => {
    const confirmar = vi.fn();
    const fechar = vi.fn();
    render(<SubtelaDeTexto titulo="Reprovar" rotulo="Motivo" obrigatorio confirmar="Reprovar agora" onConfirmar={confirmar} onFechar={fechar} />);
    fireEvent.click(screen.getByText('Reprovar agora'));
    fireEvent.click(screen.getByText('Cancelar'));
    expect(confirmar).not.toHaveBeenCalled();
    expect(fechar).toHaveBeenCalled();
    fireEvent.change(screen.getByRole('textbox'), { target: { value: '  falta o documento  ' } });
    fireEvent.click(screen.getByText('Reprovar agora'));
    expect(confirmar).toHaveBeenCalledWith('falta o documento');
  });
});

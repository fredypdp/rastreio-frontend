"use client";
// Confirmação e aviso do sistema (Plano 2, Partes 14 e 29): substituem `window.confirm` e `alert`.
// Fechar, Esc, clicar fora ou "Cancelar" respondem SEMPRE "não": nenhuma ação corre sem o clique no
// botão que a nomeia. Sem campo de texto (para texto usa-se `<SubtelaDeTexto>`, regra 17).
import { useCallback, useEffect, useRef, useState } from "react";
import { Modal } from "@/components/ui/modal";
import { Subtela } from "@/components/ui/subtela";
import Button from "@/components/ui/button/Button";

export interface PedidoDeConfirmacao {
  titulo: string;
  mensagem: string;
  confirmar?: string;
  /** Ação destrutiva: botão vermelho. */
  perigo?: boolean;
  /** Só aviso: um único botão "Entendi". */
  soAviso?: boolean;
}

/** `subtela`: a pergunta abre no lugar da página, sem pop-up (secretários e professores). */
export function useConfirmacao({ subtela = false }: { subtela?: boolean } = {}) {
  const [pedido, setPedido] = useState<PedidoDeConfirmacao | null>(null);
  const resposta = useRef<((ok: boolean) => void) | null>(null);

  const responder = useCallback((ok: boolean) => {
    resposta.current?.(ok);
    resposta.current = null;
    setPedido(null);
  }, []);

  const confirmar = useCallback((p: PedidoDeConfirmacao) => {
    resposta.current?.(false); // um pedido novo recusa o anterior
    setPedido(p);
    return new Promise<boolean>((resolve) => {
      resposta.current = resolve;
    });
  }, []);

  const avisar = useCallback(
    async (titulo: string, mensagem: string) => {
      await confirmar({ titulo, mensagem, soAviso: true });
    },
    [confirmar],
  );

  // Saiu da tela com a pergunta aberta: conta como "não".
  useEffect(() => () => resposta.current?.(false), []);

  const conteudo = pedido ? (
      <div role="alertdialog" aria-label={pedido.titulo}>
        {!subtela && <h3 className="mb-2 text-lg font-semibold text-gray-900 dark:text-white">{pedido.titulo}</h3>}
        <p className="mb-5 text-sm text-gray-600 dark:text-gray-300">{pedido.mensagem}</p>
        <div className={`flex gap-3 ${subtela ? "justify-start" : "justify-end"}`}>
          {pedido.soAviso ? (
            <Button type="button" size="sm" onClick={() => responder(true)}>Entendi</Button>
          ) : (
            <>
              <Button type="button" variant="outline" size="sm" onClick={() => responder(false)}>Cancelar</Button>
              <Button type="button" variant={pedido.perigo ? "danger" : "primary"} size="sm" onClick={() => responder(true)}>
                {pedido.confirmar ?? "Confirmar"}
              </Button>
            </>
          )}
        </div>
      </div>
  ) : null;

  let dialogo = null;
  if (pedido && subtela) {
    dialogo = <Subtela isOpen onClose={() => responder(false)} titulo={pedido.titulo}>{conteudo}</Subtela>;
  } else if (pedido) {
    dialogo = (
      <Modal isOpen onClose={() => responder(false)} showCloseButton={false} className="mx-4 max-w-sm p-6">
        {conteudo}
      </Modal>
    );
  }

  return { confirmar, avisar, dialogo };
}

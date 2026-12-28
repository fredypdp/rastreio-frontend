"use client";
// src/components/paineis/modulosPagamento.tsx
//
// Parte 10 — contratação paga de módulos e compra de excedente (seção 29.10 da
// Documentação da API). Peças compartilhadas pela página do módulo e por Minha
// assinatura: escolha do método, instruções para pagar, verificação do
// pagamento e cancelamento do pedido.
//
// O front só mostra e pede: quem cria a cobrança, confirma o pagamento e ativa
// o módulo é o servidor. A ativação nunca acontece pela resposta de um POST.

import { useCallback, useEffect, useRef, useState } from "react";
import { assinaturaService } from "@/lib/api";
import { ApiError, formatApiError } from "@/lib/api/client";
import { NOME_DO_MODULO } from "@/lib/modulos/rotas";
import { CODIGO_PEDIDO_PENDENTE } from "@/types/modulos";
import type { EstadoPedido, MetodoPagamentoModulo, PedidoModulo, PlanoId } from "@/types/modulos";
import Alert from "@/components/ui/alert/Alert";
import Badge from "@/components/ui/badge/Badge";
import Button from "@/components/ui/button/Button";
import InputField from "@/components/form/input/InputField";
import Label from "@/components/form/Label";
import { formatarKz } from "@/components/paineis/ServicosShared";
import { AvisoMetodosIndisponiveis, MetodoPagamentoSelector, Qr, ReferenciaPagamento } from "@/components/paineis/financeiroShared";
import { NOME_DO_PLANO, formatarData } from "@/components/paineis/modulosShared";

/** A cobrança ainda pode ser paga ou o pagamento ainda está a ser aplicado. */
export const ESTADOS_ABERTOS: EstadoPedido[] = ["aguardando_pagamento", "confirmando"];
export const pedidoAberto = (p: PedidoModulo): boolean => ESTADOS_ABERTOS.includes(p.estado);

export const NOME_DO_ESTADO_PEDIDO: Record<EstadoPedido, string> = {
  aguardando_pagamento: "Aguardando pagamento",
  confirmando: "Pagamento recebido",
  pago: "Pago",
  cancelado: "Cancelado",
  expirado: "Expirado",
  falhou: "Não concluído",
};

export const COR_DO_ESTADO_PEDIDO: Record<EstadoPedido, "success" | "warning" | "error" | "light" | "info"> = {
  aguardando_pagamento: "warning",
  confirmando: "info",
  pago: "success",
  cancelado: "light",
  expirado: "light",
  falhou: "error",
};

/** "Gestão Acadêmica · Anual · até 500 estudantes" ou "Excedente de 100 estudante(s)". */
export function descricaoDoPedido(p: PedidoModulo): string {
  if (p.tipo === "excedente") return `Excedente de ${p.quantidade ?? 0} estudante(s)`;
  const modulo = p.modulo ? NOME_DO_MODULO[p.modulo] ?? p.modulo : "Módulo";
  const plano = p.plano ? NOME_DO_PLANO[p.plano as PlanoId] ?? p.plano : "";
  return [modulo, plano, p.limite ? `até ${p.limite} estudantes` : ""].filter(Boolean).join(" · ");
}

/** 409 `pedido_pendente`: já existe outro pedido aberto do mesmo módulo (ou do excedente). */
export const ehPedidoPendente = (e: unknown): boolean => e instanceof ApiError && e.status === 409 && e.data?.code === CODIGO_PEDIDO_PENDENTE;

/** Pedidos da academia (mais recentes primeiro). `atualizar` troca um pedido na lista (ou o põe no topo). */
export function usePedidosModulos() {
  const [pedidos, setPedidos] = useState<PedidoModulo[]>([]);
  const [total, setTotal] = useState(0);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  const carregar = useCallback(async () => {
    try {
      const r = await assinaturaService.listarPedidos(50, 0);
      setPedidos(r.data);
      setTotal(r.total);
      setErro(null);
    } catch (e) {
      setErro(formatApiError(e, "Não foi possível carregar os pedidos."));
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  const atualizar = useCallback((p: PedidoModulo) => {
    setPedidos((atual) => {
      const i = atual.findIndex((x) => x.id === p.id);
      if (i < 0) return [p, ...atual];
      const copia = [...atual];
      copia[i] = p;
      return copia;
    });
  }, []);

  return { pedidos, total, carregando, erro, carregar, atualizar };
}

const ORDEM_DOS_METODOS: MetodoPagamentoModulo[] = ["GPO", "REF", "GPO_QR"];

/**
 * Escolha do método de pagamento e do telefone (só no GPO). Pergunta ao servidor
 * o que o provedor do Spuri aceita; sem provedor ou sem métodos, explica em vez
 * de mostrar botões inúteis. `onConfirmar` cria o pedido e lança o erro se falhar.
 */
export function CheckoutPagamento({
  valor,
  rotulo,
  onConfirmar,
}: {
  valor: number;
  rotulo: string;
  onConfirmar: (metodo: MetodoPagamentoModulo, telefone?: string) => Promise<void>;
}) {
  const [metodos, setMetodos] = useState<MetodoPagamentoModulo[] | null>(null);
  const [metodo, setMetodo] = useState<MetodoPagamentoModulo>("REF");
  const [telefone, setTelefone] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    let cancelado = false;
    (async () => {
      try {
        const r = (await assinaturaService.metodosPagamento()).data;
        if (cancelado) return;
        const disponiveis = r.configurado ? r.metodos : [];
        setMetodos(disponiveis);
        const primeiro = ORDEM_DOS_METODOS.find((m) => disponiveis.includes(m));
        if (primeiro) setMetodo(primeiro);
      } catch (e) {
        if (cancelado) return;
        setMetodos([]);
        setErro(formatApiError(e, "Não foi possível verificar os métodos de pagamento."));
      }
    })();
    return () => {
      cancelado = true;
    };
  }, []);

  const confirmar = async () => {
    setErro(null);
    if (metodo === "GPO" && !telefone.trim()) {
      setErro("Informe o telefone para pagar por GPO.");
      return;
    }
    setEnviando(true);
    try {
      await onConfirmar(metodo, metodo === "GPO" ? telefone.trim() : undefined);
    } catch (e) {
      setErro(formatApiError(e, "Não foi possível criar o pedido."));
    } finally {
      setEnviando(false);
    }
  };

  if (metodos === null) return <p className="text-sm text-gray-500 dark:text-gray-400">Verificando os métodos de pagamento...</p>;
  if (metodos.length === 0) {
    return (
      <div className="space-y-3">
        <AvisoMetodosIndisponiveis aviso={{ codigo: "spuri_sem_metodos", mensagem: "O pagamento online de módulos está indisponível neste momento. Tente novamente mais tarde." }} />
        {erro && <Alert variant="error" title="Não foi possível concluir" message={erro} />}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-gray-700 dark:text-gray-300">
        {rotulo}: <b>{formatarKz(valor)}</b>. Escolha como pagar. O módulo só ativa quando o pagamento for confirmado.
      </p>
      <MetodoPagamentoSelector value={metodo} disponiveis={metodos} onChange={setMetodo} />
      {metodo === "GPO" && (
        <div className="w-64">
          <Label>Telefone do Multicaixa Express</Label>
          <InputField type="tel" value={telefone} onChange={(e) => setTelefone(e.target.value)} placeholder="9XX XXX XXX" inputMode="tel" />
        </div>
      )}
      {erro && <Alert variant="error" title="Não foi possível concluir" message={erro} />}
      <Button acao size="sm" type="button" disabled={enviando} onClick={() => void confirmar()}>
        {enviando ? "A criar o pedido..." : `Pagar ${formatarKz(valor)}`}
      </Button>
    </div>
  );
}

/** Intervalo da verificação automática e o número máximo de tentativas (~12 minutos). */
const INTERVALO_MS = 8_000;
const MAX_TENTATIVAS = 90;

/**
 * Como pagar um pedido aberto e o que aconteceu com ele. Enquanto o pedido está
 * aberto verifica o pagamento a cada poucos segundos (com a aba visível) e tem
 * o botão "Já paguei, verificar"; o servidor é quem confirma e ativa.
 */
export function PagamentoDoPedido({
  pedido,
  onAtualizado,
  onPago,
}: {
  pedido: PedidoModulo;
  onAtualizado: (p: PedidoModulo) => void;
  /** Chamado quando o pedido passa a `pago` (recarregar assinatura e módulos). */
  onPago?: () => void;
}) {
  const [verificando, setVerificando] = useState(false);
  const [cancelando, setCancelando] = useState(false);
  const [confirmarCancelar, setConfirmarCancelar] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [aindaNao, setAindaNao] = useState(false);
  const callbacks = useRef({ onAtualizado, onPago });

  useEffect(() => {
    callbacks.current = { onAtualizado, onPago };
  });

  const receber = useCallback((p: PedidoModulo) => {
    callbacks.current.onAtualizado(p);
    if (p.estado === "pago") callbacks.current.onPago?.();
  }, []);

  const aberto = pedidoAberto(pedido);
  const pedidoId = pedido.id;

  useEffect(() => {
    if (!aberto) return;
    let ativo = true;
    let tentativas = 0;
    const timer = window.setInterval(async () => {
      if (document.visibilityState !== "visible") return;
      tentativas += 1;
      if (tentativas > MAX_TENTATIVAS) {
        window.clearInterval(timer);
        return;
      }
      try {
        const r = await assinaturaService.obterPedido(pedidoId, true);
        if (ativo) receber(r.data);
      } catch {
        // A próxima tentativa (ou o botão) tenta de novo.
      }
    }, INTERVALO_MS);
    return () => {
      ativo = false;
      window.clearInterval(timer);
    };
  }, [aberto, pedidoId, receber]);

  const verificar = async () => {
    setVerificando(true);
    setErro(null);
    setAindaNao(false);
    try {
      const r = await assinaturaService.obterPedido(pedido.id, true);
      receber(r.data);
      setAindaNao(pedidoAberto(r.data) && r.data.estado === "aguardando_pagamento");
    } catch (e) {
      setErro(formatApiError(e, "Não foi possível verificar o pagamento."));
    } finally {
      setVerificando(false);
    }
  };

  const cancelar = async () => {
    setCancelando(true);
    setErro(null);
    try {
      const r = await assinaturaService.cancelarPedido(pedido.id);
      setConfirmarCancelar(false);
      receber(r.data);
    } catch (e) {
      setErro(formatApiError(e, "Não foi possível cancelar o pedido."));
      setConfirmarCancelar(false);
      // 409 pedido_ja_pago: o pagamento entrou; mostrar o estado verdadeiro.
      try {
        receber((await assinaturaService.obterPedido(pedido.id, true)).data);
      } catch {
        /* o erro acima já explica */
      }
    } finally {
      setCancelando(false);
    }
  };

  const pag = pedido.pagamento;
  const semPeriodo = pedido.resultado?.linhas_sem_periodo ?? [];

  return (
    <div className="space-y-4 rounded-xl border border-gray-200 bg-white p-5 dark:border-white/[0.05] dark:bg-white/[0.03]">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="font-semibold text-gray-800 dark:text-white/90">{descricaoDoPedido(pedido)}</h3>
          <p className="text-sm text-gray-600 dark:text-gray-300">
            Total: <b>{formatarKz(pedido.valor)}</b> · pedido de {formatarData(pedido.criado_em)}
          </p>
        </div>
        <Badge size="sm" color={COR_DO_ESTADO_PEDIDO[pedido.estado]}>
          {NOME_DO_ESTADO_PEDIDO[pedido.estado]}
        </Badge>
      </div>

      {pedido.estado === "aguardando_pagamento" && (
        <div className="space-y-3">
          {pedido.metodo === "REF" && <ReferenciaPagamento referencia={pag?.referencia} situacao={pag?.referencia_situacao} valor={pedido.valor} />}
          {pedido.metodo === "GPO" && (
            <p className="text-sm text-gray-700 dark:text-gray-300">Enviámos um pedido de pagamento para o seu telefone. Confirme-o no Multicaixa Express.</p>
          )}
          {pedido.metodo === "GPO_QR" && (
            <div className="space-y-2">
              <p className="text-sm text-gray-700 dark:text-gray-300">Leia o QR Code com o Multicaixa Express.</p>
              <Qr value={pag?.qr_code} />
            </div>
          )}
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Depois de pagar, o módulo ativa sozinho em instantes. Se o pagamento demorar, use &quot;Já paguei, verificar&quot;.
          </p>
        </div>
      )}

      {pedido.estado === "confirmando" && (
        <Alert variant="info" title="Pagamento recebido" message="Estamos a ativar o módulo. Se isto não terminar em instantes, use o botão para concluir a ativação." />
      )}

      {pedido.estado === "pago" && (
        <>
          <Alert
            variant="success"
            title="Pagamento confirmado"
            message={pedido.tipo === "excedente" ? "O limite de estudantes foi atualizado." : "O módulo está ativo."}
          />
          {semPeriodo.length > 0 && (
            <Alert
              variant="warning"
              title="Parte do excedente não foi aplicada"
              message={`O pagamento foi recebido, mas ${semPeriodo.map((m) => NOME_DO_MODULO[m] ?? m).join(", ")} já não tinha período pago em curso. Contacte o suporte do Spuri para acertar o valor.`}
            />
          )}
        </>
      )}

      {(pedido.estado === "cancelado" || pedido.estado === "expirado") && (
        <p className="text-sm text-gray-600 dark:text-gray-300">
          {pedido.estado === "expirado" ? "O prazo para pagar terminou." : "Este pedido foi cancelado."} Pode fazer um pedido novo quando quiser.
        </p>
      )}
      {pedido.estado === "falhou" && (
        <p className="text-sm text-red-600 dark:text-red-400">{pag?.mensagem || pedido.encerrado_motivo || "A cobrança não foi concluída."} Pode fazer um pedido novo.</p>
      )}

      {aindaNao && <p className="text-sm text-amber-700 dark:text-amber-300">Ainda não recebemos o pagamento.</p>}
      {erro && <Alert variant="error" title="Não foi possível concluir" message={erro} />}

      {aberto && (
        <div className="flex flex-wrap items-center gap-3">
          <Button size="sm" variant="outline" type="button" disabled={verificando || cancelando} onClick={() => void verificar()}>
            {verificando ? "Verificando..." : pedido.estado === "confirmando" ? "Concluir a ativação" : "Já paguei, verificar"}
          </Button>
          {pedido.estado === "aguardando_pagamento" &&
            (confirmarCancelar ? (
              <span className="flex flex-wrap items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                Cancelar este pedido?
                <Button size="sm" variant="danger" type="button" disabled={cancelando} onClick={() => void cancelar()}>
                  {cancelando ? "Cancelando..." : "Sim, cancelar"}
                </Button>
                <Button size="sm" variant="outline" type="button" disabled={cancelando} onClick={() => setConfirmarCancelar(false)}>
                  Não
                </Button>
              </span>
            ) : (
              <Button size="sm" variant="outline" type="button" disabled={verificando} onClick={() => setConfirmarCancelar(true)}>
                Cancelar pedido
              </Button>
            ))}
        </div>
      )}
    </div>
  );
}

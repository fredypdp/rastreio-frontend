"use client";
// src/components/paineis/ReciboDoPagamento.tsx
//
// Parte 12 — o recibo e a factura de um pagamento, na tela de detalhe de cada
// cobrança (estudante, encarregado, academia, secretário). Quem decide o que
// cada um vê é o servidor: aqui só se mostra o que ele devolve, sem nunca
// exibir erros internos de emissão.

import { useCallback, useEffect, useState } from "react";
import { facturacaoService, reciboService } from "@/lib/api";
import { formatApiError } from "@/lib/api/client";
import { baixarBlob } from "@/lib/utils/baixar-blob";
import Button from "@/components/ui/button/Button";
import Icon from "@/components/ui/Icon";
import type { DocumentoFacturacao, ReciboDoPagamento as Recibo } from "@/types/facturacao";

// Local de propósito: importar `dt` de financeiroShared criaria um ciclo (financeiroShared usa este componente).
const dt = (v?: string) => {
  if (!v) return "—";
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? v : new Intl.DateTimeFormat("pt-AO", { dateStyle: "short", timeStyle: "short" }).format(d);
};

const NOME_TIPO: Record<string, string> = { FR: "Factura/Recibo", RC: "Recibo", FT: "Factura", NC: "Nota de crédito" };

/** O recibo de uma cobrança JÁ PAGA: mostra o número e baixa o PDF. */
export function ReciboDoPagamento({ cobrancaId }: { cobrancaId: string }) {
  const [recibo, setRecibo] = useState<Recibo | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [baixando, setBaixando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [oculto, setOculto] = useState(false);

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro(null);
    try {
      setRecibo(await reciboService.daCobranca(cobrancaId));
      setOculto(false);
    } catch (e) {
      // 404 = a cobrança não é de quem pergunta, ou o recibo não se aplica: nada a mostrar.
      const status = (e as { status?: number })?.status;
      if (status === 404) setOculto(true);
      else setErro(formatApiError(e, "Não foi possível consultar o recibo."));
    } finally {
      setCarregando(false);
    }
  }, [cobrancaId]);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  async function baixar() {
    setBaixando(true);
    setErro(null);
    try {
      const pdf = await reciboService.baixarPdf(cobrancaId);
      baixarBlob(pdf, `${recibo?.numero ?? "recibo"}.pdf`);
    } catch (e) {
      setErro(formatApiError(e, "Não foi possível baixar o recibo."));
    } finally {
      setBaixando(false);
    }
  }

  if (oculto) return null;
  return (
    <div className="rounded-lg border border-gray-100 p-4 dark:border-white/[0.05]">
      <p className="mb-2 flex items-center gap-2 font-semibold text-gray-800 dark:text-white/90">
        <Icon icon="mdi:file-document-check-outline" width={20} /> Recibo
      </p>
      {carregando ? (
        <p className="text-sm text-gray-500 dark:text-gray-400">Consultando o recibo...</p>
      ) : recibo?.disponivel ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-gray-700 dark:text-gray-300">
            <b>{NOME_TIPO[recibo.tipo ?? "FR"] ?? "Recibo"} {recibo.numero}</b>
            {recibo.emitido_em && <> · emitido em {dt(recibo.emitido_em)}</>}
          </p>
          <Button size="sm" variant="outline" disabled={baixando} onClick={baixar}>
            {baixando ? "Baixando..." : "Baixar recibo (PDF)"}
          </Button>
        </div>
      ) : recibo?.estado === "em_processamento" ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-gray-700 dark:text-gray-300">O recibo está a ser preparado. Volte a consultar daqui a pouco.</p>
          <Button size="sm" variant="outline" onClick={() => void carregar()}>Atualizar</Button>
        </div>
      ) : (
        <p className="text-sm text-gray-500 dark:text-gray-400">Não há recibo disponível para este pagamento.</p>
      )}
      {erro && <p className="mt-2 text-sm text-red-600 dark:text-red-400">{erro}</p>}
    </div>
  );
}

/**
 * A factura de uma cobrança AINDA EM ABERTO, só para a academia dona (por ação
 * dela). Se já existe, mostra o estado e baixa o PDF; se não, oferece emitir.
 */
export function FacturaDaCobranca({ cobrancaId }: { cobrancaId: string }) {
  const [factura, setFactura] = useState<DocumentoFacturacao | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const carregar = useCallback(async () => {
    setCarregando(true);
    try {
      const r = await facturacaoService.listar({ cobranca_id: cobrancaId, tipo: "FT", limite: 1 });
      setFactura(r.documentos[0] ?? null);
      setErro(null);
    } catch (e) {
      setErro(formatApiError(e, "Não foi possível consultar a factura."));
    } finally {
      setCarregando(false);
    }
  }, [cobrancaId]);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  async function emitir() {
    setOcupado(true);
    setErro(null);
    try {
      setFactura((await facturacaoService.emitirFactura({ cobranca_id: cobrancaId })).documento);
    } catch (e) {
      setErro(formatApiError(e, "Não foi possível emitir a factura."));
    } finally {
      setOcupado(false);
    }
  }

  async function baixar() {
    if (!factura) return;
    setOcupado(true);
    setErro(null);
    try {
      baixarBlob(await facturacaoService.baixarPdf(factura.id), `${factura.numero ?? "factura"}.pdf`);
    } catch (e) {
      setErro(formatApiError(e, "Não foi possível baixar a factura."));
    } finally {
      setOcupado(false);
    }
  }

  return (
    <div className="rounded-lg border border-gray-100 p-4 dark:border-white/[0.05]">
      <p className="mb-2 flex items-center gap-2 font-semibold text-gray-800 dark:text-white/90">
        <Icon icon="mdi:file-document-outline" width={20} /> Factura
      </p>
      {carregando ? (
        <p className="text-sm text-gray-500 dark:text-gray-400">Consultando a factura...</p>
      ) : factura ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-gray-700 dark:text-gray-300">
            {factura.estado === "emitido"
              ? <><b>Factura {factura.numero}</b> · emitida em {dt(factura.emitido_em)}</>
              : <>A factura ainda não foi emitida no Ulemo ({factura.estado === "falhou" ? "recusada" : "em processamento"}). Veja a página Facturação.</>}
          </p>
          {factura.estado === "emitido" && <Button size="sm" variant="outline" disabled={ocupado} onClick={baixar}>Baixar factura (PDF)</Button>}
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-gray-700 dark:text-gray-300">Emita a factura desta cobrança antes do pagamento. Quando for paga, o recibo sai sozinho, ligado a ela.</p>
          <Button size="sm" variant="outline" acao disabled={ocupado} onClick={emitir}>{ocupado ? "Emitindo..." : "Emitir factura"}</Button>
        </div>
      )}
      {erro && <p className="mt-2 text-sm text-red-600 dark:text-red-400">{erro}</p>}
    </div>
  );
}

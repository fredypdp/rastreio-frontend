"use client";

import React, { useEffect, useState } from "react";
import Alert from "@/components/ui/alert/Alert";
import Button from "@/components/ui/button/Button";
import { formatApiError } from "@/lib/api/client";
import { formatarKz } from "@/components/paineis/ServicosShared";
import type { CotaSmsResponse, MovimentoCotaSms } from "@/types/modulos";

const ROTULO: Record<MovimentoCotaSms["tipo"], string> = {
  credito: "Pacote comprado",
  consumo: "Envio",
  devolucao: "Devolvido (não saiu)",
  excedente: "Enviado sem saldo (antigo)",
};

/** Saldo e extrato da cota de SMS. Os números vêm sempre do servidor. */
export default function CotaSms({ carregar, acao }: { carregar: (offset?: number) => Promise<CotaSmsResponse>; acao?: React.ReactNode }) {
  const [dados, setDados] = useState<CotaSmsResponse["data"] | null>(null);
  const [erro, setErro] = useState("");

  const falhou = (e: unknown) => setErro(formatApiError(e, "Não foi possível carregar a cota de SMS."));

  useEffect(() => {
    let cancelado = false;
    carregar(0)
      .then((r) => !cancelado && setDados(r.data))
      .catch((e) => !cancelado && falhou(e));
    return () => {
      cancelado = true;
    };
  }, [carregar]);

  const carregarMais = async (offset: number) => {
    try {
      const r = (await carregar(offset)).data;
      setDados((atual) => (atual ? { ...r, extrato: [...atual.extrato, ...r.extrato] } : r));
    } catch (e) {
      falhou(e);
    }
  };

  if (erro && !dados) return <Alert variant="error" title="Erro" message={erro} />;
  if (!dados) return <p className="text-sm text-gray-500 dark:text-gray-400">Carregando a cota...</p>;

  const { saldo, total_do_ciclo: total, comprou } = dados.cota;
  return (
    <section aria-label="Cota de SMS" className="space-y-4 rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm text-gray-600 dark:text-gray-400">SMS disponíveis</p>
          <p className="text-3xl font-semibold text-gray-900 dark:text-white">{saldo.toLocaleString("pt-PT")}</p>
        </div>
        {acao}
      </div>
      {erro && <Alert variant="error" title="Erro" message={erro} />}
      {comprou && saldo === 0 && <Alert variant="warning" title="Cota esgotada" message="O envio de SMS está parado até entrar um novo pacote." />}
      {saldo > 0 && saldo * 10 <= total && <Alert variant="warning" title="Cota baixa" message="Restam 10% ou menos da cota." />}
      <TabelaDeMovimentos extrato={dados.extrato} />
      {dados.extrato.length < dados.total && (
        <Button size="sm" variant="outline" type="button" onClick={() => void carregarMais(dados.extrato.length)}>
          Carregar mais
        </Button>
      )}
    </section>
  );
}

export function TabelaDeMovimentos({ extrato }: { extrato: MovimentoCotaSms[] }) {
  if (extrato.length === 0) return <p className="text-sm text-gray-500 dark:text-gray-400">Ainda não há movimentos.</p>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm text-gray-700 dark:text-gray-300">
        <thead>
          <tr className="text-gray-500 dark:text-gray-400">
            <th className="py-2 pr-4 font-medium">Data</th>
            <th className="py-2 pr-4 font-medium">Movimento</th>
            <th className="py-2 pr-4 font-medium">SMS</th>
            <th className="py-2 font-medium">Saldo</th>
          </tr>
        </thead>
        <tbody>
          {extrato.map((m) => (
            <tr key={m.id} className="border-t border-gray-100 dark:border-gray-800">
              <td className="py-2 pr-4">{new Date(m.criado_em).toLocaleString("pt-AO")}</td>
              <td className="py-2 pr-4">
                {ROTULO[m.tipo] ?? m.tipo}
                {m.valor ? ` · ${formatarKz(m.valor)}` : ""}
                {m.motivo ? ` · ${m.motivo}` : ""}
              </td>
              <td className="py-2 pr-4">{m.tipo === "credito" || m.tipo === "devolucao" ? "+" : "−"}{m.quantidade.toLocaleString("pt-PT")}</td>
              <td className="py-2">{m.saldo_apos.toLocaleString("pt-PT")}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

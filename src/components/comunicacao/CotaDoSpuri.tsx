"use client";

import React, { useCallback, useEffect, useState } from "react";
import { TabelaDeMovimentos } from "@/components/comunicacao/CotaSms";
import Alert from "@/components/ui/alert/Alert";
import Button from "@/components/ui/button/Button";
import { formatApiError } from "@/lib/api/client";
import { cotaSmsService } from "@/lib/api/modulos-service";
import type { SaldoSmsSpuriResponse } from "@/types/modulos";

/** Um item do histórico do provedor, sem contar com campos que ele pode não mandar. */
function descreverCarregamento(item: unknown): string {
  if (!item || typeof item !== "object") return String(item);
  return Object.entries(item as Record<string, unknown>)
    .map(([chave, valor]) => `${chave}: ${typeof valor === "object" ? JSON.stringify(valor) : String(valor)}`)
    .join(" · ");
}

/** Saldo de SMS do Spuri (só FPP). A conta no provedor é uma só; os números vêm do servidor. */
export default function CotaDoSpuri() {
  const [dados, setDados] = useState<SaldoSmsSpuriResponse["data"] | null>(null);
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(true);

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro("");
    try {
      setDados((await cotaSmsService.doSpuri()).data);
    } catch (e) {
      setErro(formatApiError(e, "Não foi possível carregar o saldo de SMS."));
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  const carregarMais = async () => {
    if (!dados) return;
    try {
      const r = (await cotaSmsService.doSpuri(dados.extrato.length)).data;
      setDados({ ...r, extrato: [...dados.extrato, ...r.extrato] });
    } catch (e) {
      setErro(formatApiError(e, "Não foi possível carregar mais movimentos."));
    }
  };

  if (erro && !dados) return <Alert variant="error" title="Erro" message={erro} />;
  if (!dados) return <p className="text-sm text-gray-500 dark:text-gray-400">Consultando o saldo...</p>;

  const numeros = [
    ["Saldo no provedor", dados.saldo_provedor],
    ["Reservado às instituições", dados.reservado_academias],
    ["Disponível do Spuri", dados.disponivel_spuri],
  ] as const;

  return (
    <section aria-label="Saldo de SMS do Spuri" className="space-y-4 rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-gray-600 dark:text-gray-400">
          {dados.lido_em ? `Lido no provedor em ${new Date(dados.lido_em).toLocaleString("pt-AO")}.` : "Ainda não há leitura do provedor."}
        </p>
        <Button size="sm" variant="outline" type="button" disabled={carregando} onClick={() => void carregar()}>
          {carregando ? "Consultando..." : "Consultar de novo"}
        </Button>
      </div>
      {erro && <Alert variant="error" title="Erro" message={erro} />}
      {!dados.tem_leitura && <Alert variant="error" title="Sem saldo conhecido" message="Nenhum SMS é enviado até o provedor responder. Confira o remetente da GoSMS." />}
      {dados.tem_leitura && dados.consulta_falhou && (
        <Alert variant="warning" title="O provedor não respondeu" message="Os números são os da última leitura, menos os envios feitos depois dela." />
      )}
      {dados.postpaid && <Alert variant="error" title="Conta pós-paga" message="O provedor respondeu que a conta é pós-paga. O envio de SMS está parado até se decidir como tratar o saldo." />}
      {dados.tem_leitura && dados.disponivel_spuri < 0 && (
        <Alert variant="warning" title="Carregue a conta" message="As instituições têm mais SMS por usar do que o saldo no provedor." />
      )}
      {dados.tem_leitura && (
        <dl className="grid gap-4 sm:grid-cols-3">
          {numeros.map(([rotulo, valor]) => (
            <div key={rotulo}>
              <dt className="text-sm text-gray-600 dark:text-gray-400">{rotulo}</dt>
              <dd className="text-2xl font-semibold text-gray-900 dark:text-white">{valor.toLocaleString("pt-PT")}</dd>
            </div>
          ))}
        </dl>
      )}

      <div className="space-y-2">
        <h2 className="font-semibold text-gray-900 dark:text-white">Carregamentos no provedor</h2>
        {dados.carregamentos.length === 0 ? (
          <p className="text-sm text-gray-500 dark:text-gray-400">O provedor ainda não devolveu carregamentos.</p>
        ) : (
          <ul className="space-y-1 break-words text-sm text-gray-700 dark:text-gray-300">
            {dados.carregamentos.map((item, i) => (
              <li key={i}>{descreverCarregamento(item)}</li>
            ))}
          </ul>
        )}
      </div>

      {dados.extrato.length > 0 && (
        <div className="space-y-2">
          <h2 className="font-semibold text-gray-900 dark:text-white">Movimentos antigos</h2>
          <TabelaDeMovimentos extrato={dados.extrato} />
          {dados.extrato.length < dados.total && (
            <Button size="sm" variant="outline" type="button" onClick={() => void carregarMais()}>
              Carregar mais
            </Button>
          )}
        </div>
      )}
    </section>
  );
}

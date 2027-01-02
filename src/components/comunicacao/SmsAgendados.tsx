"use client";

import React, { useEffect, useState } from "react";
import EnvioDeSms from "@/components/comunicacao/EnvioDeSms";
import Alert from "@/components/ui/alert/Alert";
import Button from "@/components/ui/button/Button";
import { Subtela } from "@/components/ui/subtela";
import { useConfirmacao } from "@/hooks/useConfirmacao";
import { formatApiError } from "@/lib/api/client";
import { agendamentoSmsService } from "@/lib/api/modulos-service";
import { dataHora, textoDoEstado } from "@/lib/comunicacao/envios-marcados";
import type { AgendamentoSms } from "@/types/modulos";

/** SMS agendados: consultar, alterar e cancelar até à hora do envio (Parte 27). */
export default function SmsAgendados({ podeAgir }: { podeAgir: boolean }) {
  const [lista, setLista] = useState<AgendamentoSms[] | null>(null);
  const [aAlterar, setAAlterar] = useState<AgendamentoSms | null>(null);
  const [erro, setErro] = useState("");
  const { confirmar, dialogo } = useConfirmacao();

  const [versao, setVersao] = useState(0);
  const carregar = () => setVersao((v) => v + 1);

  useEffect(() => {
    agendamentoSmsService.listar().then(setLista, (e) => setErro(formatApiError(e, "Não foi possível carregar os SMS agendados.")));
  }, [versao]);

  const cancelar = async (a: AgendamentoSms) => {
    const ok = await confirmar({ titulo: "Cancelar SMS agendado", mensagem: `“${a.texto}” não será enviado.`, confirmar: "Cancelar o envio", perigo: true });
    if (!ok) return;
    try {
      await agendamentoSmsService.cancelar(a.id);
    } catch (e) {
      setErro(formatApiError(e, "Não foi possível cancelar."));
    }
    carregar();
  };

  return (
    <section aria-label="SMS agendados" className="space-y-3 rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
      <h2 className="text-lg font-semibold text-gray-900 dark:text-white">SMS agendados</h2>
      {erro && <Alert variant="error" title="Erro" message={erro} />}
      {lista?.length === 0 && <p className="text-sm text-gray-500 dark:text-gray-400">Nenhum SMS agendado.</p>}
      <ul className="space-y-2">
        {(lista ?? []).map((a) => (
          <li key={a.id} className="rounded-lg bg-gray-50 p-3 text-sm text-gray-700 dark:bg-gray-800 dark:text-gray-300">
            <p className="font-medium">
              {dataHora(a.executar_em)} · {textoDoEstado(a.estado, a.motivo)}
              {a.total_sms > 0 && ` · ${a.total_sms} SMS`}
            </p>
            <p className="mt-1 break-words">{a.texto}</p>
            {podeAgir && a.estado === "agendado" && (
              <div className="mt-2 flex gap-2">
                <Button size="sm" variant="outline" type="button" onClick={() => setAAlterar(a)}>
                  Alterar
                </Button>
                <Button size="sm" variant="outline" type="button" onClick={() => void cancelar(a)}>
                  Cancelar envio
                </Button>
              </div>
            )}
          </li>
        ))}
      </ul>
      <Subtela isOpen={!!aAlterar} onClose={() => setAAlterar(null)} voltarPara="comunicação">
        {aAlterar && <EnvioDeSms agendamento={aAlterar} aoEnviar={() => { setAAlterar(null); carregar(); }} />}
      </Subtela>
      {dialogo}
    </section>
  );
}

"use client";

import React, { useEffect, useState } from "react";
import SearchableSelect from "@/components/form/SearchableSelect";
import InputField from "@/components/form/input/InputField";
import Label from "@/components/form/Label";
import Button from "@/components/ui/button/Button";
import Alert from "@/components/ui/alert/Alert";
import { notificacoesService } from "@/lib/api";
import { formatApiError } from "@/lib/api/client";
import type { ConfiguracaoNotificacoes as Configuracao, DestinatarioNotificacao, EventoNotificacao, ModoNotificacao } from "@/types/api";

const ROTULO_DESTINATARIO: Record<DestinatarioNotificacao, string> = {
  encarregado: "Encarregado",
  estudante: "Estudante",
};

/** SMS por evento pago pela academia. Todo evento nasce desligado. */
export default function ConfiguracaoNotificacoes() {
  const [config, setConfig] = useState<Configuracao | null>(null);
  const [teto, setTeto] = useState("");
  const [limite, setLimite] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState("");

  const aplicar = (c: Configuracao) => {
    setConfig(c);
    setTeto(String(c.teto_diario));
    setLimite(String(c.limite_por_destinatario));
  };

  useEffect(() => {
    notificacoesService.ler().then(aplicar).catch((err) => setErro(formatApiError(err, "Não foi possível carregar a configuração.")));
  }, []);

  const mudar = (evento: number, parte: Partial<EventoNotificacao>) => {
    setSucesso("");
    setConfig((atual) => atual && { ...atual, eventos: atual.eventos.map((e) => (e.evento === evento ? { ...e, ...parte } : e)) });
  };

  const salvar = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!config) return;
    setErro("");
    setSucesso("");
    setSalvando(true);
    try {
      aplicar(await notificacoesService.gravar({ eventos: config.eventos, teto_diario: Number(teto), limite_por_destinatario: Number(limite) }));
      setSucesso("Configuração guardada.");
    } catch (err) {
      setErro(formatApiError(err, "Não foi possível guardar a configuração."));
    } finally {
      setSalvando(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl p-6">
      <h1 className="text-2xl font-semibold text-gray-900 dark:text-white">Notificações por SMS</h1>
      <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
        Escolha o que é avisado por SMS. Os avisos por e-mail continuam a sair sem custo para a instituição. Notas e faltas seguem só por e-mail, num resumo semanal.
      </p>
      {erro && <div className="mt-4"><Alert variant="error" title="Erro" message={erro} /></div>}
      {config && !config.cota_disponivel && (
        <div className="mt-4">
          <Alert variant="warning" title="Sem cota de SMS" message="Não há SMS disponíveis: a escolha fica guardada e, até entrar um pacote, os avisos seguem só por e-mail." />
        </div>
      )}
      {config && (
        <form onSubmit={salvar} className="mt-6 space-y-4">
          {config.eventos.map((e) => (
            <div key={e.evento} className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
              <label className="flex items-center gap-3 text-sm font-medium text-gray-800 dark:text-white/90">
                <input type="checkbox" checked={e.ativo} onChange={(ev) => mudar(e.evento, { ativo: ev.target.checked })} />
                {e.nome}
              </label>
              {e.ativo && (
                <div className="mt-3 grid gap-3 md:grid-cols-2">
                  <div>
                    <Label>Quem recebe</Label>
                    <SearchableSelect<DestinatarioNotificacao>
                      value={e.destinatario}
                      isSearchable={false}
                      options={config.destinatarios_permitidos.map((d) => ({ value: d, label: ROTULO_DESTINATARIO[d] }))}
                      onChange={(v) => v && mudar(e.evento, { destinatario: v })}
                    />
                  </div>
                  {e.permite_resumo && (
                    <div>
                      <Label>Quando</Label>
                      <SearchableSelect<ModoNotificacao>
                        value={e.modo}
                        isSearchable={false}
                        options={[{ value: "imediato", label: "Na hora" }, { value: "resumo", label: "Num resumo" }]}
                        onChange={(v) => v && mudar(e.evento, { modo: v })}
                      />
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
          <div className="grid gap-3 md:grid-cols-2">
            <div>
              <Label>Máximo de SMS por dia</Label>
              <InputField value={teto} inputMode="numeric" onChange={(ev) => setTeto(ev.target.value.replace(/\D/g, ""))} />
            </div>
            <div>
              <Label>Máximo por pessoa, por dia</Label>
              <InputField value={limite} inputMode="numeric" onChange={(ev) => setLimite(ev.target.value.replace(/\D/g, ""))} />
            </div>
          </div>
          {sucesso && <Alert variant="success" title="Pronto" message={sucesso} />}
          <Button disabled={salvando || !teto || !limite}>{salvando ? "A guardar..." : "Guardar"}</Button>
        </form>
      )}
    </div>
  );
}

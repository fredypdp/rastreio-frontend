"use client";

import React, { useEffect, useMemo, useState } from "react";
import FiltrosDeDestinatarios, { campo } from "@/components/comunicacao/FiltrosDeDestinatarios";
import DatePicker from "@/components/form/DatePicker";
import SearchableSelect from "@/components/form/SearchableSelect";
import Alert from "@/components/ui/alert/Alert";
import Button from "@/components/ui/button/Button";
import { Subtela } from "@/components/ui/subtela";
import { useConfirmacao } from "@/hooks/useConfirmacao";
import { formatApiError } from "@/lib/api/client";
import { regrasSmsService } from "@/lib/api/modulos-service";
import { dataHora, descreverQuando, DIAS_DA_SEMANA, GATILHOS, hojeEmLuanda, textoDoEstado } from "@/lib/comunicacao/envios-marcados";
import type { ExecucaoDeRegra, FiltrosDeEnvio, GatilhoDeRegra, PedidoDeRegraSms, PublicoDeSms, PublicoDoSpuri, RegraSms } from "@/types/modulos";

type Dono = "academia" | "spuri";

const MESES = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];

function Escolha({ rotulo, valor, opcoes, aoMudar }: { rotulo: string; valor: string; opcoes: [string, string][]; aoMudar: (v: string) => void }) {
  return (
    <div className="block text-sm text-gray-700 dark:text-gray-300">
      {rotulo}
      <div className="mt-1">
        <SearchableSelect ariaLabel={rotulo} value={valor} onChange={(v) => aoMudar(v)} isSearchable={false} options={opcoes.map(([value, label]) => ({ value, label }))} />
      </div>
    </div>
  );
}

function Formulario({ dono, regra, aoGuardar }: { dono: Dono; regra?: RegraSms; aoGuardar: () => void }) {
  const doSpuri = dono === "spuri" ? (regra?.publico as PublicoDoSpuri | undefined) : undefined;
  const daInstituicao = dono === "academia" ? (regra?.publico as PublicoDeSms | undefined) : undefined;
  const [nome, setNome] = useState(regra?.nome ?? "");
  const [gatilho, setGatilho] = useState<GatilhoDeRegra>(regra?.gatilho ?? "semanal");
  const [hora, setHora] = useState(regra?.quando.hora ?? "09:00");
  const [diaSemana, setDiaSemana] = useState(String(regra?.quando.dia_semana ?? 1));
  const [diaMes, setDiaMes] = useState(String(regra?.quando.dia_mes ?? 1));
  const [mes, setMes] = useState(String(regra?.quando.mes ?? 1));
  const [data, setData] = useState(regra?.quando.data ?? "");
  const [texto, setTexto] = useState(regra?.texto ?? "");
  const [filtros, setFiltros] = useState<FiltrosDeEnvio>(daInstituicao?.filtros ?? { tipos: ["estudante"] });
  const [paraInstituicoes, setParaInstituicoes] = useState(!!doSpuri?.academias);
  const [status, setStatus] = useState<string>(doSpuri?.academias?.status ?? "");
  const [nivel, setNivel] = useState<string>(doSpuri?.academias?.nivel ?? "");
  const [codigos, setCodigos] = useState((doSpuri?.estudantes ?? []).join("\n"));
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");

  const gatilhos = (Object.keys(GATILHOS) as GatilhoDeRegra[]).filter((g) => dono === "spuri" || g !== "uma_vez");

  const guardar = async () => {
    const estudantes = codigos.split(/[\s,;]+/).filter(Boolean);
    const publico: PublicoDeSms | PublicoDoSpuri =
      dono === "academia"
        ? {
            filtros: {
              ...(Object.fromEntries(Object.entries(filtros).filter(([, v]) => v !== "")) as unknown as FiltrosDeEnvio),
              tipos: gatilho === "aniversario" ? ["estudante"] : filtros.tipos,
            },
          }
        : {
            academias: paraInstituicoes ? ({ status, nivel } as PublicoDoSpuri["academias"]) : undefined,
            estudantes: estudantes.length ? estudantes : undefined,
          };
    const pedido: PedidoDeRegraSms = {
      nome,
      gatilho,
      texto,
      publico,
      ativa: regra?.ativa ?? true,
      quando: {
        hora,
        dia_semana: gatilho === "semanal" ? Number(diaSemana) : undefined,
        dia_mes: gatilho === "mensal" || gatilho === "data_fixa" ? Number(diaMes) : undefined,
        mes: gatilho === "data_fixa" ? Number(mes) : undefined,
        data: gatilho === "uma_vez" ? data : undefined,
      },
    };
    setOcupado(true);
    setErro("");
    try {
      const servico = regrasSmsService(dono);
      if (regra) await servico.atualizar(regra.id, pedido);
      else await servico.criar(pedido);
      aoGuardar();
    } catch (e) {
      setErro(formatApiError(e, "Não foi possível guardar a mensagem automática."));
      setOcupado(false);
    }
  };

  return (
    <div className="space-y-4 text-sm text-gray-700 dark:text-gray-300">
      <label className="block">
        Nome
        <input className={`${campo} mt-1`} maxLength={100} value={nome} onChange={(e) => setNome(e.target.value)} />
      </label>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <Escolha rotulo="Repetição" valor={gatilho} opcoes={gatilhos.map((g) => [g, GATILHOS[g]])} aoMudar={(v) => v && setGatilho(v as GatilhoDeRegra)} />
        {gatilho === "semanal" && <Escolha rotulo="Dia da semana" valor={diaSemana} opcoes={DIAS_DA_SEMANA.map((d, i) => [String(i), d])} aoMudar={setDiaSemana} />}
        {(gatilho === "mensal" || gatilho === "data_fixa") && (
          <label className="block">
            Dia do mês
            <input type="number" min={1} max={31} className={`${campo} mt-1`} value={diaMes} onChange={(e) => setDiaMes(e.target.value)} />
          </label>
        )}
        {gatilho === "data_fixa" && <Escolha rotulo="Mês" valor={mes} opcoes={MESES.map((m, i) => [String(i + 1), m])} aoMudar={setMes} />}
        {gatilho === "uma_vez" && <DatePicker label="Data" value={data} min={hojeEmLuanda()} onChange={setData} />}
        <label className="block">
          Hora (de Luanda)
          <input type="time" className={`${campo} mt-1`} value={hora} onChange={(e) => setHora(e.target.value)} />
        </label>
      </div>

      {dono === "academia" ? (
        <div className="space-y-2">
          <p className="font-medium">Quem recebe</p>
          <p className="text-gray-500 dark:text-gray-400">No nível escolar, a mensagem ao estudante vai para o telefone do encarregado.</p>
          <FiltrosDeDestinatarios
            filtros={filtros}
            aoMudar={(p) => setFiltros((f) => ({ ...f, ...p }))}
            tiposPermitidos={gatilho === "aniversario" ? ["estudante"] : ["encarregado", "estudante"]}
          />
        </div>
      ) : (
        <div className="space-y-2">
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={paraInstituicoes} onChange={(e) => setParaInstituicoes(e.target.checked)} />
            Enviar a instituições
          </label>
          {paraInstituicoes && (
            <div className="grid gap-3 sm:grid-cols-2">
              <Escolha rotulo="Estado" valor={status} opcoes={[["", "Todas"], ["ativo", "Ativadas"], ["inativo", "Desativadas"]]} aoMudar={setStatus} />
              <Escolha rotulo="Nível" valor={nivel} opcoes={[["", "Todos"], ["escola", "Escola"], ["superior", "Superior"]]} aoMudar={setNivel} />
            </div>
          )}
          <label className="block">
            Códigos dos estudantes (um por linha, opcional)
            <textarea className={`${campo} mt-1`} rows={3} value={codigos} onChange={(e) => setCodigos(e.target.value)} />
          </label>
        </div>
      )}

      <label className="block font-medium">
        Mensagem
        <textarea className={`${campo} mt-1 font-normal`} rows={3} value={texto} onChange={(e) => setTexto(e.target.value)} />
      </label>
      <p className="text-gray-500 dark:text-gray-400">
        Até 160 caracteres.
        {!(dono === "spuri" && paraInstituicoes) && " Escreva [usuario.nome] para o primeiro nome de quem recebe."}
      </p>

      {erro && <Alert variant="error" title="Erro" message={erro} />}
      <Button size="sm" type="button" disabled={ocupado || !nome.trim() || !texto.trim() || !hora} onClick={() => void guardar()}>
        {ocupado ? "A guardar..." : "Guardar"}
      </Button>
    </div>
  );
}

/** Mensagens automáticas: da instituição (só a conta dela altera) ou do Spuri (FPP). */
export default function RegrasAutomaticas({ dono, podeGerir }: { dono: Dono; podeGerir: boolean }) {
  const servico = useMemo(() => regrasSmsService(dono), [dono]);
  const [lista, setLista] = useState<RegraSms[] | null>(null);
  const [formulario, setFormulario] = useState<{ regra?: RegraSms } | null>(null);
  const [historico, setHistorico] = useState<{ regra: RegraSms; execucoes: ExecucaoDeRegra[] } | null>(null);
  const [erro, setErro] = useState("");
  const { confirmar, dialogo } = useConfirmacao();

  const [versao, setVersao] = useState(0);
  const carregar = () => setVersao((v) => v + 1);

  useEffect(() => {
    servico.listar().then(setLista, (e) => setErro(formatApiError(e, "Não foi possível carregar as mensagens automáticas.")));
  }, [servico, versao]);

  const agir = async (acao: () => Promise<void>) => {
    setErro("");
    try {
      await acao();
    } catch (e) {
      setErro(formatApiError(e, "Não foi possível concluir."));
    }
    carregar();
  };

  const apagar = async (r: RegraSms) => {
    const ok = await confirmar({ titulo: "Apagar mensagem automática", mensagem: `“${r.nome}” deixa de ser enviada.`, confirmar: "Apagar", perigo: true });
    if (ok) await agir(() => servico.apagar(r.id));
  };

  const verHistorico = async (regra: RegraSms) => {
    try {
      setHistorico({ regra, execucoes: await servico.execucoes(regra.id) });
    } catch (e) {
      setErro(formatApiError(e, "Não foi possível carregar o histórico."));
    }
  };

  return (
    <section aria-label="Mensagens automáticas" className="space-y-3 rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Mensagens automáticas</h2>
        {podeGerir && (
          <Button size="sm" type="button" onClick={() => setFormulario({})}>
            Nova mensagem automática
          </Button>
        )}
      </div>
      {erro && <Alert variant="error" title="Erro" message={erro} />}
      {lista?.length === 0 && <p className="text-sm text-gray-500 dark:text-gray-400">Nenhuma mensagem automática.</p>}
      <ul className="space-y-2">
        {(lista ?? []).map((r) => (
          <li key={r.id} className="rounded-lg bg-gray-50 p-3 text-sm text-gray-700 dark:bg-gray-800 dark:text-gray-300">
            <p className="font-medium">
              {r.nome} · {r.ativa ? "Ativa" : "Pausada"}
            </p>
            <p>{descreverQuando(r.gatilho, r.quando)}</p>
            <p className="mt-1 break-words">{r.texto}</p>
            <p className="mt-1 text-gray-500 dark:text-gray-400">
              {r.proxima_execucao && `Próximo envio: ${dataHora(r.proxima_execucao)}. `}
              {r.ultima_execucao &&
                `Último: ${textoDoEstado(r.ultima_execucao.estado, r.ultima_execucao.motivo)} (${r.ultima_execucao.total_sms} SMS).`}
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              <Button size="sm" variant="outline" type="button" onClick={() => void verHistorico(r)}>
                Histórico
              </Button>
              {podeGerir && (
                <>
                  <Button size="sm" variant="outline" type="button" onClick={() => setFormulario({ regra: r })}>
                    Alterar
                  </Button>
                  <Button size="sm" variant="outline" type="button" onClick={() => void agir(() => servico.mudarEstado(r.id, !r.ativa))}>
                    {r.ativa ? "Pausar" : "Retomar"}
                  </Button>
                  <Button size="sm" variant="outline" type="button" onClick={() => void apagar(r)}>
                    Apagar
                  </Button>
                </>
              )}
            </div>
          </li>
        ))}
      </ul>
      <Subtela isOpen={!!formulario} onClose={() => setFormulario(null)} titulo="Mensagem automática" voltarPara="comunicação">
        {formulario && <Formulario dono={dono} regra={formulario.regra} aoGuardar={() => { setFormulario(null); carregar(); }} />}
      </Subtela>
      <Subtela isOpen={!!historico} onClose={() => setHistorico(null)} titulo={historico?.regra.nome} voltarPara="comunicação">
        {historico?.execucoes.length === 0 && <p className="text-sm text-gray-500 dark:text-gray-400">Ainda não houve envios.</p>}
        <ul className="space-y-1 text-sm text-gray-700 dark:text-gray-300">
          {historico?.execucoes.map((e) => (
            <li key={e.ocorrencia}>
              {e.ocorrencia.split("-").reverse().join("/")}: {textoDoEstado(e.estado, e.motivo)} · {e.total_sms} SMS
              {e.ignorados > 0 && ` · ${e.ignorados} sem contato`}
            </li>
          ))}
        </ul>
      </Subtela>
      {dialogo}
    </section>
  );
}

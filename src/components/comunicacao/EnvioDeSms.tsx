"use client";

import React, { useEffect, useState } from "react";
import Alert from "@/components/ui/alert/Alert";
import Button from "@/components/ui/button/Button";
import { formatApiError } from "@/lib/api/client";
import { agendamentoSmsService, envioSmsService } from "@/lib/api/modulos-service";
import type { AgendamentoSms, FiltrosDeEnvio, PedidoDeEnvioSms, PreviaDeEnvioSms, TipoDeDestinatario, UsuarioDoEnvio } from "@/types/modulos";
import DatePicker from "@/components/form/DatePicker";
import FiltrosDeDestinatarios, { campo, TIPOS } from "@/components/comunicacao/FiltrosDeDestinatarios";
import { hojeEmLuanda, partesDeLuanda } from "@/lib/comunicacao/envios-marcados";

const CITACAO = "[usuario.nome]";
const LIMITE = 160;
const NOME_DO_TIPO: Record<TipoDeDestinatario, string> = { encarregado: "Encarregado", estudante: "Estudante", professor: "Professor", secretario: "Secretário" };

type Pessoa = UsuarioDoEnvio & { nome: string };

/** Procura uma pessoa pelo nome entre os usuários vinculados à academia. */
function Procura({ rotulo, aoEscolher }: { rotulo: string; aoEscolher: (p: Pessoa) => void }) {
  const [busca, setBusca] = useState("");
  const [achados, setAchados] = useState<Pessoa[] | null>(null);
  const [erro, setErro] = useState("");

  const procurar = async () => {
    setErro("");
    try {
      const r = await envioSmsService.previa({ texto: ".", filtros: { tipos: TIPOS.map((t) => t.id), busca } });
      setAchados(r.usuarios);
    } catch (e) {
      setErro(formatApiError(e, "Não foi possível procurar."));
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-end gap-2">
        <label className="block flex-1 text-sm text-gray-700 dark:text-gray-300">
          {rotulo}
          <input className={`${campo} mt-1`} value={busca} onChange={(e) => setBusca(e.target.value)} />
        </label>
        <Button size="sm" variant="outline" type="button" disabled={busca.trim().length < 2} onClick={() => void procurar()}>
          Procurar
        </Button>
      </div>
      {erro && <p role="alert" className="text-sm text-red-600">{erro}</p>}
      {achados?.length === 0 && <p className="text-sm text-gray-500 dark:text-gray-400">Ninguém encontrado.</p>}
      {achados && achados.length > 0 && (
        <ul className="max-h-48 overflow-y-auto text-sm">
          {achados.map((p) => (
            <li key={`${p.tipo}-${p.id}`}>
              <button
                type="button"
                className="w-full rounded px-2 py-1 text-left text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-white/5"
                onClick={() => {
                  aoEscolher(p);
                  setAchados(null);
                  setBusca("");
                }}
              >
                {p.nome} — {NOME_DO_TIPO[p.tipo]}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// De um agendamento guardado só se conhecem as referências, não os nomes.
const semNome = (u: UsuarioDoEnvio): Pessoa => ({ ...u, nome: `${NOME_DO_TIPO[u.tipo]} escolhido` });

/**
 * SMS escrito pela academia: a quem, o quê, quando, prévia e confirmação
 * (Partes 26 e 27). Com `agendamento`, altera um SMS ainda por enviar.
 */
export default function EnvioDeSms({ aoEnviar, agendamento }: { aoEnviar?: () => void; agendamento?: AgendamentoSms }) {
  const guardado = agendamento?.publico;
  const [modo, setModo] = useState<"filtros" | "pessoas">(guardado?.usuarios?.length ? "pessoas" : "filtros");
  const [filtros, setFiltros] = useState<FiltrosDeEnvio>(
    guardado ? { ...guardado.filtros, tipos: guardado.filtros.tipos ?? [] } : { tipos: ["encarregado"] },
  );
  const [escolhidos, setEscolhidos] = useState<Pessoa[]>(() => (guardado?.usuarios ?? []).map(semNome));
  const [citado, setCitado] = useState<Pessoa | null>(guardado?.citado ? semNome(guardado.citado) : null);
  const [texto, setTexto] = useState(agendamento?.texto ?? "");
  const [quando, setQuando] = useState<"agora" | "depois">(agendamento ? "depois" : "agora");
  const [data, setData] = useState(() => (agendamento ? partesDeLuanda(agendamento.executar_em).data : ""));
  const [hora, setHora] = useState(() => (agendamento ? partesDeLuanda(agendamento.executar_em).hora : ""));
  const [previa, setPrevia] = useState<{ pedido: PedidoDeEnvioSms; dados: PreviaDeEnvioSms } | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");
  const [feito, setFeito] = useState("");

  // Qualquer mudança invalida a prévia: o que se confirma é o que se viu.
  const limpar = () => {
    setPrevia(null);
    setFeito("");
    setErro("");
  };
  const filtrar = (parcial: Partial<FiltrosDeEnvio>) => {
    limpar();
    setFiltros((f) => ({ ...f, ...parcial }));
  };

  const pedido = (): PedidoDeEnvioSms => {
    const semVazios = Object.fromEntries(Object.entries(filtros).filter(([, v]) => v !== "")) as unknown as FiltrosDeEnvio;
    return {
      texto,
      filtros: semVazios,
      usuarios: modo === "pessoas" ? escolhidos.map(({ tipo, id }) => ({ tipo, id })) : undefined,
      citado: citado ? { tipo: citado.tipo, id: citado.id } : undefined,
    };
  };

  const verPrevia = async () => {
    limpar();
    setOcupado(true);
    try {
      const p = pedido();
      setPrevia({ pedido: p, dados: await envioSmsService.previa(p) });
    } catch (e) {
      setErro(formatApiError(e, "Não foi possível preparar o envio."));
    } finally {
      setOcupado(false);
    }
  };

  const confirmar = async () => {
    if (!previa) return;
    setOcupado(true);
    setErro("");
    // O mesmo envio_id em cada tentativa desta prévia: repetir não envia duas vezes.
    const envio = { ...previa.pedido, envio_id: previa.pedido.envio_id ?? crypto.randomUUID(), confirmacao: previa.dados.confirmacao };
    setPrevia({ ...previa, pedido: envio });
    try {
      const r = await envioSmsService.enviar(envio);
      setPrevia(null);
      setTexto("");
      setFeito(r.repetido ? "Este envio já tinha sido feito." : `${r.enfileirados} SMS na fila de envio.`);
      aoEnviar?.();
    } catch (e) {
      setErro(formatApiError(e, "Não foi possível enviar."));
    } finally {
      setOcupado(false);
    }
  };

  const agendar = async () => {
    if (!previa) return;
    setOcupado(true);
    setErro("");
    const corpo = {
      texto: previa.pedido.texto,
      filtros: previa.pedido.filtros,
      usuarios: previa.pedido.usuarios,
      citado: previa.pedido.citado,
      executar_em: `${data}T${hora}`,
    };
    try {
      if (agendamento) await agendamentoSmsService.atualizar(agendamento.id, corpo);
      else await agendamentoSmsService.criar(corpo);
      setPrevia(null);
      if (!agendamento) setTexto("");
      setFeito(agendamento ? "Agendamento alterado." : "SMS agendado.");
      aoEnviar?.();
    } catch (e) {
      setErro(formatApiError(e, "Não foi possível agendar."));
    } finally {
      setOcupado(false);
    }
  };

  const semAlvo = modo === "pessoas" ? escolhidos.length === 0 : filtros.tipos.length === 0;

  return (
    <section aria-label="Enviar SMS" className="space-y-4 rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
      <h2 className="text-lg font-semibold text-gray-900 dark:text-white">{agendamento ? "Alterar SMS agendado" : "Enviar SMS"}</h2>

      <fieldset className="flex flex-wrap gap-4 text-sm text-gray-700 dark:text-gray-300">
        <legend className="mb-1 font-medium">A quem</legend>
        {(["filtros", "pessoas"] as const).map((m) => (
          <label key={m} className="flex items-center gap-2">
            <input
              type="radio"
              name="modo-de-envio"
              checked={modo === m}
              onChange={() => {
                limpar();
                setModo(m);
              }}
            />
            {m === "filtros" ? "Um grupo" : "Pessoas escolhidas"}
          </label>
        ))}
      </fieldset>

      {modo === "filtros" ? (
        <FiltrosDeDestinatarios filtros={filtros} aoMudar={filtrar} />
      ) : (
        <div className="space-y-2">
          <Procura
            rotulo="Nome de quem vai receber"
            aoEscolher={(p) => {
              limpar();
              setEscolhidos((l) => (l.some((x) => x.id === p.id && x.tipo === p.tipo) ? l : [...l, p]));
            }}
          />
          <ul className="flex flex-wrap gap-2 text-sm">
            {escolhidos.map((p) => (
              <li key={`${p.tipo}-${p.id}`} className="rounded-full bg-gray-100 px-3 py-1 text-gray-700 dark:bg-white/10 dark:text-gray-200">
                {p.nome}{" "}
                <button
                  type="button"
                  aria-label={`Retirar ${p.nome}`}
                  onClick={() => {
                    limpar();
                    setEscolhidos((l) => l.filter((x) => x !== p));
                  }}
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="space-y-2">
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
          Mensagem
          <textarea
            className={`${campo} mt-1 font-normal`}
            rows={3}
            value={texto}
            onChange={(e) => {
              limpar();
              setTexto(e.target.value);
            }}
          />
        </label>
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-gray-500 dark:text-gray-400">
          <Button
            size="sm"
            variant="outline"
            type="button"
            onClick={() => {
              limpar();
              setTexto((t) => `${t}${t && !t.endsWith(" ") ? " " : ""}${CITACAO}`);
            }}
          >
            Inserir o primeiro nome
          </Button>
          <span>
            {texto.length} caracteres (até {LIMITE} depois de trocar o nome)
          </span>
        </div>
        {texto.includes(CITACAO) && (
          <div className="space-y-2 text-sm text-gray-700 dark:text-gray-300">
            <p>
              Nome citado: {citado ? citado.nome : "o de quem recebe"}
              {citado && (
                <button
                  type="button"
                  className="ml-2 text-brand-600 underline dark:text-brand-400"
                  onClick={() => {
                    limpar();
                    setCitado(null);
                  }}
                >
                  Voltar a usar o nome de quem recebe
                </button>
              )}
            </p>
            {!citado && (
              <Procura
                rotulo="Citar outra pessoa (opcional)"
                aoEscolher={(p) => {
                  limpar();
                  setCitado(p);
                }}
              />
            )}
          </div>
        )}
      </div>

      {!agendamento && (
        <fieldset className="flex flex-wrap gap-4 text-sm text-gray-700 dark:text-gray-300">
          <legend className="mb-1 font-medium">Quando</legend>
          {(["agora", "depois"] as const).map((q) => (
            <label key={q} className="flex items-center gap-2">
              <input
                type="radio"
                name="quando-enviar"
                checked={quando === q}
                onChange={() => {
                  limpar();
                  setQuando(q);
                }}
              />
              {q === "agora" ? "Agora" : "Agendar"}
            </label>
          ))}
        </fieldset>
      )}
      {quando === "depois" && (
        <div className="flex flex-wrap items-end gap-3 text-sm text-gray-700 dark:text-gray-300">
          <div className="min-w-44">
            <DatePicker label="Data do envio" value={data} min={hojeEmLuanda()} onChange={(v) => { limpar(); setData(v); }} />
          </div>
          <label className="block">
            Hora (de Luanda)
            <input type="time" className={`${campo} mt-1`} value={hora} onChange={(e) => { limpar(); setHora(e.target.value); }} />
          </label>
        </div>
      )}

      {erro && <Alert variant="error" title="Erro" message={erro} />}
      {feito && <Alert variant="success" title="Envio" message={feito} />}

      {!previa ? (
        <Button size="sm" type="button" disabled={ocupado || !texto.trim() || semAlvo || (quando === "depois" && (!data || !hora))} onClick={() => void verPrevia()}>
          {ocupado ? "A preparar..." : "Ver prévia"}
        </Button>
      ) : (
        <div className="space-y-3 rounded-xl border border-gray-100 p-4 dark:border-gray-800">
          <p className="text-sm text-gray-800 dark:text-white/90">
            <strong>{previa.dados.total_sms}</strong> SMS · cota: {previa.dados.cota_disponivel} · hoje ainda pode enviar {previa.dados.limite_diario.restante}
          </p>
          {quando === "agora" && previa.dados.motivo && <Alert variant="warning" title="Não é possível enviar" message={previa.dados.motivo} />}
          {quando === "depois" && (
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Quem recebe é visto outra vez na hora do envio. Estes números são os de agora.
            </p>
          )}
          <ul className="max-h-56 space-y-1 overflow-y-auto text-sm text-gray-700 dark:text-gray-300">
            {previa.dados.destinatarios.map((d) => (
              <li key={`${d.tipo}-${d.id}`} className="break-words">
                <span className="font-medium">{d.nome}</span> ({d.telefone}): {d.texto}
              </li>
            ))}
          </ul>
          {previa.dados.total_ignorados > 0 && (
            <div className="text-sm text-gray-700 dark:text-gray-300">
              <p className="font-medium">Não vão receber ({previa.dados.total_ignorados}):</p>
              <ul className="max-h-32 overflow-y-auto">
                {previa.dados.ignorados.map((i) => (
                  <li key={`${i.tipo}-${i.id}`}>
                    {i.nome}: {i.motivo}
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" type="button" disabled={ocupado} onClick={limpar}>
              ← Passo anterior
            </Button>
            {quando === "depois" ? (
              <Button size="sm" type="button" disabled={ocupado} onClick={() => void agendar()}>
                {ocupado ? "A agendar..." : agendamento ? "Guardar alteração" : "Confirmar agendamento"}
              </Button>
            ) : (
              <Button size="sm" type="button" disabled={ocupado || !previa.dados.pode_enviar} onClick={() => void confirmar()}>
                {ocupado ? "A enviar..." : `Confirmar e enviar ${previa.dados.total_sms} SMS`}
              </Button>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

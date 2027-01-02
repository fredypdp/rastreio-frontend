// Parte 27: datas no fuso de Luanda e textos dos envios marcados.
import type { EstadoDeEnvioMarcado, GatilhoDeRegra, QuandoDaRegra } from "@/types/modulos";

const FUSO = "Africa/Luanda";

/** AAAA-MM-DD e HH:MM de um instante, vistos em Luanda. */
export function partesDeLuanda(iso: string): { data: string; hora: string } {
  const d = new Date(iso);
  return {
    data: d.toLocaleDateString("sv-SE", { timeZone: FUSO }),
    hora: d.toLocaleTimeString("pt-PT", { timeZone: FUSO, hour: "2-digit", minute: "2-digit" }),
  };
}

export const hojeEmLuanda = () => partesDeLuanda(new Date().toISOString()).data;

export function dataHora(iso: string): string {
  const { data, hora } = partesDeLuanda(iso);
  return `${data.split("-").reverse().join("/")} ${hora}`;
}

const ESTADOS: Record<EstadoDeEnvioMarcado, string> = {
  agendado: "Agendado",
  enviando: "A enviar",
  enviado: "Enviado",
  cancelado: "Cancelado",
  falhou: "Falhou",
  expirado: "Expirado",
  sem_destinatarios: "Sem destinatários",
  nao_enviado: "Não enviado",
};

/** O motivo interno não se mostra: só o que a pessoa entende. */
export function textoDoEstado(estado: EstadoDeEnvioMarcado, motivo: string | null): string {
  if (motivo === "nao_enviado") return "Não enviado";
  if (motivo === "sem_destinatarios") return ESTADOS.sem_destinatarios;
  return ESTADOS[estado] ?? estado;
}

export const GATILHOS: Record<GatilhoDeRegra, string> = {
  diaria: "Todos os dias",
  semanal: "Toda semana",
  mensal: "Todo mês",
  data_fixa: "Todo ano numa data",
  aniversario: "No aniversário do estudante",
  uma_vez: "Uma única vez",
};

export const DIAS_DA_SEMANA = ["Domingo", "Segunda-feira", "Terça-feira", "Quarta-feira", "Quinta-feira", "Sexta-feira", "Sábado"];

export function descreverQuando(gatilho: GatilhoDeRegra, q: QuandoDaRegra): string {
  const dois = (n?: number) => String(n ?? 0).padStart(2, "0");
  const quando =
    gatilho === "semanal" ? `: ${DIAS_DA_SEMANA[q.dia_semana ?? 0]}`
    : gatilho === "mensal" ? `: dia ${q.dia_mes}`
    : gatilho === "data_fixa" ? `: ${dois(q.dia_mes)}/${dois(q.mes)}`
    : gatilho === "uma_vez" ? `: ${(q.data ?? "").split("-").reverse().join("/")}`
    : "";
  return `${GATILHOS[gatilho]}${quando}, às ${q.hora}`;
}

"use client";
import BotaoVoltar from "@/components/common/BotaoVoltar";
import { Subtela } from "@/components/ui/subtela";
import AvisoRegrasEmRevisao from "@/components/paineis/AvisoRegrasEmRevisao";
import { ACOES_DE_COBRANCA_ATIVAS, AVISO_REGRAS_EM_REVISAO } from "@/lib/regras-em-revisao";
import { FacturaDaCobranca, ReciboDoPagamento } from "@/components/paineis/ReciboDoPagamento";
import { useEffect, useState, type ChangeEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { consultasService, financeiroService } from "@/lib/api";
import { formatApiError } from "@/lib/api/client";
import Alert from "@/components/ui/alert/Alert";
import Button from "@/components/ui/button/Button";
import Icon from "@/components/ui/Icon";
import Input from "@/components/form/input/InputField";
import Label from "@/components/form/Label";
import { Table, TableBody, TableCell, TableHeader, TableRow } from "@/components/ui/table";
import { MAX_DIGITOS_VALOR_KZ } from "@/lib/dinheiro";
import type { AcademiaNivel, ChargeResult, FormaPagamentoManual, PagamentoExternoInput, ReferenciaDePagamento, ReferenciaSituacao, EstudanteDetalhado, FinanceiroAvisoMetodos, FinanceiroMetodoPagamento, FinanceiroNivel, FinanceiroOrigemCobranca, MensalidadeMesView, NivelEscolar, PagamentoResumo } from "@/types/api";

/**
 * Utilitários e componentes partilhados pelas telas de pagamentos e de
 * configurações financeiras (FinanceiroPagamentosPainel,
 * EstudantePagamentosPainel e FinanceiroConfiguracoesPainel). Extraído da tarefa 49 e ampliado na correção
 * seguinte (subtelas em vez de modais, terminologia e inferência de nível
 * a partir dos dados da própria academia).
 */

export const money = (v: number) =>
  new Intl.NumberFormat("pt-AO", { style: "currency", currency: "AOA" }).format(v);

export const dt = (v?: string) => {
  if (!v) return "—";
  const d = new Date(v);
  return Number.isNaN(d.getTime())
    ? v
    : new Intl.DateTimeFormat("pt-AO", { dateStyle: "short", timeStyle: "short" }).format(d);
};

/**
 * ValorKzInput — Tarefa 11. Campo de valor em Kwanzas com máscara de
 * milhares/decimais (formato angolano: "." separa milhares, "," separa
 * centavos — ex.: "45.000,00"). O usuário digita só dígitos, sempre
 * interpretados como centavos (os últimos 2 dígitos), o que elimina de vez a
 * ambiguidade que existia com o `<input type="number">` nativo (que não
 * respeita "." como separador de milhares e tem comportamento inconsistente
 * de "," entre navegadores/locales).
 *
 * `value`/`onChange` continuam a expor o valor "puro" como string numérica
 * (ex.: "45000.00"), exatamente como o restante do formulário (e o payload
 * enviado à API) já esperava antes desta tarefa — só a apresentação do campo
 * muda, não o tipo de dado manipulado pelo estado do formulário.
 */
export function formatarValorKzExibicao(valor: string): string {
  const centavos = valor ? Math.round(Number(valor) * 100) : 0;
  if (!centavos) return "";
  const negativo = centavos < 0;
  const abs = Math.abs(centavos);
  const inteiro = Math.floor(abs / 100).toString();
  const dec = String(abs % 100).padStart(2, "0");
  const inteiroAgrupado = inteiro.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${negativo ? "-" : ""}${inteiroAgrupado},${dec}`;
}

interface ValorKzInputProps {
  value: string; // valor "puro", ex.: "45000.00" (mesmo formato já usado no resto do formulário)
  onChange: (value: string) => void;
  id?: string;
  name?: string;
  error?: boolean;
  hint?: string;
  placeholder?: string;
  disabled?: boolean;
}

export function ValorKzInput({ value, onChange, id, name, error, hint, placeholder = "0,00", disabled }: ValorKzInputProps) {
  function handleChange(e: ChangeEvent<HTMLInputElement>) {
    // No máximo 14 dígitos (999.999.999.999,99): é o teto do banco, e a
    // máscara nunca deixa digitar além dele (Parte 8).
    const digitos = e.target.value.replace(/\D/g, "").slice(0, MAX_DIGITOS_VALOR_KZ);
    if (!digitos) {
      onChange("");
      return;
    }
    const centavos = parseInt(digitos, 10);
    onChange((centavos / 100).toFixed(2));
  }

  return (
    <Input
      id={id}
      name={name}
      type="text"
      inputMode="numeric"
      placeholder={placeholder}
      disabled={disabled}
      value={formatarValorKzExibicao(value)}
      onChange={handleChange}
      error={error}
      hint={hint}
    />
  );
}

/** "2026_2027" (formato de armazenamento no backend) → "2026/2027" (exibição). Nunca mostrar o valor cru. */
export function formatAnoLetivo(v?: string) {
  if (!v) return "—";
  return v.includes("_") ? v.replace("_", "/") : v;
}

/** "Avulsa" no backend passou a ser apresentada como "Outros" no frontend (pedido do produto). */
export const origemLabel: Record<FinanceiroOrigemCobranca, string> = {
  mensalidade: "Mensalidade",
  servico_extra: "Serviço extra",
  avulsa: "Outros",
};

/**
 * Opções do filtro de estado usado tanto em FinanceiroPagamentosPainel
 * quanto em EstudantePagamentosPainel — antes desta constante existir, os
 * dois arquivos mantinham cada um a sua própria cópia idêntica, com risco
 * de desalinhar.
 *
 * O valor "aguardando_pagamento" substitui o antigo "Pending" (rotulado
 * "Pendente") — ver PagamentoResumo em types/api.ts para o porquê: o back
 * end agora usa esse nome para qualquer cobrança real já gerada/tentada
 * junto ao provedor de pagamento mas ainda sem resolução. "Expirado" foi adicionado nesta
 * mesma tarefa: cobre referências REF que o provedor expira sem pagamento,
 * estado que antes não tinha nenhuma opção de filtro correspondente.
 *
 * "pendente" (bug relatado por Fredy, tarefa 69): reservado para o outro
 * significado de "pendência sintética, sem nenhuma cobrança gerada" — foi
 * deliberadamente deixado de fora daqui na tarefa que criou esta lista,
 * com o raciocínio de que não era um "estado de cobrança" de verdade. Mas
 * /financas/pagamentos e /pagamentos consultam a lista UNIFICADA (cobranças
 * reais + pendências sintéticas — ver 19.7/19.8 na documentação da API), e
 * sem esta opção não havia nenhuma forma de filtrar só as pendências: o
 * dropdown pulava direto de "Pago" para "Aguardando pagamento", escondendo
 * os meses que ainda nem foram cobrados. O backend já suportava
 * `estado=pendente` desde antes (ver DeveIncluirPendenciasSemCobranca em
 * pagamentos_unificado.go) — faltava só a opção aqui.
 */
export const ESTADO_PAGAMENTO_OPCOES = [
  { value: "pendente", label: "Pendente (sem cobrança gerada)" },
  { value: "Success", label: "Pago" },
  { value: "aguardando_pagamento", label: "Aguardando pagamento" },
  { value: "Failed", label: "Falhado" },
  { value: "Cancelled", label: "Cancelado" },
  { value: "Expired", label: "Expirado" },
];

/**
 * Os cinco valores de ESTADO_PAGAMENTO_OPCOES que representam uma cobrança
 * REAL (nunca uma pendência sintética) — todos os valores exceto
 * "pendente". Usado por EstudantePagamentosPainel para pedir
 * explicitamente ao backend "todos os estados, exceto pendente" quando o
 * filtro de estado do histórico está em "Todos os estados": omitir o
 * parâmetro `estado` faria DeveIncluirPendenciasSemCobranca (backend)
 * incluir as pendências de novo, duplicando-as com a seção "Pendentes",
 * que já as mostra separadamente nessa tela.
 */
export const ESTADOS_COBRANCA_REAL = ESTADO_PAGAMENTO_OPCOES
  .map((o) => o.value)
  .filter((v) => v !== "pendente");

/**
 * Texto de exibição de cada método de pagamento canônico da plataforma — usado em toda
 * parte de /financas/* e /pagamentos onde um método aparece para o
 * usuário (nunca mostrar "GPO"/"REF"/"GPO_QR" cru).
 */
export const METODO_PAGAMENTO_LABEL: Record<FinanceiroMetodoPagamento, string> = {
  GPO: "MCX Express",
  REF: "Pagamento por referência",
  GPO_QR: "QR Code",
};

/**
 * Nome de exibição dos provedores de pagamento conhecidos, indexado pelo id gravado
 * na cobrança (CobrancaResumo.provedor). Um provedor ainda não listado aqui aparece
 * pelo próprio id — nunca quebra a tela.
 */
export const NOME_PROVEDOR: Record<string, string> = {
  APPYPAY: "AppyPay",
  INTELIZE: "Intelize",
  PAYPAY: "PayPay",
};

/**
 * Texto do método de uma cobrança na listagem/detalhe. Um pagamento marcado
 * pela academia como feito fora da plataforma mostra "Fora da plataforma" em
 * vez do método original (a cobrança pode ter sido gerada como REF/GPO e
 * paga em numerário) — o backend também devolve metodo_pagamento="EXTERNO"
 * quando a cobrança nasce já paga (pendência sem cobrança).
 */
export function rotuloMetodoCobranca(r: PagamentoResumo): string {
  if (r.pagamento_externo || r.metodo_pagamento === "EXTERNO") return "Fora da plataforma";
  return r.metodo_pagamento ? METODO_PAGAMENTO_LABEL[r.metodo_pagamento] : "—";
}

/**
 * Substantivo (feminino) usado na pergunta "Essa … foi paga fora da
 * plataforma?" do detalhe da cobrança. "avulsa" aparece como "Outros" na
 * interface e esse rótulo não cabe numa frase, então vira "cobrança".
 */
export function tipoCobrancaNaFrase(origem: FinanceiroOrigemCobranca): string {
  if (origem === "mensalidade") return "mensalidade";
  if (origem === "servico_extra") return "taxa de serviço extra";
  return "cobrança";
}

/**
 * Quando a academia pode marcar o item como pago fora da plataforma:
 * - cobrança real ainda aguardando pagamento (status "aguardando_pagamento"); ou
 * - pendência sintética de UMA mensalidade (status "pendente", sem cobrança
 *   gerada), que o backend transforma numa cobrança já paga.
 * Pago, cancelado, expirado e falhado nunca são elegíveis.
 */
export function podeMarcarComoPagoExterno(r: PagamentoResumo): boolean {
  const status = r.status.toLowerCase();
  if (status === "aguardando_pagamento") return true;
  return status === "pendente" && r.origem === "mensalidade" && !!r.codigo_estudante && r.mensalidades?.length === 1;
}

/**
 * Nomes reais dos meses em pt-AO, com a primeira letra maiúscula — extraído
 * de FinanceiroPagamentosPainel (mesesDoAnoLetivo) para ser a única fonte
 * de nome de mês usada em toda parte de /financas/pagamentos e /pagamentos.
 * A formatação "long" do Intl para pt-AO devolve o nome em minúsculas
 * ("setembro"); `capitalizar` é sempre aplicado por cima para exibição.
 */
export const NOME_MES = Array.from({ length: 12 }, (_, i) =>
  new Intl.DateTimeFormat("pt-AO", { month: "long" }).format(new Date(2026, i, 1))
);
export function capitalizar(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/**
 * Chave estável de uma mensalidade (usada para seleção de checkboxes e
 * para montar o payload de MensalidadePagamentoInput.meses) — mesmo
 * formato "ano_letivo:mes" já usado em EstudantePagamentosPainel antes
 * desta tarefa.
 */
export function chaveMensalidade(m: Pick<MensalidadeMesView, "ano_letivo" | "mes">) {
  return `${m.ano_letivo}:${m.mes}`;
}

/**
 * Comparador cronológico de mensalidades — usa `data_referencia`, já
 * calculada corretamente pelo backend em mesesAnoLetivo()
 * (internal/finance/mensalidade.go: meses 9–12 no ano de início do ano
 * letivo, meses 1–7 no ano seguinte). Nunca comparar `a.mes - b.mes`
 * diretamente: como o ano letivo começa em setembro/outubro, isso ordena
 * as mensalidades como se o ano começasse em janeiro (bug corrigido nesta
 * tarefa).
 */
export function compararMensalidadesPorData(a: MensalidadeMesView, b: MensalidadeMesView) {
  return new Date(a.data_referencia).getTime() - new Date(b.data_referencia).getTime();
}

/**
 * Linha de exibição de uma mensalidade no formato "[valor] - [mês] de [ano
 * cívil] ([ano letivo])" (ex.: "45 000,00 Kz - Setembro de 2026
 * (2026/2027)") — mesmo padrão de nome de mês de
 * FinanceiroPagamentosPainel (mesesDoAnoLetivo), mas o ano cívil vem
 * diretamente de `data_referencia` (já calculado pelo backend) em vez de
 * recalculado aqui a partir do nível — evita duplicar a regra de mês de
 * início (setembro para fundamental/médio, outubro para superior) no
 * cliente. `getUTCFullYear()` é proposital: `data_referencia` chega como
 * meia-noite UTC (ex. "2027-01-01T00:00:00Z") e usar os métodos locais
 * (`getFullYear`/`getMonth`) puxaria a data para o dia anterior — e para o
 * ano/mês civil errado — em fusos horários negativos.
 */
export function formatarLinhaMensalidade(m: MensalidadeMesView) {
  const anoCivil = new Date(m.data_referencia).getUTCFullYear();
  return `${money(m.valor)} - ${capitalizar(NOME_MES[m.mes - 1])} de ${anoCivil} (${formatAnoLetivo(m.ano_letivo)})`;
}

/**
 * Rótulo de exibição de cada nível de ensino, seguindo a terminologia
 * angolana já padronizada no resto do painel (MateriaPainel.tsx,
 * TurmasPainel.tsx): "fundamental" nunca aparece como "Fundamental" para o
 * usuário, e sim como "Ensino Primário e Iº Ciclo".
 */
export const NIVEL_LABEL: Record<FinanceiroNivel, string> = {
  fundamental: "Ensino Primário e Iº Ciclo",
  medio: "Médio",
  superior: "Superior",
};

/**
 * Infere os níveis de ensino que a academia realmente oferece — nunca uma
 * lista fixa. Mesma regra usada em MateriaPainel.tsx/TurmasPainel.tsx:
 * `academia.nivel === "superior"` → só superior; `academia.nivel ===
 * "escola"` → depende de `academia.nivel_escolar` (fundamental | medio |
 * misto).
 */
export function niveisDaAcademia(academia?: { nivel?: AcademiaNivel; nivel_escolar?: NivelEscolar }): FinanceiroNivel[] {
  if (!academia) return [];
  if (academia.nivel === "superior") return ["superior"];
  if (academia.nivel === "escola") {
    if (academia.nivel_escolar === "fundamental") return ["fundamental"];
    if (academia.nivel_escolar === "medio") return ["medio"];
    if (academia.nivel_escolar === "misto") return ["fundamental", "medio"];
  }
  return [];
}

export function StatusBadge({ status }: { status: string }) {
  const x = status.toLowerCase();
  const cls = x.includes("success") || x.includes("pago")
    ? "bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400"
    : x.includes("pend") || x.includes("aguardando")
    ? "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300"
    : x.includes("fail") || x.includes("falh")
    ? "bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400"
    : x.includes("cancel") || x.includes("expir")
    ? "bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400"
    : "bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400";
  return <span className={`rounded-full px-2 py-1 text-xs font-medium ${cls}`}>{status}</span>;
}

/** Prazo da referência sem conversão de fuso quando o provedor não o indica (é a hora de Angola). */
export function formatarValidadeReferencia(valor: string): string {
  const semFuso = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::\d{2}(?:\.\d+)?)?)?$/.exec(valor);
  if (semFuso) {
    const [, ano, mes, dia, hora, minuto] = semFuso;
    return `${dia}/${mes}/${ano}${hora ? ` às ${hora}:${minuto}` : ""}`;
  }
  const data = new Date(valor);
  return Number.isNaN(data.getTime()) ? valor : data.toLocaleString("pt-AO", { timeZone: "Africa/Luanda" });
}

/**
 * Dados para o pagador concluir um pagamento por REFERÊNCIA (Plano 2, Parte 34).
 * Vêm sempre do bloco `referencia` do servidor, igual em todos os provedores.
 * Sem entidade e número a cobrança não se apresenta como pronta, e o pagador
 * nunca vê a resposta bruta do provedor.
 */
export function ReferenciaPagamento({ referencia, situacao, valor }: {
  referencia?: ReferenciaDePagamento | null;
  situacao?: ReferenciaSituacao;
  valor?: number;
}) {
  const [copiado, setCopiado] = useState<string | null>(null);
  if (!referencia?.entidade || !referencia.numero) {
    return situacao === "a_gerar" ? (
      <div role="status" className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-900/20 dark:text-amber-300">
        A referência está sendo gerada. Volte a consultar esta cobrança no histórico dentro de instantes.
      </div>
    ) : (
      <div role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800 dark:bg-red-900/20 dark:text-red-300">
        Não foi possível obter a entidade e a referência deste pagamento. Não pague ainda: volte a consultar o histórico dentro de instantes ou fale com a instituição.
      </div>
    );
  }
  // Só diz "Copiado" quando o navegador confirma a cópia.
  const copiar = (rotulo: string, texto: string) => {
    navigator.clipboard?.writeText(texto).then(() => setCopiado(rotulo), () => setCopiado(null));
  };
  const campo = (rotulo: string, texto: string, copiavel = false) => (
    <div>
      <dt className="text-xs text-gray-500 dark:text-gray-400">{rotulo}</dt>
      <dd className="flex items-center gap-2">
        <span className="text-base font-semibold text-gray-800 dark:text-white/90">{texto}</span>
        {copiavel && (
          <button type="button" onClick={() => copiar(rotulo, texto)} aria-label={`Copiar ${rotulo.toLocaleLowerCase("pt-AO")}`} className="rounded border border-gray-300 px-2 py-0.5 text-xs dark:border-gray-600">
            {copiado === rotulo ? "Copiado" : "Copiar"}
          </button>
        )}
      </dd>
    </div>
  );
  return (
    <div className="space-y-2 rounded-lg bg-gray-50 p-3 text-sm text-gray-700 dark:bg-gray-800 dark:text-gray-300">
      <p>Pague em qualquer Multicaixa ou pelo Multicaixa Express, com a referência:</p>
      <dl className="grid gap-2 sm:grid-cols-2">
        {campo("Entidade", referencia.entidade, true)}
        {campo("Referência", referencia.numero, true)}
        {valor != null && campo("Valor", money(valor))}
        {referencia.valido_ate && campo("Válida até", formatarValidadeReferencia(referencia.valido_ate))}
      </dl>
    </div>
  );
}

export function Qr({ value }: { value?: string }) {
  if (!value) return null;
  return value.startsWith("data:image") ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={value} alt="QR Code" className="max-h-64 rounded border p-2" />
  ) : (
    <pre className="whitespace-pre-wrap rounded bg-gray-50 p-3 text-xs dark:bg-gray-800">{value}</pre>
  );
}

const METODO_ICON: Record<FinanceiroMetodoPagamento, string> = {
  GPO: "mdi:cellphone",
  REF: "mdi:barcode",
  GPO_QR: "mdi:qrcode",
};
const METODOS_ORDEM: FinanceiroMetodoPagamento[] = ["GPO", "REF", "GPO_QR"];

/**
 * Seletor de método de pagamento em 3 caixas (nunca um <select>) — usada
 * em EstudantePagamentosPainel, onde a lógica de pagamento passou a ficar
 * na tela principal. Sempre mostra as 3 opções, na mesma ordem (GPO, REF,
 * GPO_QR); as que a academia não habilitou em
 * `metodos_pagamento_por_academia` ficam desabilitadas em vez de
 * escondidas — mesmo raciocínio do resto do módulo financeiro, que nunca
 * omite estado, só desabilita ações indisponíveis. Comportamento de rádio:
 * no máximo 1 escolhida por vez.
 */
export function MetodoPagamentoSelector({ value, disponiveis, onChange }: {
  value: FinanceiroMetodoPagamento;
  disponiveis: FinanceiroMetodoPagamento[];
  onChange: (m: FinanceiroMetodoPagamento) => void;
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-3" role="radiogroup" aria-label="Método de pagamento">
      {METODOS_ORDEM.map((m) => {
        const habilitado = disponiveis.includes(m);
        const selecionado = value === m;
        return (
          <button
            key={m}
            type="button"
            role="radio"
            aria-checked={selecionado}
            disabled={!habilitado}
            onClick={() => onChange(m)}
            className={`flex flex-col items-center gap-2 rounded-2xl border p-4 text-center transition ${
              selecionado
                ? "border-brand-500 bg-brand-50 dark:border-brand-500 dark:bg-brand-500/10"
                : "border-gray-200 bg-white hover:border-brand-300 dark:border-white/[0.05] dark:bg-white/[0.03] dark:hover:border-brand-500/40"
            } ${!habilitado ? "cursor-not-allowed opacity-40 hover:border-gray-200 dark:hover:border-white/[0.05]" : "cursor-pointer"}`}
          >
            <Icon icon={METODO_ICON[m]} width={22} className={selecionado ? "text-brand-500" : "text-gray-500 dark:text-gray-400"} />
            <span className={`text-sm font-medium ${selecionado ? "text-brand-600 dark:text-brand-400" : "text-gray-700 dark:text-gray-300"}`}>
              {METODO_PAGAMENTO_LABEL[m]}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/**
 * Explica ao PAGADOR por que não há como pagar online agora: a lista de métodos
 * chegou vazia (provedor não configurado, métodos não suportados pelo provedor
 * ou nenhum método habilitado). Usa a mensagem do backend (`aviso`) e, na falta
 * dela (backend mais antigo), um texto genérico — nunca deixa o pagador diante
 * de botões desabilitados sem explicação.
 */
export function AvisoMetodosIndisponiveis({ aviso, className = "" }: { aviso?: FinanceiroAvisoMetodos | null; className?: string }) {
  return (
    <div role="status" className={`flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200 ${className}`}>
      <Icon icon="mdi:credit-card-off-outline" width={20} className="mt-0.5 shrink-0" />
      <div>
        <p className="font-medium">Pagamento online indisponível</p>
        <p className="mt-0.5">{aviso?.mensagem ?? "Não há métodos de pagamento disponíveis neste momento. Contacte a secretaria da instituição."}</p>
      </div>
    </div>
  );
}

/**
 * Aviso mostrado junto da referência nova quando ela substituiu uma anterior
 * (troca de provedor, Parte 8): o estudante não deve pagar pela antiga. Vem do
 * backend (`aviso_substituicao`); não aparece quando nada foi substituído.
 */
export function AvisoReferenciaSubstituida({ cobranca }: { cobranca?: Pick<ChargeResult, "aviso_substituicao" | "cobrancas_substituidas"> | null }) {
  if (!cobranca?.aviso_substituicao) return null;
  const antigas = (cobranca.cobrancas_substituidas ?? []).filter((c) => c.referencia_pode_ser_paga);
  return (
    <div className="space-y-2" role="alert">
      <Alert variant={antigas.length > 0 ? "warning" : "info"} title="Referência anterior substituída" message={cobranca.aviso_substituicao} />
      {antigas.length > 0 && (
        <ul className="list-disc pl-6 text-sm text-gray-700 dark:text-gray-300">
          {antigas.map((c) => (
            <li key={c.id}>
              Não pague por: <span className="font-medium">{[c.metodo, c.merchant_transaction_id].filter(Boolean).join(" · ") || c.id}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function LoadingState({ label = "Carregando..." }: { label?: string }) {
  return (
    <div className="flex min-h-[220px] items-center justify-center rounded-2xl border border-gray-200 bg-white dark:border-white/[0.05] dark:bg-white/[0.03]">
      <div className="flex items-center gap-3 text-sm text-gray-500 dark:text-gray-400">
        <span className="h-5 w-5 animate-spin rounded-full border-2 border-gray-300 border-t-brand-500" />
        {label}
      </div>
    </div>
  );
}

export function EmptyState({ title, description }: { title: string; description: string }) {
  return (
    <div className="rounded-xl border border-dashed border-gray-200 p-8 text-center dark:border-white/[0.08]">
      <Icon icon="mdi:credit-card-off-outline" width={32} className="mx-auto text-gray-400" />
      <p className="mt-2 font-medium text-gray-800 dark:text-white/90">{title}</p>
      <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{description}</p>
    </div>
  );
}

/**
 * Modal de confirmação genérico do módulo financeiro — mesmo padrão visual
 * já usado em ModalConfirmarDeleteCurso/ModalConfirmarDeleteTurma
 * (CursosPainel.tsx, TurmasPainel.tsx): overlay + cartão central, título,
 * mensagem, botão "Cancelar" (outline) e botão de ação (vermelho),
 * desabilitados durante o carregamento. Substitui os `window.confirm`
 * que só existiam em /financas/* — inconsistente com o resto do app, que
 * nunca usa pop-ups nativos do navegador para confirmação.
 *
 * `onConfirm` é assíncrono e o próprio modal controla o estado de
 * carregamento (mesmo contrato do ModalConfirmarDeleteCurso/Turma): o
 * chamador só precisa passar a função que executa a ação, sem gerir
 * loading manualmente.
 */
export function ConfirmDialog({
  title,
  message,
  confirmLabel = "Confirmar",
  onConfirm,
  onClose,
}: {
  title: string;
  message: string;
  confirmLabel?: string;
  onConfirm: () => Promise<void>;
  onClose: () => void;
}) {
  const [loading, setLoading] = useState(false);
  async function handle() {
    setLoading(true);
    try {
      await onConfirm();
      onClose();
    } finally {
      setLoading(false);
    }
  }
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl p-6 w-full max-w-sm mx-4">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">{title}</h3>
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">{message}</p>
        <div className="flex gap-3 justify-end">
          <Button variant="outline" size="sm" onClick={onClose} disabled={loading}>Cancelar</Button>
          <button
            onClick={handle}
            disabled={loading}
            className="px-4 py-2 rounded-lg text-sm font-medium bg-red-600 text-white hover:bg-red-700 disabled:opacity-50 transition-colors"
          >
            {loading ? "Aguarde..." : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * Modal com um campo de texto opcional — mesmo padrão visual do
 * ConfirmDialog acima, com um campo de texto no lugar do `window.prompt`
 * nativo. Usado hoje apenas pelo motivo de cancelamento de cobrança
 * (CobrancasTable, abaixo), mas mantido genérico por props para servir a
 * outros casos do módulo financeiro sem duplicar o wrapper visual.
 *
 * Diferença deliberada de comportamento em relação ao `window.prompt`
 * anterior: antes, mesmo clicando "Cancelar" na caixa nativa do
 * navegador, a cobrança ERA cancelada mesmo assim (só sem motivo) — efeito
 * colateral confuso de reaproveitar `window.prompt` para uma ação que, na
 * prática, não era opcional. Aqui, "Voltar" fecha o modal sem executar
 * nada; só o botão de ação confirma (com ou sem o campo preenchido) — mais
 * intuitivo e consistente com os demais modais de confirmação do app.
 */
export function PromptDialog({
  title,
  description,
  label,
  placeholder,
  confirmLabel = "Confirmar",
  onConfirm,
  onClose,
}: {
  title: string;
  description?: string;
  label: string;
  placeholder?: string;
  confirmLabel?: string;
  onConfirm: (valor: string | undefined) => Promise<void>;
  onClose: () => void;
}) {
  const [valor, setValor] = useState("");
  const [loading, setLoading] = useState(false);
  async function handle() {
    setLoading(true);
    try {
      await onConfirm(valor.trim() || undefined);
      onClose();
    } finally {
      setLoading(false);
    }
  }
  return (
    <Subtela isOpen onClose={onClose}>
      <div className="max-w-xl">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">{title}</h3>
        {description && <p className="text-sm text-gray-500 dark:text-gray-400 mb-3">{description}</p>}
        <div className="mb-4">
          <Label>{label}</Label>
          <Input value={valor} onChange={(e) => setValor(e.target.value)} placeholder={placeholder} disabled={loading} />
        </div>
        <div className="flex gap-3 justify-end">
          <Button variant="outline" size="sm" onClick={onClose} disabled={loading}>Cancelar</Button>
          <button
            onClick={handle}
            disabled={loading}
            className="px-4 py-2 rounded-lg text-sm font-medium bg-red-600 text-white hover:bg-red-700 disabled:opacity-50 transition-colors"
          >
            {loading ? "Aguarde..." : confirmLabel}
          </button>
        </div>
      </div>
    </Subtela>
  );
}

export type DadosPagamentoExterno = PagamentoExternoInput;

export const FORMAS_PAGAMENTO_MANUAL: { value: FormaPagamentoManual; label: string }[] = [
  { value: "dinheiro", label: "Dinheiro (numerário)" },
  { value: "deposito", label: "Depósito" },
  { value: "transferencia", label: "Transferência" },
  { value: "outro", label: "Outra forma" },
];

/** Hoje no fuso de Luanda (AAAA-MM-DD): o limite da data do pagamento. */
export function hojeEmLuanda(): string {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Luanda" });
}

export const MAX_MOTIVO_PAGAMENTO_MANUAL = 300;

/** Valida os campos comuns da marcação manual; devolve a mensagem de erro ou null. */
export function validarPagamentoManual(d: { motivo: string; data_pagamento?: string }): string | null {
  if (!d.motivo.trim()) return "Informe o motivo do pagamento fora da plataforma.";
  if (d.motivo.trim().length > MAX_MOTIVO_PAGAMENTO_MANUAL) return `O motivo deve ter no máximo ${MAX_MOTIVO_PAGAMENTO_MANUAL} caracteres.`;
  if (d.data_pagamento && d.data_pagamento > hojeEmLuanda()) return "A data do pagamento não pode ser futura.";
  return null;
}

export type CamposPagamentoManualValor = { motivo: string; forma_pagamento: FormaPagamentoManual | ""; referencia_externa: string; data_pagamento: string };

export const CAMPOS_PAGAMENTO_MANUAL_VAZIOS: CamposPagamentoManualValor = { motivo: "", forma_pagamento: "", referencia_externa: "", data_pagamento: "" };

/** Converte os campos do formulário no corpo enviado ao servidor (sem campos vazios). */
export function paraDadosPagamentoManual(c: CamposPagamentoManualValor): DadosPagamentoExterno {
  return {
    motivo: c.motivo.trim(),
    forma_pagamento: c.forma_pagamento || undefined,
    referencia_externa: c.referencia_externa.trim() || undefined,
    data_pagamento: c.data_pagamento || undefined,
  };
}

/** Campos comuns da marcação manual (usados pela academia e pelo FPP). */
export function CamposPagamentoManual({ valor, onChange, disabled }: {
  valor: CamposPagamentoManualValor;
  onChange: (v: CamposPagamentoManualValor) => void;
  disabled?: boolean;
}) {
  const set = (parcial: Partial<CamposPagamentoManualValor>) => onChange({ ...valor, ...parcial });
  return (
    <div className="space-y-3">
      <div>
        <Label>Motivo ({valor.motivo.length}/{MAX_MOTIVO_PAGAMENTO_MANUAL})</Label>
        <Input value={valor.motivo} onChange={(e) => set({ motivo: e.target.value.slice(0, MAX_MOTIVO_PAGAMENTO_MANUAL) })} placeholder="Ex.: pago em numerário na secretaria" disabled={disabled} />
      </div>
      <div>
        <Label>Forma do pagamento (opcional)</Label>
        <select
          value={valor.forma_pagamento}
          onChange={(e) => set({ forma_pagamento: e.target.value as FormaPagamentoManual | "" })}
          disabled={disabled}
          className="h-11 w-full rounded-lg border border-gray-300 bg-transparent px-3 text-sm text-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90"
        >
          <option value="">Não informar</option>
          {FORMAS_PAGAMENTO_MANUAL.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
        </select>
      </div>
      <div>
        <Label>Referência do comprovativo (opcional)</Label>
        <Input value={valor.referencia_externa} onChange={(e) => set({ referencia_externa: e.target.value.slice(0, 100) })} placeholder="Ex.: recibo 0123" disabled={disabled} />
      </div>
      <div>
        <Label>Data do pagamento (opcional, vazio = hoje)</Label>
        <Input type="date" value={valor.data_pagamento} max={hojeEmLuanda()} onChange={(e) => set({ data_pagamento: e.target.value })} disabled={disabled} />
      </div>
    </div>
  );
}

/**
 * Executa a ação "marcar como pago fora da plataforma" para uma linha da
 * listagem unificada: pendência sintética (status "pendente") usa o endpoint
 * por mensalidade; cobrança real aguardando pagamento usa o endpoint por
 * cobrança. Quem chama recarrega a listagem depois.
 */
export async function registrarPagamentoExterno(r: PagamentoResumo, dados: DadosPagamentoExterno): Promise<void> {
  if (r.status.toLowerCase() === "pendente") {
    const mes = r.mensalidades?.[0];
    if (!r.codigo_estudante || !mes) throw new Error("Não foi possível identificar o estudante e o mês desta pendência.");
    await financeiroService.registrarPagamentoExternoMensalidades({ codigo_estudante: r.codigo_estudante, meses: [{ ano_letivo: mes.ano_letivo, mes: mes.mes }], ...dados });
    return;
  }
  await financeiroService.registrarPagamentoExternoCobranca(r.id, dados);
}

/**
 * Modal para marcar uma cobrança/pendência como paga FORA da plataforma
 * (Parte 11). O motivo é obrigatório; forma, referência e data são opcionais
 * (data vazia = hoje, nunca futura). O valor é sempre o cobrado: só se aceita o
 * pagamento total. "Voltar" fecha sem executar nada; só o botão de ação confirma.
 */
export function PagamentoExternoDialog({ valor, onConfirm, onClose }: {
  valor: string;
  onConfirm: (dados: DadosPagamentoExterno) => Promise<void>;
  onClose: () => void;
}) {
  const [campos, setCampos] = useState<CamposPagamentoManualValor>(CAMPOS_PAGAMENTO_MANUAL_VAZIOS);
  const [erro, setErro] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  async function handle() {
    const dados = paraDadosPagamentoManual(campos);
    const invalido = validarPagamentoManual(dados);
    if (invalido) {
      setErro(invalido);
      return;
    }
    setErro(null);
    setLoading(true);
    try {
      await onConfirm(dados);
      onClose();
    } finally {
      setLoading(false);
    }
  }
  return (
    <Subtela isOpen onClose={onClose}>
      <div className="max-w-xl">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">Marcar como pago fora da plataforma</h3>
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-3">
          Confirme apenas se os {valor} já foram recebidos fora do sistema (ex.: numerário, depósito, transferência). O pagamento será registado como confirmado e seguirá o mesmo processo de um pagamento feito na plataforma.
        </p>
        <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-900/20 dark:text-amber-300 mb-3">
          Depois de marcado como pago, este item não poderá ser cancelado, anulado nem reativado. Só se aceita o pagamento total.
        </p>
        {erro && <p className="mb-3 rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-900/20 dark:text-red-300">{erro}</p>}
        <div className="mb-4">
          <CamposPagamentoManual valor={campos} onChange={setCampos} disabled={loading} />
        </div>
        <div className="flex gap-3 justify-end">
          <Button variant="outline" size="sm" onClick={onClose} disabled={loading}>Cancelar</Button>
          <button
            onClick={handle}
            disabled={loading}
            className="px-4 py-2 rounded-lg text-sm font-medium bg-brand-500 text-white hover:bg-brand-600 disabled:opacity-50 transition-colors"
          >
            {loading ? "Aguarde..." : "Marcar como pago"}
          </button>
        </div>
      </div>
    </Subtela>
  );
}

/**
 * Paginação por botões numerados. Mesmo padrão visual e de comportamento
 * do componente PaginacaoSetas usado em /estudantes (PageContent.tsx) —
 * replicado aqui (e não importado de lá) porque aquele componente não é
 * exportado e /estudantes está fora do escopo desta tarefa.
 */
export function PaginacaoSetas({ paginaAtual, totalPaginas, total, porPagina, onChange }: {
  paginaAtual: number; totalPaginas: number; total: number; porPagina: number; onChange: (p: number) => void;
}) {
  if (totalPaginas <= 1) return null;
  const inicio = (paginaAtual - 1) * porPagina + 1;
  const fim = Math.min(paginaAtual * porPagina, total);
  const getPages = (): (number | "...")[] => {
    const pages: (number | "...")[] = [];
    if (totalPaginas <= 7) { for (let i = 1; i <= totalPaginas; i++) pages.push(i); }
    else if (paginaAtual <= 4) { for (let i = 1; i <= 5; i++) pages.push(i); pages.push("..."); pages.push(totalPaginas); }
    else if (paginaAtual >= totalPaginas - 3) { pages.push(1); pages.push("..."); for (let i = totalPaginas - 4; i <= totalPaginas; i++) pages.push(i); }
    else { pages.push(1); pages.push("..."); for (let i = paginaAtual - 1; i <= paginaAtual + 1; i++) pages.push(i); pages.push("..."); pages.push(totalPaginas); }
    return pages;
  };
  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 bg-white dark:bg-white/[0.03] rounded-lg border border-gray-200 dark:border-white/[0.05]">
      <p className="text-sm text-gray-500 dark:text-gray-400">{inicio}–{fim} de {total}</p>
      <div className="flex items-center gap-1">
        <button onClick={() => onChange(paginaAtual - 1)} disabled={paginaAtual === 1}
          className="p-1.5 rounded-md text-gray-500 hover:bg-gray-100 dark:hover:bg-white/[0.05] disabled:opacity-40 disabled:cursor-not-allowed transition-colors">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
        </button>
        {getPages().map((p, i) => p === "..." ? (
          <span key={`e${i}`} className="px-1.5 text-gray-400 text-sm select-none">…</span>
        ) : (
          <button key={p} onClick={() => onChange(p as number)}
            className={`min-w-[32px] h-8 rounded-md text-sm font-medium transition-colors ${paginaAtual === p ? "bg-brand-500 text-white" : "text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/[0.05]"}`}>{p}</button>
        ))}
        <button onClick={() => onChange(paginaAtual + 1)} disabled={paginaAtual === totalPaginas}
          className="p-1.5 rounded-md text-gray-500 hover:bg-gray-100 dark:hover:bg-white/[0.05] disabled:opacity-40 disabled:cursor-not-allowed transition-colors">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
        </button>
      </div>
      <p className="text-sm text-gray-500 dark:text-gray-400">Pág. {paginaAtual}/{totalPaginas}</p>
    </div>
  );
}

/**
 * Container padrão de subtela: título + botão "Voltar", sem sobreposição
 * (nada de pop-up/modal). Usado por toda parte do módulo financeiro que
 * precisa abrir uma tela de detalhe/formulário a partir de uma lista ou de
 * um menu de opções — o mesmo padrão já usado em
 * FinanceiroCredenciaisPainel para criar/editar credencial.
 */
/**
 * `onVoltar` aceita uma função (padrão antigo, ainda usado por quem
 * continua com subtelas por estado local) ou uma string com uma rota
 * (Tarefa 11 — páginas novas que navegam de verdade via next/navigation).
 */
export function SubtelaPanel({ title, icon, onVoltar, children }: { title: string; icon?: string; onVoltar: string | (() => void); children: React.ReactNode }) {
  const router = useRouter();
  const handleVoltar = typeof onVoltar === "string" ? () => router.push(onVoltar) : onVoltar;
  return (
    <div className="space-y-5 rounded-2xl border border-gray-200 bg-white p-5 dark:border-white/[0.05] dark:bg-white/[0.03] lg:p-8">
      <BotaoVoltar onClick={handleVoltar} />
      <div className="flex items-center gap-2">
        {icon && <Icon icon={icon} width={22} className="text-gray-800 dark:text-white/90" />}
        <h2 className="text-lg font-semibold text-gray-800 dark:text-white/90">{title}</h2>
      </div>
      {children}
    </div>
  );
}

/** Cartão clicável de uma opção do menu de subtelas (ex.: menu de configurações financeiras). */
const SUBTELA_CARD_CLASSNAME = "flex items-start gap-3 rounded-2xl border border-gray-200 bg-white p-4 text-left transition hover:border-brand-300 hover:shadow-sm disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:border-gray-200 disabled:hover:shadow-none dark:border-white/[0.05] dark:bg-white/[0.03] dark:hover:border-brand-500/40";

/**
 * `href` (Tarefa 11) faz o card navegar como uma página de verdade (via
 * next/link) em vez de só trocar um estado local — usado pelas novas
 * páginas de /financas/configuracoes, que passaram de subtelas para rotas
 * próprias. `onClick` continua funcionando como antes para quem ainda usa o
 * padrão de subtela (ex.: FinanceiroPagamentosPainel). Um card nunca recebe
 * os dois ao mesmo tempo.
 */
export function SubtelaCard({ icon, label, descricao, onClick, href, disabled = false }: { icon: string; label: string; descricao: string; onClick?: () => void; href?: string; disabled?: boolean }) {
  const conteudo = (
    <>
      <Icon icon={icon} width={22} className="mt-0.5 shrink-0 text-brand-500" />
      <div>
        <p className="font-medium text-gray-800 dark:text-white/90">{label}</p>
        <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">{descricao}</p>
      </div>
    </>
  );
  if (href && !disabled) {
    return (
      <Link href={href} className={SUBTELA_CARD_CLASSNAME}>
        {conteudo}
      </Link>
    );
  }
  return (
    <button type="button" onClick={onClick} disabled={disabled} className={SUBTELA_CARD_CLASSNAME}>
      {conteudo}
    </button>
  );
}

/** Grade de SubtelaCard — menu inicial de uma página dividida em subtelas/cards. Máximo 2 colunas (nunca 3+); 1 coluna em telas pequenas. */
export function SubtelasMenu({ opcoes }: { opcoes: { id: string; icon: string; label: string; descricao: string; onClick?: () => void; href?: string; disabled?: boolean }[] }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {opcoes.map((o) => <SubtelaCard key={o.id} icon={o.icon} label={o.label} descricao={o.descricao} onClick={o.onClick} href={o.href} disabled={o.disabled} />)}
    </div>
  );
}

/**
 * Tabela única de cobranças, com botão "Ver detalhes" explícito por linha
 * e, quando `onCancelar` é fornecido, um botão "Cancelar" independente
 * (na própria linha, não dentro do detalhe — cancelar é uma ação sobre a
 * cobrança, não parte de "ler os detalhes dela"). Já "marcar como paga fora
 * da plataforma" fica no detalhe (SubtelaDetalheCobranca), não na linha.
 */
export function CobrancasTable({ rows, onOpen, onCancelar }: {
  rows: PagamentoResumo[];
  onOpen: (r: PagamentoResumo) => void;
  onCancelar?: (r: PagamentoResumo, motivo?: string) => Promise<void>;
}) {
  const [cancelandoId, setCancelandoId] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [cobrancaParaCancelar, setCobrancaParaCancelar] = useState<PagamentoResumo | null>(null);
  // Uma pendência sintética (status="pendente") nunca é cancelável — não
  // existe nenhuma cobrança real por trás dela para cancelar (ver
  // PagamentoResumo em types/api.ts: desde esta tarefa, status="pendente"
  // é o único sinal necessário para saber isso, sem precisar de nenhum
  // campo adicional). "expired"/"expirado" foi adicionado à lista de
  // estados terminais nesta mesma tarefa — faltava antes, o que deixava o
  // botão "Cancelar" aparecer para uma referência REF já expirada no
  // provedor.
  const cancelavel = (r: PagamentoResumo) =>
    !r.pagamento_externo &&
    r.status.toLowerCase() !== "pendente" &&
    !["success", "pago", "cancelado", "cancelled", "failed", "falhado", "expired", "expirado"].includes(r.status.toLowerCase());

  return (
    <div className="space-y-2">
      {onCancelar && !ACOES_DE_COBRANCA_ATIVAS && <AvisoRegrasEmRevisao />}
      {erro && <p className="text-sm text-error-500 dark:text-error-400">{erro}</p>}
      <div className="overflow-x-auto">
        <Table className="w-full text-left">
          <TableHeader className="border-b border-gray-100 dark:border-white/[0.05]">
            <TableRow>
              {["Tipo", "Estudante", "Valor", "Método", "Estado", "Atualizado em", ""].map((h) => (
                <TableCell key={h || "acoes"} isHeader className="px-3 py-2 text-xs font-medium uppercase text-gray-500 dark:text-gray-400">{h}</TableCell>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody className="divide-y divide-gray-100 dark:divide-white/[0.05]">
            {rows.map((r) => (
              <TableRow key={r.id}>
                <TableCell className="px-3 py-2 text-sm text-gray-700 dark:text-gray-300">{origemLabel[r.origem] ?? r.origem}</TableCell>
                <TableCell className="px-3 py-2 text-sm text-gray-700 dark:text-gray-300">{r.codigo_estudante || "—"}</TableCell>
                <TableCell className="px-3 py-2 text-sm text-gray-700 dark:text-gray-300">{money(r.valor)}</TableCell>
                <TableCell className="px-3 py-2 text-sm text-gray-700 dark:text-gray-300">{rotuloMetodoCobranca(r)}</TableCell>
                <TableCell className="px-3 py-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <StatusBadge status={r.status} />
                    {r.pagamento_externo && (
                      <span className="rounded-full bg-blue-50 px-2 py-1 text-xs font-medium text-blue-700 dark:bg-blue-900/20 dark:text-blue-300">
                        Pago fora da plataforma
                      </span>
                    )}
                    {r.pago_em_duplicidade && (
                      <span className="rounded-full bg-red-50 px-2 py-1 text-xs font-medium text-red-700 dark:bg-red-900/20 dark:text-red-300">
                        Pago em duplicidade
                      </span>
                    )}
                    {r.pagamento_divergente && (
                      <span className="rounded-full bg-red-50 px-2 py-1 text-xs font-medium text-red-700 dark:bg-red-900/20 dark:text-red-300">
                        Valor divergente
                      </span>
                    )}
                    {r.status.toLowerCase() === "pendente" && (
                      <span className="rounded-full bg-gray-100 px-2 py-1 text-xs font-medium text-gray-600 dark:bg-gray-800 dark:text-gray-300">
                        Sem cobrança gerada
                      </span>
                    )}
                  </div>
                </TableCell>
                <TableCell className="px-3 py-2 text-sm text-gray-700 dark:text-gray-300">{dt(r.atualizado_em)}</TableCell>
                <TableCell className="px-3 py-2">
                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" variant="outline" onClick={() => onOpen(r)}>Ver detalhes</Button>
                    {onCancelar && cancelavel(r) && (
                      // Tarefa 53: regras em revisão — sem clique enquanto ACOES_DE_COBRANCA_ATIVAS for false.
                      <span title={ACOES_DE_COBRANCA_ATIVAS ? undefined : AVISO_REGRAS_EM_REVISAO}>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={!ACOES_DE_COBRANCA_ATIVAS || cancelandoId === r.id}
                          onClick={() => { if (!ACOES_DE_COBRANCA_ATIVAS) return; setErro(null); setCobrancaParaCancelar(r); }}
                        >
                          Cancelar
                        </Button>
                      </span>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      {cobrancaParaCancelar && onCancelar && (
        <PromptDialog
          title="Cancelar cobrança"
          description="O motivo é opcional e fica registado junto ao cancelamento."
          label="Motivo do cancelamento (opcional)"
          placeholder="Ex.: solicitado pelo encarregado"
          confirmLabel="Cancelar cobrança"
          onConfirm={async (motivo) => {
            setCancelandoId(cobrancaParaCancelar.id);
            try {
              await onCancelar(cobrancaParaCancelar, motivo);
            } catch (e) {
              setErro(formatApiError(e, "Não foi possível cancelar a cobrança."));
            } finally {
              setCancelandoId(null);
            }
          }}
          onClose={() => setCobrancaParaCancelar(null)}
        />
      )}
    </div>
  );
}

/**
 * Um campo label/valor da grade de metadados de SubtelaDetalheCobranca,
 * com botão de copiar opcional — usado para os dois identificadores que a
 * academia/admin mais precisa colar em outro lugar (painel do provedor,
 * ticket de suporte): Referência do provedor e Transação. `break-all` evita
 * que um id longo (uuid/merchant transaction id) quebre o layout da grade.
 */
function CampoDetalheCobranca({ label, valor, onCopiar, copiado }: {
  label: string;
  valor: string;
  onCopiar?: () => void;
  copiado?: boolean;
}) {
  return (
    <div>
      <p className="text-xs font-medium uppercase text-gray-500 dark:text-gray-400">{label}</p>
      <div className="mt-1 flex items-center gap-2">
        <p className="break-all text-sm text-gray-700 dark:text-gray-300">{valor}</p>
        {onCopiar && (
          <button
            type="button"
            onClick={onCopiar}
            title="Copiar"
            className="shrink-0 text-gray-400 transition hover:text-brand-500 dark:text-gray-500 dark:hover:text-brand-400"
          >
            <Icon icon={copiado ? "mdi:check" : "mdi:content-copy"} width={16} />
          </button>
        )}
      </div>
    </div>
  );
}

/** Cobrança paga de verdade (e sem duplicidade nem divergência): só então existe recibo. */
function cobrancaEstaPaga(c: PagamentoResumo): boolean {
  const s = c.status.toLowerCase();
  return (s.includes("success") || s.includes("pago")) && !c.pago_em_duplicidade && !c.pagamento_divergente;
}

/** Cobrança real em aberto: a academia pode emitir a factura antes do pagamento. */
function cobrancaEmAbertoParaFactura(c: PagamentoResumo): boolean {
  const s = c.status.toLowerCase();
  // "pendente" sozinho é a pendência sem cobrança gerada (sem id real): não tem o que facturar.
  if (!c.id || s === "pendente") return false;
  return !(s.includes("success") || s.includes("pago") || s.includes("cancel") || s.includes("fail") || s.includes("falh") || s.includes("expir"));
}

/**
 * Subtela de detalhes de um pagamento (não é mais modal/pop-up).
 *
 * Reorganizada nesta tarefa para dar mais hierarquia visual ao que antes
 * era uma lista plana de `<p><b>Label:</b> valor</p>`: um cabeçalho com o
 * valor em destaque + o StatusBadge (as duas informações que a academia
 * escaneia primeiro), seguido de uma grade de metadados de dois campos por
 * linha, com botão de copiar em Referência do provedor/Transação — os dois
 * identificadores que a academia/admin mais precisa colar em outro lugar
 * (painel do provedor, ticket de suporte) ao investigar uma cobrança. Nenhum
 * dado novo foi adicionado: os mesmos campos de antes, só reorganizados.
 *
 * - Usa os dados já carregados na linha da tabela (PagamentoResumo) em vez
 *   de buscar o pagamento de novo no servidor — evita uma requisição
 *   redundante a cada "ver detalhes" (a listagem já trouxe tudo que o
 *   pagamento tem).
 * - Quando o pagamento está vinculado a um estudante (codigo_estudante) e
 *   mostrarDadosEstudante=true, busca e exibe também os dados desse
 *   estudante. GET /consultar-estudante/:codigo só é permitido para
 *   academia/admin — por isso EstudantePagamentosPainel usa
 *   mostrarDadosEstudante={false} (o estudante já sabe quem é).
 * - Não tem ação de cancelar: cancelar é uma ação sobre a cobrança na
 *   listagem (CobrancasTable, botão "Cancelar" na própria linha), não faz
 *   parte de "ler os detalhes" dela.
 * - Quando `onPagoExternamente` é fornecido (só a academia dona) e o item
 *   ainda não foi pago (podeMarcarComoPagoExterno), mostra no fim da tela a
 *   pergunta "Essa … foi paga fora da plataforma?" e o botão que abre o modal
 *   de confirmação (PagamentoExternoDialog). Quem chama recarrega os dados e
 *   fecha o detalhe depois do sucesso.
 * - Quando status="pendente" (pendência sintética, ver PagamentoResumo em
 *   types/api.ts), vários campos que só existem para uma cobrança real
 *   (referência do provedor, transação, atualizado em) ficam "—": não existe
 *   nenhuma cobrança de verdade por trás desse item, e um aviso explica
 *   isso no lugar da ação de cancelar.
 */
export function SubtelaDetalheCobranca({ cobranca, onVoltar, mostrarDadosEstudante = false, onPagoExternamente }: {
  cobranca: PagamentoResumo;
  onVoltar: () => void;
  mostrarDadosEstudante?: boolean;
  /** Só a academia dona deve receber esta prop: habilita "marcar como paga fora da plataforma" neste detalhe (e, a mesma academia, a factura da cobrança em aberto). */
  onPagoExternamente?: (r: PagamentoResumo, dados: DadosPagamentoExterno) => Promise<void>;
}) {
  const [estudante, setEstudante] = useState<EstudanteDetalhado | null>(null);
  const [erroEstudante, setErroEstudante] = useState<string | null>(null);
  const [carregandoEstudante, setCarregandoEstudante] = useState(false);
  const [copiado, setCopiado] = useState<"referencia" | "transacao" | null>(null);
  const [dialogoPagoExterno, setDialogoPagoExterno] = useState(false);
  const [marcandoPago, setMarcandoPago] = useState(false);
  const [erroPagoExterno, setErroPagoExterno] = useState<string | null>(null);

  const codigoEstudante = cobranca.codigo_estudante;
  // Cobrança por referência ainda pendente: o pagador reabre-a aqui para pagar.
  const mostrarReferencia = cobranca.status === "aguardando_pagamento" && Boolean(cobranca.referencia || cobranca.referencia_situacao);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reseta o estado de estudante ao trocar de cobrança, antes de buscar os novos dados.
    setEstudante(null);
    setErroEstudante(null);
    if (!mostrarDadosEstudante || !codigoEstudante) return;
    setCarregandoEstudante(true);
    consultasService.estudante(codigoEstudante)
      .then((r) => setEstudante(r?.estudante ?? null))
      .catch((e) => setErroEstudante(formatApiError(e, "Não foi possível carregar os dados do estudante.")))
      .finally(() => setCarregandoEstudante(false));
  }, [cobranca.id, mostrarDadosEstudante, codigoEstudante]);

  function copiar(valor: string, campo: "referencia" | "transacao") {
    navigator.clipboard.writeText(valor).catch(() => { /* ignorado — o clique já teve feedback visual abaixo mesmo se a cópia falhar */ });
    setCopiado(campo);
    setTimeout(() => setCopiado((atual) => (atual === campo ? null : atual)), 1500);
  }

  return (
    <SubtelaPanel title="Detalhe da cobrança" icon="mdi:receipt-text-outline" onVoltar={onVoltar}>
      <div className="space-y-5">
        {cobranca.status.toLowerCase() === "pendente" && (
          <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-900/20 dark:text-amber-300">
            Este mês ainda não foi pago e não tem nenhuma cobrança gerada — nenhuma tentativa de pagamento foi feita ainda.
          </p>
        )}

        {cobranca.pagamento_externo && (
          <p className="rounded-lg bg-blue-50 p-3 text-sm text-blue-800 dark:bg-blue-900/20 dark:text-blue-300">
            Pagamento registado manualmente pela academia como feito fora da plataforma.
          </p>
        )}

        {cobranca.pago_em_duplicidade && (
          <p className="rounded-lg bg-red-50 p-3 text-sm text-red-800 dark:bg-red-900/20 dark:text-red-300">
            Esta cobrança foi paga, mas outra cobrança já paga quita a mesma dívida. O valor desta não foi aplicado a nenhuma dívida: devolva-o ao pagador.
          </p>
        )}

        {cobranca.pagamento_divergente && (
          <p className="rounded-lg bg-red-50 p-3 text-sm text-red-800 dark:bg-red-900/20 dark:text-red-300">
            O provedor registou um pedido de {cobranca.valor_pago_provedor != null ? money(cobranca.valor_pago_provedor) : "valor diferente"}, mas foram cobrados {money(cobranca.valor)}. Por isso a cobrança não foi quitada e continua pendente. Confirme o caso com o provedor.
          </p>
        )}

        {/* Cabeçalho: tipo + valor em destaque + estado — as duas informações mais escaneadas ao abrir o detalhe. */}
        <div className="flex flex-wrap items-start justify-between gap-4 rounded-xl border border-gray-100 bg-gray-50 p-4 dark:border-white/[0.05] dark:bg-white/[0.02]">
          <div>
            <p className="text-xs font-medium uppercase text-gray-500 dark:text-gray-400">{origemLabel[cobranca.origem] ?? cobranca.origem}</p>
            <p className="mt-1 text-2xl font-semibold text-gray-800 dark:text-white/90">{money(cobranca.valor)}</p>
            {cobranca.moeda && cobranca.moeda !== "AOA" && <p className="text-xs text-gray-500 dark:text-gray-400">{cobranca.moeda}</p>}
          </div>
          <StatusBadge status={cobranca.status} />
        </div>

        {mostrarReferencia && <ReferenciaPagamento referencia={cobranca.referencia} situacao={cobranca.referencia_situacao} valor={cobranca.valor} />}

        {cobranca.mensalidades?.[0] && (
          <p className="text-sm text-gray-700 dark:text-gray-300">
            <b>Mês de referência:</b> {capitalizar(NOME_MES[cobranca.mensalidades[0].mes - 1])} ({formatAnoLetivo(cobranca.mensalidades[0].ano_letivo)})
          </p>
        )}

        {/* Grade de metadados — dois campos por linha em telas largas. */}
        <div className="grid gap-4 sm:grid-cols-2">
          <CampoDetalheCobranca label="Método de pagamento" valor={rotuloMetodoCobranca(cobranca)} />
          <CampoDetalheCobranca label="Atualizado em" valor={dt(cobranca.atualizado_em)} />
          <CampoDetalheCobranca
            label={mostrarReferencia
              // Não confundir com a referência a pagar, mostrada acima.
              ? "Identificador no provedor"
              : cobranca.provedor && cobranca.provedor !== "EXTERNO" ? `Referência ${NOME_PROVEDOR[cobranca.provedor] ?? cobranca.provedor}` : "Referência do provedor"}
            valor={cobranca.provider_charge_id || "—"}
            onCopiar={cobranca.provider_charge_id ? () => copiar(cobranca.provider_charge_id!, "referencia") : undefined}
            copiado={copiado === "referencia"}
          />
          <CampoDetalheCobranca
            label="Transação"
            valor={cobranca.merchant_transaction_id || "—"}
            onCopiar={cobranca.merchant_transaction_id ? () => copiar(cobranca.merchant_transaction_id!, "transacao") : undefined}
            copiado={copiado === "transacao"}
          />
          {cobranca.referencia_externa && <CampoDetalheCobranca label="Referência do comprovativo" valor={cobranca.referencia_externa} />}
        </div>

        {cobranca.descricao && (
          <div>
            <p className="text-xs font-medium uppercase text-gray-500 dark:text-gray-400">Descrição</p>
            <p className="mt-1 text-sm text-gray-700 dark:text-gray-300">{cobranca.descricao}</p>
          </div>
        )}

        {codigoEstudante && (
          <div className="rounded-lg border border-gray-100 p-3 dark:border-white/[0.05]">
            <p className="mb-2 font-semibold text-gray-800 dark:text-white/90">Estudante vinculado</p>
            {!mostrarDadosEstudante ? (
              <p className="text-sm text-gray-700 dark:text-gray-300"><b>Código:</b> {codigoEstudante}</p>
            ) : carregandoEstudante ? (
              <p className="text-sm text-gray-500 dark:text-gray-400">Carregando dados do estudante...</p>
            ) : erroEstudante ? (
              <p className="text-sm text-red-600 dark:text-red-400">{erroEstudante}</p>
            ) : estudante ? (
              <div className="space-y-1 text-sm text-gray-700 dark:text-gray-300">
                <p><b>Nome:</b> {estudante.nome}</p>
                <p><b>Código:</b> {estudante.codigo_estudante}</p>
                {estudante.telefone && <p><b>Telefone:</b> {estudante.telefone}</p>}
                {estudante.email && <p><b>Email:</b> {estudante.email}</p>}
                {estudante.status && <p><b>Status:</b> {estudante.status}</p>}
              </div>
            ) : (
              <p className="text-sm text-gray-700 dark:text-gray-300"><b>Código:</b> {codigoEstudante}</p>
            )}
          </div>
        )}

        {/* Parte 12: recibo de quem pagou (qualquer perfil); factura da cobrança em aberto, só para a academia dona. */}
        {cobranca.id && cobrancaEstaPaga(cobranca) && <ReciboDoPagamento cobrancaId={cobranca.id} />}
        {cobranca.id && onPagoExternamente && cobrancaEmAbertoParaFactura(cobranca) && <FacturaDaCobranca cobrancaId={cobranca.id} />}

        {onPagoExternamente && podeMarcarComoPagoExterno(cobranca) && (
          <div className="rounded-lg border border-gray-100 p-4 dark:border-white/[0.05]">
            <p className="text-sm font-medium text-gray-800 dark:text-white/90">
              Essa {tipoCobrancaNaFrase(cobranca.origem)} foi paga fora da plataforma?
            </p>
            <div className="mt-3">
              <Button
                size="sm"
                variant="outline"
                disabled={marcandoPago}
                onClick={() => { setErroPagoExterno(null); setDialogoPagoExterno(true); }}
              >
                Clique aqui para definir como paga
              </Button>
            </div>
            {erroPagoExterno && <p className="mt-2 text-sm text-red-600 dark:text-red-400">{erroPagoExterno}</p>}
          </div>
        )}
      </div>
      {dialogoPagoExterno && onPagoExternamente && (
        <PagamentoExternoDialog
          valor={money(cobranca.valor)}
          onConfirm={async (dados) => {
            setMarcandoPago(true);
            // Sem `finally` de propósito: o catch já engole o erro, então a linha
            // seguinte sempre roda; com `finally` a regra set-state-in-effect do
            // useEffect acima deixa de ser avaliada neste componente (medido: o
            // eslint-disable dela vira "diretiva sem uso" e o lint ganha 1 aviso).
            try {
              await onPagoExternamente(cobranca, dados);
            } catch (e) {
              setErroPagoExterno(formatApiError(e, "Não foi possível marcar o pagamento como feito fora da plataforma."));
            }
            setMarcandoPago(false);
          }}
          onClose={() => setDialogoPagoExterno(false)}
        />
      )}
    </SubtelaPanel>
  );
}

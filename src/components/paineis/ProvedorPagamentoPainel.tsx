"use client";

import BotaoVoltar from "@/components/common/BotaoVoltar";
import { useCallback, useEffect, useMemo, useState } from "react";
import Assistente, { useEtapaNaUrl } from "@/components/common/Assistente";
import Link from "next/link";
import { ApiError, consultasService, financeiroService, useApi } from "@/lib/api";
import { formatApiError } from "@/lib/api/client";
import { useUserType } from "@/hooks/useRoutePermission";
import type {
  AcademiaDetalhada,
  CriarFinanceiroCredencialRequest,
  FinanceiroContextoTipo,
  FinanceiroCredencial,
  FinanceiroProvedor,
  FinanceiroProvedorDoContexto,
  ListarFinanceiroCredenciaisParams,
} from "@/types/api";
import UnauthorizedAccess from "@/components/guards/UnauthorizedAccess";
import Button from "@/components/ui/button/Button";
import Icon from "@/components/ui/Icon";
import Alert from "@/components/ui/alert/Alert";
import Input from "@/components/form/input/InputField";
import TextArea from "@/components/form/input/TextArea";
import Label from "@/components/form/Label";
import Select from "@/components/form/Select";
import SearchableSelect from "@/components/form/SearchableSelect";
import { Table, TableBody, TableCell, TableHeader, TableRow } from "@/components/ui/table";
import { ConfirmDialog, METODO_PAGAMENTO_LABEL } from "./financeiroShared";
import { ManualDeFuncionamento } from "./financeiroNivelShared";

type AlertState = { variant: "success" | "error" | "warning" | "info"; message: string } | null;
type ContextFilter = "todas" | "spuri" | "academia";
type ContextoFinanceiro = { contexto_tipo: FinanceiroContextoTipo; codigo_academia?: string };

/**
 * Valores digitados no formulário, indexados pelas chaves de
 * `campos_credenciais` do provedor escolhido (GET /financeiro/provedores). O
 * formulário não conhece os campos de nenhum provedor: eles vêm do catálogo.
 * NÃO inclui segredo nem cabeçalho de webhook: o backend nunca recebeu esses
 * campos — para os provedores que autenticam webhooks por segredo, o segredo
 * é gerado automaticamente na primeira configuração da credencial e o nome do
 * cabeçalho é a constante fixa "X-Spuri-Webhook-Secret". Ver
 * WebhookSecretPanel abaixo para consultar/rotacionar o segredo depois.
 */
type CredencialFormData = Record<string, string>;
type FormErrors = Record<string, string>;

/** Etapas da configuração do provedor (Parte 14 do Plano 2): uma decisão por etapa; grava só no fim. */
const ETAPAS_DA_CREDENCIAL = [
  { id: "provedor", titulo: "Provedor" },
  { id: "preparar", titulo: "O que preparar" },
  { id: "credenciais", titulo: "Credenciais" },
  { id: "webhook", titulo: "Webhook" },
  { id: "revisao", titulo: "Revisão e ativação" },
];
/** Na edição o provedor já está escolhido. */
const ETAPAS_DA_EDICAO = ETAPAS_DA_CREDENCIAL.slice(1);
/** Rotação do segredo: ler o efeito antes e só então gerar (o segredo antigo deixa de valer na hora). */
const ETAPAS_DA_ROTACAO = [
  { id: "aviso", titulo: "O que acontece" },
  { id: "gerar", titulo: "Gerar e registar" },
];

const WEBHOOK_HEADER_NAME = "X-Spuri-Webhook-Secret";
const PROVEDOR_APPYPAY = "APPYPAY";

function LoadingState() {
  return (
    <div className="flex min-h-[240px] items-center justify-center rounded-2xl border border-gray-200 bg-white dark:border-white/[0.05] dark:bg-white/[0.03]">
      <div className="flex items-center gap-3 text-sm text-gray-500 dark:text-gray-400">
        <span className="h-5 w-5 animate-spin rounded-full border-2 border-gray-300 border-t-brand-500" />
        Carregando provedores e credenciais...
      </div>
    </div>
  );
}

function formatDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("pt-AO", { dateStyle: "short", timeStyle: "short" }).format(date);
}

function getErrorMessage(err: unknown) {
  if (err instanceof ApiError) {
    if (err.status === 403) return "Você não tem permissão para configurar credenciais deste contexto.";
    if (err.status === 409) return "Já existe uma operação em andamento para esta credencial, tente novamente em instantes.";
    if (err.status === 503) return "Não foi possível confirmar com o provedor de pagamento agora. Tente novamente mais tarde.";
  }
  return formatApiError(err, "Não foi possível salvar a credencial.");
}

function contextParams(filter: ContextFilter, codigoAcademia: string): ListarFinanceiroCredenciaisParams | undefined {
  if (filter === "spuri") return { contexto_tipo: "spuri" };
  if (filter === "academia" && codigoAcademia) return { contexto_tipo: "academia", codigo_academia: codigoAcademia };
  return undefined;
}

function emptyForm(provedor: FinanceiroProvedor | undefined): CredencialFormData {
  return Object.fromEntries((provedor?.campos_credenciais ?? []).map((campo) => [campo.chave, ""]));
}

function nomeDoProvedor(catalogo: FinanceiroProvedor[], id: string) {
  return catalogo.find((p) => p.id === id)?.nome ?? id;
}

/**
 * Página /financas/configuracoes/provedor (Tarefa 30): escolha do provedor de
 * pagamento (PSP) e credenciais por provedor. Vive dentro de Configurações,
 * como a página de Mensalidade. Serve a academia (o seu
 * próprio contexto) e o admin FPP (contexto "Spuri (Global)"; nos demais, só consulta).
 */
/**
 * Resultado de uma EDIÇÃO de credenciais, descrito a partir do que o backend
 * fez com as cobranças pendentes (campos snapshot_criado / cobrancas_pendentes
 * da resposta). Editar nunca deixa pendentes sem credenciais: se os valores
 * mudaram, as anteriores ficam arquivadas só para concluí-las.
 */
function alertaDaEdicao(r: FinanceiroCredencial | null | undefined, nomeProvedor: string): { variant: "success" | "warning"; message: string } {
  const pendentes = r?.cobrancas_pendentes ?? 0;
  if (r?.snapshot_criado) {
    return {
      variant: "warning",
      message: `Credencial ${nomeProvedor} atualizada. ${pendentes} cobrança(s) pendente(s) foram emitidas com as credenciais anteriores: elas ficam arquivadas e continuam a ser usadas só para concluir essas cobranças (consulta, cancelamento e confirmação por webhook), até a última ser resolvida. As cobranças novas já usam as credenciais que acabou de guardar.`,
    };
  }
  if (pendentes > 0) {
    return {
      variant: "success",
      message: `Credencial ${nomeProvedor} atualizada. Nada novo foi arquivado: os valores não mudaram, ou as ${pendentes} cobrança(s) pendente(s) já dependem de credenciais arquivadas anteriormente.`,
    };
  }
  return { variant: "success", message: "Credencial atualizada com sucesso." };
}

export default function ProvedorPagamentoPainel() {
  const { user, isAdmin, isAcademia, loading } = useUserType();
  const isFpp = isAdmin && user?.admin?.role === "fpp";

  const [alert, setAlert] = useState<AlertState>(null);
  const [contextFilter, setContextFilter] = useState<ContextFilter>("todas");
  const [codigoAcademia, setCodigoAcademia] = useState("");
  const [academias, setAcademias] = useState<AcademiaDetalhada[]>([]);
  const [formOpen, setFormOpen] = useState(false);
  // A etapa vive na URL (`?etapa=`): o "voltar" do navegador volta uma etapa. Os valores digitados
  // (inclusive segredos) ficam só em memória, nunca na URL.
  const [editing, setEditing] = useState<FinanceiroCredencial | null>(null);
  const [rotacao, setRotacao] = useState<{ credencialId: string; provedor: string } | null>(null);
  const etapas = rotacao ? ETAPAS_DA_ROTACAO : editing ? ETAPAS_DA_EDICAO : ETAPAS_DA_CREDENCIAL;
  const idsDasEtapas = useMemo(() => etapas.map((e) => e.id), [etapas]);
  const { etapa, mudar: mudarEtapa, reiniciar: reiniciarEtapa } = useEtapaNaUrl(idsDasEtapas, formOpen || !!rotacao);
  const etapaId = idsDasEtapas[etapa];
  // Só na criação e quando já há outro provedor ativo: trocar é uma escolha explícita (desligada).
  const [ativarAoSalvar, setAtivarAoSalvar] = useState(false);
  const [formProvedor, setFormProvedor] = useState("");
  const [formData, setFormData] = useState<CredencialFormData>({});
  const [formErrors, setFormErrors] = useState<FormErrors>({});
  // Erro/sucesso do próprio formulário — renderizado DENTRO do card do
  // formulário (não no topo da página), para que o usuário veja o erro
  // exatamente onde ele foi disparado.
  const [formAlert, setFormAlert] = useState<AlertState>(null);
  const [showSecrets, setShowSecrets] = useState<Record<string, boolean>>({});
  // Segredo do webhook devolvido UMA VEZ pelo backend, na criação da
  // credencial (CredencialCriada.WebhookSecret). Some depois de fechado — para
  // vê-lo de novo, use "Consultar segredo" na linha da tabela
  // (WebhookSecretPanel).
  const [novoWebhookSecret, setNovoWebhookSecret] = useState<{ segredo: string; provedor: string } | null>(null);
  // Credencial selecionada para remoção — controla a exibição do
  // ConfirmDialog (ver handleRemover, abaixo).
  const [credencialParaRemover, setCredencialParaRemover] = useState<FinanceiroCredencial | null>(null);
  // Provedor que o usuário quer tornar ativo — controla o ConfirmDialog de troca.
  const [provedorParaAtivar, setProvedorParaAtivar] = useState<FinanceiroProvedorDoContexto | null>(null);
  // Provedor escolhido no seletor do topo (a subtela mostrada). Vazio = o ativo do
  // contexto, ou o primeiro do catálogo.
  const [provedorEscolhido, setProvedorEscolhido] = useState("");

  const { execute: listarProvedores, data: catalogoData } = useApi(financeiroService.listarProvedores);
  const { execute: consultarProvedor, data: estadoProvedor } = useApi(financeiroService.consultarProvedor);
  const { execute: definirProvedor } = useApi(financeiroService.definirProvedor);
  const { execute: listarCredenciais, data: credenciais, loading: listando } = useApi(financeiroService.listarCredenciais);
  const { execute: criarCredencial, loading: criando } = useApi(financeiroService.criarCredencial);
  const { execute: atualizarCredencial, loading: atualizando } = useApi(financeiroService.atualizarCredencial);
  const { execute: removerCredencial } = useApi(financeiroService.removerCredencial);
  const { execute: listarAcademias, loading: listandoAcademias } = useApi(consultasService.listarAcademias);
  const [removendoId, setRemovendoId] = useState<string | null>(null);
  const [ativandoId, setAtivandoId] = useState<string | null>(null);

  const saving = criando || atualizando;
  const catalogo = useMemo(() => catalogoData ?? [], [catalogoData]);

  const academiaOptions = useMemo(() => academias.map((academia) => ({
    value: academia.codigo_academia,
    label: `${academia.nome} (${academia.codigo_academia})`,
  })), [academias]);

  const activeParams = useCallback((): ListarFinanceiroCredenciaisParams | undefined => {
    if (isAcademia) return undefined;
    return contextParams(contextFilter, codigoAcademia);
  }, [codigoAcademia, contextFilter, isAcademia]);

  // Contexto único sobre o qual a tela age (provedor ativo e definição de
  // provedor só fazem sentido para UM contexto). Com o filtro "Todas" não há.
  const contextoBase = useMemo((): ContextoFinanceiro | null => {
    if (isAcademia) return user?.academia?.codigo_academia ? { contexto_tipo: "academia", codigo_academia: user.academia.codigo_academia } : null;
    if (contextFilter === "spuri") return { contexto_tipo: "spuri" };
    if (contextFilter === "academia" && codigoAcademia) return { contexto_tipo: "academia", codigo_academia: codigoAcademia };
    return null;
  }, [codigoAcademia, contextFilter, isAcademia, user?.academia?.codigo_academia]);

  const carregarTudo = useCallback(async () => {
    if (!isAcademia && !isFpp) return;
    if (isFpp && contextFilter === "academia" && !codigoAcademia) return;
    try {
      await Promise.all([
        listarProvedores(),
        listarCredenciais(activeParams()),
        contextoBase ? consultarProvedor(contextoBase) : Promise.resolve(undefined),
      ]);
    } catch (err) {
      setAlert({ variant: "error", message: formatApiError(err, "Não foi possível carregar os provedores e as credenciais.") });
    }
  }, [activeParams, codigoAcademia, consultarProvedor, contextFilter, contextoBase, isAcademia, isFpp, listarCredenciais, listarProvedores]);

  useEffect(() => {
    if (!isFpp) return;
    listarAcademias({ status: "ativo" })
      .then((response) => setAcademias(response?.academias ?? []))
      .catch((err) => setAlert({ variant: "error", message: formatApiError(err, "Não foi possível carregar as academias.") }));
  }, [isFpp, listarAcademias]);

  useEffect(() => {
    if (!loading) void carregarTudo();
  }, [carregarTudo, loading]);

  const provedorFormInfo = catalogo.find((p) => p.id === formProvedor);
  // Estado do contexto só é válido para o contexto atualmente selecionado.
  const estado = contextoBase && estadoProvedor && estadoProvedor.contexto_tipo === contextoBase.contexto_tipo && (estadoProvedor.codigo_academia ?? "") === (contextoBase.codigo_academia ?? "") ? estadoProvedor : null;
  const provedorAtivo = estado?.provedor_ativo ? catalogo.find((p) => p.id === estado.provedor_ativo) ?? null : null;
  // Provedor cuja subtela está aberta: o escolhido no seletor, senão o ativo, senão o primeiro.
  const emFoco = catalogo.find((p) => p.id === provedorEscolhido) ?? provedorAtivo ?? catalogo[0] ?? null;
  const emFocoDoContexto = emFoco ? estado?.provedores.find((p) => p.id === emFoco.id) ?? null : null;

  const resetForm = (provedor: FinanceiroProvedor | undefined) => {
    setFormProvedor(provedor?.id ?? "");
    setFormData(emptyForm(provedor));
    setFormErrors({});
    setFormAlert(null);
    setShowSecrets({});
    setAtivarAoSalvar(false);
  };

  const closeForm = () => {
    reiniciarEtapa();
    setFormOpen(false);
    setEditing(null);
    resetForm(undefined);
  };

  const openCreate = (provedorId?: string) => {
    setEditing(null);
    const inicial = catalogo.find((p) => p.id === provedorId) ?? emFoco ?? undefined;
    resetForm(inicial);
    setFormOpen(true);
  };

  const openEdit = (credencial: FinanceiroCredencial) => {
    setEditing(credencial);
    resetForm(catalogo.find((p) => p.id === credencial.provedor));
    setFormProvedor(credencial.provedor);
    setFormOpen(true);
  };

  const resolveContext = (): ContextoFinanceiro | null => {
    if (isAcademia) return { contexto_tipo: "academia", codigo_academia: user?.academia?.codigo_academia };
    if (editing) return { contexto_tipo: editing.contexto_tipo, codigo_academia: editing.codigo_academia };
    if (contextFilter === "spuri") return { contexto_tipo: "spuri" };
    if (contextFilter === "academia" && codigoAcademia) return { contexto_tipo: "academia", codigo_academia: codigoAcademia };
    return null;
  };

  const validate = () => {
    const errors: FormErrors = {};
    if (!provedorFormInfo) errors.provedor = "Selecione um provedor de pagamento.";
    (provedorFormInfo?.campos_credenciais ?? []).forEach((campo) => {
      if (campo.obrigatorio && !(formData[campo.chave] ?? "").trim()) errors[campo.chave] = "Campo obrigatório.";
      else if (campo.prefixo && (formData[campo.chave] ?? "").trim() && !(formData[campo.chave] ?? "").trim().startsWith(campo.prefixo)) errors[campo.chave] = `Deve começar por ${campo.prefixo}.`;
    });
    if (!resolveContext()) errors.contexto = "Selecione um contexto antes de salvar.";
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async () => {
    setFormAlert(null);
    if (!validate() || !provedorFormInfo) {
      mudarEtapa(idsDasEtapas.indexOf("credenciais"));
      return;
    }
    const context = resolveContext();
    if (!context) return;
    const payload: CriarFinanceiroCredencialRequest = {
      ...context,
      provedor: provedorFormInfo.id,
      credenciais: Object.fromEntries(provedorFormInfo.campos_credenciais.map((campo) => [campo.chave, (formData[campo.chave] ?? "").trim()])),
    };

    try {
      if (editing) {
        const atualizada = await atualizarCredencial(editing.id, payload);
        setAlert(alertaDaEdicao(atualizada, provedorFormInfo.nome));
        closeForm();
      } else {
        const criada = await criarCredencial(payload);
        setAlert({ variant: "success", message: "Credencial configurada com sucesso." });
        if (ativarAoSalvar) {
          // As credenciais já estão guardadas: uma falha aqui não as desfaz, só se avisa.
          try {
            await definirProvedor({ ...context, provedor: provedorFormInfo.id });
            setAlert({ variant: "success", message: `Credencial configurada e ${provedorFormInfo.nome} definido como provedor de pagamento.` });
          } catch (err) {
            setAlert({ variant: "warning", message: formatApiError(err, `As credenciais foram guardadas, mas não foi possível definir ${provedorFormInfo.nome} como provedor. Use «Definir como provedor».`) });
          }
        }
        closeForm();
        if (criada?.webhook_secret) setNovoWebhookSecret({ segredo: criada.webhook_secret, provedor: provedorFormInfo.nome });
      }
      await carregarTudo();
    } catch (err) {
      // Erro do envio: fica DENTRO do formulário (que continua aberto),
      // e não no topo da página — é ali que o usuário está olhando.
      setFormAlert({ variant: "error", message: getErrorMessage(err) });
    }
  };

  /**
   * Remove as credenciais de um provedor do contexto da linha clicada. Ação
   * destrutiva com consequência imediata — por isso passa por confirmação
   * explícita num modal (ConfirmDialog, aberto via credencialParaRemover),
   * mesmo padrão já usado em "Rotacionar" (WebhookSecretPanel) nesta mesma
   * tela. A remoção nunca é recusada: havendo cobranças pendentes, o backend
   * arquiva as credenciais (snapshot) para concluí-las e avisa na resposta. O
   * evento de configuração original nunca é apagado no backend.
   */
  const handleRemover = async (credencial: FinanceiroCredencial) => {
    setAlert(null);
    setRemovendoId(credencial.id);
    try {
      const r = await removerCredencial({ contexto_tipo: credencial.contexto_tipo, codigo_academia: credencial.codigo_academia, provedor: credencial.provedor });
      const nome = nomeDoProvedor(catalogo, credencial.provedor);
      if (r?.credenciais_arquivadas) {
        // Havia cobranças pendentes: a remoção foi feita, mas as credenciais ficam
        // arquivadas só para concluí-las (aviso, não erro).
        setAlert({
          variant: "warning",
          message: `Credenciais ${nome} removidas. ${r.cobrancas_pendentes} cobrança(s) pendente(s) ainda dependem delas: ficam arquivadas, só para concluir essas cobranças, e são descartadas assim que forem resolvidas.${credencial.ativo ? " Este era o provedor de pagamento: nenhuma cobrança nova poderá ser criada até definir outro." : ""}`,
        });
      } else {
        setAlert({ variant: "success", message: `Credenciais ${nome} removidas com sucesso.${credencial.ativo ? " Este era o provedor de pagamento: defina outro para voltar a criar cobranças." : ""}` });
      }
      await carregarTudo();
    } catch (err) {
      setAlert({ variant: "error", message: formatApiError(err, "Não foi possível remover a credencial.") });
    } finally {
      setRemovendoId(null);
    }
  };

  /** Define o provedor (único) das cobranças novas do contexto. */
  const handleDefinirProvedor = async (provedor: FinanceiroProvedorDoContexto) => {
    if (!contextoBase) return;
    setAlert(null);
    setAtivandoId(provedor.id);
    try {
      const r = await definirProvedor({ ...contextoBase, provedor: provedor.id });
      const anterior = r?.provedor_anterior ? nomeDoProvedor(catalogo, r.provedor_anterior) : "";
      const pendentes = r?.cobrancas_pendentes_no_anterior ?? 0;
      setAlert({
        variant: "success",
        message: pendentes > 0 && anterior
          ? `${provedor.nome} é agora o provedor de pagamento. ${pendentes} cobrança(s) pendente(s) no ${anterior} continuam a ser acompanhadas; cada uma é substituída quando o pagador gerar uma nova referência (ele é avisado para não pagar pela antiga), e um pagamento que ainda chegue por ela é reconhecido.`
          : `${provedor.nome} é agora o provedor de pagamento.`,
      });
      await carregarTudo();
    } catch (err) {
      setAlert({ variant: "error", message: formatApiError(err, "Não foi possível definir o provedor de pagamento.") });
    } finally {
      setAtivandoId(null);
    }
  };

  if (loading) return <LoadingState />;
  if (!isAcademia && !isFpp) return <UnauthorizedAccess requiredTypes={["Admin FPP", "Academia"]} />;

  const todasAsCredenciais = credenciais ?? [];
  const temProvedorAtivo = todasAsCredenciais.some((c) => c.ativo);
  // A subtela mostra só as credenciais do provedor escolhido no seletor.
  const rows = todasAsCredenciais.filter((c) => !emFoco || c.provedor === emFoco.id);
  // Espelha authorizeFinanceScope no backend (internal/handlers/financeiro_handlers.go):
  // um admin FPP só tem permissão de ESCRITA (configurar/definir provedor/remover/rotacionar)
  // no contexto "spuri" — nunca no contexto de uma academia específica, mesmo que já
  // esteja filtrando por uma academia nesta tela. A academia sempre pode gerir o próprio
  // contexto. Fora isso, o backend responde 403; aqui evitamos oferecer a ação para não
  // gerar esse erro confuso.
  const canCreate = isAcademia || (isFpp && contextFilter === "spuri");
  const ativoAtual = estado?.provedores.find((p) => p.ativo) ?? null;
  // Cobranças pendentes do provedor da credencial em foco (só conhecidas com um contexto único selecionado).
  const pendentesDaRemocao = credencialParaRemover ? estado?.provedores.find((p) => p.id === credencialParaRemover.provedor)?.cobrancas_pendentes ?? 0 : 0;
  const pendentesDaEdicao = editing ? estado?.provedores.find((p) => p.id === editing.provedor)?.cobrancas_pendentes ?? 0 : 0;

  return (
    <div className="space-y-6">
      {credencialParaRemover && (
        <ConfirmDialog
          title={`Remover credenciais ${nomeDoProvedor(catalogo, credencialParaRemover.provedor)}`}
          message={`Tem certeza que deseja remover as credenciais ${nomeDoProvedor(catalogo, credencialParaRemover.provedor)} ${credencialParaRemover.contexto_tipo === "spuri" ? "Spuri (Global)" : `da academia ${credencialParaRemover.codigo_academia ?? ""}`}? ${credencialParaRemover.ativo ? "Este é o provedor de pagamento atual: nenhuma cobrança nova poderá ser criada nesse contexto até definir outro provedor. " : ""}${pendentesDaRemocao > 0 ? `Há ${pendentesDaRemocao} cobrança(s) pendente(s) neste provedor: as credenciais ficam arquivadas, só para concluí-las, e são descartadas quando forem resolvidas.` : "Se houver cobranças pendentes neste provedor, as credenciais ficam arquivadas, só para concluí-las, e são descartadas quando forem resolvidas."}`}
          confirmLabel="Remover"
          onConfirm={() => handleRemover(credencialParaRemover)}
          onClose={() => setCredencialParaRemover(null)}
        />
      )}
      {provedorParaAtivar && (
        <ConfirmDialog
          title={`Definir ${provedorParaAtivar.nome} como provedor`}
          message={`As cobranças novas passarão a ser geradas pelo ${provedorParaAtivar.nome}, com os métodos de pagamento que ele suporta (${provedorParaAtivar.metodos.map((m) => METODO_PAGAMENTO_LABEL[m] ?? m).join(", ")}). ${ativoAtual ? `As cobranças já criadas no ${ativoAtual.nome}${ativoAtual.cobrancas_pendentes > 0 ? ` (${ativoAtual.cobrancas_pendentes} pendente(s))` : ""} continuam a ser acompanhadas junto a ele até serem resolvidas; as credenciais dele são mantidas.` : ""}`}
          confirmLabel="Definir provedor"
          onConfirm={() => handleDefinirProvedor(provedorParaAtivar)}
          onClose={() => setProvedorParaAtivar(null)}
        />
      )}
      <BotaoVoltar href="/financas/configuracoes" />
      <ManualDeFuncionamento>
        <ul className="list-disc space-y-2 pl-5 text-sm text-gray-600 dark:text-gray-300">
          <li>Cada contexto (cada academia, e o Spuri) usa <b>um único provedor de pagamento</b> de cada vez — não há provedor padrão nem reserva. As <b>cobranças novas</b> são sempre geradas pelo provedor definido.</li>
          <li>Configure as <b>credenciais</b> do provedor e depois use <b>Definir como provedor</b>. Se o contexto ainda não tem nenhum provedor, o primeiro que você configurar passa a ser o ativo.</li>
          <li>Os estudantes só veem, ao pagar, os <b>métodos de pagamento</b> que a sua instituição habilitou <b>e</b> que o provedor ativo suporta.</li>
          <li>Ao <b>trocar de provedor</b>, as cobranças já criadas continuam a ser acompanhadas no provedor que as emitiu; as credenciais do provedor anterior são mantidas. Uma cobrança <b>pendente</b> (sem pagamento) é <b>substituída</b> quando o pagador gerar uma nova referência, qualquer que seja o provedor, e ele é avisado para não pagar pela referência antiga. Se já houver um <b>pagamento em andamento</b>, nada é substituído: a nova referência só pode ser gerada depois da confirmação.</li>
          <li>Ao <b>editar credenciais</b> (inclusive para <b>trocar de conta</b> no mesmo provedor) com cobranças pendentes, não é preciso remover antes: as credenciais anteriores ficam <b>arquivadas</b> só para concluir essas cobranças, e as novas valem para as cobranças novas. Se nada mudou, ou não há pendentes, nada é arquivado.</li>
          <li>Ao <b>remover credenciais</b> de um provedor com cobranças pendentes, a remoção é feita e as credenciais ficam <b>arquivadas</b>, só para concluir essas cobranças — são descartadas quando a última for resolvida.</li>
        </ul>
      </ManualDeFuncionamento>
      {alert && <Alert variant={alert.variant} title={alert.variant === "success" ? "Sucesso" : "Atenção"} message={alert.message} />}

      {novoWebhookSecret && (
        <NovoWebhookSecretAlert
          segredo={novoWebhookSecret.segredo}
          provedor={novoWebhookSecret.provedor}
          onFechar={() => setNovoWebhookSecret(null)}
        />
      )}

      <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-white/[0.05] dark:bg-white/[0.03]">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <h2 className="text-xl font-semibold text-gray-800 dark:text-white/90">Provedor de pagamento</h2>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Escolha o provedor de serviços de pagamento (PSP) que vai receber os pagamentos e configure as suas credenciais para habilitar o seu módulo de finanças</p>
          </div>
          <Button size="sm" onClick={() => openCreate()} disabled={!canCreate || catalogo.length === 0} startIcon={<Icon icon="mdi:plus" width={16} />}>Configurar credenciais</Button>
        </div>

        {isFpp && (
          <div className="mt-5 grid gap-4 rounded-xl bg-gray-50 p-4 dark:bg-white/[0.03] lg:grid-cols-[260px_1fr]">
            <div>
              <Label>Contexto</Label>
              <Select
                key={contextFilter}
                defaultValue={contextFilter}
                options={[{ value: "todas", label: "Todas" }, { value: "spuri", label: "Spuri (Global)" }, { value: "academia", label: "Academia" }]}
                onChange={(value) => { setContextFilter(value as ContextFilter); setCodigoAcademia(""); }}
              />
            </div>
            {contextFilter === "academia" && (
              <div>
                <Label>Academia</Label>
                <SearchableSelect value={codigoAcademia} options={academiaOptions} onChange={setCodigoAcademia} placeholder={listandoAcademias ? "Carregando academias..." : "Selecione uma academia"} isDisabled={listandoAcademias} isClearable />
              </div>
            )}
          </div>
        )}
      </div>

      {!formOpen && !rotacao && <AdesaoProvedorInfo temProvedorAtivo={temProvedorAtivo} provedor={emFoco ?? undefined} />}

      {!formOpen && !rotacao && catalogo.length > 0 && (
        <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-white/[0.05] dark:bg-white/[0.03]">
          <h3 className="text-base font-semibold text-gray-800 dark:text-white/90">Provedores disponíveis</h3>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            {!estado
              ? "Escolha um provedor para ver e configurar as suas credenciais. Selecione um contexto único (o Spuri ou uma academia) para ver qual provedor está ativo."
              : estado.provedor_ativo
                ? "Apenas o provedor ativo gera cobranças novas. Cobranças já criadas continuam a ser acompanhadas no provedor que as emitiu, mesmo depois de trocar de provedor; uma cobrança pendente é substituída quando o pagador gerar uma nova referência."
                : "Ainda não há provedor definido. Configure as credenciais de um provedor e defina-o como o provedor de pagamento."}
          </p>
          <div role="tablist" aria-label="Provedor de pagamento" className="mt-4 flex flex-wrap gap-2">
            {catalogo.map((p) => {
              const selecionado = emFoco?.id === p.id;
              const ativo = estado?.provedor_ativo === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  role="tab"
                  aria-selected={selecionado}
                  onClick={() => setProvedorEscolhido(p.id)}
                  className={`flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium transition ${selecionado ? "border-brand-300 bg-brand-50 text-brand-700 dark:border-brand-500/40 dark:bg-brand-500/10 dark:text-brand-300" : "border-gray-200 text-gray-600 hover:bg-gray-50 dark:border-white/[0.08] dark:text-gray-300 dark:hover:bg-white/[0.05]"}`}
                >
                  {p.nome}
                  {ativo && <span className="rounded-full bg-brand-100 px-2 py-0.5 text-xs font-medium text-brand-700 dark:bg-brand-900/30 dark:text-brand-300">Provedor ativo</span>}
                </button>
              );
            })}
          </div>
          {emFoco && (
            <SubtelaProvedor
              provedor={emFoco}
              doContexto={emFocoDoContexto}
              canCreate={canCreate}
              ativando={ativandoId === emFocoDoContexto?.id}
              onConfigurar={() => openCreate(emFoco.id)}
              onDefinir={() => emFocoDoContexto && setProvedorParaAtivar(emFocoDoContexto)}
            />
          )}
        </div>
      )}

      {!formOpen && !rotacao && <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-white/[0.05] dark:bg-white/[0.03]">
        {listando ? <LoadingState /> : rows.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 py-14 text-center">
            <Icon icon="mdi:credit-card-remove-outline" width={44} className="text-gray-400" />
            <div>
              <h3 className="text-base font-semibold text-gray-800 dark:text-white/90">Nenhuma credencial {emFoco ? `${emFoco.nome} ` : ""}configurada.</h3>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Salve as credenciais deste provedor para habilitar as próximas operações financeiras.</p>
            </div>
            <Button size="sm" onClick={() => openCreate()} disabled={!canCreate || catalogo.length === 0}>Configurar credenciais</Button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table className="w-full text-left">
              <TableHeader className="border-b border-gray-100 dark:border-white/[0.05]"><TableRow>{["Contexto", "Provedor", "Ambiente", "Credenciais", "Segredo do webhook", "Atualizado em", "Ações"].map((h) => <TableCell key={h} isHeader className="px-4 py-3 text-xs font-medium uppercase text-gray-500 dark:text-gray-400">{h}</TableCell>)}</TableRow></TableHeader>
              <TableBody className="divide-y divide-gray-100 dark:divide-white/[0.05]">
                {rows.map((credencial) => {
                  // Mesmo critério de canCreate, mas por linha: cada credencial
                  // pertence a um contexto (spuri ou uma academia específica), e é
                  // esse contexto — não o filtro selecionado na tela — que decide se
                  // o admin FPP pode geri-la (ver authorizeFinanceScope no backend).
                  const podeGerir = isAcademia || (isFpp && credencial.contexto_tipo === "spuri");
                  const info = catalogo.find((p) => p.id === credencial.provedor);
                  return (
                  <TableRow key={credencial.id}>
                    <TableCell className="px-4 py-3 text-sm text-gray-700 dark:text-gray-300"><span className="rounded-full bg-brand-50 px-2 py-1 text-xs font-medium text-brand-700 dark:bg-brand-900/20 dark:text-brand-300">{credencial.contexto_tipo === "spuri" ? "Spuri" : `Academia ${credencial.codigo_academia ?? ""}`}</span></TableCell>
                    <TableCell className="px-4 py-3 text-sm text-gray-700 dark:text-gray-300">
                      <div className="flex flex-wrap items-center gap-2">
                        <span>{info?.nome ?? credencial.provedor}</span>
                        {credencial.ativo && <span className="rounded-full bg-brand-100 px-2 py-0.5 text-xs font-medium text-brand-700 dark:bg-brand-900/30 dark:text-brand-300">Ativo</span>}
                      </div>
                    </TableCell>
                    <TableCell className="px-4 py-3 text-sm"><span className={credencial.ambiente === "prod" ? "rounded-full bg-green-100 px-2 py-1 text-xs font-medium text-green-700 dark:bg-green-900/20 dark:text-green-300" : "rounded-full bg-amber-100 px-2 py-1 text-xs font-medium text-amber-700 dark:bg-amber-900/20 dark:text-amber-300"}>{credencial.ambiente}</span></TableCell>
                    <TableCell className="px-4 py-3 text-sm text-gray-700 dark:text-gray-300">
                      <ul className="space-y-0.5">
                        {Object.entries(credencial.credenciais_mascaradas ?? {}).map(([chave, valor]) => (
                          <li key={chave}><span className="text-xs text-gray-500 dark:text-gray-400">{info?.campos_credenciais.find((c) => c.chave === chave)?.rotulo ?? chave}:</span> {valor}</li>
                        ))}
                      </ul>
                    </TableCell>
                    <TableCell className="px-4 py-3 text-sm text-gray-700 dark:text-gray-300">
                      {info?.usa_segredo_webhook === false ? <span className="text-xs text-gray-400 dark:text-gray-500">Não utiliza</span> : <WebhookSecretPanel credencialId={credencial.id} podeRotacionar={podeGerir} onRotacionar={() => setRotacao({ credencialId: credencial.id, provedor: info?.nome ?? credencial.provedor })} />}
                    </TableCell>
                    <TableCell className="px-4 py-3 text-sm text-gray-700 dark:text-gray-300">{formatDate(credencial.updated_at)}</TableCell>
                    <TableCell className="px-4 py-3">
                      {podeGerir ? (
                        <div className="flex flex-wrap gap-2">
                          <Button size="sm" variant="outline" onClick={() => openEdit(credencial)}>Editar</Button>
                          <Button size="sm" variant="danger" disabled={removendoId === credencial.id} onClick={() => setCredencialParaRemover(credencial)} startIcon={<Icon icon="mdi:delete-outline" width={14} />}>
                            {removendoId === credencial.id ? "Removendo..." : "Remover"}
                          </Button>
                        </div>
                      ) : (
                        <span className="text-xs text-gray-400 dark:text-gray-500">Apenas consulta</span>
                      )}
                    </TableCell>
                  </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </div>}

      {formOpen && (
        <div className="space-y-5 rounded-2xl border border-gray-200 bg-white p-5 dark:border-white/[0.05] dark:bg-white/[0.03] lg:p-8">
          <BotaoVoltar onClick={closeForm} disabled={saving} />
          <div>
            <h3 className="text-lg font-semibold text-gray-800 dark:text-white/90">{editing ? "Atualizar credencial" : "Configurar credenciais"}</h3>
            {formErrors.contexto && <p className="mt-1 text-xs text-error-500 dark:text-error-400">{formErrors.contexto}</p>}
          </div>
          {/* Erro/sucesso do envio deste formulário — visível aqui dentro, não no topo da página. */}
          {formAlert && <Alert variant={formAlert.variant} title={formAlert.variant === "success" ? "Sucesso" : "Não foi possível salvar"} message={formAlert.message} />}
          <Assistente
            etapas={etapas}
            etapa={etapa}
            onMudarEtapa={mudarEtapa}
            podeAvancar={() => {
              if (etapaId === "credenciais") return validate();
              if (etapaId !== "provedor") return true;
              const erros: FormErrors = {};
              if (!provedorFormInfo) erros.provedor = "Selecione um provedor de pagamento.";
              if (!resolveContext()) erros.contexto = "Selecione um contexto antes de continuar.";
              setFormErrors(erros);
              return Object.keys(erros).length === 0;
            }}
            desabilitado={saving}
            cancelar={<Button type="button" variant="outline" size="sm" onClick={closeForm} disabled={saving}>Cancelar</Button>}
            acaoFinal={<Button type="button" size="sm" onClick={handleSubmit} disabled={saving || !provedorFormInfo}>{saving ? "Salvando..." : "Salvar"}</Button>}
          >
            {etapaId === "provedor" && (
              <fieldset className="space-y-3">
                <legend className="mb-2 text-sm text-gray-600 dark:text-gray-300">Qual provedor de pagamento vai configurar?</legend>
                {catalogo.map((p) => {
                  const noContexto = estado?.provedores.find((x) => x.id === p.id);
                  return (
                    <label key={p.id} className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 ${formProvedor === p.id ? "border-brand-300 bg-brand-50 dark:border-brand-500/40 dark:bg-brand-500/10" : "border-gray-200 dark:border-white/[0.08]"}`}>
                      <input type="radio" name="provedor" className="mt-1" checked={formProvedor === p.id} onChange={() => resetForm(p)} />
                      <span className="text-sm">
                        <span className="block font-medium text-gray-800 dark:text-white/90">{p.nome}{noContexto?.ativo ? " (ativo)" : ""}</span>
                        <span className="block text-gray-500 dark:text-gray-400">Métodos: {p.metodos.map((m) => METODO_PAGAMENTO_LABEL[m] ?? m).join(", ")}</span>
                        {noContexto?.credenciais_configuradas && <span className="block text-amber-700 dark:text-amber-300">Já tem credenciais guardadas.</span>}
                      </span>
                    </label>
                  );
                })}
                {formErrors.provedor && <p className="text-xs text-error-500 dark:text-error-400">{formErrors.provedor}</p>}
              </fieldset>
            )}
            {etapaId === "preparar" && (
              <div className="space-y-4">
          {editing && <Alert variant="warning" title="Rotação completa" message={`Por segurança, o ${provedorFormInfo?.nome ?? "provedor"} não devolve os valores atuais dos campos sensíveis. Preencha novamente todos os campos abaixo para atualizar esta credencial — os valores mascarados atuais continuam visíveis na tabela até a atualização ser concluída.${provedorFormInfo?.usa_segredo_webhook ? " O segredo do webhook NÃO muda ao editar; use 'Rotacionar' na tabela se precisar de um novo." : ""}`} />}
          {editing && (pendentesDaEdicao > 0 ? (
            <Alert variant="info" title="Cobranças pendentes protegidas" message={`Há ${pendentesDaEdicao} cobrança(s) pendente(s) deste provedor, emitidas com as credenciais atuais. Pode atualizar ou trocar de conta aqui mesmo, sem remover nada: se os valores forem diferentes, as credenciais atuais ficam arquivadas e continuam a ser usadas só para concluir essas cobranças (consulta, cancelamento e confirmação por webhook) até a última ser resolvida; depois são descartadas. As cobranças novas passam a usar as credenciais que preencher agora.${provedorFormInfo?.usa_segredo_webhook ? " O segredo do webhook continua o mesmo." : ""}`} />
          ) : (
            <Alert variant="info" title="Sem cobranças pendentes" message="Este provedor não tem cobranças pendentes: as credenciais atuais serão simplesmente substituídas pelas que preencher." />
          ))}
                <AdesaoProvedorInfo temProvedorAtivo={false} provedor={provedorFormInfo} />
              </div>
            )}
            {etapaId === "credenciais" && (
              <div className="space-y-5">
          {!editing && provedorFormInfo && (
            <p className="text-sm text-gray-600 dark:text-gray-300">Provedor de pagamento: <b>{provedorFormInfo.nome}</b></p>
          )}
          {formErrors.provedor && <p className="text-xs text-error-500 dark:text-error-400">{formErrors.provedor}</p>}
          <div className="grid gap-4 md:grid-cols-2">
            {(provedorFormInfo?.campos_credenciais ?? []).map((campo) => campo.multilinha ? (
              <div key={campo.chave} className="md:col-span-2">
                <MultilineField
                  label={`${campo.rotulo}${campo.obrigatorio ? " *" : ""}`}
                  value={formData[campo.chave] ?? ""}
                  secreto={campo.secreto}
                  show={!!showSecrets[campo.chave]}
                  onToggle={() => setShowSecrets((v) => ({ ...v, [campo.chave]: !v[campo.chave] }))}
                  onChange={(value) => setFormData((p) => ({ ...p, [campo.chave]: value }))}
                  error={formErrors[campo.chave]}
                  hint={campo.ajuda}
                />
              </div>
            ) : campo.secreto ? (
              <PasswordField
                key={campo.chave}
                label={`${campo.rotulo}${campo.obrigatorio ? " *" : ""}`}
                value={formData[campo.chave] ?? ""}
                show={!!showSecrets[campo.chave]}
                onToggle={() => setShowSecrets((v) => ({ ...v, [campo.chave]: !v[campo.chave] }))}
                onChange={(value) => setFormData((p) => ({ ...p, [campo.chave]: value }))}
                error={formErrors[campo.chave]}
              />
            ) : (
              <Field key={campo.chave} label={`${campo.rotulo}${campo.obrigatorio ? " *" : ""}`}>
                <Input value={formData[campo.chave] ?? ""} onChange={(e) => setFormData((p) => ({ ...p, [campo.chave]: e.target.value }))} error={!!formErrors[campo.chave]} hint={formErrors[campo.chave] ?? campo.ajuda} />
              </Field>
            ))}
          </div>
              </div>
            )}
            {etapaId === "webhook" && (
              <div className="space-y-5">
          {provedorFormInfo?.usa_segredo_webhook && (
            <div className="rounded-xl bg-gray-50 p-4 text-sm text-gray-600 dark:bg-white/[0.03] dark:text-gray-300">
              <p className="font-medium text-gray-800 dark:text-white/90">Sobre o webhook</p>
              <p className="mt-1">
                Não é preciso configurar segredo nem cabeçalho de webhook aqui: o Spuri gera automaticamente um segredo
                único{editing ? "" : ", exibido uma única vez logo após salvar"} e sempre envia o cabeçalho fixo{" "}
                <code className="rounded bg-gray-200 px-1 py-0.5 text-xs dark:bg-gray-700">{provedorFormInfo.cabecalho_webhook ?? WEBHOOK_HEADER_NAME}</code>.
                Configure este mesmo nome de cabeçalho no painel do {provedorFormInfo.nome}. Para ver ou trocar o segredo depois, use as ações
                na coluna &quot;Segredo do webhook&quot; da tabela.
              </p>
            </div>
          )}
          {provedorFormInfo && !provedorFormInfo.usa_segredo_webhook && (provedorFormInfo.webhooks?.length ?? 0) > 0 && (
            <EnderecoNotificacao provedor={provedorFormInfo} />
          )}
              </div>
            )}
            {etapaId === "revisao" && (
              <div className="space-y-4">
                <p className="text-sm text-gray-600 dark:text-gray-300">Confira antes de salvar. Nada foi gravado até aqui.</p>
                <dl className="divide-y divide-gray-100 rounded-xl border border-gray-200 text-sm dark:divide-white/[0.05] dark:border-white/[0.08]">
                  {[
                    ["Contexto", resolveContext()?.contexto_tipo === "spuri" ? "Spuri (Global)" : `Academia ${resolveContext()?.codigo_academia ?? ""}`],
                    ["Provedor", provedorFormInfo?.nome ?? ""],
                    ...(provedorFormInfo?.campos_credenciais ?? []).map((c) => [c.rotulo, !(formData[c.chave] ?? "").trim() ? "Não preenchido" : c.secreto ? "Preenchido (não é mostrado)" : formData[c.chave].trim()]),
                  ].map(([rotulo, valor]) => (
                    <div key={rotulo} className="flex flex-wrap justify-between gap-2 px-4 py-2.5">
                      <dt className="text-gray-500 dark:text-gray-400">{rotulo}</dt>
                      <dd className="break-all font-medium text-gray-800 dark:text-white/90">{valor}</dd>
                    </div>
                  ))}
                </dl>
                {!editing && !temProvedorAtivo && (
                  <p className="text-sm text-gray-600 dark:text-gray-300">Como este contexto ainda não tem provedor de pagamento, o provedor configurado agora passa a ser o provedor ativo.</p>
                )}
                {!editing && temProvedorAtivo && !estado?.provedores.find((p) => p.id === formProvedor)?.ativo && (
                  <label className="flex items-start gap-3 text-sm text-gray-700 dark:text-gray-300">
                    <input type="checkbox" className="mt-1" checked={ativarAoSalvar} onChange={(e) => setAtivarAoSalvar(e.target.checked)} />
                    <span>Depois de salvar, passar a usar o {provedorFormInfo?.nome} nas cobranças novas. As cobranças já criadas continuam a ser acompanhadas no provedor que as emitiu.</span>
                  </label>
                )}
              </div>
            )}
          </Assistente>
        </div>
      )}

      {rotacao && (
        <RotacaoDoSegredo
          credencialId={rotacao.credencialId}
          provedor={rotacao.provedor}
          etapa={etapa}
          onMudarEtapa={mudarEtapa}
          onFechar={() => { reiniciarEtapa(); setRotacao(null); }}
        />
      )}
    </div>
  );
}

/** Rotação do segredo do webhook em duas etapas. O segredo novo fica só em memória. */
function RotacaoDoSegredo({ credencialId, provedor, etapa, onMudarEtapa, onFechar }: { credencialId: string; provedor: string; etapa: number; onMudarEtapa: (i: number) => void; onFechar: () => void }) {
  const rotacionar = useApi(financeiroService.rotacionarSegredoWebhook);
  const [ciente, setCiente] = useState(false);
  const [segredo, setSegredo] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  const gerar = async () => {
    setErro(null);
    try {
      const r = await rotacionar.execute(credencialId);
      setSegredo(r?.webhook_secret ?? null);
    } catch (e) {
      setErro(formatApiError(e, "Não foi possível rotacionar o segredo."));
    }
  };

  return (
    <div className="space-y-5 rounded-2xl border border-gray-200 bg-white p-5 dark:border-white/[0.05] dark:bg-white/[0.03] lg:p-8">
      <BotaoVoltar onClick={onFechar} disabled={rotacionar.loading} />
      <h3 className="text-lg font-semibold text-gray-800 dark:text-white/90">Rotacionar segredo do webhook ({provedor})</h3>
      {segredo ? (
        <>
          <NovoWebhookSecretAlert segredo={segredo} provedor={provedor} onFechar={onFechar} />
          <Button type="button" size="sm" onClick={onFechar}>Concluir</Button>
        </>
      ) : (
        <Assistente
          etapas={ETAPAS_DA_ROTACAO}
          etapa={etapa}
          onMudarEtapa={onMudarEtapa}
          podeAvancar={() => ciente}
          desabilitado={rotacionar.loading}
          cancelar={<Button type="button" variant="outline" size="sm" onClick={onFechar} disabled={rotacionar.loading}>Cancelar</Button>}
          acaoFinal={<Button type="button" variant="danger" size="sm" onClick={gerar} disabled={!ciente || rotacionar.loading}>{rotacionar.loading ? "Gerando..." : "Gerar novo segredo"}</Button>}
        >
          {etapa === 0 ? (
            <div className="space-y-3 text-sm text-gray-600 dark:text-gray-300">
              <p>O segredo atual deixa de valer <b>imediatamente</b>. Enquanto o {provedor} não for reconfigurado com o novo valor, as notificações de pagamento dele são recusadas.</p>
              <label className="flex items-start gap-3">
                <input type="checkbox" className="mt-1" checked={ciente} onChange={(e) => setCiente(e.target.checked)} />
                <span>Tenho acesso ao painel do {provedor} para registar o novo segredo agora.</span>
              </label>
            </div>
          ) : (
            <p className="text-sm text-gray-600 dark:text-gray-300">Ao carregar em «Gerar novo segredo», o servidor cria o segredo na hora. Ele aparece aqui para copiar e registar no painel do {provedor}, no cabeçalho <code>{WEBHOOK_HEADER_NAME}</code>.</p>
          )}
          {erro && <p className="mt-2 text-sm text-error-500 dark:text-error-400">{erro}</p>}
        </Assistente>
      )}
    </div>
  );
}

/** Alerta que exibe (uma única vez) o segredo de webhook devolvido pela criação da credencial. */
function NovoWebhookSecretAlert({ segredo, provedor, onFechar }: { segredo: string; provedor: string; onFechar: () => void }) {
  const [copiado, setCopiado] = useState(false);
  return (
    <div className="rounded-2xl border border-brand-200 bg-brand-50 p-5 dark:border-brand-500/30 dark:bg-brand-500/10">
      <div className="flex items-start gap-3">
        <Icon icon="mdi:key-alert-outline" width={22} className="mt-0.5 shrink-0 text-brand-600 dark:text-brand-300" />
        <div className="flex-1">
          <h3 className="text-sm font-semibold text-gray-800 dark:text-white/90">Segredo do webhook gerado</h3>
          <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
            Copie e configure isto no painel do {provedor} agora — por segurança, este valor não será mostrado por
            inteiro novamente (só via &quot;Consultar segredo&quot;, que exige confirmação).
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <code className="rounded bg-white px-3 py-1.5 text-sm dark:bg-gray-900 dark:text-white/90">{segredo}</code>
            <Button
              size="sm"
              variant="outline"
              onClick={() => { navigator.clipboard?.writeText(segredo).catch(() => {}); setCopiado(true); setTimeout(() => setCopiado(false), 2000); }}
            >
              {copiado ? "Copiado!" : "Copiar"}
            </Button>
            <span className="text-xs text-gray-500 dark:text-gray-400">Cabeçalho: {WEBHOOK_HEADER_NAME}</span>
          </div>
        </div>
        <button type="button" onClick={onFechar} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200" aria-label="Fechar">
          <Icon icon="mdi:close" width={18} />
        </button>
      </div>
    </div>
  );
}

/**
 * Consulta do segredo de webhook de uma credencial (GET .../webhook-secret), na célula da tabela.
 * A rotação abre o passo a passo (`RotacaoDoSegredo`).
 */
function WebhookSecretPanel({ credencialId, podeRotacionar, onRotacionar }: { credencialId: string; podeRotacionar: boolean; onRotacionar: () => void }) {
  const consultar = useApi(financeiroService.consultarSegredoWebhook);
  const [segredo, setSegredo] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  const handleConsultar = async () => {
    setErro(null);
    try {
      const r = await consultar.execute(credencialId);
      setSegredo(r?.webhook_secret ?? null);
    } catch (e) {
      setErro(formatApiError(e, "Não foi possível consultar o segredo."));
    }
  };

  if (segredo) {
    return (
      <div className="space-y-1">
        <code className="block max-w-[180px] truncate rounded bg-gray-100 px-2 py-1 text-xs dark:bg-gray-800">{segredo}</code>
        <button type="button" className="text-xs text-brand-600 hover:underline dark:text-brand-300" onClick={() => setSegredo(null)}>Ocultar</button>
      </div>
    );
  }

  return (
    <div className="space-y-1">
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="outline" disabled={consultar.loading} onClick={handleConsultar}>Consultar segredo</Button>
        {podeRotacionar && (
          <Button size="sm" variant="outline" onClick={onRotacionar}>Rotacionar</Button>
        )}
      </div>
      {erro && <p className="text-xs text-error-500 dark:text-error-400">{erro}</p>}
    </div>
  );
}

/**
 * "Antes de configurar as credenciais": quando o contexto AINDA NÃO tem
 * provedor de pagamento ativo, a nota de adesão fica sempre em destaque e
 * visível por inteiro (não pode ficar escondida atrás de um clique nesse
 * momento — é a informação mais importante da tela). Depois que já existe um
 * provedor ativo, a nota passa a vir recolhida por padrão, com um botão para
 * expandir/ocultar (em vez do `<details>`/`<summary>` nativo do navegador,
 * que tem uma UX pobre e visualmente inconsistente com o resto do painel).
 *
 * O texto geral vale para qualquer provedor; as orientações específicas de um
 * provedor (hoje, só as da AppyPay) aparecem apenas quando esse provedor é o
 * que está em foco (o do formulário aberto ou o provedor ativo).
 */
function AdesaoProvedorInfo({ temProvedorAtivo, provedor }: { temProvedorAtivo: boolean; provedor?: FinanceiroProvedor }) {
  const [aberta, setAberta] = useState(false);
  const destaque = !temProvedorAtivo;
  const mostrarConteudo = destaque || aberta;

  return (
    <div
      className={
        destaque
          ? "rounded-2xl border border-brand-300 bg-brand-50 p-5 dark:border-brand-500/40 dark:bg-brand-500/10"
          : "rounded-2xl border border-gray-200 bg-white p-5 dark:border-white/[0.05] dark:bg-white/[0.03]"
      }
    >
      <div className="flex items-start gap-3">
        <Icon icon="mdi:bank-outline" width={22} className={`mt-0.5 shrink-0 ${destaque ? "text-brand-600 dark:text-brand-300" : "text-brand-500"}`} />
        <div className="flex-1">
          <h3 className="text-sm font-semibold text-gray-800 dark:text-white/90">Antes de configurar as credenciais</h3>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Para ter acesso ao módulo de finanças e fazer cobranças e receber pagamentos dos estudantes, é necessário aderir aos serviços de um provedor de pagamento (PSP) e escolher esse provedor aqui. Os estudantes pagam pelos métodos de pagamento que o provedor escolhido suporta e que a sua instituição habilitou.
          </p>
        </div>
        {!destaque && (
          <button
            type="button"
            onClick={() => setAberta((v) => !v)}
            className="flex shrink-0 items-center gap-1 rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-600 transition hover:bg-gray-50 dark:border-white/[0.08] dark:text-gray-300 dark:hover:bg-white/[0.05]"
          >
            {aberta ? "Ocultar nota" : "Ver nota de adesão"}
            <Icon icon={aberta ? "mdi:chevron-up" : "mdi:chevron-down"} width={16} />
          </button>
        )}
      </div>
      {mostrarConteudo && (
        <div className={`mt-4 rounded-xl p-4 ${destaque ? "bg-white/60 dark:bg-white/[0.06]" : "bg-gray-50 dark:bg-white/[0.03]"}`}>
          <p className={`flex items-center gap-2 text-sm font-bold ${destaque ? "text-brand-800 dark:text-brand-100" : "text-gray-700 dark:text-gray-300"}`}><Icon icon="mdi:information-outline" width={18} /> Nota para Adesão ao Serviço</p>
          <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-gray-500 dark:text-gray-400">
            <li>É necessário ter uma conta bancária empresarial em um dos bancos angolanos.</li>
            <li>O processo de adesão começa junto ao provedor de pagamento escolhido e/ou ao seu banco comercial: solicite a adesão aos métodos de pagamento que deseja utilizar (Multicaixa Express e/ou Referência).</li>
            {provedor?.id === PROVEDOR_APPYPAY ? (
              <>
                <li>Informe ao banco que vai trabalhar com a AppyPay como seu facilitador tecnológico.</li>
                <li>A AppyPay tem parceria com o BAI (GPO), BCS e Standard Bank (GPO e REF) — se selecionar um destes bancos, não terá de pagar as comissões da AppyPay (0,4% por cobrança, com comissão mínima de 50 Kz por cobrança), nem assinar o contrato com a AppyPay.</li>
              </>
            ) : (
              <li>Depois da adesão, o provedor entrega as credenciais de acesso à API dele: informe-as aqui para habilitar as cobranças.</li>
            )}
          </ol>
        </div>
      )}
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><Label>{label}</Label>{children}</div>;
}

function PasswordField({ label, value, show, error, onToggle, onChange }: { label: string; value: string; show: boolean; error?: string; onToggle: () => void; onChange: (value: string) => void }) {
  return (
    <div>
      <Label>{label}</Label>
      <div className="relative">
        <Input type={show ? "text" : "password"} value={value} onChange={(e) => onChange(e.target.value)} error={!!error} hint={error} className="pr-11" />
        <button type="button" onClick={onToggle} className="absolute right-3 top-3 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200" aria-label={show ? "Ocultar segredo" : "Mostrar segredo"}>
          <Icon icon={show ? "mdi:eye-off-outline" : "mdi:eye-outline"} width={20} />
        </button>
      </div>
    </div>
  );
}

/**
 * Subtela de um provedor: situação no contexto (ativo, credenciais, pendentes),
 * métodos suportados e as ações. As credenciais dele ficam na tabela logo abaixo.
 * O manual de adesão vem de AdesaoProvedorInfo (só a AppyPay tem texto próprio; o
 * PayPay ainda não tem manual).
 */
function SubtelaProvedor({ provedor, doContexto, canCreate, ativando, onConfigurar, onDefinir }: {
  provedor: FinanceiroProvedor;
  doContexto: FinanceiroProvedorDoContexto | null;
  canCreate: boolean;
  ativando: boolean;
  onConfigurar: () => void;
  onDefinir: () => void;
}) {
  return (
    <div className={`mt-4 rounded-xl border p-4 ${doContexto?.ativo ? "border-brand-300 bg-brand-50 dark:border-brand-500/40 dark:bg-brand-500/10" : "border-gray-200 dark:border-white/[0.08]"}`}>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-semibold text-gray-800 dark:text-white/90">{provedor.nome}</span>
        {doContexto?.ativo && <span className="rounded-full bg-brand-100 px-2 py-0.5 text-xs font-medium text-brand-700 dark:bg-brand-900/30 dark:text-brand-300">Provedor ativo</span>}
        {doContexto && (
          <span className={doContexto.credenciais_configuradas ? "rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700 dark:bg-green-900/20 dark:text-green-300" : "rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-600 dark:bg-white/[0.06] dark:text-gray-300"}>
            {doContexto.credenciais_configuradas ? "Credenciais configuradas" : "Sem credenciais"}
          </span>
        )}
      </div>
      <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">Métodos suportados: {provedor.metodos.map((m) => METODO_PAGAMENTO_LABEL[m] ?? m).join(", ")}</p>
      {(doContexto?.cobrancas_pendentes ?? 0) > 0 && (
        <p className="mt-1 text-xs text-amber-700 dark:text-amber-300">{doContexto?.cobrancas_pendentes} cobrança(s) pendente(s) aguardando resposta deste provedor.</p>
      )}
      {doContexto?.credenciais_arquivadas && (
        <p className="mt-1 text-xs text-amber-700 dark:text-amber-300">Credenciais anteriores arquivadas (por remoção ou edição): continuam a ser usadas só para concluir as cobranças pendentes e são descartadas quando a última for resolvida.</p>
      )}
      {canCreate && doContexto && (
        <div className="mt-3 flex flex-wrap gap-2">
          {!doContexto.credenciais_configuradas && <Button size="sm" variant="outline" onClick={onConfigurar}>Configurar credenciais</Button>}
          {doContexto.credenciais_configuradas && !doContexto.ativo && (
            <Button size="sm" disabled={ativando} onClick={onDefinir}>{ativando ? "Definindo..." : "Definir como provedor"}</Button>
          )}
        </div>
      )}
      {!provedor.usa_segredo_webhook && (provedor.webhooks?.length ?? 0) > 0 && <div className="mt-3"><EnderecoNotificacao provedor={provedor} /></div>}
    </div>
  );
}

/**
 * Endereço de notificação dos provedores que autenticam o webhook por assinatura
 * (PayPay): o Spuri não gera segredo, mas o provedor precisa de saber para onde
 * avisar. É o endereço a configurar no portal dele.
 */
function EnderecoNotificacao({ provedor }: { provedor: FinanceiroProvedor }) {
  const [copiado, setCopiado] = useState<string | null>(null);
  const base = (process.env.NEXT_PUBLIC_API_URL ?? "").replace(/\/+$/, "");
  return (
    <div className="rounded-xl bg-gray-50 p-4 text-sm text-gray-600 dark:bg-white/[0.03] dark:text-gray-300">
      <p className="font-medium text-gray-800 dark:text-white/90">Endereço de notificação do {provedor.nome}</p>
      <p className="mt-1">Configure este endereço no portal do {provedor.nome} para ser avisado dos pagamentos. O {provedor.nome} assina cada notificação e o Spuri confere a assinatura com a chave pública dele: não há segredo nem cabeçalho para configurar.</p>
      <ul className="mt-2 space-y-2">
        {(provedor.webhooks ?? []).map((caminho) => {
          const url = `${base}${caminho}`;
          return (
            <li key={caminho} className="flex flex-wrap items-center gap-2">
              <code className="break-all rounded bg-white px-3 py-1.5 text-xs dark:bg-gray-900 dark:text-white/90">{url}</code>
              <Button size="sm" variant="outline" onClick={() => { navigator.clipboard?.writeText(url).catch(() => {}); setCopiado(caminho); setTimeout(() => setCopiado(null), 2000); }}>
                {copiado === caminho ? "Copiado!" : "Copiar"}
              </Button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Campo de texto grande (chaves RSA). Secreto: escondido por omissão, com botão para mostrar. */
function MultilineField({ label, value, secreto, show, error, hint, onToggle, onChange }: { label: string; value: string; secreto: boolean; show: boolean; error?: string; hint?: string; onToggle: () => void; onChange: (value: string) => void }) {
  const escondido = secreto && !show;
  return (
    <div>
      <div className="flex items-center justify-between">
        <Label>{label}</Label>
        {secreto && (
          <button type="button" onClick={onToggle} className="mb-1.5 flex items-center gap-1 text-xs text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200">
            <Icon icon={show ? "mdi:eye-off-outline" : "mdi:eye-outline"} width={16} /> {show ? "Ocultar" : "Mostrar"}
          </button>
        )}
      </div>
      <TextArea rows={4} value={value} onChange={onChange} error={!!error} hint={error ?? hint} className={`font-mono text-xs ${escondido ? "[-webkit-text-security:disc]" : ""}`} />
    </div>
  );
}

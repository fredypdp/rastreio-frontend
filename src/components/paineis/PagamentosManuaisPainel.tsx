"use client";

import { useCallback, useEffect, useState } from "react";
import { modulosAdminService } from "@/lib/api";
import { formatApiError } from "@/lib/api/client";
import { useUserCookie } from "@/hooks/useUserCookie";
import { NOME_DO_MODULO } from "@/lib/modulos/rotas";
import type { ModuloId, PedidoFPP, PlanoId, SolicitarPagamentoManualRequest, SolicitarPagamentoManualResponse } from "@/types/modulos";
import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import Alert from "@/components/ui/alert/Alert";
import Badge from "@/components/ui/badge/Badge";
import Button from "@/components/ui/button/Button";
import { Subtela } from "@/components/ui/subtela";
import InputField from "@/components/form/input/InputField";
import Label from "@/components/form/Label";
import { formatarKz } from "@/components/paineis/ServicosShared";
import LinhasDeCobranca from "@/components/paineis/LinhasDeCobranca";
import { COR_DO_ESTADO_PEDIDO, NOME_DO_ESTADO_PEDIDO } from "@/components/paineis/modulosPagamento";
import {
  CAMPOS_PAGAMENTO_MANUAL_VAZIOS, CamposPagamentoManual, hojeEmLuanda, paraDadosPagamentoManual, validarPagamentoManual,
  type CamposPagamentoManualValor,
} from "@/components/paineis/financeiroShared";

const dataHora = (iso: string) => new Date(iso).toLocaleString("pt-PT");

const NOME_DO_PLANO: Record<string, string> = { mensal: "Mensal", trimestral: "Trimestral", semestral: "Semestral", anual: "Anual" };

/** Identificadores dos pacotes de SMS (espelho do catálogo do servidor). */
const NOME_DO_PACOTE: Record<string, string> = { basico: "SMS Básico (1.000)", start: "SMS Start (10.000)", pro: "SMS Pro (30.000)", pro_max: "SMS Pro Max (50.000)", ultra: "SMS Ultra (500.000)" };

/** Módulos que o FPP pode atribuir à mão (o espelho do catálogo do servidor; na Comunicação o "plano" é o pacote). */
const MODULOS_ATRIBUIVEIS: { id: ModuloId; planos: string[] }[] = [
  { id: "gestao_academica", planos: ["mensal", "semestral", "anual"] },
  { id: "financas", planos: ["mensal", "semestral", "anual"] },
  { id: "servicos", planos: ["mensal", "semestral", "anual"] },
  { id: "facturacao", planos: ["mensal", "trimestral", "semestral", "anual"] },
  { id: "comunicacao", planos: Object.keys(NOME_DO_PACOTE) },
];

type Alvo = { tipo: "cobranca"; pedido: PedidoFPP } | { tipo: "atribuicao" };

const SELECT = "h-11 w-full rounded-lg border border-gray-300 bg-transparent px-3 text-sm text-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90";

/**
 * /modulos/pagamentos-manuais — pagamento manual de cobranças do Spuri
 * (Parte 11). Só o FPP: marca como paga, fora do sistema, a cobrança de um
 * pedido (módulo ou excedente) ou atribui um módulo que a academia pagou por
 * fora. Os dois passos são sempre: preencher e pedir o código por e-mail;
 * confirmar o código. Nada muda antes da confirmação.
 */
export default function PagamentosManuaisPainel() {
  const { user, loading: carregandoUsuario } = useUserCookie();
  const ehFpp = user?.tipo === "admin" && user?.admin?.role === "fpp";
  const [pedidos, setPedidos] = useState<PedidoFPP[]>([]);
  const [filtro, setFiltro] = useState("");
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState<string | null>(null);

  const [alvo, setAlvo] = useState<Alvo | null>(null);
  const [campos, setCampos] = useState<CamposPagamentoManualValor>(CAMPOS_PAGAMENTO_MANUAL_VAZIOS);
  const [academia, setAcademia] = useState("");
  const [modulo, setModulo] = useState<ModuloId>("gestao_academica");
  const [plano, setPlano] = useState<string>("anual");
  const [limite, setLimite] = useState("");
  const [dataInicio, setDataInicio] = useState("");
  const [pedido, setPedido] = useState<SolicitarPagamentoManualResponse["data"] | null>(null);
  const [codigo, setCodigo] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [erroModal, setErroModal] = useState<string | null>(null);

  const catalogo = MODULOS_ATRIBUIVEIS.find((m) => m.id === modulo) ?? MODULOS_ATRIBUIVEIS[0];
  const ehGestao = modulo === "gestao_academica";
  // Para os outros módulos: a academia tem Gestão Acadêmica paga? Com que limite?
  const [infoAcademia, setInfoAcademia] = useState<{ codigo: string; contratada: boolean; limite: number } | null>(null);
  const daAcademia = infoAcademia && infoAcademia.codigo === academia.trim() ? infoAcademia : null;
  const semGestao = !ehGestao && daAcademia?.contratada === false;

  const consultarAcademia = async () => {
    const codigo = academia.trim();
    if (!codigo || infoAcademia?.codigo === codigo) return;
    try {
      const d = (await modulosAdminService.assinaturaDaAcademia(codigo)).data;
      setInfoAcademia({ codigo, contratada: d.gestao_academica_contratada !== false, limite: d.limite.vigente });
    } catch {
      setInfoAcademia(null); // o servidor decide ao pedir o código
    }
  };

  const carregar = useCallback(async () => {
    setCarregando(true);
    try {
      setPedidos((await modulosAdminService.listarPedidosPagamentoManual(filtro.trim() || undefined)).data);
      setErro(null);
    } catch (e) {
      setErro(formatApiError(e, "Não foi possível carregar os pedidos."));
    } finally {
      setCarregando(false);
    }
  }, [filtro]);

  useEffect(() => {
    if (carregandoUsuario || !ehFpp) return;
    void carregar();
  }, [carregar, carregandoUsuario, ehFpp]);

  const abrir = (a: Alvo) => {
    setAlvo(a);
    setCampos(CAMPOS_PAGAMENTO_MANUAL_VAZIOS);
    setPedido(null);
    setCodigo("");
    setErroModal(null);
    setDataInicio("");
    setInfoAcademia(null);
  };
  const fechar = () => {
    setAlvo(null);
    setPedido(null);
  };

  const pedirCodigo = async () => {
    if (!alvo) return;
    const dados = paraDadosPagamentoManual(campos);
    const invalido = validarPagamentoManual(dados);
    if (invalido) return setErroModal(invalido);
    let corpo: SolicitarPagamentoManualRequest;
    if (alvo.tipo === "cobranca") {
      corpo = { tipo: "cobranca", pedido_id: alvo.pedido.id, ...dados };
    } else {
      const lim = Number.parseInt(limite, 10);
      if (!academia.trim()) return setErroModal("Informe o código da academia.");
      if (ehGestao && (!Number.isFinite(lim) || lim <= 0)) return setErroModal("Informe o limite de estudantes (maior que zero).");
      if (dataInicio && dataInicio > hojeEmLuanda()) return setErroModal("A data de início não pode ser futura.");
      corpo = { tipo: "atribuicao", codigo_academia: academia.trim(), modulo, plano, limite: ehGestao ? lim : undefined, data_inicio: (modulo !== "comunicacao" && dataInicio) || undefined, ...dados };
    }
    setEnviando(true);
    setErroModal(null);
    try {
      setPedido((await modulosAdminService.solicitarPagamentoManual(corpo)).data);
    } catch (e) {
      setErroModal(formatApiError(e, "Não foi possível pedir o código."));
    } finally {
      setEnviando(false);
    }
  };

  const confirmar = async () => {
    if (!pedido) return;
    if (!/^\d{6}$/.test(codigo.trim())) return setErroModal("O código tem 6 dígitos.");
    setEnviando(true);
    setErroModal(null);
    try {
      const r = await modulosAdminService.confirmarPagamentoManual(pedido.solicitacao_id, codigo.trim());
      setSucesso(r.data.ja_confirmada ? "Este pagamento já estava registado." : `Pagamento registado para ${r.data.codigo_academia}: o módulo foi ativado com origem manual (nos pacotes, o SMS entrou na cota).`);
      fechar();
      await carregar();
    } catch (e) {
      setErroModal(formatApiError(e, "Não foi possível confirmar o pagamento."));
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageBreadcrumb pageTitle="Pagamentos manuais" />
      {!carregandoUsuario && !ehFpp && <Alert variant="info" title="Só para o FPP" message="Apenas o administrador FPP regista pagamentos feitos fora do sistema." />}
      {erro && <Alert variant="error" title="Não foi possível concluir" message={erro} />}
      {sucesso && <Alert variant="success" title="Pagamento registado" message={sucesso} />}

      {ehFpp && (
        <section className="rounded-xl border border-gray-200 bg-white p-5 dark:border-white/[0.05] dark:bg-white/[0.03]">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <div className="w-full max-w-xs">
              <Label>Filtrar por código da academia</Label>
              <InputField value={filtro} onChange={(e) => setFiltro(e.target.value)} placeholder="Todas as academias" />
            </div>
            <Button size="sm" type="button" acao onClick={() => abrir({ tipo: "atribuicao" })}>Atribuir módulo pago por fora</Button>
          </div>
          {carregando ? (
            <p className="text-sm text-gray-500 dark:text-gray-400">Carregando os pedidos...</p>
          ) : pedidos.length === 0 ? (
            <p className="text-sm text-gray-500 dark:text-gray-400">Nenhum pedido encontrado.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-gray-500 dark:text-gray-400">
                  <tr>
                    <th className="py-2 pr-4 font-medium">Data</th>
                    <th className="py-2 pr-4 font-medium">Academia</th>
                    <th className="py-2 pr-4 font-medium">Pedido</th>
                    <th className="py-2 pr-4 font-medium">Valor</th>
                    <th className="py-2 pr-4 font-medium">Estado</th>
                    <th className="py-2 font-medium">Ações</th>
                  </tr>
                </thead>
                <tbody className="text-gray-700 dark:text-gray-300">
                  {pedidos.map((p) => (
                    <tr key={p.id} className="border-t border-gray-100 dark:border-white/[0.05]">
                      <td className="py-2 pr-4">{dataHora(p.criado_em)}</td>
                      <td className="py-2 pr-4">{p.codigo_academia}</td>
                      <td className="py-2 pr-4">
                        {p.tipo === "excedente" ? `Excedente de ${p.quantidade ?? ""} estudantes` : `${p.modulo ? NOME_DO_MODULO[p.modulo] : "Módulo"}${p.plano ? ` · ${NOME_DO_PLANO[p.plano] ?? p.plano}` : ""}${p.limite ? ` · ${p.limite} estudantes` : ""}`}
                      </td>
                      <td className="py-2 pr-4 font-medium">{formatarKz(p.valor)}</td>
                      <td className="space-x-1 py-2 pr-4">
                        <Badge color={COR_DO_ESTADO_PEDIDO[p.estado]}>{NOME_DO_ESTADO_PEDIDO[p.estado]}</Badge>
                        {p.pagamento_manual && <Badge color="info">Pago fora do sistema</Badge>}
                        {p.resultado?.sem_gestao_academica && <Badge color="warning">Ativado sem Gestão Acadêmica: conferir</Badge>}
                        {p.pago_em_duplicidade && <Badge color="warning">Pago também no provedor: devolver</Badge>}
                      </td>
                      <td className="py-2">
                        {p.marcavel_manualmente && <Button size="sm" variant="outline" type="button" onClick={() => abrir({ tipo: "cobranca", pedido: p })}>Marcar como pago</Button>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      <Subtela isOpen={!!alvo} onClose={fechar} className="max-w-[600px] p-6">
        {alvo && (
          <div className="max-h-[80vh] space-y-4 overflow-y-auto">
            <h3 className="text-lg font-semibold text-gray-800 dark:text-white/90">{alvo.tipo === "cobranca" ? "Marcar cobrança como paga" : "Atribuir módulo pago por fora"}</h3>
            {alvo.tipo === "cobranca" && (
              <p className="text-sm text-gray-600 dark:text-gray-300">
                {alvo.pedido.codigo_academia} · {formatarKz(alvo.pedido.valor)}. Só se aceita o pagamento total. Se a cobrança ainda estiver aberta no provedor, ela é fechada quando o provedor permitir.
              </p>
            )}
            {erroModal && <Alert variant="error" title="Atenção" message={erroModal} />}
            {!pedido ? (
              <>
                {alvo.tipo === "atribuicao" && (
                  <div className="space-y-3">
                    {/* o blur do campo sobe até aqui: consulta a Gestão Acadêmica da academia */}
                    <div onBlur={() => void consultarAcademia()}>
                      <Label>Código da academia</Label>
                      <InputField value={academia} onChange={(e) => setAcademia(e.target.value)} />
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <Label>Módulo</Label>
                        <select className={SELECT} value={modulo} onChange={(e) => { const m = e.target.value as ModuloId; setModulo(m); const c = MODULOS_ATRIBUIVEIS.find((x) => x.id === m); if (c && !c.planos.includes(plano)) setPlano(c.planos[0]); }}>
                          {MODULOS_ATRIBUIVEIS.map((m) => <option key={m.id} value={m.id}>{NOME_DO_MODULO[m.id]}</option>)}
                        </select>
                      </div>
                      <div>
                        <Label>{modulo === "comunicacao" ? "Pacote" : "Plano"}</Label>
                        <select className={SELECT} value={plano} onChange={(e) => setPlano(e.target.value)}>
                          {catalogo.planos.map((p) => <option key={p} value={p}>{NOME_DO_PLANO[p] ?? NOME_DO_PACOTE[p] ?? p}</option>)}
                        </select>
                      </div>
                    </div>
                    {ehGestao ? (
                      <div>
                        <Label>Limite de estudantes</Label>
                        <InputField value={limite} onChange={(e) => setLimite(e.target.value.replace(/\D/g, "").slice(0, 7))} inputMode="numeric" />
                      </div>
                    ) : semGestao ? (
                      <Alert variant="warning" title="Contrate primeiro a Gestão Acadêmica" message="Esta academia não tem Gestão Acadêmica paga em curso: atribua-a antes." />
                    ) : (
                      <p className="text-sm text-gray-600 dark:text-gray-300">
                        O limite é o da Gestão Acadêmica da academia{daAcademia ? `: ${daAcademia.limite} estudantes` : ""}.
                      </p>
                    )}
                    {modulo !== "comunicacao" && <div>
                      <Label>Data de início (opcional, vazio = agora)</Label>
                      <InputField type="date" value={dataInicio} max={hojeEmLuanda()} onChange={(e) => setDataInicio(e.target.value)} />
                      <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">Só sem período pago em curso: uma renovação soma ao fim atual. Não pode ser futura nem ter mais de 30 dias.</p>
                    </div>}
                  </div>
                )}
                <CamposPagamentoManual valor={campos} onChange={setCampos} disabled={enviando} />
                <p className="text-xs text-gray-500 dark:text-gray-400">Vamos enviar um código de 6 dígitos para o seu e-mail. Nada muda antes de o confirmar.</p>
                <div className="flex justify-end gap-2">
                  <Button size="sm" variant="outline" type="button" onClick={fechar}>Cancelar</Button>
                  <Button size="sm" type="button" onClick={pedirCodigo} disabled={enviando || (alvo.tipo === "atribuicao" && semGestao)}>{enviando ? "Enviando..." : "Enviar código"}</Button>
                </div>
              </>
            ) : (
              <>
                <p className="text-sm text-gray-700 dark:text-gray-300">
                  Enviámos um código para <strong>{pedido.email_mascarado}</strong> (vale {Math.round(pedido.expira_em_segundos / 60)} minutos). Vai registar{" "}
                  <strong>{formatarKz(pedido.previa.valor)}</strong> pago por fora{pedido.previa.modulo ? ` — ${NOME_DO_MODULO[pedido.previa.modulo]}${pedido.previa.plano ? ` (${NOME_DO_PLANO[pedido.previa.plano] ?? NOME_DO_PACOTE[pedido.previa.plano] ?? pedido.previa.plano})` : ""}` : ""} para <strong>{pedido.previa.codigo_academia}</strong>.
                </p>
                {!!pedido.previa.diferencas?.length && (
                  <div className="space-y-1">
                    <p className="text-sm text-gray-700 dark:text-gray-300">O valor inclui a diferença de estudantes dos outros módulos:</p>
                    <LinhasDeCobranca linhas={pedido.previa.diferencas} />
                  </div>
                )}
                <div>
                  <Label>Código de 6 dígitos</Label>
                  <InputField value={codigo} onChange={(e) => setCodigo(e.target.value.replace(/\D/g, "").slice(0, 6))} inputMode="numeric" placeholder="000000" />
                </div>
                <div className="flex justify-end gap-2">
                  <Button size="sm" variant="outline" type="button" onClick={fechar}>Cancelar</Button>
                  <Button size="sm" type="button" onClick={confirmar} disabled={enviando}>{enviando ? "Confirmando..." : "Confirmar pagamento"}</Button>
                </div>
              </>
            )}
          </div>
        )}
      </Subtela>
    </div>
  );
}

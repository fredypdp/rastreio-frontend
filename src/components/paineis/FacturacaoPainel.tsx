"use client";
// src/components/paineis/FacturacaoPainel.tsx
//
// Parte 12 — página /facturacao. A academia (e o secretário, dentro das
// permissões) vê os documentos e, só a conta da academia, configura as
// credenciais Ulemo e as regras fiscais. O FPP vê a facturação do Spuri (a que
// emite às academias). Quem decide é o servidor; aqui só se esconde o que o
// perfil não pode fazer.

import { useCallback, useEffect, useState } from "react";
import { facturacaoService, facturacaoSpuriService } from "@/lib/api";
import { formatApiError } from "@/lib/api/client";
import { lerValor } from "@/lib/dinheiro";
import { baixarBlob } from "@/lib/utils/baixar-blob";
import { ehSecretario, temPermissao } from "@/lib/perfil-efetivo";
import { useUserCookie } from "@/hooks/useUserCookie";
import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import UnauthorizedAccess from "@/components/guards/UnauthorizedAccess";
import Alert from "@/components/ui/alert/Alert";
import Badge from "@/components/ui/badge/Badge";
import Button from "@/components/ui/button/Button";
import { Subtela } from "@/components/ui/subtela";
import InputField from "@/components/form/input/InputField";
import Label from "@/components/form/Label";
import { Table, TableBody, TableCell, TableHeader, TableRow } from "@/components/ui/table";
import { EmptyState, LoadingState, PaginacaoSetas, dt, money } from "@/components/paineis/financeiroShared";
import type {
  DocumentoFacturacao,
  EmissorFacturacaoView,
  EstadoDocumentoFacturacao,
  FiltroDocumentosFacturacao,
  ImpostoFacturacao,
  ModoSemCredenciais,
  MotivoNotaCredito,
  TipoDocumentoFacturacao,
} from "@/types/facturacao";
import { useConfirmacao } from "@/hooks/useConfirmacao";

type Servico = typeof facturacaoService;

const POR_PAGINA = 20;
const SELECT = "h-11 w-full rounded-lg border border-gray-300 bg-transparent px-3 text-sm text-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90";

const NOME_TIPO: Record<TipoDocumentoFacturacao, string> = { FR: "Factura/Recibo", FT: "Factura", RC: "Recibo", NC: "Nota de crédito" };

const ESTADO: Record<EstadoDocumentoFacturacao, { texto: string; cor: "success" | "warning" | "error" | "info" | "light" }> = {
  emitido: { texto: "Emitido", cor: "success" },
  pendente: { texto: "A emitir", cor: "warning" },
  emitindo: { texto: "A emitir", cor: "info" },
  incerto: { texto: "A confirmar no Ulemo", cor: "warning" },
  falhou: { texto: "Recusado", cor: "error" },
  sem_credenciais: { texto: "Sem credenciais", cor: "light" },
};

const NOME_IMPOSTO: Record<ImpostoFacturacao, string> = {
  ISE: "Isento",
  NOR: "Normal (14 %)",
  INT: "Intermédio (7 %)",
  RED: "Reduzido (5 %)",
};

/** Ajuda simples, por situação, do que está a acontecer com um documento que ainda não foi emitido. */
function ajudaDoEstado(d: DocumentoFacturacao, modo: ModoSemCredenciais | undefined): string | null {
  switch (d.estado) {
    case "sem_credenciais":
      return modo === "automatico"
        ? "Falta configurar as credenciais Ulemo. Assim que as guardar, este documento é emitido sozinho."
        : "Falta configurar as credenciais Ulemo. Depois de as guardar, use «Emitir» para emitir este documento.";
    case "pendente":
      return `O sistema vai tentar emitir sozinho${d.proxima_tentativa ? ` (próxima tentativa: ${dt(d.proxima_tentativa)})` : ""}.${d.ultimo_erro ? ` Último aviso: ${d.ultimo_erro}` : ""}`;
    case "emitindo":
      return "A emitir agora.";
    case "incerto":
      return "Não sabemos se o Ulemo chegou a emitir este documento. O sistema está a verificar; se continuar assim, confira no painel do Ulemo e use «Emitir» só se ele não existir.";
    case "falhou":
      return `O Ulemo recusou o documento${d.ultimo_erro ? `: ${d.ultimo_erro}` : ""}. Corrija o que ele indica e use «Emitir» para tentar de novo.`;
    default:
      return null;
  }
}

export default function FacturacaoPainel() {
  const { user, loading } = useUserCookie();
  if (loading) return <LoadingState label="Carregando facturação..." />;
  const ehFpp = user?.tipo === "admin" && user?.admin?.role === "fpp";
  const ehAcademia = user?.tipo === "academia";
  if (!ehFpp && !ehAcademia) {
    return <UnauthorizedAccess requiredTypes={["Admin FPP", "Academia"]} message="A facturação é da academia e do administrador FPP." />;
  }
  const secretario = ehSecretario(user);
  return (
    <Conteudo
      modo={ehFpp ? "spuri" : "academia"}
      servico={ehFpp ? facturacaoSpuriService : facturacaoService}
      podeGerir={ehFpp || temPermissao(user, "financeiro.gerir")}
      // Credenciais, regras fiscais e nota de crédito: só a conta da academia (e o FPP, no Spuri).
      podeConfigurar={ehFpp || !secretario}
    />
  );
}

function Conteudo({ modo, servico, podeGerir, podeConfigurar }: { modo: "spuri" | "academia"; servico: Servico; podeGerir: boolean; podeConfigurar: boolean }) {
  const [aba, setAba] = useState<"documentos" | "configuracao">("documentos");
  const [emissor, setEmissor] = useState<EmissorFacturacaoView | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  const carregarEmissor = useCallback(async () => {
    try {
      setEmissor((await servico.configuracao()).emissor);
      setErro(null);
    } catch (e) {
      setErro(formatApiError(e, "Não foi possível carregar a configuração da facturação."));
    }
  }, [servico]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carrega a configuração ao abrir a página.
    void carregarEmissor();
  }, [carregarEmissor]);

  const semCredenciais = emissor !== null && !emissor.credenciais_validas;

  return (
    <div className="space-y-6">
      <PageBreadcrumb pageTitle={modo === "spuri" ? "Facturação do Spuri" : "Facturação"} />

      {erro && <Alert variant="error" title="Erro" message={erro} />}

      {semCredenciais && (
        <Alert
          variant="warning"
          title={emissor?.credenciais_configuradas ? "Credenciais de outro ambiente" : "Credenciais Ulemo por configurar"}
          message={
            emissor?.credenciais_configuradas
              ? "As credenciais guardadas são de outro ambiente (por exemplo, de teste) e não são usadas aqui. Guarde as credenciais deste ambiente."
              : podeConfigurar
                ? "Sem as credenciais do Ulemo, os documentos não são emitidos. Abra «Configuração» para as guardar."
                : "A academia ainda não configurou as credenciais do Ulemo, por isso os documentos não são emitidos."
          }
        />
      )}

      <div className="flex gap-2 border-b border-gray-200 dark:border-white/[0.05]">
        {(["documentos", "configuracao"] as const).map((a) => (
          <button
            key={a}
            type="button"
            onClick={() => setAba(a)}
            className={`-mb-px border-b-2 px-4 py-2 text-sm font-medium ${aba === a ? "border-brand-500 text-brand-600 dark:text-brand-400" : "border-transparent text-gray-500 hover:text-gray-800 dark:text-gray-400"}`}
          >
            {a === "documentos" ? "Documentos" : "Configuração"}
          </button>
        ))}
      </div>

      {aba === "documentos" ? (
        <Documentos modo={modo} servico={servico} emissor={emissor} podeGerir={podeGerir} podeConfigurar={podeConfigurar} />
      ) : (
        <Configuracao modo={modo} servico={servico} emissor={emissor} podeConfigurar={podeConfigurar} onMudou={carregarEmissor} />
      )}
    </div>
  );
}

// ─── Documentos ────────────────────────────────────────────────────────────

function Documentos({ modo, servico, emissor, podeGerir, podeConfigurar }: { modo: "spuri" | "academia"; servico: Servico; emissor: EmissorFacturacaoView | null; podeGerir: boolean; podeConfigurar: boolean }) {
  const [filtro, setFiltro] = useState<FiltroDocumentosFacturacao>({});
  const [pagina, setPagina] = useState(1);
  const [lista, setLista] = useState<{ documentos: DocumentoFacturacao[]; total: number } | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState<string | null>(null);
  const [credito, setCredito] = useState<DocumentoFacturacao | null>(null);

  const carregar = useCallback(async () => {
    setCarregando(true);
    try {
      setLista(await servico.listar({ ...filtro, limite: POR_PAGINA, deslocamento: (pagina - 1) * POR_PAGINA }));
      setErro(null);
    } catch (e) {
      setErro(formatApiError(e, "Não foi possível carregar os documentos."));
    } finally {
      setCarregando(false);
    }
  }, [servico, filtro, pagina]);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  async function baixar(d: DocumentoFacturacao) {
    setOcupado(d.id);
    setErro(null);
    try {
      baixarBlob(await servico.baixarPdf(d.id), `${d.numero ?? d.tipo}.pdf`);
    } catch (e) {
      setErro(formatApiError(e, "Não foi possível baixar o PDF."));
    } finally {
      setOcupado(null);
    }
  }

  async function emitir(d: DocumentoFacturacao) {
    setOcupado(d.id);
    setErro(null);
    setAviso(null);
    try {
      const r = (await servico.emitir(d.id)).documento;
      setAviso(r.estado === "emitido" ? `Documento ${r.numero} emitido.` : `O documento ficou em «${ESTADO[r.estado].texto}». ${ajudaDoEstado(r, emissor?.modo_sem_credenciais) ?? ""}`);
      await carregar();
    } catch (e) {
      setErro(formatApiError(e, "Não foi possível emitir o documento."));
    } finally {
      setOcupado(null);
    }
  }

  const totalPaginas = Math.max(1, Math.ceil((lista?.total ?? 0) / POR_PAGINA));

  return (
    <section className="space-y-4 rounded-2xl border border-gray-200 bg-white p-5 dark:border-white/[0.05] dark:bg-white/[0.03]">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <Label>Tipo</Label>
          <select className={SELECT} value={filtro.tipo ?? ""} onChange={(e) => { setPagina(1); setFiltro({ ...filtro, tipo: e.target.value as TipoDocumentoFacturacao | "" }); }}>
            <option value="">Todos</option>
            {(Object.keys(NOME_TIPO) as TipoDocumentoFacturacao[]).map((t) => <option key={t} value={t}>{NOME_TIPO[t]}</option>)}
          </select>
        </div>
        <div>
          <Label>Estado</Label>
          <select className={SELECT} value={filtro.estado ?? ""} onChange={(e) => { setPagina(1); setFiltro({ ...filtro, estado: e.target.value as EstadoDocumentoFacturacao | "" }); }}>
            <option value="">Todos</option>
            {(Object.keys(ESTADO) as EstadoDocumentoFacturacao[]).filter((s) => s !== "emitindo").map((s) => <option key={s} value={s}>{ESTADO[s].texto}</option>)}
          </select>
        </div>
        {modo === "spuri" && (
          <>
            <div>
              <Label>Código da academia</Label>
              <InputField value={filtro.codigo_academia ?? ""} placeholder="Todas" onChange={(e) => { setPagina(1); setFiltro({ ...filtro, codigo_academia: e.target.value.trim() }); }} />
            </div>
            <div>
              <Label>Cópia de segurança</Label>
              <select className={SELECT} value={filtro.backup_estado ?? ""} onChange={(e) => { setPagina(1); setFiltro({ ...filtro, backup_estado: e.target.value as FiltroDocumentosFacturacao["backup_estado"] }); }}>
                <option value="">Todas</option>
                <option value="pendente">Pendente</option>
                <option value="guardado">Guardada</option>
                <option value="falhou">Falhou</option>
              </select>
            </div>
          </>
        )}
      </div>

      {aviso && <Alert variant="success" title="Feito" message={aviso} />}
      {erro && <Alert variant="error" title="Erro" message={erro} />}

      {carregando && !lista ? (
        <LoadingState label="Carregando documentos..." />
      ) : !lista || lista.documentos.length === 0 ? (
        <EmptyState title="Nenhum documento" description="Os recibos aparecem aqui sozinhos, depois de cada pagamento confirmado." />
      ) : (
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                {["Documento", "Cliente", "Valor", "Estado", "Data", "Ações"].map((h) => (
                  <TableCell key={h} isHeader className="px-3 py-3 text-start text-xs font-medium uppercase text-gray-500">{h}</TableCell>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {lista.documentos.map((d) => {
                const ajuda = ajudaDoEstado(d, emissor?.modo_sem_credenciais);
                // Só o emissor age sobre o documento: a academia não emite nem credita o que o Spuri lhe emitiu.
                const doEmissor = modo === "spuri" || d.emissor_tipo === "academia";
                const podeNC = doEmissor && podeConfigurar && d.estado === "emitido" && (d.tipo === "FT" || d.tipo === "FR");
                return (
                  <TableRow key={d.id}>
                    <TableCell className="px-3 py-3 text-sm text-gray-800 dark:text-white/90">
                      <p className="font-medium">{NOME_TIPO[d.tipo]} {d.numero ?? ""}</p>
                      <p className="text-xs text-gray-500">{d.descricao}</p>
                      {modo === "academia" && d.emissor_tipo === "spuri" && <p className="text-xs text-gray-500">Emitido pelo Spuri</p>}
                      {modo === "spuri" && <p className="text-xs text-gray-500">Academia {d.codigo_academia}</p>}
                      {ajuda && <p className="mt-1 max-w-md text-xs text-amber-700 dark:text-amber-300">{ajuda}</p>}
                      {d.estado === "emitido" && d.tipo === "NC" && d.causa_nc && <p className="text-xs text-gray-500">Causa: {d.causa_nc}</p>}
                      {d.estado === "emitido" && (d.total_creditado ?? 0) > 0 && <p className="text-xs text-gray-500">Creditado: {money(d.total_creditado ?? 0)}</p>}
                      {d.estado === "emitido" && d.email_estado === "sem_email_verificado" && <p className="text-xs text-gray-500">Sem e-mail verificado: não foi enviado por e-mail.</p>}
                      {d.estado === "emitido" && modo === "spuri" && d.backup_estado === "falhou" && <p className="text-xs text-red-600">A cópia de segurança falhou.</p>}
                    </TableCell>
                    <TableCell className="px-3 py-3 text-sm text-gray-700 dark:text-gray-300">
                      {d.cliente_nome}
                      <p className="text-xs text-gray-500">NIF {d.cliente_nif}</p>
                    </TableCell>
                    <TableCell className="px-3 py-3 text-sm font-medium text-gray-800 dark:text-white/90">{money(d.valor)}</TableCell>
                    <TableCell className="px-3 py-3"><Badge color={ESTADO[d.estado].cor} size="sm">{ESTADO[d.estado].texto}</Badge></TableCell>
                    <TableCell className="px-3 py-3 text-sm text-gray-700 dark:text-gray-300">{dt(d.emitido_em ?? d.criado_em)}</TableCell>
                    <TableCell className="px-3 py-3">
                      <div className="flex flex-wrap gap-2">
                        {d.estado === "emitido" && <Button size="sm" variant="outline" disabled={ocupado === d.id} onClick={() => baixar(d)}>PDF</Button>}
                        {doEmissor && podeGerir && (d.estado === "sem_credenciais" || d.estado === "falhou" || d.estado === "incerto") && (
                          <Button size="sm" variant="outline" acao disabled={ocupado === d.id} onClick={() => emitir(d)}>{ocupado === d.id ? "Emitindo..." : "Emitir"}</Button>
                        )}
                        {podeNC && <Button size="sm" variant="outline" acao onClick={() => setCredito(d)}>Nota de crédito</Button>}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}

      <PaginacaoSetas paginaAtual={pagina} totalPaginas={totalPaginas} total={lista?.total ?? 0} porPagina={POR_PAGINA} onChange={setPagina} />

      {credito && (
        <NotaCreditoModal
          documento={credito}
          servico={servico}
          onClose={() => setCredito(null)}
          onFeito={async (n) => { setCredito(null); setAviso(`Nota de crédito ${n} emitida.`); await carregar(); }}
        />
      )}
    </section>
  );
}

function NotaCreditoModal({ documento, servico, onClose, onFeito }: { documento: DocumentoFacturacao; servico: Servico; onClose: () => void; onFeito: (numero: string) => Promise<void> }) {
  const restante = Math.max(0, Math.round((documento.valor - (documento.total_creditado ?? 0)) * 100) / 100);
  const [valor, setValor] = useState(String(restante).replace(".", ","));
  const [motivo, setMotivo] = useState<MotivoNotaCredito>("RTF");
  const [causa, setCausa] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function enviar() {
    setErro(null);
    const v = lerValor(valor, "Valor", { gratuito: false });
    if (v.erro !== undefined) return setErro(v.erro);
    if (v.valor > restante) return setErro(`O valor passa do que ainda se pode creditar (${money(restante)}).`);
    if (!causa.trim()) return setErro("Escreva a causa.");
    setEnviando(true);
    try {
      const r = (await servico.emitirNotaCredito(documento.id, { valor: v.valor, motivo, causa: causa.trim() })).documento;
      await onFeito(r.numero ?? "");
    } catch (e) {
      setErro(formatApiError(e, "Não foi possível emitir a nota de crédito."));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Subtela isOpen onClose={onClose} className="max-w-lg p-6">
      <h3 className="text-lg font-semibold text-gray-800 dark:text-white/90">Nota de crédito</h3>
      <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
        Sobre {NOME_TIPO[documento.tipo]} {documento.numero} ({money(documento.valor)}). Ainda se pode creditar {money(restante)}. Um documento emitido nunca se edita: corrige-se com uma nota de crédito.
      </p>
      <div className="mt-4 space-y-4">
        <div>
          <Label>Valor a creditar (Kz)</Label>
          <InputField value={valor} inputMode="decimal" onChange={(e) => setValor(e.target.value)} />
        </div>
        <div>
          <Label>Motivo</Label>
          <select className={SELECT} value={motivo} onChange={(e) => setMotivo(e.target.value as MotivoNotaCredito)}>
            <option value="RTF">Rectificação (parte do valor, ou correção)</option>
            <option value="ANL">Anulação</option>
          </select>
        </div>
        <div>
          <Label>Causa (até 60 caracteres)</Label>
          <InputField value={causa} onChange={(e) => setCausa(e.target.value.slice(0, 60))} placeholder="Ex.: desconto concedido" />
        </div>
        {erro && <p className="text-sm text-red-600 dark:text-red-400">{erro}</p>}
        <div className="flex justify-end gap-3">
          <Button variant="outline" onClick={onClose} disabled={enviando}>Cancelar</Button>
          <Button acao onClick={enviar} disabled={enviando}>{enviando ? "Emitindo..." : "Emitir nota de crédito"}</Button>
        </div>
      </div>
    </Subtela>
  );
}

// ─── Configuração ──────────────────────────────────────────────────────────

function Configuracao({ modo, servico, emissor, podeConfigurar, onMudou }: { modo: "spuri" | "academia"; servico: Servico; emissor: EmissorFacturacaoView | null; podeConfigurar: boolean; onMudou: () => Promise<void> }) {
  const [chaveDist, setChaveDist] = useState("");
  const [chaveCom, setChaveCom] = useState("");
  const [estab, setEstab] = useState("SEDE");
  const [idUtil, setIdUtil] = useState("0");
  const [modoSem, setModoSem] = useState<ModoSemCredenciais>("manual");
  const [imposto, setImposto] = useState<ImpostoFacturacao>("ISE");
  const [motivo, setMotivo] = useState("");
  const [grupo, setGrupo] = useState("SE");
  const [ocupado, setOcupado] = useState<"credenciais" | "config" | "remover" | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const { confirmar, dialogo } = useConfirmacao();

  useEffect(() => {
    if (!emissor) return;
    setModoSem(emissor.modo_sem_credenciais);
    setImposto(emissor.imposto_codigo);
    setMotivo(emissor.motivo_isencao ?? "");
    setGrupo(emissor.grupo_artigo);
    setEstab(emissor.numero_estabelecimento || "SEDE");
    setIdUtil(String(emissor.id_utilizador ?? 0));
  }, [emissor]);

  async function guardarCredenciais() {
    setErro(null);
    setAviso(null);
    const id = Number(idUtil);
    if (!Number.isInteger(id) || id < 0) return setErro("O identificador do utilizador deve ser um número inteiro, zero ou maior.");
    setOcupado("credenciais");
    try {
      await servico.salvarCredenciais({ chave_distribuidor: chaveDist.trim(), chave_comerciante: chaveCom.trim(), numero_estabelecimento: estab.trim() || "SEDE", id_utilizador: id });
      setChaveDist("");
      setChaveCom("");
      setAviso("Credenciais validadas no Ulemo e guardadas.");
      await onMudou();
    } catch (e) {
      setErro(formatApiError(e, "Não foi possível guardar as credenciais."));
    } finally {
      setOcupado(null);
    }
  }

  async function remover() {
    if (!(await confirmar({ titulo: "Remover credenciais do Ulemo", mensagem: "Os documentos já emitidos ficam, mas novos documentos deixam de ser emitidos.", confirmar: "Remover", perigo: true }))) return;
    setErro(null);
    setAviso(null);
    setOcupado("remover");
    try {
      await servico.removerCredenciais();
      setAviso("Credenciais removidas.");
      await onMudou();
    } catch (e) {
      setErro(formatApiError(e, "Não foi possível remover as credenciais."));
    } finally {
      setOcupado(null);
    }
  }

  async function guardarConfiguracao() {
    setErro(null);
    setAviso(null);
    setOcupado("config");
    try {
      await servico.salvarConfiguracao({ modo_sem_credenciais: modoSem, imposto_codigo: imposto, motivo_isencao: imposto === "ISE" ? motivo.trim().toUpperCase() : "", grupo_artigo: grupo.trim().toUpperCase() });
      setAviso("Configuração guardada.");
      await onMudou();
    } catch (e) {
      setErro(formatApiError(e, "Não foi possível guardar a configuração."));
    } finally {
      setOcupado(null);
    }
  }

  if (!emissor) return <LoadingState label="Carregando configuração..." />;
  const desativado = !podeConfigurar;

  return (
    <div className="space-y-6">
      {dialogo}
      {aviso && <Alert variant="success" title="Feito" message={aviso} />}
      {erro && <Alert variant="error" title="Erro" message={erro} />}
      {desativado && <Alert variant="info" title="Só consulta" message="As credenciais, as regras fiscais e as notas de crédito são da conta da academia." />}

      <section className="space-y-4 rounded-2xl border border-gray-200 bg-white p-5 dark:border-white/[0.05] dark:bg-white/[0.03]">
        <h3 className="text-lg font-semibold text-gray-800 dark:text-white/90">Credenciais do Ulemo</h3>
        <p className="text-sm text-gray-500 dark:text-gray-400">
          O Ulemo emite as facturas e os recibos {modo === "spuri" ? "que o Spuri envia às academias" : "que a sua instituição envia a estudantes e encarregados"}. As chaves são verificadas no Ulemo antes de guardadas, ficam cifradas e nunca voltam a aparecer aqui.
        </p>
        {emissor.credenciais_configuradas ? (
          <div className="rounded-lg bg-gray-50 p-3 text-sm text-gray-700 dark:bg-white/[0.03] dark:text-gray-300">
            <p><b>Chave do distribuidor:</b> {emissor.chave_distribuidor}</p>
            <p><b>Chave do comerciante:</b> {emissor.chave_comerciante}</p>
            <p><b>Estabelecimento:</b> {emissor.numero_estabelecimento}</p>
            <p><b>Ambiente:</b> {emissor.ambiente === "production" ? "Produção" : "Teste"}{!emissor.credenciais_validas && " (não é o ambiente atual: não está a ser usado)"}</p>
          </div>
        ) : (
          <p className="text-sm text-amber-700 dark:text-amber-300">Ainda não há credenciais guardadas.</p>
        )}
        {!desativado && (
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label>Chave do distribuidor</Label>
              <InputField type="password" value={chaveDist} onChange={(e) => setChaveDist(e.target.value)} placeholder={emissor.credenciais_configuradas ? "Escreva para substituir" : ""} />
            </div>
            <div>
              <Label>Chave do comerciante</Label>
              <InputField type="password" value={chaveCom} onChange={(e) => setChaveCom(e.target.value)} placeholder={emissor.credenciais_configuradas ? "Escreva para substituir" : ""} />
            </div>
            <div>
              <Label>Número do estabelecimento</Label>
              <InputField value={estab} onChange={(e) => setEstab(e.target.value)} />
            </div>
            <div>
              <Label>Identificador do utilizador no Ulemo</Label>
              <InputField inputMode="numeric" value={idUtil} onChange={(e) => setIdUtil(e.target.value)} />
            </div>
          </div>
        )}
        {!desativado && (
          <div className="flex flex-wrap gap-3">
            <Button acao disabled={ocupado !== null || !chaveDist.trim() || !chaveCom.trim()} onClick={guardarCredenciais}>{ocupado === "credenciais" ? "Verificando..." : "Verificar e guardar"}</Button>
            {emissor.credenciais_configuradas && <Button variant="outline" acao disabled={ocupado !== null} onClick={remover}>Remover credenciais</Button>}
          </div>
        )}
        <p className="text-xs text-gray-500 dark:text-gray-400">O Ulemo não tem ambiente de testes: a primeira emissão em produção é fiscal. Acompanhe-a e confira o documento no painel do Ulemo.</p>
      </section>

      <section className="space-y-4 rounded-2xl border border-gray-200 bg-white p-5 dark:border-white/[0.05] dark:bg-white/[0.03]">
        <h3 className="text-lg font-semibold text-gray-800 dark:text-white/90">Quando faltam credenciais</h3>
        <p className="text-sm text-gray-500 dark:text-gray-400">O que fazer com o recibo de um pagamento confirmado enquanto as credenciais não estão configuradas.</p>
        <div className="space-y-3">
          {([
            ["manual", "Esperar por mim (recomendado)", "Exemplo: o pagamento de hoje fica sem recibo. Só quando você configurar as credenciais e carregar em «Emitir» é que o recibo sai, com a data de então."],
            ["automatico", "Emitir sozinho depois", "Exemplo: o pagamento de hoje fica à espera; assim que você guardar as credenciais, o recibo é emitido sozinho, com a data em que forem guardadas."],
          ] as const).map(([valor, titulo, texto]) => (
            <label key={valor} className="flex cursor-pointer items-start gap-3 rounded-lg border border-gray-200 p-3 dark:border-white/[0.08]">
              <input type="radio" name="modo-sem-credenciais" className="mt-1" checked={modoSem === valor} disabled={desativado} onChange={() => setModoSem(valor)} />
              <span>
                <span className="block text-sm font-medium text-gray-800 dark:text-white/90">{titulo}</span>
                <span className="block text-sm text-gray-500 dark:text-gray-400">{texto}</span>
              </span>
            </label>
          ))}
        </div>
      </section>

      <section className="space-y-4 rounded-2xl border border-gray-200 bg-white p-5 dark:border-white/[0.05] dark:bg-white/[0.03]">
        <h3 className="text-lg font-semibold text-gray-800 dark:text-white/90">Regras fiscais</h3>
        <p className="text-sm text-gray-500 dark:text-gray-400">Os valores iniciais precisam de confirmação do seu contabilista ou do suporte do Ulemo. Mude-os aqui se forem outros.</p>
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <Label>Imposto</Label>
            <select className={SELECT} value={imposto} disabled={desativado} onChange={(e) => setImposto(e.target.value as ImpostoFacturacao)}>
              {(Object.keys(NOME_IMPOSTO) as ImpostoFacturacao[]).map((i) => <option key={i} value={i}>{NOME_IMPOSTO[i]}</option>)}
            </select>
          </div>
          <div>
            <Label>Motivo de isenção</Label>
            <InputField value={imposto === "ISE" ? motivo : ""} disabled={desativado || imposto !== "ISE"} placeholder="Ex.: M11" onChange={(e) => setMotivo(e.target.value)} />
          </div>
          <div>
            <Label>Grupo do artigo</Label>
            <InputField value={grupo} disabled={desativado} placeholder="Ex.: SE" onChange={(e) => setGrupo(e.target.value)} />
          </div>
        </div>
        {!desativado && <Button acao disabled={ocupado !== null} onClick={guardarConfiguracao}>{ocupado === "config" ? "Guardando..." : "Guardar configuração"}</Button>}
      </section>
    </div>
  );
}

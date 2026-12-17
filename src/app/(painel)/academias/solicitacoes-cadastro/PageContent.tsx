// src/app/(painel)/academias/solicitacoes-cadastro/PageContent.tsx
//
// Tarefa 53 (back-end Tarefa 150) — solicitações de cadastro de academia (cadastro independente).
// O administrador FPP aprova (a academia nasce ativa, com a senha que quem pediu definiu) ou
// reprova (com motivo). O motivo é pedido numa subtela, nunca em modal. O servidor decide quem
// pode: outros administradores recebem 403.
"use client";

import { useCallback, useEffect, useState } from "react";
import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import Alert from "@/components/ui/alert/Alert";
import Button from "@/components/ui/button/Button";
import { Subtela } from "@/components/ui/subtela";
import { useUserType } from "@/hooks/useRoutePermission";
import { solicitacoesCadastroService, type SolicitacaoCadastroAcademia } from "@/lib/api/solicitacoes-cadastro-service";
import { formatApiError } from "@/lib/api/client";
import { baixarBlob, formatarDataHora } from "@/components/avaliacoes/GuiaAvaliacaoFinalAcademia";

const FILTROS = [
  { valor: "pendente", rotulo: "Pendentes" },
  { valor: "aprovada", rotulo: "Aprovadas" },
  { valor: "reprovada", rotulo: "Reprovadas" },
  { valor: "", rotulo: "Todas" },
];

export default function SolicitacoesCadastroPageContent() {
  const { isAdmin, loading: loadingUser } = useUserType();
  const [filtro, setFiltro] = useState("pendente");
  const [itens, setItens] = useState<SolicitacaoCadastroAcademia[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [mensagem, setMensagem] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState<string | null>(null);
  const [aReprovar, setAReprovar] = useState<SolicitacaoCadastroAcademia | null>(null);
  const [motivo, setMotivo] = useState("");
  const [erroMotivo, setErroMotivo] = useState<string | null>(null);

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro(null);
    try {
      setItens((await solicitacoesCadastroService.listar(filtro || undefined)).data ?? []);
    } catch (e) {
      setErro(formatApiError(e, "Não foi possível carregar as solicitações de cadastro."));
    } finally {
      setCarregando(false);
    }
  }, [filtro]);

  useEffect(() => {
    if (isAdmin) void carregar();
  }, [isAdmin, carregar]);

  const aprovar = async (s: SolicitacaoCadastroAcademia) => {
    setOcupado(s.id);
    setErro(null);
    setMensagem(null);
    try {
      const r = await solicitacoesCadastroService.aprovar(s.id);
      setMensagem(`${s.nome} aprovada. Código da instituição: ${r.codigo_academia}.`);
      await carregar();
    } catch (e) {
      setErro(formatApiError(e, "Não foi possível aprovar a solicitação."));
      await carregar();
    } finally {
      setOcupado(null);
    }
  };

  const reprovar = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!aReprovar) return;
    if (motivo.trim().length < 5) {
      setErroMotivo("Explique o motivo (mínimo de 5 caracteres): ele é enviado à instituição.");
      return;
    }
    setOcupado(aReprovar.id);
    setErroMotivo(null);
    try {
      await solicitacoesCadastroService.reprovar(aReprovar.id, motivo.trim());
      setMensagem(`${aReprovar.nome} reprovada. A instituição foi avisada por e-mail.`);
      setAReprovar(null);
      setMotivo("");
      await carregar();
    } catch (e) {
      setErroMotivo(formatApiError(e, "Não foi possível reprovar a solicitação."));
    } finally {
      setOcupado(null);
    }
  };

  const baixar = async (s: SolicitacaoCadastroAcademia) => {
    setErro(null);
    try {
      baixarBlob(await solicitacoesCadastroService.baixarDocumento(s.id), `documento-${s.nif}.pdf`);
    } catch (e) {
      setErro(formatApiError(e, "Não foi possível baixar o documento."));
    }
  };

  if (loadingUser) return <p className="text-sm text-gray-500">Carregando…</p>;
  if (!isAdmin) return <p className="text-sm text-gray-600 dark:text-gray-300">Esta página é dos administradores do Spuri.</p>;

  return (
    <div>
      <PageBreadcrumb pageTitle="Solicitações de cadastro" />
      <div className="space-y-5 rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03] lg:p-6">
        <p className="max-w-3xl text-sm text-gray-600 dark:text-gray-300">
          Pedidos de cadastro feitos pela página independente. Aprovar cria a academia já ativa, com a senha que a própria instituição definiu; reprovar exige um motivo, que é enviado por e-mail. Só o administrador FPP decide.
        </p>
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filtro por estado">
          {FILTROS.map((f) => (
            <button
              key={f.valor || "todas"}
              type="button"
              role="tab"
              aria-selected={filtro === f.valor}
              onClick={() => setFiltro(f.valor)}
              className={`rounded-full border px-3 py-1 text-sm transition ${filtro === f.valor ? "border-brand-500 bg-brand-50 text-brand-700 dark:bg-brand-500/10 dark:text-brand-300" : "border-gray-200 text-gray-600 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"}`}
            >
              {f.rotulo}
            </button>
          ))}
        </div>

        {mensagem && <Alert variant="success" title="Feito" message={mensagem} />}
        {erro && <Alert variant="error" title="Erro" message={erro} />}

        {carregando ? (
          <p className="text-sm text-gray-500">Carregando…</p>
        ) : itens.length === 0 ? (
          <p className="rounded-lg border border-dashed border-gray-300 p-6 text-center text-sm text-gray-500 dark:border-gray-700">Nenhuma solicitação neste filtro.</p>
        ) : (
          <ul className="space-y-3">
            {itens.map((s) => (
              <li key={s.id} className="rounded-xl border border-gray-200 p-4 dark:border-gray-800">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold text-gray-800 dark:text-white/90">{s.nome}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      {s.nivel === "superior" ? "Ensino superior" : "Escola"} · {s.type === "public" ? "Pública" : "Privada"} · NIF {s.nif} · {s.provincia}
                    </p>
                    <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
                      {s.endereco} · {s.email}{s.telefone ? ` · ${s.telefone}` : ""}
                    </p>
                    <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">Recebida em {formatarDataHora(s.criada_em)}</p>
                    {s.status === "aprovada" && <p className="mt-1 text-xs text-green-700 dark:text-green-400">Aprovada · código {s.codigo_academia}</p>}
                    {s.status === "reprovada" && <p className="mt-1 text-xs text-red-700 dark:text-red-400">Reprovada: {s.motivo_reprovacao}</p>}
                  </div>
                  {s.status === "pendente" && (
                    <div className="flex flex-wrap gap-2">
                      {s.documento_nif_anexado && <Button size="sm" variant="outline" onClick={() => baixar(s)}>Documento</Button>}
                      <Button size="sm" disabled={ocupado === s.id} onClick={() => aprovar(s)}>{ocupado === s.id ? "Aprovando…" : "Aprovar"}</Button>
                      <Button size="sm" variant="danger" disabled={ocupado === s.id} onClick={() => { setErroMotivo(null); setMotivo(""); setAReprovar(s); }}>Reprovar</Button>
                    </div>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <Subtela isOpen={aReprovar !== null} onClose={() => setAReprovar(null)} titulo={aReprovar ? `Reprovar ${aReprovar.nome}` : undefined} voltarPara="solicitações">
        <form onSubmit={reprovar} className="max-w-xl space-y-4">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300" htmlFor="motivo-reprovacao">Motivo da reprovação *</label>
          <textarea
            id="motivo-reprovacao"
            value={motivo}
            onChange={(e) => setMotivo(e.target.value)}
            rows={4}
            maxLength={500}
            className="w-full rounded-lg border border-gray-300 bg-transparent px-4 py-2.5 text-sm text-gray-800 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:text-white/90"
          />
          <p className="text-xs text-gray-500 dark:text-gray-400">O motivo é enviado por e-mail à instituição, que pode corrigir e pedir de novo.</p>
          {erroMotivo && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-400">{erroMotivo}</p>}
          <div className="flex justify-end gap-3">
            <Button size="sm" variant="outline" type="button" onClick={() => setAReprovar(null)}>Cancelar</Button>
            <Button size="sm" variant="danger" type="submit" disabled={ocupado !== null}>Reprovar</Button>
          </div>
        </form>
      </Subtela>
    </div>
  );
}

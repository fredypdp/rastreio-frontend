"use client";

import Link from "next/link";
import React, { useEffect, useState } from "react";
import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import Button from "@/components/ui/button/Button";
import SearchableSelect from "@/components/form/SearchableSelect";
import ReenviarCredenciaisEncarregado from "./ReenviarCredenciaisEncarregado";
import { consultasService } from "@/lib/api";
import { useUserType } from "@/hooks/useRoutePermission";
import { formatApiError } from "@/lib/api/client";
import { encarregadosService, type FiltrosDeEncarregados, type PaginaDeEncarregados } from "@/lib/api/encarregados-service";
import { textoDoDocumento } from "@/lib/documento-identificacao";

const CAMPO = "h-11 rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90";

/** Página "Encarregados" (Parte 15): a academia vê os ligados a ela; o administrador, todos. */
export default function ListaEncarregados() {
  const { user } = useUserType();
  const admin = user?.tipo === "admin";
  const [filtros, setFiltros] = useState<FiltrosDeEncarregados>({ vinculo: "atuais", page: 1 });
  const [busca, setBusca] = useState("");
  const [dados, setDados] = useState<PaginaDeEncarregados | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [academias, setAcademias] = useState<{ value: string; label: string }[]>([]);
  const [versao, setVersao] = useState(0);

  useEffect(() => {
    if (!admin) return;
    let cancelado = false;
    consultasService.listarAcademias()
      .then((r) => { if (!cancelado) setAcademias(r.academias.map((a) => ({ value: a.codigo_academia, label: `${a.nome} (${a.codigo_academia})` }))); })
      .catch(() => {}); // sem a lista, os outros filtros continuam a funcionar
    return () => { cancelado = true; };
  }, [admin]);

  useEffect(() => {
    if (!user) return;
    let cancelado = false; // um filtro novo descarta a resposta do anterior
    encarregadosService.listar(admin, admin ? { ...filtros, vinculo: undefined } : { ...filtros, documento: "" })
      .then((resposta) => { if (!cancelado) { setErro(null); setDados(resposta); } })
      .catch((e) => { if (!cancelado) setErro(formatApiError(e, "Não foi possível carregar os encarregados.")); });
    return () => { cancelado = true; };
  }, [admin, filtros, user, versao]);

  const paginas = dados ? Math.max(1, Math.ceil(dados.total / dados.limit)) : 1;
  const pagina = filtros.page ?? 1;

  return (
    <div className="space-y-5">
      <PageBreadcrumb pageTitle="Encarregados" />
      <form className="flex flex-wrap gap-3" onSubmit={(e) => { e.preventDefault(); setFiltros((f) => ({ ...f, busca: busca.trim(), page: 1 })); }}>
        <input aria-label="Procurar encarregado" className={`${CAMPO} min-w-60 flex-1`} value={busca} onChange={(e) => setBusca(e.target.value)}
          placeholder="Nome, telefone, e-mail, BI ou passaporte" />
        {admin && (
          <div className="min-w-64">
            <SearchableSelect inputId="filtro-academia" placeholder="Todas as instituições" isClearable options={academias} value={filtros.academia ?? ""}
              onChange={(academia) => setFiltros((f) => ({ ...f, academia, page: 1 }))} />
          </div>
        )}
        {admin ? (
          <select aria-label="Documento" className={CAMPO} value={filtros.documento ?? ""}
            onChange={(e) => setFiltros((f) => ({ ...f, documento: e.target.value as FiltrosDeEncarregados["documento"], page: 1 }))}>
            <option value="">Todos os documentos</option>
            <option value="completo">Documento completo</option>
            <option value="incompleto">Documento incompleto</option>
          </select>
        ) : (
          <select aria-label="Vínculo" className={CAMPO} value={filtros.vinculo}
            onChange={(e) => setFiltros((f) => ({ ...f, vinculo: e.target.value as FiltrosDeEncarregados["vinculo"], page: 1 }))}>
            <option value="atuais">Atuais</option>
            <option value="anteriores">Anteriores</option>
            <option value="todos">Todos</option>
          </select>
        )}
        <Button size="sm" type="submit">Procurar</Button>
      </form>

      {erro && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{erro}</p>}
      {!dados && !erro && <p className="text-sm text-gray-500">Carregando…</p>}
      {dados && dados.data.length === 0 && <p className="text-sm text-gray-500 dark:text-gray-400">Nenhum encarregado encontrado.</p>}

      {dados && dados.data.length > 0 && (
        <ul className="divide-y divide-gray-100 rounded-2xl border border-gray-200 bg-white dark:divide-gray-800 dark:border-gray-800 dark:bg-white/[0.03]">
          {dados.data.map((e) => (
            <li key={e.codigo} className="flex flex-wrap items-start justify-between gap-2 p-4">
              <Link href={`/estudantes/encarregados/${encodeURIComponent(e.codigo)}`} className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-2 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800/40">
                <span>
                  <span className="block font-medium text-gray-900 dark:text-white">{e.nome}</span>
                  <span className="text-xs text-gray-500 dark:text-gray-400">{e.codigo}{e.telefone ? ` · ${e.telefone}` : ""}</span>
                </span>
                <span className="text-right text-xs text-gray-600 dark:text-gray-300">
                  {e.vinculo === "anterior" ? "Vínculo anterior" : (
                    <>
                      <span className="block">{textoDoDocumento(e.documento)}</span>
                      <span>{e.total_educandos ?? 0} educando(s) · {e.status}{e.deve_alterar_senha ? " · credenciais pendentes" : ""}</span>
                    </>
                  )}
                </span>
              </Link>
              {e.deve_alterar_senha && e.pode_reenviar_credenciais && e.id && (
                <ReenviarCredenciaisEncarregado id={e.id} nome={e.nome} onFeito={() => setVersao((v) => v + 1)} />
              )}
            </li>
          ))}
        </ul>
      )}

      {paginas > 1 && (
        <div className="flex items-center justify-end gap-3 text-sm text-gray-600 dark:text-gray-300">
          <Button size="sm" variant="outline" disabled={pagina <= 1} onClick={() => setFiltros((f) => ({ ...f, page: pagina - 1 }))}>Anterior</Button>
          <span>{pagina} de {paginas}</span>
          <Button size="sm" variant="outline" disabled={pagina >= paginas} onClick={() => setFiltros((f) => ({ ...f, page: pagina + 1 }))}>Seguinte</Button>
        </div>
      )}

    </div>
  );
}

"use client";

import React, { useCallback, useEffect, useState } from "react";
import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import BotaoVoltar from "@/components/common/BotaoVoltar";
import Button from "@/components/ui/button/Button";
import { useUserType } from "@/hooks/useRoutePermission";
import { encarregadoService } from "@/lib/api";
import { formatApiError } from "@/lib/api/client";
import { encarregadosService, type EncarregadoDetalhe } from "@/lib/api/encarregados-service";
import { textoDoDocumento } from "@/lib/documento-identificacao";

const SECAO = "rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-white/[0.03]";

const data = (v?: string | null) => (v ? new Date(v).toLocaleDateString("pt-PT") : "-");

function Item({ rotulo, valor }: { rotulo: string; valor?: string | null }) {
  return (
    <div>
      <p className="text-xs text-gray-500 dark:text-gray-400">{rotulo}</p>
      <p className="text-sm text-gray-800 dark:text-white/90">{valor || "-"}</p>
    </div>
  );
}

/** Perfil de um encarregado (Parte 15). O que a API não devolve (vínculo anterior) não é mostrado. */
export default function DetalheEncarregado({ codigo }: { codigo: string }) {
  const { user } = useUserType();
  const admin = user?.tipo === "admin";
  const [enc, setEnc] = useState<EncarregadoDetalhe | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [reenviando, setReenviando] = useState(false);

  const carregar = useCallback(async () => {
    if (!user) return;
    try {
      setEnc((await encarregadosService.obter(admin, codigo)).data);
    } catch (e) {
      setErro(formatApiError(e, "Não foi possível carregar o encarregado."));
    }
  }, [admin, codigo, user]);

  useEffect(() => { carregar(); }, [carregar]);

  const verDocumento = async (url: string) => {
    setErro(null);
    try {
      const blob = await encarregadosService.baixarDocumento(url);
      const link = URL.createObjectURL(blob);
      window.open(link, "_blank", "noopener,noreferrer");
      setTimeout(() => URL.revokeObjectURL(link), 60_000);
    } catch (e) {
      setErro(formatApiError(e, "Não foi possível abrir o documento."));
    }
  };

  const reenviar = async (id: string) => {
    setErro(null);
    setAviso(null);
    setReenviando(true);
    try {
      const r = await encarregadoService.reenviarCredenciais(id);
      setAviso(r.message || "Pedido de reenvio registado.");
    } catch (e) {
      setErro(formatApiError(e, "Não foi possível reenviar as credenciais."));
    } finally {
      setReenviando(false);
    }
  };

  const atual = enc && enc.vinculo !== "anterior";

  return (
    <div className="space-y-5">
      <PageBreadcrumb pageTitle="Encarregado" />
      <BotaoVoltar href="/estudantes/encarregados" destino="encarregados" />
      {erro && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{erro}</p>}
      {aviso && <p className="rounded-lg bg-green-50 p-3 text-sm text-green-700">{aviso}</p>}
      {!enc && !erro && <p className="text-sm text-gray-500">Carregando…</p>}

      {enc && (
        <>
          <section className={SECAO}>
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">{enc.nome}</h2>
            <p className="text-xs text-gray-500">{enc.codigo}</p>
            {atual ? (
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <Item rotulo="Telefone" valor={enc.telefone} />
                <Item rotulo="E-mail" valor={enc.email} />
                <Item rotulo="Data de nascimento" valor={data(enc.data_nascimento)} />
                <Item rotulo="Estado da conta" valor={enc.status} />
                <Item rotulo="Documento" valor={textoDoDocumento(enc.documento)} />
              </div>
            ) : (
              <p className="mt-3 text-sm text-amber-700 dark:text-amber-300">
                O vínculo com a sua instituição terminou: o contacto e o documento atuais deixaram de estar visíveis.
              </p>
            )}
            {atual && (
              <div className="mt-4 flex flex-wrap gap-2">
                {enc.documento?.download_url && (
                  <Button size="sm" variant="outline" onClick={() => verDocumento(enc.documento!.download_url!)}>Ver documento</Button>
                )}
                {enc.id && (
                  <Button size="sm" variant="outline" disabled={reenviando} onClick={() => reenviar(enc.id!)}>
                    {reenviando ? "A reenviar..." : "Reenviar credenciais"}
                  </Button>
                )}
              </div>
            )}
          </section>

          <section className={SECAO}>
            <h3 className="mb-3 text-sm font-semibold text-gray-800 dark:text-white">Educandos</h3>
            <ul className="divide-y divide-gray-100 dark:divide-gray-800">
              {enc.educandos.map((e) => (
                <li key={`${e.codigo_estudante}-${e.vinculado_em}`} className="py-3 text-sm">
                  <p className="font-medium text-gray-900 dark:text-white">{e.nome} <span className="text-xs text-gray-500">{e.codigo_estudante}</span></p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {e.relacao === "outro" ? e.relacao_outro : e.relacao || "Relação não informada"}
                    {` · ${data(e.vinculado_em)} – ${e.atual ? "atual" : data(e.desvinculado_em)}`}
                    {e.status ? ` · ${e.status}` : ""}
                    {e.codigo_academia ? ` · ${e.codigo_academia}` : ""}
                  </p>
                </li>
              ))}
            </ul>
          </section>

          {atual && (
            <p className="text-xs text-gray-500 dark:text-gray-400">
              O documento é da conta do encarregado e só ele pode alterá-lo, ao entrar na própria conta.
            </p>
          )}
        </>
      )}
    </div>
  );
}

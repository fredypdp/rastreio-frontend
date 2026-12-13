// src/components/avaliacoes/GuiaAvaliacaoFinalAcademia.tsx
//
// Tarefa 52 (back Tarefa 148) — guia de avaliação final do ensino superior.
// A instituição anexa o PDF que explica como faz a avaliação final. É só para
// leitura (o conteúdo não altera o cálculo) e fica disponível a qualquer
// administrador do Spuri. Cada envio é uma versão nova; as antigas continuam
// disponíveis. Formulário inline (sem modal). Só aparece para o ensino superior.
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Icon from "@/components/ui/Icon";
import { formatApiError } from "@/lib/api/client";
import { guiaAvaliacaoFinalService } from "@/lib/api";
import type { GuiaAvaliacaoFinal } from "@/types/guias-credenciais";

const TAMANHO_MAXIMO_MB = 10;

export function formatarTamanho(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function formatarDataHora(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "—" : d.toLocaleString("pt-PT", { dateStyle: "short", timeStyle: "short" });
}

export function baixarBlob(blob: Blob, nome: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nome;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export default function GuiaAvaliacaoFinalAcademia() {
  const [carregando, setCarregando] = useState(true);
  const [aplicavel, setAplicavel] = useState(false);
  const [versoes, setVersoes] = useState<GuiaAvaliacaoFinal[]>([]);
  const [erro, setErro] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState<string | null>(null);
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [baixando, setBaixando] = useState<number | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro(null);
    try {
      const r = await guiaAvaliacaoFinalService.obter();
      setAplicavel(Boolean(r.data.aplicavel));
      setVersoes(r.data.versoes ?? []);
    } catch (e) {
      setErro(formatApiError(e, "Não foi possível carregar o guia de avaliação final."));
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => { void carregar(); }, [carregar]);

  if (carregando) return null;
  if (!aplicavel && !erro) return null; // escola: o guia é só do ensino superior

  const atual = versoes[0] ?? null;

  const escolher = (f: File | null) => {
    setSucesso(null);
    setErro(null);
    if (!f) { setArquivo(null); return; }
    const pareceSerPdf = f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf");
    if (!pareceSerPdf) { setArquivo(null); setErro("Selecione um arquivo PDF."); return; }
    if (f.size > TAMANHO_MAXIMO_MB * 1024 * 1024) { setArquivo(null); setErro(`O PDF não pode passar de ${TAMANHO_MAXIMO_MB} MB.`); return; }
    setArquivo(f);
  };

  const enviar = async () => {
    if (!arquivo) return;
    setEnviando(true);
    setErro(null);
    setSucesso(null);
    try {
      const r = await guiaAvaliacaoFinalService.enviar(arquivo);
      setSucesso(`Guia enviado: versão ${r.data.versao}.`);
      setArquivo(null);
      if (inputRef.current) inputRef.current.value = "";
      await carregar();
    } catch (e) {
      setErro(formatApiError(e, "Não foi possível enviar o guia."));
    } finally {
      setEnviando(false);
    }
  };

  const baixar = async (v: GuiaAvaliacaoFinal) => {
    setBaixando(v.versao);
    setErro(null);
    try {
      baixarBlob(await guiaAvaliacaoFinalService.baixar(v.versao), `guia-avaliacao-final-v${v.versao}.pdf`);
    } catch (e) {
      setErro(formatApiError(e, "Não foi possível baixar o guia."));
    } finally {
      setBaixando(null);
    }
  };

  return (
    <section className="mb-6 rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03]" aria-labelledby="guia-af-titulo">
      <div className="flex items-start gap-3">
        <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl bg-brand-50 dark:bg-brand-900/20">
          <Icon icon="mdi:file-pdf-box" width={26} className="text-brand-500" />
        </div>
        <div className="min-w-0">
          <h3 id="guia-af-titulo" className="text-base font-semibold text-gray-900 dark:text-white">Guia de avaliação final</h3>
          <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
            Anexe o PDF que explica como a sua instituição faz a avaliação final: provas parcelares, exame final,
            recurso e o funcionamento das cadeiras. O documento é <strong>apenas para leitura</strong> — o conteúdo não
            altera o cálculo das notas — e fica disponível para os administradores do Spuri. Um novo envio cria uma
            versão nova e a mais recente passa a valer.
          </p>
        </div>
      </div>

      {erro && <p role="alert" className="mt-4 rounded-lg bg-error-50 px-3 py-2 text-sm text-error-700 dark:bg-error-500/10 dark:text-error-400">{erro}</p>}
      {sucesso && <p role="status" className="mt-4 rounded-lg bg-success-50 px-3 py-2 text-sm text-success-700 dark:bg-success-500/10 dark:text-success-400">{sucesso}</p>}

      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        <input
          ref={inputRef}
          type="file"
          accept="application/pdf,.pdf"
          onChange={(e) => escolher(e.target.files?.[0] ?? null)}
          className="block w-full text-sm text-gray-700 file:mr-3 file:rounded-lg file:border-0 file:bg-gray-100 file:px-3 file:py-2 file:text-sm file:font-medium hover:file:bg-gray-200 dark:text-gray-300 dark:file:bg-gray-800 sm:max-w-md"
          aria-label="Arquivo PDF do guia de avaliação final"
        />
        <button
          type="button"
          onClick={enviar}
          disabled={!arquivo || enviando}
          className="inline-flex items-center justify-center rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {enviando ? "Enviando…" : atual ? "Enviar nova versão" : "Enviar guia"}
        </button>
      </div>
      <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">Somente PDF, até {TAMANHO_MAXIMO_MB} MB.</p>

      {atual ? (
        <div className="mt-5">
          <h4 className="text-sm font-semibold text-gray-900 dark:text-white">Versões enviadas</h4>
          <ul className="mt-2 divide-y divide-gray-100 rounded-xl border border-gray-200 dark:divide-gray-800 dark:border-gray-800">
            {versoes.map((v, i) => (
              <li key={v.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
                <div className="min-w-0">
                  <p className="truncate font-medium text-gray-900 dark:text-white">
                    Versão {v.versao}{i === 0 && <span className="ml-2 rounded-full bg-success-50 px-2 py-0.5 text-xs font-medium text-success-700 dark:bg-success-500/10 dark:text-success-400">atual</span>}
                  </p>
                  <p className="truncate text-xs text-gray-500 dark:text-gray-400">{v.nome_arquivo} · {formatarTamanho(v.tamanho_bytes)} · {formatarDataHora(v.enviado_em)}</p>
                </div>
                <button
                  type="button"
                  onClick={() => baixar(v)}
                  disabled={baixando === v.versao}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
                >
                  <Icon icon="mdi:download-outline" width={16} /> {baixando === v.versao ? "Baixando…" : "Baixar"}
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="mt-5 text-sm text-gray-500 dark:text-gray-400">Nenhum guia enviado ainda.</p>
      )}
    </section>
  );
}

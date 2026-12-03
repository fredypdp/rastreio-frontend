"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { assinaturaService } from "@/lib/api";
import { formatApiError } from "@/lib/api/client";
import { NOME_DO_MODULO, ROTA_ASSINATURA } from "@/lib/modulos/rotas";
import type { CotacaoPlano, ModuloCatalogo, ModuloId } from "@/types/modulos";
import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import Alert from "@/components/ui/alert/Alert";
import Badge from "@/components/ui/badge/Badge";
import Button from "@/components/ui/button/Button";
import InputField from "@/components/form/input/InputField";
import Label from "@/components/form/Label";
import { formatarKz } from "@/components/paineis/ServicosShared";
import { resumoDoEstado } from "@/components/paineis/modulosShared";

const LIMITE_CORTE_GESTAO = 1000;

/**
 * /assinatura/[modulo] — planos e preços de um módulo (destino do aviso CTA).
 * Nos módulos que cobram por estudante a academia informa o limite e vê o preço
 * de cada plano ao preço VIGENTE (o período contratado congela o preço da
 * contratação). A contratação por pagamento ainda não está disponível.
 */
export default function ModuloAssinaturaPainel({ modulo }: { modulo: string }) {
  const valido = Object.keys(NOME_DO_MODULO).includes(modulo);
  const id = modulo as ModuloId;
  const [catalogo, setCatalogo] = useState<ModuloCatalogo | null>(null);
  const [ativos, setAtivos] = useState(0);
  const [sugestao, setSugestao] = useState(0);
  const [limiteTexto, setLimiteTexto] = useState("");
  const [cotacoes, setCotacoes] = useState<CotacaoPlano[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [calculando, setCalculando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [erroCotacao, setErroCotacao] = useState<string | null>(null);

  const cotar = useCallback(async (m: ModuloCatalogo, limite: number) => {
    setCalculando(true);
    setErroCotacao(null);
    try {
      const planos = m.planos.filter((p) => !p.gratuito);
      const respostas = await Promise.all(planos.map((p) => assinaturaService.cotarPlano(m.id, p.id, limite)));
      setCotacoes(respostas.map((r) => r.data));
      if (respostas[0]) setAtivos(respostas[0].estudantes_ativos);
    } catch (e) {
      setCotacoes([]);
      setErroCotacao(formatApiError(e, "Não foi possível calcular o preço."));
    } finally {
      setCalculando(false);
    }
  }, []);

  useEffect(() => {
    if (!valido) return;
    let cancelado = false;
    (async () => {
      try {
        const r = (await assinaturaService.minha()).data;
        if (cancelado) return;
        const m = r.modulos?.find((x) => x.id === id) ?? null;
        setCatalogo(m);
        setAtivos(r.limite.estudantes_ativos);
        // Sugestão ao contratar: o limite vigente da Gestão Académica; senão o do contrato anterior; senão os ativos.
        const s = r.limite.vigente > 0 ? r.limite.vigente : r.limite.anterior > 0 ? r.limite.anterior : Math.max(r.limite.estudantes_ativos, 1);
        setSugestao(s);
        setLimiteTexto(String(s));
        if (m?.cobra_por_estudante) await cotar(m, s);
      } catch (e) {
        if (!cancelado) setErro(formatApiError(e, "Não foi possível carregar os planos."));
      } finally {
        if (!cancelado) setCarregando(false);
      }
    })();
    return () => {
      cancelado = true;
    };
  }, [id, valido, cotar]);

  if (!valido) return <Alert variant="error" title="Módulo desconhecido" message="Este módulo não existe." />;
  if (carregando) return <p className="text-sm text-gray-500 dark:text-gray-400">Carregando os planos...</p>;

  const limiteNumero = Number(limiteTexto);
  const limiteValido = Number.isInteger(limiteNumero) && limiteNumero > 0;
  const nome = NOME_DO_MODULO[id];

  return (
    <div className="space-y-6">
      <PageBreadcrumb pageTitle={`Assinatura — ${nome}`} />
      <Link href={ROTA_ASSINATURA} className="text-sm font-medium text-brand-600 hover:underline dark:text-brand-400">
        ← Minha assinatura
      </Link>
      {erro && <Alert variant="error" title="Não foi possível concluir" message={erro} />}

      {catalogo && (
        <>
          <section className="flex flex-wrap items-center gap-3 rounded-xl border border-gray-200 bg-white p-5 dark:border-white/[0.05] dark:bg-white/[0.03]">
            <h2 className="font-semibold text-gray-800 dark:text-white/90">{nome}</h2>
            <Badge size="sm" color={catalogo.estado.ativo ? "success" : "light"}>
              {catalogo.estado.ativo ? "Ativo" : "Inativo"}
            </Badge>
            <p className="text-sm text-gray-600 dark:text-gray-300">{resumoDoEstado(catalogo.estado)}</p>
          </section>

          {catalogo.cobra_por_estudante && (
            <section className="space-y-3 rounded-xl border border-gray-200 bg-white p-5 dark:border-white/[0.05] dark:bg-white/[0.03]">
              <h2 className="font-semibold text-gray-800 dark:text-white/90">Limite de estudantes</h2>
              <div className="flex flex-wrap items-end gap-3">
                <div className="w-48">
                  <Label>Número de estudantes</Label>
                  <InputField type="number" min="1" step={1} value={limiteTexto} onChange={(e) => setLimiteTexto(e.target.value)} inputMode="numeric" />
                </div>
                <Button size="sm" variant="outline" type="button" disabled={!limiteValido || calculando} onClick={() => void cotar(catalogo, limiteNumero)}>
                  {calculando ? "Calculando..." : "Calcular preço"}
                </Button>
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Sugerido: {sugestao} (o limite atual ou do contrato anterior). Estudantes ativos hoje: {ativos}; o limite não pode ser menor que isso.
              </p>
              {id === "gestao_academica" && (
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Até {LIMITE_CORTE_GESTAO} estudantes o valor mensal é fixo; acima disso, paga-se por estudante. O excedente comprado depois é sempre cobrado por estudante,
                  por isso definir {LIMITE_CORTE_GESTAO} logo no início pode sair mais barato do que um limite menor mais excedente.
                </p>
              )}
              {erroCotacao && <Alert variant="error" title="Não foi possível calcular" message={erroCotacao} />}
            </section>
          )}

          {catalogo.cobra_por_estudante && cotacoes.length > 0 && (
            <section aria-label="Planos" className="grid gap-4 md:grid-cols-3">
              {cotacoes.map((c) => (
                <article key={c.plano} className="flex flex-col gap-2 rounded-xl border border-gray-200 bg-white p-5 dark:border-white/[0.05] dark:bg-white/[0.03]">
                  <h3 className="font-semibold text-gray-800 dark:text-white/90">{catalogo.planos.find((p) => p.id === c.plano)?.nome ?? c.plano}</h3>
                  <p className="text-2xl font-semibold text-gray-800 dark:text-white/90">{formatarKz(c.total)}</p>
                  <p className="text-sm text-gray-600 dark:text-gray-300">
                    {formatarKz(c.valor_mensal)} por mês × {c.meses} {c.meses === 1 ? "mês" : "meses"} · até {c.limite} estudantes
                  </p>
                </article>
              ))}
            </section>
          )}

          {catalogo.tipo_preco === "fixo_por_plano" && (
            <section aria-label="Planos" className="grid gap-4 md:grid-cols-4">
              {catalogo.planos.map((p) => (
                <article key={p.id} className="flex flex-col gap-2 rounded-xl border border-gray-200 bg-white p-5 dark:border-white/[0.05] dark:bg-white/[0.03]">
                  <h3 className="font-semibold text-gray-800 dark:text-white/90">{p.nome}</h3>
                  <p className="text-2xl font-semibold text-gray-800 dark:text-white/90">{p.valor !== undefined ? formatarKz(p.valor) : "—"}</p>
                  <p className="text-sm text-gray-600 dark:text-gray-300">Preço fixo, independente do número de estudantes.</p>
                </article>
              ))}
            </section>
          )}

          {catalogo.tipo_preco === "pacotes" && (
            <section aria-label="Pacotes" className="grid gap-4 md:grid-cols-3">
              {(catalogo.pacotes ?? []).map((p) => (
                <article key={p.id} className="flex flex-col gap-2 rounded-xl border border-gray-200 bg-white p-5 dark:border-white/[0.05] dark:bg-white/[0.03]">
                  <h3 className="font-semibold text-gray-800 dark:text-white/90">{p.nome}</h3>
                  <p className="text-2xl font-semibold text-gray-800 dark:text-white/90">{formatarKz(p.total)}</p>
                  <p className="text-sm text-gray-600 dark:text-gray-300">
                    {p.quantidade.toLocaleString("pt-PT")} SMS · {formatarKz(p.preco_por_sms)} por SMS
                  </p>
                </article>
              ))}
            </section>
          )}

          <section className="rounded-xl border border-dashed border-gray-300 p-5 dark:border-gray-700">
            <p className="text-sm text-gray-600 dark:text-gray-300">
              A contratação online deste módulo ainda não está disponível. Os preços acima são os de hoje; o período que contratar guarda o preço da contratação.
            </p>
            <div className="mt-3">
              <Button acao disabled>
                Contratar (em breve)
              </Button>
            </div>
          </section>
        </>
      )}
    </div>
  );
}

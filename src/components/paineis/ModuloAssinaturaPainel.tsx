"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { assinaturaService } from "@/lib/api";
import { formatApiError } from "@/lib/api/client";
import { useModulos } from "@/context/ModulosContext";
import { NOME_DO_MODULO, ROTA_ASSINATURA } from "@/lib/modulos/rotas";
import type { CotacaoPlano, MetodoPagamentoModulo, ModuloCatalogo, LinhaExcedente, ModuloId, PedidoModulo, PlanoId } from "@/types/modulos";
import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import BotaoVoltar from "@/components/common/BotaoVoltar";
import Icon from "@/components/ui/Icon";
import { recursosDoModulo, resumoDoModulo } from "@/data/modulos-recursos";
import Alert from "@/components/ui/alert/Alert";
import Badge from "@/components/ui/badge/Badge";
import Button from "@/components/ui/button/Button";
import InputField from "@/components/form/input/InputField";
import Label from "@/components/form/Label";
import { formatarKz } from "@/components/paineis/ServicosShared";
import { NOME_DO_PLANO, resumoDoEstado } from "@/components/paineis/modulosShared";
import { CheckoutPagamento, PagamentoDoPedido, ehPedidoPendente, pedidoAberto, usePedidosModulos } from "@/components/paineis/modulosPagamento";
import LinhasDeCobranca from "@/components/paineis/LinhasDeCobranca";

const LIMITE_CORTE_GESTAO = 1000;

/** Plano escolhido para contratar: o que o checkout mostra e o que o pedido envia. */
/** Nos pacotes de SMS, `plano` é o pacote e `sms` a quantidade. */
type PlanoEscolhido = { plano: PlanoId | (string & {}); total: number; limite?: number; diferencas?: LinhaExcedente[]; sms?: number };

/**
 * /assinatura/[modulo] — planos, preços e contratação de um módulo (destino do
 * aviso CTA). O limite de estudantes só se informa na Gestão Acadêmica; os outros
 * módulos herdam-no e só se contratam com ela paga. Vê-se o preço de cada plano
 * ao preço VIGENTE (o período contratado congela o
 * preço do pedido). Contratar cria um pedido e a cobrança no provedor do Spuri;
 * o módulo só ativa quando o pagamento é confirmado (o servidor decide).
 */
export default function ModuloAssinaturaPainel({ modulo }: { modulo: string }) {
  const valido = Object.keys(NOME_DO_MODULO).includes(modulo);
  const id = modulo as ModuloId;
  const recursos = valido ? recursosDoModulo(id) : [];
  const [catalogo, setCatalogo] = useState<ModuloCatalogo | null>(null);
  const [ativos, setAtivos] = useState(0);
  const [sugestao, setSugestao] = useState(0);
  const [limiteTexto, setLimiteTexto] = useState("");
  const [cotacoes, setCotacoes] = useState<CotacaoPlano[]>([]);
  const [gestaoContratada, setGestaoContratada] = useState(true);
  const [carregando, setCarregando] = useState(true);
  const [calculando, setCalculando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [erroCotacao, setErroCotacao] = useState<string | null>(null);
  const { recarregar: recarregarModulos } = useModulos();
  const { pedidos, carregar: carregarPedidos, atualizar: atualizarPedido } = usePedidosModulos();
  const [escolhido, setEscolhido] = useState<PlanoEscolhido | null>(null);
  const [idMostrado, setIdMostrado] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  const cotar = useCallback(async (m: ModuloCatalogo, limite?: number) => {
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

  /** Depois de um pagamento confirmado: o estado do módulo e os avisos de módulo inativo mudam. */
  const aposPagamento = useCallback(async () => {
    try {
      const r = (await assinaturaService.minha()).data;
      setCatalogo(r.modulos?.find((x) => x.id === id) ?? null);
      setAtivos(r.limite.estudantes_ativos);
      setGestaoContratada(r.gestao_academica_contratada !== false);
    } catch {
      /* o estado completo recarrega ao reabrir a página */
    }
    await recarregarModulos();
  }, [id, recarregarModulos]);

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
        // Sugestão ao contratar: o limite vigente da Gestão Acadêmica; senão o do contrato anterior; senão os ativos.
        const s = r.limite.vigente > 0 ? r.limite.vigente : r.limite.anterior > 0 ? r.limite.anterior : Math.max(r.limite.estudantes_ativos, 1);
        setSugestao(s);
        setLimiteTexto(String(s));
        const contratada = r.gestao_academica_contratada !== false;
        setGestaoContratada(contratada);
        if (m?.id === "gestao_academica") await cotar(m, s);
        else if (m?.cobra_por_estudante && contratada) await cotar(m);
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

  // Um pedido aberto deste módulo (ou o que acabou de ser criado nesta visita) aparece no topo.
  const abertoDoModulo = pedidos.find((p) => p.tipo === "contratacao" && p.modulo === id && pedidoAberto(p));
  const mostrado = pedidos.find((p) => p.id === idMostrado) ?? abertoDoModulo;
  const planoNome = (plano: string) =>
    catalogo?.planos.find((p) => p.id === plano)?.nome ?? catalogo?.pacotes?.find((p) => p.id === plano)?.nome ?? NOME_DO_PLANO[plano as PlanoId] ?? plano;
  const ehGestao = id === "gestao_academica";
  // Sem Gestão Acadêmica paga, os outros módulos não se contratam (o servidor também recusa).
  const semGestao = !ehGestao && !gestaoContratada;
  const podeContratar = !abertoDoModulo && !semGestao;

  // O pedido que a pessoa acompanha continua visível quando muda de estado (pago, cancelado...):
  // sem isto a confirmação desaparecia no instante em que o pedido deixava de estar aberto.
  const acompanhar = (p: PedidoModulo) => {
    atualizarPedido(p);
    setIdMostrado(p.id);
  };

  const criarPedido = async (metodo: MetodoPagamentoModulo, telefone?: string) => {
    if (!escolhido) return;
    try {
      const r = await assinaturaService.contratar({ modulo: id, plano: escolhido.plano, limite: ehGestao ? escolhido.limite : undefined, metodo, telefone });
      atualizarPedido(r.data);
      setIdMostrado(r.data.id);
      setEscolhido(null);
      setAviso(r.reaproveitado ? r.message : null);
    } catch (e) {
      if (!ehPedidoPendente(e)) throw e;
      // Já há outro pedido aberto: mostra-o em vez de criar um segundo.
      await carregarPedidos();
      setEscolhido(null);
      setAviso(formatApiError(e, "Já existe um pedido em aberto. Pague-o ou cancele-o antes de fazer outro."));
    }
  };

  return (
    <div className="space-y-6">
      {/* Título da página: "Assinatura — Módulo de {nome}" (Tarefa 53). */}
      <PageBreadcrumb pageTitle={`Assinatura — Módulo de ${nome}`} />
      <BotaoVoltar href={ROTA_ASSINATURA} destino="assinatura" />
      {erro && <Alert variant="error" title="Não foi possível concluir" message={erro} />}
      {aviso && <Alert variant="warning" title="Pedido em aberto" message={aviso} />}

      {mostrado && (
        <section aria-label="Pagamento do pedido" className="space-y-2">
          <h2 className="font-semibold text-gray-800 dark:text-white/90">{pedidoAberto(mostrado) ? "Pagamento em aberto" : "Último pedido"}</h2>
          <PagamentoDoPedido pedido={mostrado} onAtualizado={acompanhar} onPago={() => void aposPagamento()} />
        </section>
      )}

      {catalogo && (
        <>
          <section className="flex flex-wrap items-center gap-3 rounded-xl border border-gray-200 bg-white p-5 dark:border-white/[0.05] dark:bg-white/[0.03]">
            <h2 className="font-semibold text-gray-800 dark:text-white/90">{nome}</h2>
            <Badge size="sm" color={catalogo.estado.ativo ? "success" : "light"}>
              {catalogo.estado.ativo ? "Ativo" : "Inativo"}
            </Badge>
            <p className="text-sm text-gray-600 dark:text-gray-300">{resumoDoEstado(catalogo.estado)}</p>
          </section>

          {recursos.length > 0 && (
            <section aria-label={`Recursos do módulo de ${nome}`} className="rounded-xl border border-gray-200 bg-white p-5 dark:border-white/[0.05] dark:bg-white/[0.03]">
              <h2 className="mb-1 font-semibold text-gray-800 dark:text-white/90">O que o módulo inclui</h2>
              {resumoDoModulo(id) && <p className="mb-3 text-sm text-gray-600 dark:text-gray-300">{resumoDoModulo(id)}</p>}
              <ul className="grid gap-2 text-sm text-gray-700 dark:text-gray-300 md:grid-cols-2">
                {recursos.map((r) => (
                  <li key={r.texto} className="flex items-start gap-2">
                    <Icon icon={r.estado === "em-desenvolvimento" ? "mdi:progress-clock" : "mdi:check-circle-outline"} width={18} className={`mt-0.5 shrink-0 ${r.estado === "em-desenvolvimento" ? "text-gray-400" : "text-success-500"}`} />
                    <span>
                      {r.texto}
                      {r.estado === "em-desenvolvimento" && <span className="ml-1 text-xs text-gray-500 dark:text-gray-400">(em desenvolvimento)</span>}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {semGestao && catalogo.tipo_preco !== "pacotes" && (
            <section aria-label="Planos" className="space-y-3 rounded-xl border border-gray-200 bg-white p-5 dark:border-white/[0.05] dark:bg-white/[0.03]">
              <Alert variant="warning" title="Contrate primeiro a Gestão Acadêmica" message="Este módulo só pode ser contratado ou renovado com a Gestão Acadêmica paga. A demonstração gratuita não conta." />
              <Link href={`${ROTA_ASSINATURA}/gestao_academica`} className="text-sm font-medium text-brand-600 hover:underline dark:text-brand-400">
                Ir para a Gestão Acadêmica
              </Link>
              {catalogo.precos[0] && (
                <p className="text-sm text-gray-600 dark:text-gray-300">Hoje: {formatarKz(catalogo.precos[0].valor)} por estudante e por mês.</p>
              )}
              <div className="flex flex-wrap gap-2">
                {catalogo.planos.filter((p) => !p.gratuito).map((p) => (
                  <Button key={p.id} size="sm" type="button" disabled>
                    Contratar plano {p.nome.toLowerCase()}
                  </Button>
                ))}
              </div>
            </section>
          )}

          {ehGestao && (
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
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Até {LIMITE_CORTE_GESTAO} estudantes o valor mensal é fixo; acima disso, paga-se por estudante. Os outros módulos usam este mesmo limite.
              </p>
              {erroCotacao && <Alert variant="error" title="Não foi possível calcular" message={erroCotacao} />}
            </section>
          )}

          {!ehGestao && !semGestao && catalogo.cobra_por_estudante && (
            <section className="space-y-2 rounded-xl border border-gray-200 bg-white p-5 dark:border-white/[0.05] dark:bg-white/[0.03]">
              <h2 className="font-semibold text-gray-800 dark:text-white/90">Limite de estudantes</h2>
              <p className="text-sm text-gray-600 dark:text-gray-300">
                Este módulo usa o limite da Gestão Acadêmica{cotacoes[0]?.limite ? `: ${cotacoes[0].limite} estudantes` : ""}. Para mudar o limite, use a Gestão Acadêmica.
              </p>
              {erroCotacao && <Alert variant="error" title="Não foi possível calcular" message={erroCotacao} />}
            </section>
          )}

          {!semGestao && catalogo.cobra_por_estudante && cotacoes.length > 0 && (
            <section aria-label="Planos" className="grid gap-4 md:grid-cols-3">
              {cotacoes.map((c) => (
                <article key={c.plano} className="flex flex-col gap-2 rounded-xl border border-gray-200 bg-white p-5 dark:border-white/[0.05] dark:bg-white/[0.03]">
                  <h3 className="font-semibold text-gray-800 dark:text-white/90">{catalogo.planos.find((p) => p.id === c.plano)?.nome ?? c.plano}</h3>
                  <p className="text-2xl font-semibold text-gray-800 dark:text-white/90">{formatarKz(c.total_a_pagar)}</p>
                  <p className="text-sm text-gray-600 dark:text-gray-300">
                    {formatarKz(c.valor_mensal)} por mês × {c.meses} {c.meses === 1 ? "mês" : "meses"} · até {c.limite} estudantes
                  </p>
                  {!!c.diferencas?.length && (
                    <p className="text-sm text-gray-600 dark:text-gray-300">Inclui {formatarKz(c.total_a_pagar - c.total)} de diferença de estudantes, detalhada antes de pagar.</p>
                  )}
                  <div className="mt-auto pt-2">
                    <Button acao size="sm" type="button" disabled={!podeContratar} onClick={() => setEscolhido({ plano: c.plano, total: c.total_a_pagar, limite: c.limite, diferencas: c.diferencas })}>
                      Contratar
                    </Button>
                  </div>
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
                  <div className="mt-auto pt-2">
                    <Button acao size="sm" type="button" disabled={!podeContratar} onClick={() => setEscolhido({ plano: p.id, total: p.total, sms: p.quantidade })}>
                      Comprar
                    </Button>
                  </div>
                </article>
              ))}
            </section>
          )}

          {escolhido && (
            <section aria-label="Pagamento" className="space-y-3 rounded-xl border border-brand-200 bg-brand-50/40 p-5 dark:border-brand-500/30 dark:bg-brand-500/10">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-semibold text-gray-800 dark:text-white/90">
                  {escolhido.sms ? (
                    `Comprar ${planoNome(escolhido.plano)} · ${escolhido.sms.toLocaleString("pt-PT")} SMS`
                  ) : (
                    <>
                      Contratar {nome} · plano {planoNome(escolhido.plano).toLowerCase()}
                      {escolhido.limite ? ` · até ${escolhido.limite} estudantes` : ""}
                    </>
                  )}
                </h2>
                <Button size="sm" variant="outline" type="button" onClick={() => setEscolhido(null)}>
                  Escolher outro {escolhido.sms ? "pacote" : "plano"}
                </Button>
              </div>
              {!!escolhido.diferencas?.length && (
                <div className="space-y-1">
                  <p className="text-sm text-gray-700 dark:text-gray-300">
                    {nome}: {formatarKz(escolhido.total - escolhido.diferencas.reduce((s, l) => s + l.valor, 0))}. No mesmo pagamento, a diferença de estudantes:
                  </p>
                  <LinhasDeCobranca linhas={escolhido.diferencas} />
                </div>
              )}
              <CheckoutPagamento valor={escolhido.total} rotulo={escolhido.sms ? "Total do pacote" : `Total do plano ${planoNome(escolhido.plano).toLowerCase()}`} onConfirmar={criarPedido} />
            </section>
          )}

          {catalogo.tipo_preco === "pacotes" && semGestao && (
            <Alert variant="warning" title="Contrate primeiro a Gestão Acadêmica" message="Os pacotes de SMS só se compram com a Gestão Acadêmica paga. A demonstração gratuita não conta." />
          )}

          {!escolhido && abertoDoModulo && (
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Há um pedido em aberto para este módulo: pague-o ou cancele-o para escolher outro {catalogo.tipo_preco === "pacotes" ? "pacote" : "plano"}.
            </p>
          )}
        </>
      )}
    </div>
  );
}

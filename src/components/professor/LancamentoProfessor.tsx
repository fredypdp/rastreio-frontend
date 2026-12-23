// src/components/professor/LancamentoProfessor.tsx
//
// Plano de Atualizações 2, Parte 2 — notas e faltas só por professores.
// Subtelas (e não modais) para o professor LANÇAR, CORRIGIR e REMOVER notas e faltas. A academia e o
// secretário só consultam. O servidor confere o vínculo turma + matéria com o estudante (403 sem vínculo)
// e, a cada mudança, refaz a avaliação final do estudante quando o ano letivo está em andamento.
"use client";

import React, { useMemo, useState } from "react";
import Alert from "@/components/ui/alert/Alert";
import Button from "@/components/ui/button/Button";
import { Subtela } from "@/components/ui/subtela";
import Label from "@/components/form/Label";
import Input from "@/components/form/input/InputField";
import { professorAreaService } from "@/lib/api";
import { formatApiError } from "@/lib/api/client";
import { useAsyncBatch } from "@/hooks/useAsyncBatch";
import type { Periodo } from "@/types/api";
import type {
  CategoriaNotaProfessor,
  EstudanteDaTurmaProfessor,
  FaltaConsultaProfessor,
  MeuVinculoProfessor,
  MinhaTurmaProfessor,
  NotaConsultaProfessor,
} from "@/types/contas";
import { useTermos } from "@/hooks/useTermos";

const PERIODOS_ESCOLA: Periodo[] = ["1_trimestre", "2_trimestre", "3_trimestre"];
const SELECT_CLASSE =
  "h-11 w-full rounded-lg border border-gray-300 bg-transparent px-3 text-sm text-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90";

export function rotuloPeriodo(p: string): string {
  const m = /^(\d+)_(trimestre|semestre)$/.exec(p);
  return m ? `${m[1]}º ${m[2]}` : p;
}

/** Períodos que o professor pode escolher: o fixo da matéria (superior) ou os três trimestres (escola). */
export function periodosDaMateria(v: MeuVinculoProfessor | undefined): Periodo[] {
  if (!v) return [];
  if (v.materia_tipo === "superior") return v.materia_periodo ? [v.materia_periodo as Periodo] : [];
  return PERIODOS_ESCOLA;
}

/** Categorias válidas para o ano acadêmico da turma (lista vazia de anos vale para todos). */
export function categoriasDoAno(categorias: CategoriaNotaProfessor[], anoAcademico: string): CategoriaNotaProfessor[] {
  return categorias.filter((c) => !c.anos_academicos || c.anos_academicos.length === 0 || c.anos_academicos.includes(anoAcademico));
}

interface BaseLancamentoProps {
  turma: MinhaTurmaProfessor;
  vinculos: MeuVinculoProfessor[]; // só os da turma
  estudantes: EstudanteDaTurmaProfessor[];
  onClose: () => void;
  /** Chamado depois de gravar algo (a tela recarrega as listas). */
  onGravado: (mensagem: string) => void;
}

// ── Lançar notas ────────────────────────────────────────────────────────────────────────────────

export function LancarNotasSubtela({ turma, vinculos, estudantes, categorias, onClose, onGravado }: BaseLancamentoProps & { categorias: CategoriaNotaProfessor[] }) {
  const termos = useTermos();
  const [materiaId, setMateriaId] = useState(vinculos[0]?.materia_id ?? "");
  const vinculo = vinculos.find((v) => v.materia_id === materiaId);
  const periodos = periodosDaMateria(vinculo);
  const [periodo, setPeriodo] = useState<string>("");
  const categoriasDisponiveis = useMemo(() => categoriasDoAno(categorias, turma.nivel), [categorias, turma.nivel]);
  const [categoria, setCategoria] = useState("");
  const [valores, setValores] = useState<Record<string, string>>({});
  const [observacao, setObservacao] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [falhas, setFalhas] = useState<string[]>([]);
  const [enviando, setEnviando] = useState(false);
  const lote = useAsyncBatch();

  const periodoEfetivo = periodo || periodos[0] || "";
  const categoriaEfetiva = categoria || categoriasDisponiveis[0]?.codigo || "";
  const preenchidos = estudantes.filter((e) => (valores[e.codigo_estudante] ?? "").trim() !== "");

  async function enviar(ev: React.FormEvent) {
    ev.preventDefault();
    setErro(null);
    setFalhas([]);
    if (!vinculo || !periodoEfetivo || !categoriaEfetiva) {
      setErro(`Escolha a ${termos.disciplina}, o período e a categoria.`);
      return;
    }
    if (preenchidos.length === 0) {
      setErro("Preencha a nota de pelo menos um estudante.");
      return;
    }
    const itens = preenchidos.map((e) => ({
      codigo_estudante: e.codigo_estudante,
      periodo: periodoEfetivo as Periodo,
      materia_disciplinar_id: vinculo.materia_id,
      tipo: (vinculo.materia_tipo === "superior" ? "superior" : "escolar") as "escolar" | "superior",
      categoria: categoriaEfetiva,
      nota: Number(valores[e.codigo_estudante].replace(",", ".")),
      observacao: observacao.trim() || undefined,
    }));
    if (itens.some((i) => !Number.isFinite(i.nota) || i.nota < 0)) {
      setErro("Há notas inválidas: use números maiores ou iguais a 0.");
      return;
    }
    setEnviando(true);
    try {
      if (itens.length === 1) {
        await professorAreaService.registrarNota(itens[0]);
        onGravado("Nota lançada.");
        return;
      }
      const detalhe = await lote.submit((lista: typeof itens) => professorAreaService.registrarNotasEmLote(lista), itens);
      if (!detalhe) {
        setErro("Não foi possível acompanhar o lote. Confira as notas lançadas na turma.");
        return;
      }
      const ruins = detalhe.results.filter((r) => !r.sucesso);
      if (ruins.length === 0) {
        onGravado(`${detalhe.results.length} notas lançadas.`);
        return;
      }
      setFalhas(ruins.map((r) => `${itens[r.index]?.codigo_estudante ?? `item ${r.index + 1}`}: ${r.erro ?? r.error ?? r.message ?? "não foi possível lançar"}`));
      setErro(`${detalhe.results.length - ruins.length} nota(s) lançada(s) e ${ruins.length} com erro. Corrija as linhas abaixo e envie de novo (as já lançadas ficam de fora).`);
      // as que deram certo saem do formulário; as com erro continuam para correção
      const falharam = new Set(ruins.map((r) => itens[r.index]?.codigo_estudante));
      setValores((atual) => Object.fromEntries(Object.entries(atual).filter(([cod]) => falharam.has(cod))));
    } catch (e) {
      setErro(formatApiError(e, "Não foi possível lançar as notas."));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Subtela isOpen onClose={onClose} titulo={`Lançar notas — turma ${turma.codigo_turma}`} voltarPara="minhas turmas">
      <form onSubmit={enviar} noValidate className="space-y-4">
        {erro && <Alert variant="error" title="Atenção" message={erro} />}
        {falhas.length > 0 && (
          <ul className="list-disc space-y-1 pl-5 text-sm text-error-600 dark:text-error-400">{falhas.map((f) => <li key={f}>{f}</li>)}</ul>
        )}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div>
            <Label>{termos.Disciplina} *</Label>
            <select className={SELECT_CLASSE} value={materiaId} onChange={(e) => { setMateriaId(e.target.value); setPeriodo(""); }}>
              {vinculos.map((v) => <option key={v.materia_id} value={v.materia_id}>{v.materia_nome}</option>)}
            </select>
          </div>
          <div>
            <Label>Período *</Label>
            <select className={SELECT_CLASSE} value={periodoEfetivo} onChange={(e) => setPeriodo(e.target.value)} disabled={periodos.length <= 1}>
              {periodos.map((p) => <option key={p} value={p}>{rotuloPeriodo(p)}</option>)}
            </select>
          </div>
          <div>
            <Label>Categoria *</Label>
            <select className={SELECT_CLASSE} value={categoriaEfetiva} onChange={(e) => setCategoria(e.target.value)}>
              {categoriasDisponiveis.map((c) => <option key={c.codigo} value={c.codigo}>{c.nome || c.codigo}</option>)}
            </select>
          </div>
        </div>
        <div>
          <Label>Observação (vale para todas as notas deste envio)</Label>
          <Input value={observacao} onChange={(e) => setObservacao(e.target.value)} placeholder="Opcional" />
        </div>
        <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-800">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-xs uppercase text-gray-500 dark:bg-gray-800/70">
              <tr><th className="px-4 py-3">Estudante</th><th className="px-4 py-3">Código</th><th className="px-4 py-3 w-40">Nota</th></tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {estudantes.map((e) => (
                <tr key={e.codigo_estudante}>
                  <td className="px-4 py-2 text-gray-800 dark:text-white/90">{e.nome}</td>
                  <td className="px-4 py-2 text-gray-500">{e.codigo_estudante}</td>
                  <td className="px-4 py-2">
                    <Input type="number" min="0" step={0.01} value={valores[e.codigo_estudante] ?? ""} onChange={(ev) => setValores((a) => ({ ...a, [e.codigo_estudante]: ev.target.value }))} />
                  </td>
                </tr>
              ))}
              {estudantes.length === 0 && <tr><td colSpan={3} className="px-4 py-3 text-gray-500">Turma sem estudantes.</td></tr>}
            </tbody>
          </table>
        </div>
        {lote.isLoading && <p className="text-sm text-gray-500">Processando o lote… {lote.progress}%</p>}
        <div className="flex justify-end gap-2">
          <Button variant="outline" type="button" onClick={onClose} disabled={enviando}>Cancelar</Button>
          <Button type="submit" acao disabled={enviando || preenchidos.length === 0}>{enviando ? "Lançando…" : `Lançar ${preenchidos.length || ""} nota(s)`}</Button>
        </div>
      </form>
    </Subtela>
  );
}

// ── Lançar faltas ───────────────────────────────────────────────────────────────────────────────

export function LancarFaltasSubtela({ turma, vinculos, estudantes, onClose, onGravado }: BaseLancamentoProps) {
  const termos = useTermos();
  const [materiaId, setMateriaId] = useState(vinculos[0]?.materia_id ?? "");
  const vinculo = vinculos.find((v) => v.materia_id === materiaId);
  const periodos = periodosDaMateria(vinculo);
  const [periodo, setPeriodo] = useState<string>("");
  const [data, setData] = useState(new Date().toISOString().slice(0, 10));
  const [quantidades, setQuantidades] = useState<Record<string, string>>({});
  const [observacao, setObservacao] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [falhas, setFalhas] = useState<string[]>([]);
  const [enviando, setEnviando] = useState(false);
  const lote = useAsyncBatch();

  const periodoEfetivo = periodo || periodos[0] || "";
  const marcados = estudantes.filter((e) => Number(quantidades[e.codigo_estudante] ?? 0) > 0);

  async function enviar(ev: React.FormEvent) {
    ev.preventDefault();
    setErro(null);
    setFalhas([]);
    if (!vinculo || !periodoEfetivo) {
      setErro(`Escolha a ${termos.disciplina} e o período.`);
      return;
    }
    if (marcados.length === 0) {
      setErro("Informe a quantidade de faltas de pelo menos um estudante.");
      return;
    }
    const itens = marcados.map((e) => ({
      codigo_estudante: e.codigo_estudante,
      data,
      periodo: periodoEfetivo as Periodo,
      materia_disciplinar_id: vinculo.materia_id,
      quantidade: Math.floor(Number(quantidades[e.codigo_estudante])),
      observacao: observacao.trim() || undefined,
    }));
    setEnviando(true);
    try {
      if (itens.length === 1) {
        await professorAreaService.registrarFalta(itens[0]);
        onGravado("Falta lançada.");
        return;
      }
      const detalhe = await lote.submit((lista: typeof itens) => professorAreaService.registrarFaltasEmLote(lista), itens);
      if (!detalhe) {
        setErro("Não foi possível acompanhar o lote. Confira as faltas lançadas na turma.");
        return;
      }
      const ruins = detalhe.results.filter((r) => !r.sucesso);
      if (ruins.length === 0) {
        onGravado(`${detalhe.results.length} faltas lançadas.`);
        return;
      }
      setFalhas(ruins.map((r) => `${itens[r.index]?.codigo_estudante ?? `item ${r.index + 1}`}: ${r.erro ?? r.error ?? r.message ?? "não foi possível lançar"}`));
      setErro(`${detalhe.results.length - ruins.length} falta(s) lançada(s) e ${ruins.length} com erro. Corrija as linhas abaixo e envie de novo (as já lançadas ficam de fora).`);
      const falharam = new Set(ruins.map((r) => itens[r.index]?.codigo_estudante));
      setQuantidades((atual) => Object.fromEntries(Object.entries(atual).filter(([cod]) => falharam.has(cod))));
    } catch (e) {
      setErro(formatApiError(e, "Não foi possível lançar as faltas."));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Subtela isOpen onClose={onClose} titulo={`Lançar faltas — turma ${turma.codigo_turma}`} voltarPara="minhas turmas">
      <form onSubmit={enviar} noValidate className="space-y-4">
        {erro && <Alert variant="error" title="Atenção" message={erro} />}
        {falhas.length > 0 && (
          <ul className="list-disc space-y-1 pl-5 text-sm text-error-600 dark:text-error-400">{falhas.map((f) => <li key={f}>{f}</li>)}</ul>
        )}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div>
            <Label>{termos.Disciplina} *</Label>
            <select className={SELECT_CLASSE} value={materiaId} onChange={(e) => { setMateriaId(e.target.value); setPeriodo(""); }}>
              {vinculos.map((v) => <option key={v.materia_id} value={v.materia_id}>{v.materia_nome}</option>)}
            </select>
          </div>
          <div>
            <Label>Período *</Label>
            <select className={SELECT_CLASSE} value={periodoEfetivo} onChange={(e) => setPeriodo(e.target.value)} disabled={periodos.length <= 1}>
              {periodos.map((p) => <option key={p} value={p}>{rotuloPeriodo(p)}</option>)}
            </select>
          </div>
          <div>
            <Label>Data da aula *</Label>
            <Input type="date" value={data} onChange={(e) => setData(e.target.value)} />
          </div>
        </div>
        <div>
          <Label>Observação (vale para todas as faltas deste envio)</Label>
          <Input value={observacao} onChange={(e) => setObservacao(e.target.value)} placeholder="Opcional" />
        </div>
        <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-800">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-xs uppercase text-gray-500 dark:bg-gray-800/70">
              <tr><th className="px-4 py-3">Estudante</th><th className="px-4 py-3">Código</th><th className="px-4 py-3 w-40">Faltas (aulas)</th></tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {estudantes.map((e) => (
                <tr key={e.codigo_estudante}>
                  <td className="px-4 py-2 text-gray-800 dark:text-white/90">{e.nome}</td>
                  <td className="px-4 py-2 text-gray-500">{e.codigo_estudante}</td>
                  <td className="px-4 py-2">
                    <Input type="number" min="0" step={1} value={quantidades[e.codigo_estudante] ?? ""} onChange={(ev) => setQuantidades((a) => ({ ...a, [e.codigo_estudante]: ev.target.value }))} />
                  </td>
                </tr>
              ))}
              {estudantes.length === 0 && <tr><td colSpan={3} className="px-4 py-3 text-gray-500">Turma sem estudantes.</td></tr>}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-gray-500 dark:text-gray-400">Deixe em branco (ou 0) quem não faltou.</p>
        {lote.isLoading && <p className="text-sm text-gray-500">Processando o lote… {lote.progress}%</p>}
        <div className="flex justify-end gap-2">
          <Button variant="outline" type="button" onClick={onClose} disabled={enviando}>Cancelar</Button>
          <Button type="submit" acao disabled={enviando || marcados.length === 0}>{enviando ? "Lançando…" : `Lançar ${marcados.length || ""} falta(s)`}</Button>
        </div>
      </form>
    </Subtela>
  );
}

// ── Corrigir e remover ──────────────────────────────────────────────────────────────────────────

export type RegistroParaCorrigir =
  | { tipo: "nota"; registro: NotaConsultaProfessor; estudante: string; materia: string }
  | { tipo: "falta"; registro: FaltaConsultaProfessor; estudante: string; materia: string };

export function CorrigirRegistroSubtela({ alvo, onClose, onGravado }: { alvo: RegistroParaCorrigir; onClose: () => void; onGravado: (mensagem: string) => void }) {
  const ehNota = alvo.tipo === "nota";
  const valorAtual = ehNota ? alvo.registro.nota : alvo.registro.quantidade;
  const [valor, setValor] = useState(String(valorAtual));
  const [observacao, setObservacao] = useState("");
  const [motivo, setMotivo] = useState("");
  const [confirmarRemocao, setConfirmarRemocao] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);

  async function corrigir(ev: React.FormEvent) {
    ev.preventDefault();
    setErro(null);
    if (!motivo.trim()) {
      setErro("Informe o motivo da correção.");
      return;
    }
    const numero = Number(valor.replace(",", "."));
    if (!Number.isFinite(numero) || numero < (ehNota ? 0 : 1)) {
      setErro(ehNota ? "A nota deve ser um número maior ou igual a 0." : "A quantidade deve ser maior ou igual a 1 (para tirar a falta, use Remover).");
      return;
    }
    setOcupado(true);
    try {
      if (alvo.tipo === "nota") {
        await professorAreaService.corrigirNota(alvo.registro.id, { nota: numero, observacao: observacao.trim() || undefined, motivo: motivo.trim() });
        onGravado("Nota corrigida.");
      } else {
        await professorAreaService.corrigirFalta(alvo.registro.id, { quantidade: Math.floor(numero), observacao: observacao.trim() || undefined, motivo: motivo.trim() });
        onGravado("Falta corrigida.");
      }
    } catch (e) {
      setErro(formatApiError(e, "Não foi possível corrigir."));
    } finally {
      setOcupado(false);
    }
  }

  async function remover() {
    setErro(null);
    if (!motivo.trim()) {
      setErro("Informe o motivo da remoção.");
      setConfirmarRemocao(false);
      return;
    }
    setOcupado(true);
    try {
      if (alvo.tipo === "nota") await professorAreaService.removerNota(alvo.registro.id, motivo.trim());
      else await professorAreaService.removerFalta(alvo.registro.id, motivo.trim());
      onGravado(ehNota ? "Nota removida." : "Falta removida.");
    } catch (e) {
      setErro(formatApiError(e, "Não foi possível remover."));
      setConfirmarRemocao(false);
    } finally {
      setOcupado(false);
    }
  }

  return (
    <Subtela isOpen onClose={onClose} titulo={ehNota ? "Corrigir ou remover nota" : "Corrigir ou remover falta"} voltarPara="minhas turmas">
      <form onSubmit={corrigir} noValidate className="space-y-4">
        {erro && <Alert variant="error" title="Atenção" message={erro} />}
        <p className="text-sm text-gray-600 dark:text-gray-300">
          {alvo.estudante} · {alvo.materia} · {ehNota ? `${rotuloPeriodo(alvo.registro.periodo)} · ${alvo.registro.categoria}` : `${alvo.registro.data} · ${rotuloPeriodo(alvo.registro.periodo)}`} · atual: <strong>{valorAtual}</strong>
        </p>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <Label>{ehNota ? "Nota correta *" : "Quantidade correta de faltas *"}</Label>
            <Input type="number" min={ehNota ? "0" : "1"} step={ehNota ? 0.01 : 1} value={valor} onChange={(e) => setValor(e.target.value)} />
          </div>
          <div>
            <Label>Observação</Label>
            <Input value={observacao} onChange={(e) => setObservacao(e.target.value)} placeholder="Opcional" />
          </div>
        </div>
        <div>
          <Label>Motivo *</Label>
          <Input value={motivo} onChange={(e) => setMotivo(e.target.value)} placeholder="Explique o motivo (fica no histórico)" />
        </div>
        <p className="text-xs text-gray-500 dark:text-gray-400">
          Ao salvar, a avaliação final do estudante é recalculada automaticamente (se o ano letivo estiver em andamento). O registro anterior fica guardado no histórico.
        </p>
        {confirmarRemocao ? (
          <div className="space-y-3 rounded-lg border border-error-300 bg-error-50 p-4 dark:border-error-500/40 dark:bg-error-500/10">
            <p className="text-sm text-error-700 dark:text-error-300">
              Remover {ehNota ? "esta nota" : "esta falta"}? Ela deixa de contar, e a avaliação final é recalculada. O registro original continua no histórico.
            </p>
            <div className="flex justify-end gap-2">
              <Button variant="outline" type="button" onClick={() => setConfirmarRemocao(false)} disabled={ocupado}>Não remover</Button>
              <Button variant="danger" type="button" acao onClick={remover} disabled={ocupado}>{ocupado ? "Removendo…" : "Sim, remover"}</Button>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap justify-between gap-2">
            <Button variant="danger" type="button" acao onClick={() => setConfirmarRemocao(true)} disabled={ocupado}>Remover</Button>
            <div className="flex gap-2">
              <Button variant="outline" type="button" onClick={onClose} disabled={ocupado}>Cancelar</Button>
              <Button type="submit" acao disabled={ocupado}>{ocupado ? "Salvando…" : "Corrigir"}</Button>
            </div>
          </div>
        )}
      </form>
    </Subtela>
  );
}

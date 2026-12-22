// src/app/(painel)/professores/PageContent.tsx
//
// Professores (Tarefa 53 / back-end Tarefa 150). O que o professor PODE lecionar é a DISCIPLINA
// (matéria + ano acadêmico; o curso vem da matéria), escolhida no cadastro (ao menos uma) e em
// "Disciplinas". O vínculo com a TURMA não se faz aqui: faz-se na gestão de turma
// (Turmas > Professores da turma), só com professor que tem a disciplina.
// Formulários em subtelas, nunca em modal.
"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import Alert from "@/components/ui/alert/Alert";
import Badge from "@/components/ui/badge/Badge";
import Button from "@/components/ui/button/Button";
import { Modal } from "@/components/ui/modal";
import { Subtela } from "@/components/ui/subtela";
import InputField from "@/components/form/input/InputField";
import Label from "@/components/form/Label";
import AvisoCredenciaisConta from "@/components/contas/AvisoCredenciaisConta";
import SeletorDisciplinas from "@/components/contas/SeletorDisciplinas";
import { academiaService, professorService } from "@/lib/api";
import { formatApiError } from "@/lib/api/client";
import { rotuloDoAno } from "@/lib/anos-academicos";
import { useModulos } from "@/context/ModulosContext";
import { useUserCookie } from "@/hooks/useUserCookie";
import { temPermissao } from "@/lib/perfil-efetivo";
import { canalPrevisto, feedbackDoReenvio, textoConfirmacaoReenvio, textoErroDoReenvio } from "@/lib/contas/reenvio-credenciais";
import type { CredenciaisEnvio, Curso, Materia } from "@/types/api";
import type { NovaDisciplinaProfessor, ProfessorComVinculos } from "@/types/contas";
import { useTermos } from "@/hooks/useTermos";
import { useConfirmacao } from "@/hooks/useConfirmacao";

const CLASSE_SELECT =
  "h-11 w-full rounded-lg border border-gray-300 bg-transparent px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90";

interface Formulario {
  nome: string;
  genero: "masculino" | "feminino";
  data_nascimento: string;
  telefone: string;
  email: string;
}

const FORMULARIO_VAZIO: Formulario = { nome: "", genero: "masculino", data_nascimento: "", telefone: "", email: "" };

export default function ProfessoresPageContent() {
  const termos = useTermos();
  const { confirmar, dialogo } = useConfirmacao();
  const { emDemonstracao } = useModulos();
  const { user } = useUserCookie();
  const podeGerir = temPermissao(user, "professores.gerir");

  const [professores, setProfessores] = useState<ProfessorComVinculos[]>([]);
  const [materias, setMaterias] = useState<Materia[]>([]);
  const [cursos, setCursos] = useState<Curso[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [mensagem, setMensagem] = useState<string | null>(null);

  // Subtela "Novo professor"
  const [novoAberto, setNovoAberto] = useState(false);
  const [form, setForm] = useState<Formulario>(FORMULARIO_VAZIO);
  const [disciplinasNovas, setDisciplinasNovas] = useState<NovaDisciplinaProfessor[]>([]);
  const [salvando, setSalvando] = useState(false);
  const [erroForm, setErroForm] = useState<string | null>(null);
  const [credenciais, setCredenciais] = useState<{ nome: string; envio: CredenciaisEnvio } | null>(null);

  // Subtela "Disciplinas" de um professor
  const [gerindoId, setGerindoId] = useState<string | null>(null);
  const [acrescentar, setAcrescentar] = useState<NovaDisciplinaProfessor[]>([]);
  const [erroDisciplina, setErroDisciplina] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);

  const [aEliminar, setAEliminar] = useState<ProfessorComVinculos | null>(null);
  const [reenviandoId, setReenviandoId] = useState<string | null>(null);

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro(null);
    try {
      const lista = await professorService.listar();
      setProfessores(lista.data);
      // Matérias e cursos só são necessários para gerir as disciplinas.
      if (podeGerir) {
        const [m, c] = await Promise.all([academiaService.listarMaterias(), academiaService.listarCursos().catch(() => null)]);
        setMaterias(m.materias ?? []);
        setCursos(c?.cursos ?? []);
      }
    } catch (e) {
      setErro(formatApiError(e, "Não foi possível carregar os professores."));
    } finally {
      setCarregando(false);
    }
  }, [podeGerir]);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  const nomeMateria = useMemo(() => new Map(materias.map((m) => [m.id, m.nome])), [materias]);
  const nomeDoCurso = useCallback((id: string) => cursos.find((c) => c.id === id)?.nome, [cursos]);
  const gerindo = useMemo(() => professores.find((p) => p.professor.id === gerindoId) ?? null, [professores, gerindoId]);

  const abrirNovo = () => {
    setErroForm(null);
    setForm(FORMULARIO_VAZIO);
    setDisciplinasNovas([]);
    setNovoAberto(true);
  };

  const criar = async (e: React.FormEvent) => {
    e.preventDefault();
    setErroForm(null);
    if (!form.nome.trim() || !form.data_nascimento || !form.telefone.trim()) {
      setErroForm("Preencha o nome, a data de nascimento e o telefone.");
      return;
    }
    if (emDemonstracao && !form.email.trim()) {
      setErroForm("Durante a demonstração gratuita as credenciais são enviadas por e-mail: informe o e-mail.");
      return;
    }
    if (disciplinasNovas.length === 0) {
      setErroForm(`Escolha ao menos uma disciplina (${termos.disciplina} e ano acadêmico) que o professor pode lecionar.`);
      return;
    }
    setSalvando(true);
    try {
      const r = await professorService.criar({
        nome: form.nome,
        genero: form.genero,
        data_nascimento: form.data_nascimento,
        telefone: form.telefone,
        email: form.email || undefined,
        disciplinas: disciplinasNovas,
      });
      setCredenciais({ nome: r.data.nome, envio: r.data.credenciais });
      setMensagem(`Professor criado. Código de acesso: ${r.data.codigo}`);
      setNovoAberto(false);
      await carregar();
    } catch (err) {
      setErroForm(formatApiError(err, "Não foi possível criar o professor."));
    } finally {
      setSalvando(false);
    }
  };

  const acao = async (fn: () => Promise<unknown>, falha: string, sucesso?: string) => {
    setErro(null);
    try {
      await fn();
      if (sucesso) setMensagem(sucesso);
      await carregar();
    } catch (err) {
      setErro(formatApiError(err, falha));
    }
  };

  // Parte 28 (Tarefa 55 / back-end Tarefa 152): nova senha temporária, por SMS (por e-mail na demonstração).
  // A falha do envio nunca apaga nem desativa a conta: o reenvio continua disponível.
  const reenviar = async (p: ProfessorComVinculos) => {
    const conta = p.professor;
    if (!(await confirmar({ titulo: "Reenviar credenciais", mensagem: textoConfirmacaoReenvio(conta.nome, canalPrevisto("professor", conta, emDemonstracao)), confirmar: "Reenviar" }))) return;
    setErro(null);
    setMensagem(null);
    setCredenciais(null);
    setReenviandoId(conta.id);
    try {
      const res = await professorService.reenviarCredenciais(conta.id);
      const f = feedbackDoReenvio(res, conta.nome);
      // Recarrega ANTES de avisar: carregar() limpa o erro, e o aviso de "envio falhou" não pode sumir.
      await carregar();
      if (f.tipo === "ok") setMensagem(f.texto);
      else setErro(f.texto);
    } catch (err) {
      setErro(textoErroDoReenvio(err));
    } finally {
      setReenviandoId(null);
    }
  };

  const adicionarDisciplinas = async () => {
    if (!gerindo || acrescentar.length === 0) return;
    setErroDisciplina(null);
    setOcupado(true);
    try {
      for (const d of acrescentar) await professorService.atribuirDisciplina(gerindo.professor.id, d);
      setAcrescentar([]);
      await carregar();
    } catch (err) {
      setErroDisciplina(formatApiError(err, "Não foi possível atribuir a disciplina."));
      await carregar();
    } finally {
      setOcupado(false);
    }
  };

  const removerDisciplina = async (disciplinaId: string) => {
    if (!gerindo) return;
    setErroDisciplina(null);
    setOcupado(true);
    try {
      await professorService.removerDisciplina(gerindo.professor.id, disciplinaId);
      await carregar();
    } catch (err) {
      // 409: o professor ainda leciona a matéria numa turma (a mensagem diz em quais).
      setErroDisciplina(formatApiError(err, "Não foi possível remover a disciplina."));
    } finally {
      setOcupado(false);
    }
  };

  return (
    <div>
      {dialogo}
      <PageBreadcrumb pageTitle="Professores" />
      <div className="space-y-5 rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03] lg:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="max-w-2xl text-sm text-gray-600 dark:text-gray-400">
            Cada professor tem as suas <b>disciplinas</b>: a {termos.disciplina} e o ano acadêmico que pode lecionar. Depois, na gestão de turma
            (<Link href="/gerenciamento/turmas" className="font-medium text-brand-600 hover:underline dark:text-brand-400">Turmas</Link>), escolhe-se o professor de cada {termos.disciplina} da turma,
            entre os que têm a disciplina. Por agora o professor consulta as suas turmas; o lançamento de notas e faltas pelos professores chega numa etapa seguinte.
          </p>
          {podeGerir && <Button size="sm" onClick={abrirNovo}>Novo professor</Button>}
        </div>

        {mensagem && <Alert variant="success" title="Feito" message={mensagem} />}
        {erro && <Alert variant="error" title="Erro" message={erro} />}
        {credenciais && (
          <div className="rounded-lg border border-gray-200 p-3 dark:border-gray-800">
            <AvisoCredenciaisConta credenciais={credenciais.envio} quem={credenciais.nome} />
          </div>
        )}

        {carregando ? (
          <p className="text-sm text-gray-500">Carregando…</p>
        ) : professores.length === 0 ? (
          <p className="text-sm text-gray-500">Ainda não há professores.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-gray-200 text-xs uppercase text-gray-500 dark:border-gray-800">
                <tr>
                  <th className="py-2 pr-4">Nome</th>
                  <th className="py-2 pr-4">Código</th>
                  <th className="py-2 pr-4">Telefone</th>
                  <th className="py-2 pr-4">Estado</th>
                  <th className="py-2 pr-4">Disciplinas</th>
                  <th className="py-2 pr-4">Turmas</th>
                  {podeGerir && <th className="py-2 text-right">Ações</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {professores.map((p) => (
                  <tr key={p.professor.id}>
                    <td className="py-3 pr-4 font-medium text-gray-800 dark:text-white/90">{p.professor.nome}</td>
                    <td className="py-3 pr-4">{p.professor.codigo}</td>
                    <td className="py-3 pr-4">{p.professor.telefone}</td>
                    <td className="py-3 pr-4">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge color={p.professor.status === "ativo" ? "success" : "warning"}>{p.professor.status}</Badge>
                        {p.professor.deve_alterar_senha && (
                          <span title="Ainda não trocou a senha temporária. Se não recebeu as credenciais, use Reenviar credenciais.">
                            <Badge color="warning" size="sm">Credenciais pendentes</Badge>
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 pr-4">{p.disciplinas?.length ?? 0}</td>
                    <td className="py-3 pr-4">{p.vinculos.length}</td>
                    {podeGerir && (
                      <td className="py-3 text-right">
                        <div className="flex justify-end gap-2">
                          <Button size="sm" variant="outline" onClick={() => { setErroDisciplina(null); setAcrescentar([]); setGerindoId(p.professor.id); }}>Disciplinas</Button>
                          {p.professor.status === "ativo" && (
                            <Button size="sm" variant="outline" disabled={reenviandoId !== null} onClick={() => reenviar(p)}>
                              {reenviandoId === p.professor.id ? "A reenviar..." : "Reenviar credenciais"}
                            </Button>
                          )}
                          <Button size="sm" variant="outline" onClick={() => acao(() => (p.professor.status === "ativo" ? professorService.desativar(p.professor.id) : professorService.ativar(p.professor.id)), "Não foi possível alterar o estado.")}>
                            {p.professor.status === "ativo" ? "Desativar" : "Ativar"}
                          </Button>
                          <Button size="sm" variant="danger" onClick={() => setAEliminar(p)}>Excluir</Button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Novo professor (subtela) */}
      <Subtela isOpen={novoAberto} onClose={() => setNovoAberto(false)} titulo="Novo professor" voltarPara="professores">
        <form onSubmit={criar} className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Label>Nome completo *</Label>
              <InputField value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} />
            </div>
            <div>
              <Label>Género *</Label>
              <select className={CLASSE_SELECT} value={form.genero} onChange={(e) => setForm({ ...form, genero: e.target.value as Formulario["genero"] })}>
                <option value="masculino">Masculino</option>
                <option value="feminino">Feminino</option>
              </select>
            </div>
            <div>
              <Label>Data de nascimento * (mín. 18 anos)</Label>
              <InputField type="date" value={form.data_nascimento} onChange={(e) => setForm({ ...form, data_nascimento: e.target.value })} />
            </div>
            <div>
              <Label>Telefone * {emDemonstracao ? "" : "(recebe as credenciais por SMS)"}</Label>
              <InputField value={form.telefone} onChange={(e) => setForm({ ...form, telefone: e.target.value })} inputMode="tel" placeholder="923456789" />
            </div>
            <div>
              <Label>E-mail {emDemonstracao ? "*" : "(opcional)"}</Label>
              <InputField type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} hint={emDemonstracao ? "Obrigatório na demonstração gratuita: as credenciais são enviadas por e-mail, não por SMS." : undefined} />
            </div>
          </div>

          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-gray-800 dark:text-white/90">Disciplinas * <span className="font-normal text-gray-500">(ao menos uma)</span></h3>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Marque os anos acadêmicos em que o professor pode lecionar cada {termos.disciplina}. As turmas são atribuídas depois, na gestão de turma.
            </p>
            <SeletorDisciplinas materias={materias} valor={disciplinasNovas} onChange={setDisciplinasNovas} nomeDoCurso={nomeDoCurso} />
          </div>

          {erroForm && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-400">{erroForm}</p>}
          <div className="flex justify-end gap-3">
            <Button size="sm" variant="outline" type="button" onClick={() => setNovoAberto(false)} disabled={salvando}>Cancelar</Button>
            <Button size="sm" type="submit" disabled={salvando}>{salvando ? "Criando…" : "Criar professor"}</Button>
          </div>
        </form>
      </Subtela>

      {/* Disciplinas de um professor (subtela) */}
      <Subtela isOpen={gerindo !== null} onClose={() => setGerindoId(null)} titulo={gerindo ? `Disciplinas de ${gerindo.professor.nome}` : undefined} voltarPara="professores">
        {gerindo && (
          <div className="space-y-6">
            <section className="space-y-2">
              <h3 className="text-sm font-semibold text-gray-800 dark:text-white/90">Disciplinas atuais</h3>
              {(gerindo.disciplinas ?? []).length === 0 ? (
                <p className="text-sm text-gray-500">Sem disciplinas.</p>
              ) : (
                <ul className="divide-y divide-gray-100 rounded-lg border border-gray-200 dark:divide-gray-800 dark:border-gray-800">
                  {gerindo.disciplinas.map((d) => (
                    <li key={d.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-sm">
                      <span className="text-gray-800 dark:text-white/90">{nomeMateria.get(d.materia_id) ?? d.materia_id} · {rotuloDoAno(d.ano_academico)}</span>
                      <Button size="sm" variant="outline" disabled={ocupado} onClick={() => removerDisciplina(d.id)}>Remover</Button>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="space-y-2">
              <h3 className="text-sm font-semibold text-gray-800 dark:text-white/90">Turmas em que leciona</h3>
              {gerindo.vinculos.length === 0 ? (
                <p className="text-sm text-gray-500">Ainda não foi escolhido para nenhuma turma.</p>
              ) : (
                <ul className="flex flex-wrap gap-2">
                  {gerindo.vinculos.map((v) => (
                    <li key={v.id} className="rounded-full border border-gray-200 px-3 py-1 text-xs text-gray-700 dark:border-gray-700 dark:text-gray-300">
                      Turma {v.codigo_turma} · {nomeMateria.get(v.materia_id) ?? v.materia_id}
                    </li>
                  ))}
                </ul>
              )}
              <p className="text-xs text-gray-500 dark:text-gray-400">
                O professor da turma escolhe-se em <Link href="/gerenciamento/turmas" className="font-medium text-brand-600 hover:underline dark:text-brand-400">Turmas</Link>. Para retirar uma disciplina que ele ainda leciona, troque antes o professor dessa turma.
              </p>
            </section>

            <section className="space-y-3">
              <h3 className="text-sm font-semibold text-gray-800 dark:text-white/90">Adicionar disciplinas</h3>
              <SeletorDisciplinas
                materias={materias}
                valor={acrescentar}
                onChange={setAcrescentar}
                jaTem={(gerindo.disciplinas ?? []).map((d) => ({ materia_id: d.materia_id, ano_academico: d.ano_academico }))}
                nomeDoCurso={nomeDoCurso}
              />
              {erroDisciplina && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-400">{erroDisciplina}</p>}
              <div className="flex justify-end">
                <Button size="sm" onClick={adicionarDisciplinas} disabled={acrescentar.length === 0 || ocupado}>
                  {ocupado ? "Salvando…" : `Adicionar ${acrescentar.length || ""} disciplina(s)`.replace("  ", " ")}
                </Button>
              </div>
            </section>
          </div>
        )}
      </Subtela>

      {/* Confirmação simples (sem campos): continua modal */}
      <Modal isOpen={aEliminar !== null} onClose={() => setAEliminar(null)} className="max-w-[480px] p-6 lg:p-8">
        <div className="space-y-4">
          <h4 className="text-lg font-medium text-gray-800 dark:text-white/90">Excluir professor</h4>
          <p className="text-sm text-gray-600 dark:text-gray-300">
            {aEliminar?.professor.nome} deixa de poder entrar e as suas disciplinas e turmas terminam. O histórico fica registado.
          </p>
          <div className="flex justify-end gap-3">
            <Button size="sm" variant="outline" onClick={() => setAEliminar(null)}>Cancelar</Button>
            <Button
              size="sm"
              variant="danger"
              onClick={async () => {
                const alvo = aEliminar;
                setAEliminar(null);
                if (alvo) await acao(() => professorService.eliminar(alvo.professor.id), "Não foi possível excluir o professor.", "Professor excluído.");
              }}
            >
              Eliminar
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

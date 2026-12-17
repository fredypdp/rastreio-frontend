"use client";

import { useCallback, useEffect, useState } from "react";
import { modulosAdminService } from "@/lib/api";
import { formatApiError } from "@/lib/api/client";
import { useUserCookie } from "@/hooks/useUserCookie";
import { lerValor } from "@/lib/dinheiro";
import { NOME_DO_MODULO } from "@/lib/modulos/rotas";
import type { PrecoVigente, SolicitarAlteracaoPrecoResponse, VersaoPreco } from "@/types/modulos";
import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import Alert from "@/components/ui/alert/Alert";
import Button from "@/components/ui/button/Button";
import { Modal } from "@/components/ui/modal";
import { Subtela } from "@/components/ui/subtela";
import InputField from "@/components/form/input/InputField";
import Label from "@/components/form/Label";
import { formatarKz } from "@/components/paineis/ServicosShared";

const MAX_MOTIVO = 500;
const dataHora = (iso: string) => new Date(iso).toLocaleString("pt-PT");

/**
 * /modulos/precos — preços dos módulos (só o FPP consulta e altera,
 * como exige o servidor). A alteração tem dois passos: o pedido (valor e
 * motivo) envia um código de 6 dígitos para o e-mail do FPP e só a confirmação
 * com o código cria a nova versão do preço.
 */
export default function ModulosPrecosPainel() {
  const { user, loading: carregandoUsuario } = useUserCookie();
  const ehFpp = user?.tipo === "admin" && user?.admin?.role === "fpp";
  const [precos, setPrecos] = useState<PrecoVigente[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState<string | null>(null);

  const [editando, setEditando] = useState<PrecoVigente | null>(null);
  const [valorTexto, setValorTexto] = useState("");
  const [motivo, setMotivo] = useState("");
  const [pedido, setPedido] = useState<SolicitarAlteracaoPrecoResponse["data"] | null>(null);
  const [codigo, setCodigo] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [erroModal, setErroModal] = useState<string | null>(null);

  const [historico, setHistorico] = useState<{ preco: PrecoVigente; versoes: VersaoPreco[] } | null>(null);

  const carregar = useCallback(async () => {
    try {
      setPrecos((await modulosAdminService.listarPrecos()).data);
      setErro(null);
    } catch (e) {
      setErro(formatApiError(e, "Não foi possível carregar os preços."));
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    if (carregandoUsuario || !ehFpp) return;
    void carregar();
  }, [carregar, carregandoUsuario, ehFpp]);

  const abrirEdicao = (p: PrecoVigente) => {
    setEditando(p);
    setValorTexto(String(p.valor).replace(".", ","));
    setMotivo("");
    setPedido(null);
    setCodigo("");
    setErroModal(null);
  };
  const fecharEdicao = () => {
    setEditando(null);
    setPedido(null);
  };

  const pedirCodigo = async () => {
    if (!editando) return;
    const v = lerValor(valorTexto, "Novo valor", { gratuito: false });
    if (v.erro !== undefined) return setErroModal(v.erro);
    if (!motivo.trim()) return setErroModal("Informe o motivo da alteração.");
    setEnviando(true);
    setErroModal(null);
    try {
      const r = await modulosAdminService.solicitarAlteracao({ chave: editando.chave, valor: v.valor, motivo: motivo.trim() });
      setPedido(r.data);
    } catch (e) {
      setErroModal(formatApiError(e, "Não foi possível pedir a alteração."));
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
      const r = await modulosAdminService.confirmarAlteracao(pedido.alteracao_id, codigo.trim());
      setSucesso(`${r.data.descricao}: de ${formatarKz(r.data.valor_anterior)} para ${formatarKz(r.data.valor_novo)} (versão ${r.data.versao}).`);
      fecharEdicao();
      await carregar();
    } catch (e) {
      setErroModal(formatApiError(e, "Não foi possível confirmar a alteração."));
    } finally {
      setEnviando(false);
    }
  };

  const verHistorico = async (p: PrecoVigente) => {
    setErro(null);
    try {
      setHistorico({ preco: p, versoes: (await modulosAdminService.listarVersoes(p.chave)).data });
    } catch (e) {
      setErro(formatApiError(e, "Não foi possível carregar o histórico."));
    }
  };

  const modulosNaOrdem = Array.from(new Set(precos.map((p) => p.modulo)));

  return (
    <div className="space-y-6">
      <PageBreadcrumb pageTitle="Preços dos módulos" />
      {!carregandoUsuario && !ehFpp && <Alert variant="info" title="Só para o FPP" message="Apenas o administrador FPP consulta e altera os preços dos módulos." />}
      {erro && <Alert variant="error" title="Não foi possível concluir" message={erro} />}
      {sucesso && <Alert variant="success" title="Preço alterado" message={`${sucesso} Vale só para quem ainda não contratou: os períodos em curso mantêm o preço contratado.`} />}
      {ehFpp && carregando && <p className="text-sm text-gray-500 dark:text-gray-400">Carregando os preços...</p>}

      {modulosNaOrdem.map((m) => (
        <section key={m} className="rounded-xl border border-gray-200 bg-white p-5 dark:border-white/[0.05] dark:bg-white/[0.03]">
          <h2 className="mb-3 font-semibold text-gray-800 dark:text-white/90">{NOME_DO_MODULO[m] ?? m}</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-gray-500 dark:text-gray-400">
                <tr>
                  <th className="py-2 pr-4 font-medium">Preço</th>
                  <th className="py-2 pr-4 font-medium">Valor</th>
                  <th className="py-2 pr-4 font-medium">Versão</th>
                  <th className="py-2 pr-4 font-medium">Atualizado em</th>
                  <th className="py-2 font-medium">Ações</th>
                </tr>
              </thead>
              <tbody className="text-gray-700 dark:text-gray-300">
                {precos
                  .filter((p) => p.modulo === m)
                  .map((p) => (
                    <tr key={p.chave} className="border-t border-gray-100 dark:border-white/[0.05]">
                      <td className="py-2 pr-4">{p.descricao}</td>
                      <td className="py-2 pr-4 font-medium">{formatarKz(p.valor)}</td>
                      <td className="py-2 pr-4">{p.versao}</td>
                      <td className="py-2 pr-4">{dataHora(p.atualizado_em)}</td>
                      <td className="flex gap-2 py-2">
                        <Button size="sm" variant="outline" type="button" onClick={() => void verHistorico(p)}>
                          Histórico
                        </Button>
                        {ehFpp && (
                          <Button size="sm" type="button" acao onClick={() => abrirEdicao(p)}>
                            Alterar
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}

      <Subtela isOpen={!!editando} onClose={fecharEdicao} className="max-w-[560px] p-6">
        {editando && (
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-gray-800 dark:text-white/90">Alterar preço</h3>
            <p className="text-sm text-gray-600 dark:text-gray-300">
              {editando.descricao}. Valor atual: <strong>{formatarKz(editando.valor)}</strong>.
            </p>
            {erroModal && <Alert variant="error" title="Atenção" message={erroModal} />}
            {!pedido ? (
              <>
                <div>
                  <Label>Novo valor (Kz)</Label>
                  <InputField value={valorTexto} onChange={(e) => setValorTexto(e.target.value)} inputMode="decimal" />
                </div>
                <div>
                  <Label>Motivo ({motivo.length}/{MAX_MOTIVO})</Label>
                  <textarea
                    value={motivo}
                    maxLength={MAX_MOTIVO}
                    onChange={(e) => setMotivo(e.target.value)}
                    rows={3}
                    className="w-full rounded-lg border border-gray-300 bg-transparent px-4 py-2.5 text-sm text-gray-800 dark:border-gray-700 dark:text-white/90"
                  />
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Vamos enviar um código de 6 dígitos para o seu e-mail. O preço só muda depois de o confirmar.
                </p>
                <div className="flex justify-end gap-2">
                  <Button size="sm" variant="outline" type="button" onClick={fecharEdicao}>
                    Cancelar
                  </Button>
                  <Button size="sm" type="button" onClick={pedirCodigo} disabled={enviando}>
                    {enviando ? "Enviando..." : "Enviar código"}
                  </Button>
                </div>
              </>
            ) : (
              <>
                <p className="text-sm text-gray-700 dark:text-gray-300">
                  Enviámos um código para <strong>{pedido.email_mascarado}</strong> (vale {Math.round(pedido.expira_em_segundos / 60)} minutos). Novo valor:{" "}
                  <strong>{formatarKz(pedido.valor_novo)}</strong>.
                </p>
                <div>
                  <Label>Código de 6 dígitos</Label>
                  <InputField value={codigo} onChange={(e) => setCodigo(e.target.value.replace(/\D/g, "").slice(0, 6))} inputMode="numeric" placeholder="000000" />
                </div>
                <div className="flex justify-end gap-2">
                  <Button size="sm" variant="outline" type="button" onClick={fecharEdicao}>
                    Cancelar
                  </Button>
                  <Button size="sm" type="button" onClick={confirmar} disabled={enviando}>
                    {enviando ? "Confirmando..." : "Confirmar alteração"}
                  </Button>
                </div>
              </>
            )}
          </div>
        )}
      </Subtela>

      <Modal isOpen={!!historico} onClose={() => setHistorico(null)} className="max-w-[820px] p-6">
        {historico && (
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-gray-800 dark:text-white/90">Histórico: {historico.preco.descricao}</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-gray-500 dark:text-gray-400">
                  <tr>
                    <th className="py-2 pr-3 font-medium">Versão</th>
                    <th className="py-2 pr-3 font-medium">De</th>
                    <th className="py-2 pr-3 font-medium">Para</th>
                    <th className="py-2 pr-3 font-medium">Quem</th>
                    <th className="py-2 pr-3 font-medium">Quando</th>
                    <th className="py-2 font-medium">Motivo</th>
                  </tr>
                </thead>
                <tbody className="text-gray-700 dark:text-gray-300">
                  {historico.versoes.map((v) => (
                    <tr key={v.id} className="border-t border-gray-100 dark:border-white/[0.05]">
                      <td className="py-2 pr-3">{v.versao}</td>
                      <td className="py-2 pr-3">{v.valor_anterior === null ? "—" : formatarKz(v.valor_anterior)}</td>
                      <td className="py-2 pr-3">{formatarKz(v.valor_novo)}</td>
                      <td className="py-2 pr-3">{v.alterado_por_nome ?? "Catálogo"}</td>
                      <td className="py-2 pr-3">{dataHora(v.criado_em)}</td>
                      <td className="py-2">{v.motivo}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex justify-end">
              <Button size="sm" variant="outline" type="button" onClick={() => setHistorico(null)}>
                Fechar
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

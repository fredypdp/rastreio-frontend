"use client";

import React, { useState } from "react";
import CotaSms from "@/components/comunicacao/CotaSms";
import InputField from "@/components/form/input/InputField";
import Label from "@/components/form/Label";
import Alert from "@/components/ui/alert/Alert";
import Button from "@/components/ui/button/Button";
import { Subtela } from "@/components/ui/subtela";
import { formatarKz } from "@/components/paineis/ServicosShared";
import { formatApiError } from "@/lib/api/client";
import { cotaSmsService } from "@/lib/api/modulos-service";
import type { PacoteSms, SolicitarPacoteSpuriResponse } from "@/types/modulos";

const SELECT = "h-11 w-full rounded-lg border border-gray-300 bg-transparent px-3 text-sm text-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90";

/** Cota de SMS do próprio Spuri (só FPP). O pacote é pago por fora e registado com código por e-mail. */
export default function CotaDoSpuri() {
  const [aberto, setAberto] = useState(false);
  const [pacotes, setPacotes] = useState<PacoteSms[]>([]);
  const [pacote, setPacote] = useState("basico");
  const [motivo, setMotivo] = useState("");
  const [referencia, setReferencia] = useState("");
  const [pedido, setPedido] = useState<SolicitarPacoteSpuriResponse["data"] | null>(null);
  const [codigo, setCodigo] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");
  const [versao, setVersao] = useState(0);

  const abrir = async () => {
    setPedido(null);
    setCodigo("");
    setMotivo("");
    setReferencia("");
    setErro("");
    setAberto(true);
    try {
      setPacotes((await cotaSmsService.doSpuri()).data.pacotes);
    } catch (e) {
      setErro(formatApiError(e, "Não foi possível carregar os pacotes."));
    }
  };

  const executar = async (fn: () => Promise<void>, falha: string) => {
    setEnviando(true);
    setErro("");
    try {
      await fn();
    } catch (e) {
      setErro(formatApiError(e, falha));
    } finally {
      setEnviando(false);
    }
  };

  const pedirCodigo = () => {
    if (!motivo.trim()) return setErro("Informe o motivo.");
    void executar(async () => {
      setPedido((await cotaSmsService.solicitarPacoteSpuri({ pacote, motivo: motivo.trim(), referencia_externa: referencia.trim() || undefined })).data);
    }, "Não foi possível pedir o código.");
  };

  const confirmar = () => {
    if (!pedido || !/^\d{6}$/.test(codigo)) return setErro("O código tem 6 dígitos.");
    void executar(async () => {
      await cotaSmsService.confirmarPacoteSpuri(pedido.solicitacao_id, codigo);
      setAberto(false);
      setVersao((v) => v + 1);
    }, "Não foi possível confirmar o pacote.");
  };

  return (
    <>
      <CotaSms key={versao} carregar={cotaSmsService.doSpuri} acao={<Button size="sm" type="button" onClick={() => void abrir()}>Registar pacote</Button>} />
      <Subtela isOpen={aberto} onClose={() => setAberto(false)} titulo="Registar pacote de SMS do Spuri">
        <div className="max-w-xl space-y-4">
          {erro && <Alert variant="error" title="Erro" message={erro} />}
          {!pedido ? (
            <>
              <div>
                <Label>Pacote</Label>
                <select aria-label="Pacote" className={SELECT} value={pacote} onChange={(e) => setPacote(e.target.value)}>
                  {pacotes.map((p) => (
                    <option key={p.id} value={p.id}>{p.nome} · {p.quantidade.toLocaleString("pt-PT")} SMS · {formatarKz(p.total)}</option>
                  ))}
                </select>
              </div>
              <div>
                <Label>Motivo</Label>
                <InputField value={motivo} onChange={(e) => setMotivo(e.target.value.slice(0, 300))} />
              </div>
              <div>
                <Label>Referência do pagamento (opcional)</Label>
                <InputField value={referencia} onChange={(e) => setReferencia(e.target.value.slice(0, 100))} />
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400">Vamos enviar um código de 6 dígitos para o seu e-mail. A cota só muda depois de o confirmar.</p>
              <Button size="sm" type="button" onClick={pedirCodigo} disabled={enviando || !pacotes.length}>{enviando ? "Enviando..." : "Pedir código"}</Button>
            </>
          ) : (
            <>
              <p className="text-sm text-gray-700 dark:text-gray-300">
                {pedido.previa.quantidade.toLocaleString("pt-PT")} SMS · {formatarKz(pedido.previa.valor)}. Código enviado para {pedido.email_mascarado}.
              </p>
              <div>
                <Label>Código de 6 dígitos</Label>
                <InputField value={codigo} onChange={(e) => setCodigo(e.target.value.replace(/\D/g, "").slice(0, 6))} inputMode="numeric" placeholder="000000" />
              </div>
              <Button size="sm" type="button" onClick={confirmar} disabled={enviando}>{enviando ? "Confirmando..." : "Confirmar pacote"}</Button>
            </>
          )}
        </div>
      </Subtela>
    </>
  );
}

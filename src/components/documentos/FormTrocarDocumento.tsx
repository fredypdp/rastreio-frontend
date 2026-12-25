"use client";

import React, { useState } from "react";
import Label from "@/components/form/Label";
import Input from "@/components/form/input/InputField";
import DocumentUpload from "@/components/form/DocumentUpload";
import Button from "@/components/ui/button/Button";
import SeletorTipoDocumento from "./SeletorTipoDocumento";
import { formDoDocumento } from "@/lib/api/encarregados-service";
import { formatApiError } from "@/lib/api/client";
import { ROTULO_DOCUMENTO, erroDoNumero, normalizarNumeroDocumento, type TipoDocumento } from "@/lib/documento-identificacao";

/** Define ou substitui o documento da CONTA do encarregado (Parte 9): número e PDF andam juntos. */
export default function FormTrocarDocumento({
  tipoAtual, aceitaPassaporte = true, onEnviar,
}: {
  tipoAtual?: TipoDocumento | null;
  aceitaPassaporte?: boolean;
  onEnviar: (form: FormData) => Promise<unknown>;
}) {
  const [tipo, setTipo] = useState<TipoDocumento>(tipoAtual ?? "bi");
  const [numero, setNumero] = useState("");
  const [arquivo, setArquivo] = useState<File>();
  const [erro, setErro] = useState<string | null>(null);
  const [mensagem, setMensagem] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    setErro(null);
    setMensagem(null);
    if (!numero.trim()) return setErro("Informe o número do documento.");
    const erroNumero = erroDoNumero(tipo, numero);
    if (erroNumero) return setErro(erroNumero);
    if (!arquivo) return setErro("Anexe o PDF do documento.");
    setEnviando(true);
    try {
      await onEnviar(formDoDocumento(tipo, numero, arquivo));
      setMensagem("Documento guardado.");
      setNumero("");
      setArquivo(undefined);
    } catch (err) {
      setErro(formatApiError(err, "Não foi possível guardar o documento."));
    } finally {
      setEnviando(false);
    }
  };

  return (
    <form onSubmit={enviar} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <SeletorTipoDocumento id="novo-tipo-documento" rotulo="Tipo de documento" value={tipo} aceitaPassaporte={aceitaPassaporte}
        onChange={(t) => { setTipo(t); setNumero(""); }} />
      <div>
        <Label>Número do {ROTULO_DOCUMENTO[tipo].toLowerCase()}</Label>
        <Input type="text" value={numero} disabled={enviando} onChange={(e) => setNumero(normalizarNumeroDocumento(tipo, e.target.value))} />
      </div>
      <div className="sm:col-span-2">
        <Label>PDF do documento</Label>
        <DocumentUpload id="novo-documento-encarregado" label="Documento" file={arquivo} onChange={(file) => setArquivo(file)} />
      </div>
      {erro && <p className="sm:col-span-2 rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-900/20 dark:text-red-200">{erro}</p>}
      {mensagem && <p className="sm:col-span-2 rounded-lg bg-green-50 p-3 text-sm text-green-700 dark:bg-green-900/20 dark:text-green-300">{mensagem}</p>}
      <div className="sm:col-span-2 flex justify-end">
        <Button size="sm" type="submit" disabled={enviando}>{enviando ? "A guardar..." : "Guardar documento"}</Button>
      </div>
    </form>
  );
}

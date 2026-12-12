// src/lib/utils/baixar-blob.ts
//
// Salva um arquivo (Blob) baixado da API autenticada. O nome é escolhido aqui,
// nunca pelo servidor, e só leva letras, números, ponto, hífen e sublinhado.

export function nomeSeguroDeArquivo(nome: string, padrao = 'documento.pdf'): string {
  const limpo = nome.replace(/[^A-Za-z0-9._-]+/g, '_').replace(/^_+|_+$/g, '');
  return limpo || padrao;
}

export function baixarBlob(blob: Blob, nome: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nomeSeguroDeArquivo(nome);
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  a.remove();
  // Libera depois do clique: o navegador já iniciou o download.
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

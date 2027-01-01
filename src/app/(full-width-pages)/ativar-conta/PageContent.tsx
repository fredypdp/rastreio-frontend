'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

import Input from '@/components/form/input/InputField';
import Label from '@/components/form/Label';
import Button from '@/components/ui/button/Button';
import { tokenStorage } from '@/lib/api';
import { ativacaoService } from '@/lib/api/services';
import { validarNovaSenha } from '@/lib/utils/senha';

/**
 * Página aberta pelo link de ativação enviado por e-mail (/ativar-conta#<chave>).
 * Só define a senha. A chave vem depois do "#" (o navegador não a envia ao
 * servidor ao abrir a página) e é retirada da barra de endereços logo que é
 * lida; fica só em memória. Abrir o link não o gasta.
 */
export default function AtivarContaPageContent() {
  // null = o endereço ainda não foi lido; '' = não trouxe chave.
  const [chave, setChave] = useState<string | null>(null);
  const [novaSenha, setNovaSenha] = useState('');
  const [confirmacao, setConfirmacao] = useState('');
  const [erros, setErros] = useState<string[]>([]);
  const [enviando, setEnviando] = useState(false);
  const [concluido, setConcluido] = useState(false);
  const [erroServidor, setErroServidor] = useState<string | null>(null);

  useEffect(() => {
    const lerChave = () => {
      const lida = window.location.hash.slice(1);
      if (!lida) {
        setChave((atual) => atual ?? '');
        return;
      }
      window.history.replaceState(null, '', window.location.pathname);
      setErroServidor(null);
      setChave(lida);
    };
    lerChave();
    window.addEventListener('hashchange', lerChave);
    return () => window.removeEventListener('hashchange', lerChave);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (enviando || !chave) return;

    const errosValidacao = validarNovaSenha(novaSenha, confirmacao);
    setErros(errosValidacao);
    setErroServidor(null);
    if (errosValidacao.length > 0) return;

    setEnviando(true);
    try {
      await ativacaoService.ativar(chave, novaSenha);
      // Uma sessão aberta neste navegador pode ser de outra conta.
      tokenStorage.remove();
      setConcluido(true);
    } catch (error) {
      setErroServidor(
        error instanceof Error && error.message ? error.message : 'Não foi possível definir a senha. Tente novamente.'
      );
    } finally {
      setEnviando(false);
    }
  };

  const semChave = chave === '';

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 p-4 dark:bg-gray-900">
      <div className="w-full max-w-md rounded-lg bg-white p-8 shadow-lg dark:bg-gray-800">
        {concluido ? (
          <div className="text-center">
            <h2 className="mb-2 text-xl font-semibold text-gray-900 dark:text-white">Senha definida!</h2>
            <p className="mb-6 text-gray-600 dark:text-gray-400">A sua conta está ativa. Entre com a senha que acabou de definir.</p>
            <Link
              href="/login"
              className="rounded-lg bg-blue-600 px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-700"
            >
              Ir para o login
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <h1 className="mb-2 text-xl font-semibold text-gray-900 dark:text-white">Ativar a conta</h1>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Defina a sua senha. O link é de uso único e vale por 72 horas.
              </p>
            </div>

            {semChave && (
              <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-800 dark:bg-red-900/20 dark:text-red-400">
                O link está incompleto. Abra de novo o endereço que recebeu por e-mail.
              </div>
            )}

            <div>
              <Label htmlFor="nova_senha">Nova senha</Label>
              <Input
                id="nova_senha"
                name="nova_senha"
                type="password"
                placeholder="Mínimo de 8 caracteres"
                value={novaSenha}
                disabled={enviando || !chave}
                onChange={(e) => setNovaSenha(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="confirmacao">Confirmar a senha</Label>
              <Input
                id="confirmacao"
                name="confirmacao"
                type="password"
                placeholder="Repita a senha"
                value={confirmacao}
                disabled={enviando || !chave}
                onChange={(e) => setConfirmacao(e.target.value)}
              />
            </div>

            {erros.length > 0 && (
              <div className="rounded-lg border border-red-200 bg-red-50 p-4 dark:border-red-800 dark:bg-red-900/20">
                <ul className="list-inside list-disc space-y-1">
                  {erros.map((erro) => (
                    <li key={erro} className="text-sm text-red-700 dark:text-red-400">{erro}</li>
                  ))}
                </ul>
              </div>
            )}

            {erroServidor && (
              <div className="rounded-lg border border-red-200 bg-red-50 p-4 dark:border-red-800 dark:bg-red-900/20">
                <p className="text-sm text-red-700 dark:text-red-400">{erroServidor}</p>
                <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
                  Se o link expirou ou já foi usado, peça a quem criou a sua conta que reenvie as credenciais.
                </p>
              </div>
            )}

            <Button disabled={enviando || !chave} className="w-full" size="sm">
              {enviando ? 'A guardar...' : 'Definir senha'}
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}

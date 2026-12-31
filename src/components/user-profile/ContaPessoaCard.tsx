// src/components/user-profile/ContaPessoaCard.tsx
"use client";

import React from 'react';
import Link from 'next/link';
import Badge from '@/components/ui/badge/Badge';
import ContatoComConfirmacao from './ContatoComConfirmacao';
import VerificacaoTelefoneCard from './VerificacaoTelefoneCard';
import VerificacaoEmailCard from './VerificacaoEmailCard';
import type { MeuPerfilResponse, PermissaoDetalhe } from '@/types/api';
import { ROTULOS_RELACAO } from '@/types/contas';

const ROTULO_TIPO: Record<string, string> = {
  secretario: 'Secretário',
  professor: 'Professor',
  encarregado: 'Encarregado',
};

const ROTULO_ESTADO: Record<string, string> = { ativo: 'Ativa', inativo: 'Inativa' };

/** Agrupa as permissões pelo grupo do catálogo, na ordem em que o servidor as manda. */
function porGrupo(detalhes: PermissaoDetalhe[]) {
  const grupos = new Map<string, PermissaoDetalhe[]>();
  for (const d of detalhes) {
    if (!d.nome) continue;
    grupos.set(d.grupo, [...(grupos.get(d.grupo) ?? []), d]);
  }
  return [...grupos.entries()];
}

/**
 * Perfil das contas de secretário, professor e encarregado: dados da conta,
 * a academia (secretário e professor), as permissões (secretário) e os
 * educandos (encarregado). O telefone e o e-mail são da própria pessoa e ela
 * mesma os altera aqui (PUT /me/telefone e /me/email), com código no contato
 * atual quando ele está verificado. Cada contato mostra se está verificado e
 * tem a ação para o verificar (link por e-mail, código por SMS).
 */
export default function ContaPessoaCard({ profile, onAtualizado }: { profile: MeuPerfilResponse; onAtualizado?: () => void }) {
  const linha = (rotulo: string, valor?: string | null) => (
    <div>
      <p className="text-xs text-gray-500 dark:text-gray-400">{rotulo}</p>
      <p className="text-sm font-medium text-gray-800 dark:text-white/90">{valor || '—'}</p>
    </div>
  );

  const tipo = ROTULO_TIPO[profile.tipo_real ?? profile.tipo];
  const estado = profile.status ? ROTULO_ESTADO[profile.status] : undefined;
  const grupos = porGrupo(profile.permissoes_detalhes ?? []);

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-gray-200 p-5 dark:border-gray-800 lg:p-6">
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <h4 className="text-lg font-semibold text-gray-800 dark:text-white/90">{profile.nome}</h4>
          {tipo && <Badge color="primary">{tipo}</Badge>}
          {estado && <Badge color={profile.status === 'ativo' ? 'success' : 'warning'}>{`Conta ${estado.toLowerCase()}`}</Badge>}
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {linha('Código de acesso', profile.codigo)}
          {profile.nome_academia && linha('Instituição', `${profile.nome_academia} (${profile.codigo_academia})`)}
          {linha('E-mail', profile.email)}
          {linha('Telefone', profile.telefone)}
        </div>
        <p className="mt-4 text-xs text-gray-500 dark:text-gray-400">
          Para alterar a senha ou ativar a verificação em duas etapas, use <Link href="/configuracoes/seguranca" className="underline">Segurança</Link>.
        </p>
      </div>

      <div className="rounded-2xl border border-gray-200 p-5 dark:border-gray-800 lg:p-6">
        <h4 className="mb-4 text-base font-semibold text-gray-800 dark:text-white/90">Meus contatos</h4>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:gap-4">
          <div className="space-y-3">
            <ContatoComConfirmacao campo="telefone" valorAtual={profile.telefone ?? ''} onAtualizado={onAtualizado} />
            <VerificacaoTelefoneCard telefone={profile.telefone ?? ''} explicarIndisponivel />
          </div>
          <div className="space-y-3">
            <ContatoComConfirmacao campo="email" valorAtual={profile.email ?? ''} onAtualizado={onAtualizado} />
            <VerificacaoEmailCard email={profile.email ?? ''} verificado={Boolean(profile.email_verificado)} onAtualizado={onAtualizado} />
          </div>
        </div>
      </div>

      {grupos.length > 0 && (
        <div className="rounded-2xl border border-gray-200 p-5 dark:border-gray-800 lg:p-6">
          <h4 className="mb-3 text-base font-semibold text-gray-800 dark:text-white/90">Minhas permissões</h4>
          <div className="space-y-3">
            {grupos.map(([grupo, itens]) => (
              <div key={grupo}>
                <p className="mb-1 text-xs text-gray-500 dark:text-gray-400">{grupo}</p>
                <div className="flex flex-wrap gap-2">
                  {itens.map((p) => (
                    <span key={p.chave} title={p.descricao}>
                      <Badge color="light">{p.nome}</Badge>
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {profile.educandos && (
        <div className="rounded-2xl border border-gray-200 p-5 dark:border-gray-800 lg:p-6">
          <h4 className="mb-3 text-base font-semibold text-gray-800 dark:text-white/90">Meus educandos</h4>
          {profile.educandos.length === 0 ? (
            <p className="text-sm text-gray-500">Nenhum educando vinculado.</p>
          ) : (
            <ul className="divide-y divide-gray-100 dark:divide-gray-800">
              {profile.educandos.map((e) => (
                <li key={e.codigo_estudante} className="py-2 text-sm text-gray-700 dark:text-gray-300">
                  {e.nome} ({e.codigo_estudante}){e.relacao ? ` · ${e.relacao === 'outro' ? e.relacao_outro : ROTULOS_RELACAO[e.relacao]}` : ''}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

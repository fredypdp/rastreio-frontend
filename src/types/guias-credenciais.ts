// src/types/guias-credenciais.ts
//
// Tarefa 52 (back Tarefa 148): guia de avaliação final (PDF) do ensino superior e
// credenciais pendentes da demonstração.

/** Uma versão do guia de avaliação final. O caminho do storage nunca sai do servidor. */
export interface GuiaAvaliacaoFinal {
  id: string;
  codigo_academia: string;
  versao: number;
  nome_arquivo: string;
  tamanho_bytes: number;
  sha256: string;
  enviado_por_id: string;
  enviado_por_tipo: string;
  enviado_em: string;
}

/** GET /academia/avaliacao-final/guia */
export interface GuiaAvaliacaoFinalAcademiaResponse {
  data: {
    /** false para escola: o guia é só do ensino superior. */
    aplicavel: boolean;
    atual: GuiaAvaliacaoFinal | null;
    versoes: GuiaAvaliacaoFinal[];
  };
}

/** Linha de GET /dominis/avaliacao-final/guias (versão atual + identificação da academia). */
export interface GuiaAvaliacaoFinalAdminItem extends GuiaAvaliacaoFinal {
  nome_academia: string;
  total_versoes: number;
}

export interface CredencialPendente {
  id: string;
  tipo: 'estudante' | 'encarregado';
  conta_id: string;
  codigo: string;
  nome: string;
  criado_em: string;
}

/** GET /academia/credenciais-pendentes — vale com ou sem o módulo pago. */
export interface CredenciaisPendentesResponse {
  data: {
    total: number;
    itens: CredencialPendente[];
    em_demonstracao: boolean;
    gestao_ativa: boolean;
    /** Gestão Acadêmica paga (não é demonstração). */
    modulo_gestao_pago: boolean;
    pode_enviar: boolean;
    envio_bloqueado: boolean;
    demonstracao_fim: string | null;
    limite_demonstracao: number;
    mensagem_demonstracao: string;
  };
}

export interface ResultadoEnvioPendente {
  id: string;
  tipo: 'estudante' | 'encarregado';
  codigo: string;
  nome: string;
  /** 'enviada' | 'falha' | 'conta_indisponivel' */
  resultado: string;
  credenciais?: { enviada: boolean; motivo?: string };
}

/** POST /academia/credenciais-pendentes/enviar */
export interface EnviarCredenciaisPendentesResponse {
  message: string;
  data: { enviadas: number; falhas: number; itens: ResultadoEnvioPendente[] };
}

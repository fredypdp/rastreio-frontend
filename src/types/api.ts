// src/types/api.ts

// =====================
// BASE TYPES
// =====================

export type UserType = 'academia' | 'estudante' | 'admin' | 'secretario' | 'professor' | 'encarregado';
export type AdminRole = 'fpp' | 'adm' | 'gerente';
export type AdminType = AdminRole;

/**
 * Natureza da academia: pública ou privada.
 * Antes era 'escola' | 'superior' — agora é 'public' | 'private'.
 */
export type AcademiaType = 'public' | 'private';

/**
 * Nível da academia: escola ou ensino superior.
 * Anteriormente este papel era desempenhado por AcademiaType.
 */
export type AcademiaNivel = 'escola' | 'superior';

export type NivelEscolar = 'fundamental' | 'medio' | 'misto';

export type AnoAcademico = AnoFundamental | AnoMedio | AnoSuperior;

/**
 * Anos do ensino fundamental. Formato: [1-9]_ano_fundamental
 */
export type AnoFundamental =
  | '1_ano_fundamental' | '2_ano_fundamental' | '3_ano_fundamental'
  | '4_ano_fundamental' | '5_ano_fundamental' | '6_ano_fundamental'
  | '7_ano_fundamental' | '8_ano_fundamental' | '9_ano_fundamental';

/**
 * Anos do ensino médio. Formato: [n]_ano_medio
 */
export type AnoMedio =
  | '1_ano_medio' | '2_ano_medio' | '3_ano_medio' | '4_ano_medio';

/**
 * Anos do ensino superior. Formato: [n]_ano_superior
 */
export type AnoSuperior = `${number}_ano_superior`;

/** @deprecated Use AnoFundamental | AnoMedio | AnoSuperior separadamente. */
export type AnoEscolar = AnoFundamental | AnoMedio;

export type StatusEscolar            = 'inativo' | 'em_andamento' | 'finalizado';
export type StatusEscolarFundamental = StatusEscolar;
export type StatusEscolarMedio       = StatusEscolar;
export type StatusSuperior           = 'inativo' | 'em_andamento' | 'finalizado';
export type StatusGeralEstudante     = 'inativo' | 'ativo' | 'arquivado' | 'pendente_documentos';
export type StatusGeral              = StatusGeralEstudante;

/**
 * Períodos letivos.
 * - Escolar (fixo): 1_trimestre, 2_trimestre, 3_trimestre
 * - Superior (dinâmico): [n]_semestre
 */
export type Periodo =
  | '1_trimestre' | '2_trimestre' | '3_trimestre'
  | `${number}_semestre`;

export type CursoType   = 'medio' | 'superior';
export type ModeloCursoMedio = 'liceu' | 'tecnico';
export type MateriaType = 'fundamental' | 'medio' | 'superior';
export type Turno = 'manha' | 'tarde' | 'noite';
export type Genero      = 'masculino' | 'feminino';

export type TipoEnsino = 'fundamental' | 'medio' | 'superior';
export type JobStatus = 'pending' | 'processing' | 'done' | 'failed';
export type JobEventType = 'job_enqueued' | 'job_progress' | 'job_done' | 'job_failed';
/** Date-only ISO string (YYYY-MM-DD), correspondente ao tipo `date` na documentação da API. */
export type ApiDate = string;

// =====================
// REQUEST TYPES
// =====================

/**
 * Cadastrar uma escola (nível 'escola').
 * - nivel: discriminante — sempre 'escola'
 * - type: natureza da escola — 'public' | 'private'
 */
export interface CriarEscolaRequest {
  nivel: 'escola';
  type: AcademiaType;
  nome: string;
  nif: string;
  alvara?: File;
  provincia: string;
  endereco: string;
  telefone?: string;
  email?: string;
  website?: string;
  nivel_escolar: NivelEscolar;
  cursos?: string[];
  anos_academicos?: string[];
}

/**
 * Cadastrar uma universidade/superior (nível 'superior').
 * - nivel: discriminante — sempre 'superior'
 * - type: natureza da instituição — 'public' | 'private'
 */
export interface CriarUniversidadeRequest {
  nivel: 'superior';
  type: AcademiaType;
  nome: string;
  nif: string;
  alvara?: File;
  provincia: string;
  endereco: string;
  telefone?: string;
  email?: string;
  website?: string;
  cursos?: string[];
}

/**
 * Cadastro público de academia (sem autenticação) — POST /academia/cadastro.
 * Mesmos campos de CriarEscolaRequest/CriarUniversidadeRequest, mais um campo
 * `senha` obrigatório exclusivo deste fluxo: quem se autocadastra deve definir a
 * própria senha antes de enviar o pedido. Não usar este tipo no fluxo administrativo
 * (CriarEscolaRequest/CriarUniversidadeRequest continuam como estavam).
 */
export type CadastroAcademiaPublicaRequest = (CriarEscolaRequest | CriarUniversidadeRequest) & {
  senha: string;
};

/**
 * Resposta de POST /academia/cadastro (Tarefa 150 do back-end): o pedido NÃO cria a conta na hora.
 * Fica como solicitação pendente; um administrador FPP a aprova ou reprova.
 */
export interface CadastroAcademiaPublicaResponse {
  message: string;
  data: {
    id: string;
    status: 'pendente';
  };
}

export interface AnoLetivoItem {
  ano_letivo: string;
  tipo: 'escolar' | 'superior';
  definido_por: string;
  definido_em: string;
}

export interface LoginRequest {
  usuario: string;
  senha: string;
}

export interface DocumentoExtra {
  id: string;
  rotulo: string;
  tipo: 'pdf' | 'jpg';
  obrigatorio: boolean;
  /** Um documento pode se aplicar a mais de um ano acadêmico ao mesmo tempo. */
  anos_academicos: AnoAcademico[];
  ativo: boolean;
  created_at: string;
  updated_at: string;
}

export interface DocumentoExtraPayload {
  rotulo: string;
  tipo: 'pdf' | 'jpg';
  obrigatorio: boolean;
  anos_academicos: AnoAcademico[];
}

export interface CriarEstudanteRequest {
  nome: string;
  /** Obrigatório. "masculino" | "feminino" */
  genero: Genero;
  /** Obrigatório. Formato ISO: "YYYY-MM-DD". */
  data_nascimento: ApiDate;
  email?: string;
  telefone?: string;
  /** Alias antigo de `encarregado.telefone` (continua aceito pela API). */
  telefone_encarregado?: string;
  /**
   * Encarregado (Parte 5). Obrigatório para o nível fundamental/médio: o contato do
   * estudante é o dele. Dados pessoais só são necessários quando o encarregado ainda
   * não tem conta; com um encarregado já existente basta o telefone.
   */
  encarregado?: import('@/types/contas').BlocoEncarregado;
  /** Não pode ser igual ao BI do encarregado de educação (trim + case-insensitive). */
  bilhete_identidade?: string;
  /** Não pode ser igual ao BI do estudante (trim + case-insensitive). */
  bilhete_identidade_encarregado?: string;
  ano_escolar_fundamental?: string | null;
  ano_escolar_medio?: string | null;
  curso_medio_id?: string | null;
  ano_superior?: string | null;
  curso_superior_id?: string | null;
  /** Código de uma turma ativa à qual o estudante será vinculado no cadastro. */
  codigo_turma?: string;
  /** Obrigatório quando `declaracao` for enviada; deve ser o ano acadêmico imediatamente anterior. */
  declaracao_ano_academico?: string;
  bi_estudante?: File;
  bi_encarregado?: File;
  cedula_estudante?: File;
  declaracao?: File;
  certificado_6_ano_fundamental?: File;
  certificado_9_ano_fundamental?: File;
  certificado_ensino_medio?: File;
  [campo: `documento_extra_${string}`]: File | string | null | undefined;
}

export interface MotivoEstudanteRequest {
  motivo: string;
}

export type SolicitacaoStatusAcademicoTipo = 'interrupcao' | 'desvinculacao' | 'revinculacao';
export type SolicitacaoStatusAcademicoStatus = 'pendente' | 'aprovada' | 'reprovada' | 'cancelada';

export interface CriarSolicitacaoStatusAcademicoRequest {
  motivo: string;
}

export interface CriarSolicitacaoRevinculacaoRequest extends CriarSolicitacaoStatusAcademicoRequest {
  tipo_ensino?: TipoEnsino;
  curso_medio_id?: string | null;
  curso_superior_id?: string | null;
}

export interface CriarSolicitacaoStatusAcademicoResponse {
  message: string;
  codigo_solicitacao: string;
  status: SolicitacaoStatusAcademicoStatus;
}

export interface SolicitacaoStatusAcademico {
  id?: string;
  codigo_solicitacao: string;
  codigo_academia: string;
  academia_nome?: string;
  codigo_estudante: string;
  estudante_nome?: string;
  tipo: SolicitacaoStatusAcademicoTipo;
  status: SolicitacaoStatusAcademicoStatus;
  motivo: string;
  tipo_ensino?: TipoEnsino;
  curso_medio_id?: string | null;
  curso_superior_id?: string | null;
  observacao_academia?: string;
  motivo_reprovacao?: string;
  created_at: string;
  updated_at?: string;
}

export interface ListarSolicitacoesStatusAcademicoParams {
  status?: SolicitacaoStatusAcademicoStatus | SolicitacaoStatusAcademicoStatus[];
  tipo?: SolicitacaoStatusAcademicoTipo | SolicitacaoStatusAcademicoTipo[];
  codigo_academia?: string;
  codigo_estudante?: string;
  limit?: number;
  offset?: number;
  token?: string;
}

export interface ListarSolicitacoesStatusAcademicoResponse {
  solicitacoes: SolicitacaoStatusAcademico[];
  total: number;
  total_geral?: number;
  limit?: number;
  offset?: number;
}

export interface DecidirSolicitacaoStatusAcademicoRequest {
  solicitacao_id: string;
  observacao_academia?: string;
}

export interface ReprovarSolicitacaoStatusAcademicoRequest {
  solicitacao_id: string;
  motivo_reprovacao: string;
}

export interface DecidirSolicitacaoStatusAcademicoResponse {
  message: string;
  codigo_solicitacao?: string;
}

export type RevincularEstudanteRequest =
  | { tipo_ensino: 'fundamental'; ano_escolar_fundamental: string }
  | { tipo_ensino: 'medio'; ano_escolar_medio: string; curso_medio_id: string }
  | { tipo_ensino: 'superior'; curso_superior_id: string };

export interface MensagemResponse {
  message: string;
}

export interface DocumentosObrigatorios {
  declaracao: string[];
  certificado_6_ano_fundamental: string[];
  certificado_9_ano_fundamental: string[];
  certificado_ensino_medio: string[];
}

export interface AtualizarDocumentosObrigatoriosRequest {
  declaracao?: string[];
  certificado_6_ano_fundamental?: string[];
  certificado_9_ano_fundamental?: string[];
  certificado_ensino_medio?: string[];
}

export interface DocumentosObrigatoriosResponse {
  codigo_academia: string;
  documentos_obrigatorios: DocumentosObrigatorios;
}

export interface AtualizarDocumentosObrigatoriosResponse {
  message: string;
  documentos_obrigatorios: DocumentosObrigatorios;
}

export interface DocumentoMatricula {
  documento_id?: string;
  tipo?: string;
  nivel?: 'fundamental' | 'medio' | 'superior' | 'escopo_desconhecido' | string;
  ano_academico?: string;
  versao?: number;
  path: string;
  file_url?: string;
  download_url?: string;
}

export interface AcademiaStorageUsage {
  codigo_academia: string;
  nome?: string;
  used_bytes: number;
  used_human: string;
}

export interface AccountFileUsage {
  path: string;
  name: string;
  size_bytes: number;
  size_human?: string;
  managed: boolean;
}

export interface StorageQuotaResponse {
  provider: 'mega' | 'local' | string;
  total_bytes: number;
  used_bytes: number;
  available_bytes: number;
  managed_bytes?: number;
  outside_academias_bytes?: number;
  unmanaged_bytes?: number;
  total_human: string;
  used_human: string;
  available_human: string;
  managed_human?: string;
  outside_academias_human?: string;
  unmanaged_human?: string;
  academias?: AcademiaStorageUsage[];
  account_files?: AccountFileUsage[];
}

export interface RegistrarFaltasRequest {
  codigo_estudante: string;
  data: ApiDate;
  materia_disciplinar_id: string;
  /** Obrigatório — trimestre (escola) ou semestre (superior). */
  periodo: Periodo;
  quantidade: number;
  observacao?: string;
  sumario_id?: string;
}

/** Configuração de faltas da academia (GET/PUT /academia/faltas/configuracao). */
export interface ConfiguracaoFaltas {
  codigo_academia: string;
  /** null = a academia não definiu limite de faltas por período. */
  limite_faltas_por_periodo: number | null;
  /** Só pode ser true quando há limite definido. */
  reprovacao_por_faltas: boolean;
  atualizado_em?: string;
}

export interface DefinirConfiguracaoFaltasRequest {
  limite_faltas_por_periodo: number | null;
  reprovacao_por_faltas: boolean;
}

export interface ConfiguracaoFaltasResponse {
  data: ConfiguracaoFaltas;
}

export interface DefinirConfiguracaoFaltasResponse {
  message: string;
  data: ConfiguracaoFaltas;
}

export interface CorrigirFaltaRequest {
  quantidade: number;
  observacao?: string;
  motivo: string;
  /** Omitido preserva o vínculo atual; para remover, use a rota de desvinculação. */
  sumario_id?: string;
}

export interface CorrigirFaltaResponse {
  message: string;
  id: string;
}

export interface CriarAdminRequest {
  nome: string;
  email: string;
  /** Obrigatório no backend para qualquer role: 9 dígitos, sem DDI. */
  telefone: string;
  role: AdminType;
}

export interface DesativarRequest {
  motivo: string;
}

export interface MateriasChaveCursoAnoDTO {
  ano_academico: AnoMedio;
  materias_chave: string[];
}

export type CriarCursoMedioRequest = {
  nome: string;
  /** Modelo do curso médio. O backend usa essa escolha para montar os anos automaticamente. */
  modelo: ModeloCursoMedio;
};

export type CriarCursoSuperiorRequest = {
  nome: string;
  /** Obrigatório para superior: quantidade total de semestres. */
  quantidade_semestres: number;
};

export type CriarCursoRequest = CriarCursoMedioRequest | CriarCursoSuperiorRequest;

export type AtualizarCursoRequest = {
  nome?: string;
};

export type CriarMateriaFundamentalRequest = {
  nome: string;
  type?: 'fundamental';
  /** Fundamental permite 1 a 9 anos acadêmicos próprios da academia. */
  anos_academicos: AnoFundamental[];
  curso_id?: never;
  periodo?: never;
  pendencia_permitida?: never;
  pendencia_nivel_conclusao?: never;
};

export type CriarMateriaMedioRequest = {
  nome: string;
  type?: 'medio';
  /** Médio permite múltiplos anos acadêmicos pertencentes ao curso, exceto 4_ano_medio para matérias convencionais. */
  anos_academicos: AnoMedio[];
  curso_id: string;
  periodo?: never;
  pendencia_permitida?: never;
  pendencia_nivel_conclusao?: never;
};

export type CriarMateriaSuperiorRequest = {
  nome: string;
  type?: 'superior';
  /** Superior exige exatamente um ano acadêmico calculado pelo curso. */
  anos_academicos: string[];
  curso_id: string;
  /** Obrigatório no POST; a rota legado de definição posterior foi removida. */
  periodo: AnoSuperior;
  pendencia_permitida?: boolean;
  pendencia_nivel_conclusao?: AnoSuperior;
};

export type CriarMateriaRequest =
  | CriarMateriaFundamentalRequest
  | CriarMateriaMedioRequest
  | CriarMateriaSuperiorRequest;

export interface AtualizarMateriaRequest {
  nome?: string;
  anos_academicos?: string[];
  curso_id?: string;
  /** Apenas matérias superiores podem aceitar pendência. */
  pendencia_permitida?: boolean;
  /** Apenas matérias superiores: semestre limite para concluir a pendência. */
  pendencia_nivel_conclusao?: string;
}

export type CampoEdicaoDadoEstudante =
  | 'nome'
  | 'bilhete_identidade'
  | 'bilhete_identidade_encarregado'
  | 'data_nascimento';

export type StatusSolicitacaoEdicaoDadoEstudante = 'pendente' | 'aprovada' | 'reprovada';

/**
 * @deprecated A rota genérica PUT /estudante/dados-pessoais foi removida.
 * Use as solicitações documentadas de edição de dados sensíveis. O telefone do
 * encarregado pertence à conta do encarregado (PUT /me/telefone) ou é trocado
 * pela academia (PUT /academia/estudante/:codigo/encarregado).
 */
export interface AtualizarDadosPessoaisEstudanteRequest {
  nome?: string;
  /** Quando ambos forem enviados, não podem ser iguais (trim + case-insensitive). */
  bilhete_identidade?: string;
  bilhete_identidade_encarregado?: string;
  data_nascimento?: ApiDate;
}

/**
 * PUT /estudante/bilhete-identidade — autoatualização do BI do próprio
 * estudante, sem aprovação. Só é aceita pela API quando o estudante NÃO
 * está vinculado a uma academia no momento (status 'inativo'). Quando
 * vinculado (status 'ativo' ou 'pendente_documentos'), use
 * criarSolicitacaoEdicao('bilhete_identidade', ...) em vez desta.
 */
export interface AtualizarBilheteIdentidadeSemAcademiaRequest {
  bilhete_identidade: string;
}

export interface CriarSolicitacaoEdicaoDadoEstudanteRequest {
  novo_valor: string;
  documento: File;
}

export interface CriarSolicitacaoEdicaoDadoEstudanteResponse {
  message: string;
  codigo_solicitacao: string;
  campo: CampoEdicaoDadoEstudante;
  status: StatusSolicitacaoEdicaoDadoEstudante;
}

export interface SolicitacaoEdicaoDadoEstudante {
  codigo_solicitacao: string;
  codigo_estudante: string;
  codigo_academia: string;
  campo: CampoEdicaoDadoEstudante;
  valor_atual: string;
  valor_solicitado: string;
  documento_temporario_path?: string;
  documento_temporario_url?: string;
  documento?: DocumentoMatricula | null;
  documentos?: Record<string, DocumentoMatricula | string | null | undefined>;
  status: StatusSolicitacaoEdicaoDadoEstudante;
  motivo_reprovacao?: string | null;
  solicitado_por: string;
  decidido_por?: string | null;
  created_at: string;
  updated_at: string;
  version: number;
}

export interface ListarSolicitacoesEdicaoDadoEstudanteParams {
  status?: StatusSolicitacaoEdicaoDadoEstudante;
  campo?: CampoEdicaoDadoEstudante;
  codigo_estudante?: string;
  limit?: number;
  offset?: number;
}

export interface DecidirSolicitacaoEdicaoDadoEstudanteResponse {
  message: string;
  codigo_solicitacao: string;
  status: StatusSolicitacaoEdicaoDadoEstudante;
}

export interface ReprovarSolicitacaoEdicaoDadoEstudanteRequest {
  motivo_reprovacao: string;
}

export interface ListarSolicitacoesEdicaoDadoEstudanteResponse {
  solicitacoes: SolicitacaoEdicaoDadoEstudante[];
  limit: number;
  offset: number;
  total: number;
}

/**
 * Fluxo de alteração de NIF de academia (nif deixou de ser único entre
 * academias). A academia solicita; só um Admin (role 'adm' ou 'fpp') pode
 * aprovar ou reprovar — diferente de SolicitacaoEdicaoDadoEstudante, que é
 * decidida pela própria academia. Sem documento comprobatório.
 */
export type StatusSolicitacaoAlteracaoNIFAcademia = 'pendente' | 'aprovada' | 'reprovada';

export interface CriarSolicitacaoAlteracaoNIFAcademiaRequest {
  novo_nif: string;
}

export interface CriarSolicitacaoAlteracaoNIFAcademiaResponse {
  message: string;
  codigo_solicitacao: string;
  nif_atual: string;
  nif_solicitado: string;
  status: StatusSolicitacaoAlteracaoNIFAcademia;
}

export interface SolicitacaoAlteracaoNIFAcademia {
  codigo_solicitacao: string;
  codigo_academia: string;
  nif_atual: string;
  nif_solicitado: string;
  status: StatusSolicitacaoAlteracaoNIFAcademia;
  motivo_reprovacao?: string | null;
  solicitado_por: string;
  decidido_por?: string | null;
  created_at: string;
  updated_at: string;
  version: number;
}

export interface ListarSolicitacoesAlteracaoNIFAcademiaParams {
  status?: StatusSolicitacaoAlteracaoNIFAcademia;
  codigo_academia?: string;
  limit?: number;
  offset?: number;
}

export interface ListarSolicitacoesAlteracaoNIFAcademiaResponse {
  solicitacoes: SolicitacaoAlteracaoNIFAcademia[];
  limit: number;
  offset: number;
  total: number;
}

export interface DecidirSolicitacaoAlteracaoNIFAcademiaResponse {
  message: string;
  codigo_solicitacao: string;
  status: StatusSolicitacaoAlteracaoNIFAcademia;
}

export interface ReprovarSolicitacaoAlteracaoNIFAcademiaRequest {
  motivo_reprovacao: string;
}

export interface AtualizarDadosAcademicosEstudanteRequest {
  ano_escolar_fundamental?: string;
  ano_escolar_medio?: string;
  ano_superior?: string;
  semestre_atual?: number;
  curso_medio_id?: string;
  curso_superior_id?: string;
}

export interface AtualizarDadosAcademiaRequest {
  nome?: string;
  provincia?: string;
  endereco?: string;
  website?: string;
}

export interface AtualizarEmailUsuarioRequest {
  email: string;
}

export interface AtualizarTelefoneUsuarioRequest {
  telefone: string;
}

export interface AtualizarDadosAdminRequest {
  nome?: string;
}

export interface AtualizarRoleAdminRequest {
  novo_role: AdminType;
}

export interface AlterarSenhaRequest {
  senha_atual: string;
  nova_senha: string;
}

export interface SolicitarRecuperacaoRequest {
  identificador: string;
  /** Opcional: omitido, o backend tenta estudante, academia e admin, nessa ordem. */
  tipo?: UserType;
}

export interface SolicitarVerificacaoRequest {
  identificador: string;
  tipo: UserType;
}

export interface AlterarCursoRequest {
  curso_id: string;
  tipo_ensino: 'medio' | 'superior';
}

/**
 * @deprecated A avaliação final não possui rota pública de execução manual.
 * Configure regras em /academia/avaliacao-final/regras e registre notas;
 * o backend calcula automaticamente nota_final, aprovado e progressão.
 */
export interface RegistrarAvaliacaoFinalRequest {
  codigo_estudante: string;
  /** Nível acadêmico atual (ex: '3_ano_fundamental', '2_ano_medio', '1_semestre') */
  nivel_ano_academico_atual: string;
  /** @deprecated O backend calcula aprovado pela fórmula da regra. */
  aprovado: boolean;
  observacao?: string;
}

/**
 * @deprecated Use RegistrarAvaliacaoFinalRequest.
 */
export interface RegistrarAprovacaoAnoRequest {
  codigo_estudante: string;
  tipo_ensino: TipoEnsino;
  nivel_atual: string;
  proximo_nivel?: string;
  aprovado: boolean;
  observacao?: string;
}

/**
 * Parâmetros de filtro para GET /notas
 * Proteção: admin ou academia
 */
export interface ListarNotasParams {
  /** Paginação: padrão 50, máximo 100 */
  limit?: number;
  /** Paginação: padrão 0 */
  offset?: number;
  /** Ex: '2025_2026' */
  ano_letivo?: string | string[];
  /** Ex: '3_ano_fundamental' */
  ano_academico?: string | string[];
  /** UUID do curso (filtra por nível médio ou superior) */
  curso_id?: string | string[];
  /** Código da turma (requer codigo_academia em consultas admin) */
  codigo_turma?: string | string[];
  /** '1_trimestre' | '2_trimestre' | '3_trimestre' | '1_semestre' | '2_semestre' */
  periodo?: string | string[];
  /** UUID da matéria disciplinar */
  materia_disciplinar_id?: string | string[];
  /** Categoria da nota. Ex: 'nota_professor' | 'prova_trimestral' | 'exame_final' */
  categoria?: string | string[];
  /**
   * Código da academia.
   * Para admin: filtra por academia.
   * Para academia autenticada: ignorado (sempre usa o próprio código).
   */
  codigo_academia?: string | string[];
  /** Tipo de avaliação final, quando este filtro for usado pelo backend. */
  type?: string | string[];
  /** Filtra registros que já receberam (true) ou não (false) evento compensatório de correção. */
  corrigido?: boolean;
  /** Token JWT; usa tokenStorage.get() se omitido */
  token?: string;
}
 
/**
 * Parâmetros de filtro para GET /faltas
 * Proteção: admin ou academia
 */
export interface ListarFaltasParams {
  /** Paginação: padrão 50, máximo 100 */
  limit?: number;
  /** Paginação: padrão 0 */
  offset?: number;
  /** Ex: '2025_2026' */
  ano_letivo?: string | string[];
  /** Ex: '3_ano_fundamental' */
  ano_academico?: string | string[];
  /** UUID do curso (filtra por nível médio ou superior) */
  curso_id?: string | string[];
  /** Código da turma (requer codigo_academia em consultas admin) */
  codigo_turma?: string | string[];
  /** Período da matéria: '1_trimestre' | '2_trimestre' | '3_trimestre' | '1_semestre' | '2_semestre' */
  periodo?: string | string[];
  /** UUID da matéria disciplinar */
  materia_disciplinar_id?: string | string[];
  /**
   * Código da academia.
   * Para admin: filtra por academia.
   * Para academia autenticada: ignorado (sempre usa o próprio código).
   */
  codigo_academia?: string | string[];
  /** Filtro `type` aceito por GET /faltas. */
  type?: string | string[];
  /** Filtra registros que já receberam (true) ou não (false) evento compensatório de correção. */
  corrigido?: boolean;
  /** Token JWT; usa tokenStorage.get() se omitido */
  token?: string;
}
 
/**
 * Parâmetros de filtro para GET /avaliacoes
 * Proteção: autenticado (qualquer tipo)
 */
export interface ListarAvaliacoesParams {
  /** Paginação: padrão 50, máximo 100 */
  limit?: number;
  /** Paginação: padrão 0 */
  offset?: number;
  /** Filtro oficial atual da API: 'fundamental' | 'medio' | 'superior'. */
  nivel?: TipoEnsino;
  /** Ex: '2025_2026' */
  ano_letivo?: string;
  /** Ano acadêmico/semestre em que o estudante foi re/aprovado. Ex: '3_ano_fundamental' ou '2_semestre' */
  ano_academico_atual?: string;
  /** Etapa pública da regra de avaliação final: normal, recurso, especial, etc. */
  type?: string;
  /** Código da turma (requer codigo_academia em consultas admin) */
  codigo_turma?: string;
  /**
   * Código da academia.
   * Para admin: filtra por academia.
   * Para academia autenticada: ignorado (sempre usa o próprio código).
   */
  codigo_academia?: string;
  /** Token JWT; usa tokenStorage.get() se omitido */
  token?: string;
}
 
/**
 * Parâmetros de filtro para GET /aprovacoes (aprovado = true)
 * Proteção: autenticado (qualquer tipo)
 */
export interface ListarAprovacoesParams {
  /** Paginação: padrão 50, máximo 100 */
  limit?: number;
  /** Paginação: padrão 0 */
  offset?: number;
  /** Filtro oficial atual da API: 'fundamental' | 'medio' | 'superior'. */
  nivel?: TipoEnsino;
  /** Ex: '2025_2026' */
  ano_letivo?: string;
  /** Ano acadêmico/semestre em que o estudante foi aprovado. Ex: '3_ano_fundamental' ou '2_semestre' */
  ano_academico_atual?: string;
  /** Etapa pública da regra de avaliação final: normal, recurso, especial, etc. */
  type?: string;
  /** Código da turma (requer codigo_academia em consultas admin) */
  codigo_turma?: string;
  /**
   * Código da academia.
   * Para admin: filtra por academia.
   * Para academia autenticada: ignorado (sempre usa o próprio código).
   */
  codigo_academia?: string;
  /** Token JWT; usa tokenStorage.get() se omitido */
  token?: string;
}
 
/**
 * Parâmetros de filtro para GET /reprovacoes (aprovado = false)
 * Proteção: autenticado (qualquer tipo)
 */
export interface ListarReprovacoesParams {
  /** Paginação: padrão 50, máximo 100 */
  limit?: number;
  /** Paginação: padrão 0 */
  offset?: number;
  /** Filtro oficial atual da API: 'fundamental' | 'medio' | 'superior'. */
  nivel?: TipoEnsino;
  /** Ex: '2025_2026' */
  ano_letivo?: string;
  /** Ano acadêmico/semestre em que o estudante foi reprovado. Ex: '3_ano_fundamental' ou '2_semestre' */
  ano_academico_atual?: string;
  /** Etapa pública da regra de avaliação final: normal, recurso, especial, etc. */
  type?: string;
  /** Código da turma (requer codigo_academia em consultas admin) */
  codigo_turma?: string;
  /**
   * Código da academia.
   * Para admin: filtra por academia.
   * Para academia autenticada: ignorado (sempre usa o próprio código).
   */
  codigo_academia?: string;
  /** Token JWT; usa tokenStorage.get() se omitido */
  token?: string;
}

// ── Notas ────────────────────────────────────────────────────────────────────

export type TipoNota = 'escolar' | 'superior';

export type CategoriaNotaEscolar =
  | 'nota_professor'
  | 'prova_trimestral'
  | 'exame_final'
  | 'exame_recurso'
  | 'nota_pap';

export type CategoriaNota = CategoriaNotaEscolar | string;

/**
 * Fórmula textual declarativa (`formula_textual_v1`) usada pelo backend para
 * avaliação final. Ex.: `([nota_professor,1_trimestre]+[prova_trimestral,1_trimestre])/2`.
 */
export type AvaliacaoFinalFormulaTextual = string;

export type EscopoMateriaAplicavelFundamental = {
  ano_academico: string;
  materias: string[];
};

export type EscopoMateriaAplicavelCurso = {
  curso_id: string;
  ano_academico: string;
  materias: string[];
};

export type EscopoAnosAcademicosMedio = {
  curso_id: string;
  anos_academicos: AnoMedio[];
};

interface CriarRegraAvaliacaoFinalBaseRequest {
  /** Obrigatório. Identifica a etapa pública; espaços são normalizados pelo backend. */
  type: string;
  nome: string;
  descricao?: string;
  nota_minima_aprovacao: number;
  /** O backend extrai automaticamente a partir de formula quando omitido. */
  categorias_envolvidas?: CategoriaNota[];
  /** Fórmula textual v1; o modelo JSON em árvore antigo foi removido. */
  formula: AvaliacaoFinalFormulaTextual;
  /** Exclusivo de regra raiz; descendentes são acionadas por reprovação ancestral. */
  nota_despertadora?: string;
  aplica_se_reprovado_em_type?: string | null;
}

export type CriarRegraAvaliacaoFinalRequest =
  | (CriarRegraAvaliacaoFinalBaseRequest & {
      nivel: 'fundamental';
      anos_academicos: AnoFundamental[];
      materias_aplicaveis?: EscopoMateriaAplicavelFundamental[];
      limite_materias_pendentes?: never;
    })
  | (CriarRegraAvaliacaoFinalBaseRequest & {
      nivel: 'medio';
      anos_academicos: EscopoAnosAcademicosMedio[];
      materias_aplicaveis?: EscopoMateriaAplicavelCurso[];
      limite_materias_pendentes: number;
    })
  | (CriarRegraAvaliacaoFinalBaseRequest & {
      nivel: 'superior';
      anos_academicos?: never;
      materias_aplicaveis?: EscopoMateriaAplicavelCurso[];
      limite_materias_pendentes: number;
    });

export interface EditarRegraAvaliacaoFinalRequest {
  nome: string;
  descricao?: string;
  nota_minima_aprovacao: number;
  formula: AvaliacaoFinalFormulaTextual;
}

export interface RegraAvaliacaoFinal {
  id: string;
  codigo_academia: string;
  type: string;
  nome: string;
  descricao?: string;
  nivel: TipoEnsino;
  anos_academicos?: string[] | EscopoAnosAcademicosMedio[];
  nota_minima_aprovacao: number;
  categorias_envolvidas: CategoriaNota[];
  formula: AvaliacaoFinalFormulaTextual;
  aplica_se_reprovado_em_type?: string | null;
  materias_aplicaveis?: EscopoMateriaAplicavelFundamental[] | EscopoMateriaAplicavelCurso[];
  limite_materias_pendentes?: number | null;
  status: 'ativo' | 'inativo' | 'deletado' | string;
  version: number;
}

export interface AvaliacaoFinalAutomaticaResultado {
  message: string;
  tipo_ensino: TipoEnsino;
  type: string;
  aprovado: boolean;
  nota_final: number;
  nota_minima_aprovacao: number;
  resultado: string;
  turmas_removidas?: string[];
}

export interface RegistrarNotaResponse {
  message: string;
  estudante: string;
  materia: string;
  nota: number;
  ano_academico: string;
  periodo: string;
  periodos_validos: string[];
  avaliacoes_finais_automaticas?: AvaliacaoFinalAutomaticaResultado[];
}

export interface RegistrarNotasRequest {
  codigo_estudante: string;
  periodo: Periodo;
  materia_disciplinar_id: string;
  tipo: TipoNota;
  categoria: CategoriaNota;
  nota: number;
  observacao?: string;
}

export interface CorrigirNotaRequest {
  nota: number;
  observacao?: string;
  motivo: string;
}

export interface CorrigirNotaResponse {
  message: string;
  id: string;
}

export interface CriarCategoriaNotaRequest {
  codigo: string;
  nome: string;
  descricao?: string;
  /** Anos acadêmicos nos quais a categoria pode ser usada. */
  anos_academicos: string[];
}

// ── Turmas ───────────────────────────────────────────────────────────────────

export interface CriarTurmaRequest {
  codigo_turma: string;
  nivel: string;
  turno: Turno;
  curso_id?: string;
  /** Só para grupos do 4.º ano médio. Omitido = sem tema. */
  tema_trabalho?: string;
}

export interface AtualizarTurmaRequest {
  nivel?: string;
  turno?: string;
  curso_id?: string;
  /** Só para grupos do 4.º ano médio. Omitido = não altera; string vazia = remove o tema. */
  tema_trabalho?: string;
}

export interface AdicionarEstudanteTurmaRequest {
  codigo_estudante: string;
}

// ── Ano Letivo ────────────────────────────────────────────────────────────────

/**
 * POST /academia/definir-ano-letivo
 * O backend infere o tipo pelo cadastro da academia. Não envie `type`, `tipo` nem `periodo`.
 */
export interface DefinirAnoLetivoAcademiaRequest {
  /** Opcional: quando omitido, o backend usa o ano letivo global atual. */
  ano_letivo?: string; // formato: YYYY_YYYY  ex: "2025_2026"
}

/**
 * POST /admin/definir-ano-letivo-geral
 * O backend calcula automaticamente o ano letivo oficial global pelo ano civil atual.
 */
export interface DefinirAnoLetivoGlobalRequest {
  /** Tipo de ano letivo oficial global a definir. */
  type: AnoLetivoTipo;
  /** Formato: YYYY_YYYY  ex: "2026_2027" */
  ano_letivo: string;
}

/**
 * @deprecated Substituído por DefinirAnoLetivoAcademiaRequest.
 */
export interface DefinirAnoLetivoRequest {
  ano_letivo: string;
}

// =====================
// RESPONSE TYPES
// =====================

export interface AuthResponse {
  token: string;
  nome: string;
  type: UserType;
  codigo?: string;
  email?: string;
  role?: AdminType;
  /**
   * true enquanto a conta usa a senha temporária: o único passo permitido é a
   * troca obrigatória em /trocar-senha (o servidor recusa o resto com 403).
   */
  deve_alterar_senha?: boolean;
}

/**
 * Resultado do envio das credenciais temporárias, devolvido nas respostas de
 * criação de estudante, academia e administrador e no reenvio de credenciais.
 * Falha de envio nunca desfaz a criação: a conta passa a ser elegível ao reenvio.
 */
export interface CredenciaisEnvio {
  canal: 'sms' | 'email';
  enviada: boolean;
  motivo?:
    | 'ambiente_nao_producao'
    | 'provedor_nao_configurado'
    | 'falha_envio'
    | 'em_fila'
    | 'telefone_invalido'
    | 'canal_indisponivel'
    | 'canal_email_indisponivel';
}

/** POST /estudantes/:codigo/credenciais/reenviar e equivalentes de academia/admin. */
export interface ReenviarCredenciaisResponse {
  message: string;
  credenciais: CredenciaisEnvio;
}

export interface ApiResponse<T> {
  data: T;
  message?: string;
}

// ── Modelos de domínio ────────────────────────────────────────────────────────

export interface Nota {
  id: string;
  codigo_estudante: string;
  codigo_academia: string;
  estudante_nome?: string;
  academia_nome?: string;
  ano_lectivo: string;
  ano_academico: string;
  periodo: Periodo;
  materia_disciplinar_id: string;
  materia_nome?: string;
  tipo: TipoNota;
  categoria: CategoriaNota;
  nota: number;
  observacao?: string;
  registrado_por?: string;
  valor_anterior?: number;
  motivo_correcao?: string;
  corrigido_por?: string;
  corrigido_em?: string;
  registered_at: string;
  event_id: string;
  version: number;
}

export interface Falta {
  id: string;
  codigo_estudante: string;
  codigo_academia: string;
  estudante_nome?: string;
  academia_nome?: string;
  ano_lectivo: string;
  ano_academico: string;
  data: ApiDate;
  materia_disciplinar_id: string;
  materia_nome?: string;
  /** Período em que a falta foi registada; string vazia indica legado sem período. */
  periodo: Periodo | '';
  quantidade: number;
  observacao?: string;
  registrado_por?: string;
  valor_anterior?: number;
  motivo_correcao?: string;
  corrigido_por?: string;
  corrigido_em?: string;
  registered_at: string;
  event_id: string;
  version: number;
  sumario_id?: string;
  sumario_titulo?: string;
}

export interface AprovacaoAno {
  id: string;
  codigo_estudante: string;
  codigo_academia: string;
  ano_lectivo: string;
  tipo_ensino: TipoEnsino;
  nivel_atual: string;
  proximo_nivel?: string;
  aprovado: boolean;
  observacao?: string;
  registered_at: string;
  event_id: string;
  version: number;
}

/**
 * Avaliação final — projecção projection_avaliacao_final.
 * Campos alinhados com AvaliacaoFinalDTO do backend.
 */

export interface AvaliacaoFinalResultadoMateria {
  materia_id: string;
  nota_final: number;
  aprovado: boolean;
  type: string;
  formula_snapshot?: AvaliacaoFinalFormulaTextual;
  regra_avaliacao_final_id?: string;
  pendencia_permitida?: boolean;
}

export interface AvaliacaoFinal {
  id: string;
  event_id: string;
  codigo_estudante: string;
  codigo_academia: string;
  ano_lectivo: string;
  tipo_ensino: TipoEnsino;
  /** Campo real da projecção: ano_academico_atual */
  ano_academico_atual: string;
  proximo_ano_academico?: string;
  /** Etapa pública configurada na regra: normal, recurso, especial, etc. */
  type?: string;
  aprovado: boolean;
  nota_final?: number;
  nota_minima_aprovacao?: number;
  regra_avaliacao_final_id?: string;
  formula_snapshot?: AvaliacaoFinalFormulaTextual;
  aplica_se_reprovado_em_type?: string | null;
  aprovado_com_pendencia?: boolean;
  resultados_materias?: AvaliacaoFinalResultadoMateria[];
  observacao?: string;
  registered_at: string;
  version: number;
}

export type GerirAnosAcademicosRequest =
  | { type: 'fundamental'; anos_academicos: string[] }
  | { type: 'medio'; curso_id: string; anos_academicos: string[] };

export interface GerirAnosAcademicosResponse {
  message: string;
  type: TipoEnsino;
  curso_id?: string;
  anos_academicos: string[];
  periodos?: string[];
}

export interface ListarAnosAcademicosResponse {
  academia: Pick<AcademiaDetalhada, 'nivel' | 'nivel_escolar' | 'anos_academicos'>;
  cursos: Curso[];
}

export interface Curso {
  id: string;
  nome: string;
  type: CursoType;
  modelo?: 'liceu' | 'tecnico';
  anos_academicos: string[];
  periodos?: string[];
  codigo_academia: string;
  status: 'ativo' | 'inativo' | 'deletado';
  deleted_at?: string;
  created_at: string;
  updated_at: string;
  version: number;
}

export interface Materia {
  id: string;
  nome: string;
  type: MateriaType;
  anos_academicos?: string[];
  codigo_academia: string;
  curso_id?: string;
  /** Apenas para tipo 'superior'. */
  periodo?: string;
  pendencia_permitida?: boolean;
  pendencia_nivel_conclusao?: string;
  status: 'ativo' | 'inativo' | 'deletado';
  deleted_at?: string;
  created_at: string;
  updated_at: string;
  version: number;
}

export type MetodoPagamentoServico = 'GPO' | 'REF' | 'GPO_QR';

// ── Serviços: catálogo fixo (Parte 7 — Transporte e Atividade extracurricular) ──
export type TipoServico = 'transporte' | 'atividade';
/** Modo de um preço: `nenhum` = não definido neste nível; `gratuito` = não gera cobrança; `valor` = com preço. */
export type ModoPrecoServico = 'nenhum' | 'gratuito' | 'valor';
/** Modo do prazo geral do Transporte: `gratuito` = nenhum mês é cobrado em nenhuma rota. */
export type ModoPrazoServico = 'nenhum' | 'gratuito' | 'meses';

export interface VeiculoTransporte { id: string; nome: string; ativo: boolean; }
export interface RotaTransporte {
  id: string; nome: string; horario_embarque: string; ativo: boolean;
  preco_modo: ModoPrecoServico; preco: number; prazo_meses: number[];
  veiculos: VeiculoTransporte[];
  /** Resolvido pelo servidor (preço/prazo geral ou da rota). */
  preco_efetivo: number; gratuito_efetivo: boolean; meses_efetivos: number[];
  /** O que falta configurar para o estudante poder pedir esta rota. */
  problemas: string[]; configurado: boolean;
}
export interface TransporteConfig {
  id: string; codigo_academia: string; ativo: boolean;
  /** false = a academia ainda não configurou o Transporte (nada gravado). */
  persistido: boolean;
  preco_geral_modo: ModoPrecoServico; preco_geral: number;
  prazo_geral_modo: ModoPrazoServico; prazo_geral_meses: number[];
  tem_taxa_inscricao: boolean; valor_taxa_inscricao: number;
  metodos_pagamento: MetodoPagamentoServico[]; metodos_pagamento_taxa_inscricao: MetodoPagamentoServico[];
  anos_academicos_disponiveis: string[]; cursos_disponiveis: string[];
  rotas: RotaTransporte[];
}
/** PUT /academia/servicos-extras/transporte — campo ausente não muda. */
export interface TransportePayload {
  preco_geral_modo?: ModoPrecoServico; preco_geral?: number;
  prazo_geral_modo?: ModoPrazoServico; prazo_geral_meses?: number[];
  valor_taxa_inscricao?: number;
  metodos_pagamento?: MetodoPagamentoServico[]; metodos_pagamento_taxa_inscricao?: MetodoPagamentoServico[];
  anos_academicos_disponiveis?: string[]; cursos_disponiveis?: string[];
  ativo?: boolean;
}
export interface RotaPayload {
  nome: string; horario_embarque: string;
  preco_modo: ModoPrecoServico; preco?: number; prazo_meses: number[];
}

export interface HorarioAtividade { dia_semana: number; hora_inicio: string; hora_fim: string; }
export interface TurmaAtividade { id: string; nome: string; ativo: boolean; membros: number; }
export interface MembroTurmaAtividade { codigo_estudante: string; solicitacao_id: string; desde: string; }
export interface AtividadeServico {
  id: string; codigo_academia: string; nome: string; instrutor: string; coletiva: boolean;
  gratuito: boolean; preco: number; prazo_meses: number[];
  tem_taxa_inscricao: boolean; valor_taxa_inscricao: number;
  metodos_pagamento: MetodoPagamentoServico[]; metodos_pagamento_taxa_inscricao: MetodoPagamentoServico[];
  anos_academicos_disponiveis: string[]; cursos_disponiveis: string[];
  ativo: boolean; horarios: HorarioAtividade[]; turmas: TurmaAtividade[];
  problemas: string[]; configurado: boolean;
}
export interface AtividadePayload {
  nome?: string; instrutor?: string; coletiva?: boolean; gratuito?: boolean;
  preco?: number; prazo_meses?: number[]; valor_taxa_inscricao?: number;
  metodos_pagamento?: MetodoPagamentoServico[]; metodos_pagamento_taxa_inscricao?: MetodoPagamentoServico[];
  anos_academicos_disponiveis?: string[]; cursos_disponiveis?: string[];
  horarios?: HorarioAtividade[];
}
export interface ServicosAcademiaResponse { transporte: TransporteConfig; atividades: AtividadeServico[]; total_atividades: number; }

/** Visão de quem paga (catálogo do estudante e lista pública): só o que está ativo e configurado. */
interface CatalogoPagamento {
  tem_taxa_inscricao: boolean; valor_taxa_inscricao: number;
  /** Já filtrados pelo provedor ativo da academia; o aviso explica a lista vazia de um serviço pago. */
  metodos_pagamento: MetodoPagamentoServico[]; metodos_pagamento_aviso?: FinanceiroAvisoMetodos;
  metodos_pagamento_taxa_inscricao: MetodoPagamentoServico[]; metodos_pagamento_taxa_inscricao_aviso?: FinanceiroAvisoMetodos;
}
export interface CatalogoRotaTransporte {
  id: string; nome: string; horario_embarque: string; gratuito: boolean; preco: number; meses: number[];
  veiculos: Array<{ id: string; nome: string }>;
}
export interface CatalogoTransporte extends CatalogoPagamento {
  id: string; tipo: 'transporte'; nome: string; rotas: CatalogoRotaTransporte[];
}
export interface CatalogoAtividade extends CatalogoPagamento {
  id: string; tipo: 'atividade'; nome: string; instrutor: string; coletiva: boolean;
  gratuito: boolean; preco: number; meses: number[]; horarios: HorarioAtividade[];
}
export interface CatalogoServicos { transporte: CatalogoTransporte | null; atividades: CatalogoAtividade[]; total: number; }

export type ProvedorComunicacao = 'GOSMS' | 'ZIETT';
export interface RemetenteComunicacao {
  id: string; provedor: ProvedorComunicacao; identificador: string; token_configurado: boolean;
  configurado_por: string; configurado_por_tipo: 'admin'; created_at: string; updated_at: string;
}
export interface RemetenteComunicacaoPayload { provedor: ProvedorComunicacao; identificador: string; token_api: string; }
export type StatusMensagemComunicacao = 'enviada' | 'falhou';
export interface TentativaEnvioComunicacao {
  provedor: ProvedorComunicacao; sucesso: boolean;
  mensagem_externa_id?: string; erro_codigo?: string; erro_mensagem?: string;
}
export interface MensagemComunicacao {
  id: string; destinatario: string; conteudo: string;
  provedor_tentado_1: ProvedorComunicacao; provedor_tentado_2?: ProvedorComunicacao; provedor_utilizado?: ProvedorComunicacao;
  status: StatusMensagemComunicacao; mensagem_externa_id?: string; detalhes_tentativas: TentativaEnvioComunicacao[];
  enviado_por: string; enviado_por_tipo: 'admin' | 'academia'; codigo_academia?: string; created_at: string;
}
export interface EnviarMensagemComunicacaoPayload { destinatario: string; conteudo: string; }
export interface ListarMensagensComunicacaoResponse { mensagens: MensagemComunicacao[]; total: number; limit: number; offset: number; }
export interface ProvedorPadraoComunicacaoResponse { provedor_padrao: ProvedorComunicacao | null; atualizado_em?: string | null; }

export type StatusSolicitacaoServicoExtra = 'pendente' | 'aprovada_pendente_pagamento_taxa_inscricao' | 'vinculada' | 'reprovada' | 'cancelada_antes_da_vinculacao' | 'cancelada';
export interface SolicitacaoServicoExtra {
  id: string; servico_extra_id: string; codigo_academia: string; codigo_estudante: string;
  /** O que foi pedido: o tipo do serviço e, no transporte, a rota e os veículos; a turma da atividade coletiva é a escolhida na aprovação. */
  tipo_servico: TipoServico; rota_id?: string | null; veiculo_ids: string[]; turma_id?: string | null;
  status: StatusSolicitacaoServicoExtra; motivo_reprovacao?: string; motivo_cancelamento?: string;
  cancelada_por?: 'academia' | 'estudante'; documento_path?: string; documento_url?: string;
  valor_taxa_inscricao: number; metodos_pagamento_taxa_inscricao: MetodoPagamentoServico[];
  /** Na visão do estudante: por que a lista de métodos da taxa veio vazia. */
  metodos_pagamento_taxa_inscricao_aviso?: FinanceiroAvisoMetodos;
  aprovada_por?: string; reprovada_por?: string; vinculada_em?: string; created_at: string; updated_at: string;
}
/** Só existe mensalidade (um lançamento por mês cobrado do serviço). */
export type TipoLancamentoServicoExtra = 'mensalidade';
export type EstadoLancamentoServicoExtra = 'pendente' | 'anulada' | 'pago';
export interface PendenciaServicoExtra { tipo_lancamento: TipoLancamentoServicoExtra; ano?: number; mes?: number; estado: EstadoLancamentoServicoExtra; valor: number; }
/** Transporte: `rota_id` e ao menos um `veiculo_ids` da rota. Atividade: sem rota nem veículo. O documento é sempre opcional. */
export interface SolicitarServicoExtraRequest { documento?: File; rota_id?: string; veiculo_ids?: string[]; }
export interface IniciarPagamentoTaxaInscricaoRequest { solicitacao_id: string; metodo_pagamento: MetodoPagamentoServico; telefone?: string; }
export interface IniciarPagamentoObrigacaoRequest { solicitacao_id: string; tipo_lancamento: TipoLancamentoServicoExtra; ano?: number; mes?: number; metodo_pagamento: MetodoPagamentoServico; telefone?: string; }

export interface Sumario {
  id: string;
  codigo_academia: string;
  sumario_titulo: string;
  descricao?: string;
  periodo: Periodo;
  ano_academico: AnoFundamental | AnoMedio | AnoSuperior;
  nivel: MateriaType;
  type: 'escolar' | 'superior';
  curso_id?: string;
  materia_id: string;
  criado_por?: string;
  status: 'ativo' | 'deletado';
  created_at: string;
  updated_at: string;
  version: number;
}

export interface CriarSumarioRequest {
  sumario_titulo: string;
  descricao?: string;
  materia_id: string;
  periodo: Periodo;
  ano_academico: AnoFundamental | AnoMedio | AnoSuperior;
}

export interface AtualizarSumarioRequest {
  sumario_titulo?: string;
  descricao?: string;
}

export interface Turma {
  id: string;
  codigo_turma: string;
  codigo_academia: string;
  nivel: string;
  curso_id?: string;
  turno: Turno;
  /** 'grupo' no 4.º ano médio (sem turmas, só grupos); 'turma' nos demais níveis. */
  tipo_agrupamento?: 'turma' | 'grupo';
  /** Tema do trabalho do grupo (apenas no 4.º ano médio). */
  tema_trabalho?: string;
  estudantes: string[];
  /**
   * Histórico de estudantes por ano letivo.
   * Chave: ano_letivo (ex: "2025_2026") → valor: lista de codigo_estudante
   */
  historico_estudantes_ano_letivo?: Record<string, string[]>;
  status: 'ativo' | 'inativo' | 'deletado';
  status_alterado_por?: string;
  status_alterado_em?: string;
  created_at: string;
  updated_at: string;
  deleted_at?: string;
  version: number;
}

// =====================================
// FINANCEIRO / PROVEDORES DE PAGAMENTO (PSP)
// =====================================

export type FinanceiroContextoTipo = 'spuri' | 'academia';
/** Ambiente do backend (finance.AmbienteAtual): "test" ou "prod". */
export type FinanceiroAmbiente = 'test' | 'prod';

/**
 * Campo de credencial exigido por um provedor (GET /financeiro/provedores).
 * O formulário de credenciais é montado a partir destes campos — o
 * frontend não conhece os campos de nenhum provedor em particular. `secreto`
 * indica que o valor nunca volta da API (nem mascarado).
 */
export interface FinanceiroCampoCredencial {
  chave: string;
  rotulo: string;
  obrigatorio: boolean;
  secreto: boolean;
  ajuda?: string;
  /** Pede um campo de texto maior (chaves RSA, por exemplo). Só apresentação. */
  multilinha?: boolean;
  /** Como o valor tem de começar (ex.: "GPO_"). Só avisa mais cedo; o servidor é quem decide. */
  prefixo?: string;
}

/**
 * Provedor de serviços de pagamento (PSP) implementado no backend. `id` é o
 * identificador gravado nas cobranças e credenciais (ex.: "APPYPAY");
 * `metodos` são os métodos de pagamento que ele suporta.
 */
export interface FinanceiroProvedor {
  id: string;
  nome: string;
  slug: string;
  metodos: FinanceiroMetodoPagamento[];
  campos_credenciais: FinanceiroCampoCredencial[];
  usa_segredo_webhook: boolean;
  cabecalho_webhook?: string;
  webhooks?: string[];
}

export type ListarFinanceiroProvedoresResponse = FinanceiroProvedor[];

/**
 * Credenciais mascaradas de um provedor num contexto — retornadas por
 * criação, atualização e listagem. `credenciais_mascaradas` é indexado pelas
 * chaves de `FinanceiroCampoCredencial` (campos secretos nunca aparecem).
 * `ativo` indica que este é o provedor definido para o contexto.
 */
export interface FinanceiroCredencial {
  id: string;
  contexto_tipo: FinanceiroContextoTipo;
  codigo_academia?: string;
  ambiente: FinanceiroAmbiente;
  provedor: string;
  credenciais_mascaradas: Record<string, string>;
  ativo: boolean;
  webhook_header_name?: string;
  updated_at: string;
  /**
   * Só na resposta de uma EDIÇÃO (PUT, ou POST sobre credencial existente).
   * `cobrancas_pendentes`: pendentes do provedor no contexto. `snapshot_criado`:
   * a edição alterou valores enquanto havia pendentes que dependiam da credencial
   * editada, então as credenciais ANTERIORES ficaram arquivadas só para
   * concluí-las (consulta, cancelamento e webhook) e são descartadas quando a
   * última for resolvida. Omitidos quando valem 0/false.
   */
  snapshot_criado?: boolean;
  cobrancas_pendentes?: number;
}

/**
 * Códigos estáveis de FinanceiroAvisoMetodos: por que a lista de métodos de
 * pagamento chegou vazia ao pagador.
 */
export type FinanceiroAvisoMetodosCodigo =
  | 'PROVEDOR_NAO_CONFIGURADO'
  | 'METODOS_NAO_SUPORTADOS_PELO_PROVEDOR'
  | 'NENHUM_METODO_HABILITADO';

/**
 * Explicação devolvida pelo backend (campos aditivos `*_aviso`) quando a lista
 * de métodos que o pagador pode usar veio vazia. Só existe nesse caso.
 */
export interface FinanceiroAvisoMetodos {
  codigo: FinanceiroAvisoMetodosCodigo | (string & {});
  mensagem: string;
}

/**
 * Corpo de POST /financeiro/credenciais e PUT /financeiro/credenciais/:id.
 *
 * `credenciais` é indexado pelas chaves que o provedor declara em
 * `campos_credenciais`. O backend NÃO recebe campos de webhook aqui: para os
 * provedores que autenticam webhooks por segredo, o segredo é gerado pelo
 * servidor (crypto/rand, 15 caracteres) na primeira configuração da
 * credencial, e o nome do cabeçalho é uma constante fixa
 * (X-Spuri-Webhook-Secret, finance.WebhookHeaderName). Configurar
 * credenciais de um provedor NÃO o torna ativo, exceto quando o contexto
 * ainda não tem nenhum provedor definido.
 */
export interface CriarFinanceiroCredencialRequest {
  contexto_tipo: FinanceiroContextoTipo;
  codigo_academia?: string;
  provedor: string;
  credenciais: Record<string, string>;
}

/** PUT é substituição completa — mesmo formato do POST. */
export type AtualizarFinanceiroCredencialRequest = CriarFinanceiroCredencialRequest;

export interface ListarFinanceiroCredenciaisParams {
  contexto_tipo?: FinanceiroContextoTipo;
  codigo_academia?: string;
  provedor?: string;
}

export type ListarFinanceiroCredenciaisResponse = FinanceiroCredencial[];

/**
 * Corpo de DELETE /financeiro/credenciais (finance.RemoveCredential no
 * backend). Remove as credenciais de UM provedor do contexto informado — não
 * apaga o registro original, apenas registra a remoção. Nunca é recusada: se o provedor tiver cobranças pendentes no
 * contexto, as credenciais ficam ARQUIVADAS (snapshot) só para concluir essas
 * cobranças e são descartadas quando a última for resolvida (ver
 * RemoverFinanceiroCredencialResponse). Se o provedor removido era o ativo,
 * novas cobranças ficam bloqueadas até definir outro.
 */
export interface RemoverFinanceiroCredencialRequest {
  contexto_tipo: FinanceiroContextoTipo;
  codigo_academia?: string;
  provedor: string;
}

/**
 * Resposta (200) de DELETE /financeiro/credenciais: avisa quantas cobranças
 * pendentes o provedor tinha no contexto e se as credenciais ficaram arquivadas
 * (`credenciais_arquivadas`) ou foram apagadas por completo.
 */
export interface RemoverFinanceiroCredencialResponse {
  provedor: string;
  cobrancas_pendentes: number;
  credenciais_arquivadas: boolean;
}

/**
 * Resposta exclusiva de POST /financeiro/credenciais (CredencialCriada no
 * backend). webhook_secret só vem preenchido quando esta é a PRIMEIRA vez que
 * a credencial recebe um segredo de webhook (e só para provedores que usam
 * segredo) — é a única oportunidade em que o valor em texto plano aparece
 * "de graça" numa resposta, fora do GET .../webhook-secret dedicado. Numa
 * atualização (PUT) de credencial já existente, webhook_secret nunca vem
 * preenchido; use ConsultarSegredoWebhookResponse para recuperá-lo depois.
 */
export interface FinanceiroCredencialCriada extends FinanceiroCredencial {
  webhook_secret?: string;
}

/**
 * Resposta de GET .../webhook-secret e de POST
 * .../webhook-secret/rotacionar. webhook_header_name é sempre
 * "X-Spuri-Webhook-Secret" (constante fixa do servidor).
 */
export interface ConsultarSegredoWebhookResponse {
  webhook_secret: string;
  webhook_header_name: string;
}

export type RotacionarSegredoWebhookResponse = ConsultarSegredoWebhookResponse;

/** Um provedor implementado, visto a partir de um contexto (GET /financeiro/provedor). */
export interface FinanceiroProvedorDoContexto extends FinanceiroProvedor {
  /** É o provedor usado para cobranças NOVAS neste contexto. */
  ativo: boolean;
  credenciais_configuradas: boolean;
  credencial_id?: string;
  /**
   * Cobranças deste provedor ainda pendentes (sem pagamento concluído) neste contexto. Enquanto
   * houver, o provedor continua sendo consultado mesmo que deixe de ser o
   * ativo (mecanismo retroativo).
   */
  cobrancas_pendentes: number;
  /**
   * As credenciais deste provedor foram removidas com cobranças pendentes e
   * continuam arquivadas (snapshot) só para concluí-las; nesse caso
   * `credenciais_configuradas` é false.
   */
  credenciais_arquivadas: boolean;
}

/** Estado de provedores de um contexto: um único provedor ativo (ou nenhum). */
export interface FinanceiroProvedorContexto {
  contexto_tipo: FinanceiroContextoTipo;
  codigo_academia?: string;
  provedor_ativo: string | null;
  definido_em?: string;
  provedores: FinanceiroProvedorDoContexto[];
}

export interface ConsultarFinanceiroProvedorParams {
  contexto_tipo: FinanceiroContextoTipo;
  codigo_academia?: string;
}

/** Corpo de PUT /financeiro/provedor. As credenciais do provedor já têm de estar configuradas. */
export interface DefinirFinanceiroProvedorRequest {
  contexto_tipo: FinanceiroContextoTipo;
  codigo_academia?: string;
  provedor: string;
}

export interface DefinirFinanceiroProvedorResponse extends FinanceiroProvedorContexto {
  provedor_anterior?: string;
  /** Cobranças ainda pendentes no provedor anterior — continuam sendo acompanhadas junto a ele e são substituídas quando o pagador gerar uma nova referência. */
  cobrancas_pendentes_no_anterior: number;
}

// ---- Mensalidade (propina) ----

export type FinanceiroNivel = 'fundamental' | 'medio' | 'superior';
export type FinanceiroMetodoPagamento = 'GPO' | 'REF' | 'GPO_QR';
export type FinanceiroEstadoMensalidade = 'pendente' | 'pago' | 'anulado';
export type FinanceiroModoVigencia = 'cobrancas_pendentes' | 'a_partir_da_atualizacao';

export interface MensalidadeConfiguracaoInput {
  codigo_academia: string;
  nivel: FinanceiroNivel;
  /**
   * Formato "N_ano_fundamental" | "N_ano_medio" (ex.: "6_ano_fundamental")
   * — o mesmo formato de AcademiaDetalhada.anos_academicos e
   * Curso.anos_academicos. NUNCA um número solto: o backend
   * (finance.MensalidadeConfiguracaoInput) sempre tratou este campo como
   * string; o tipo `number` aqui era um bug que quebrava a requisição.
   */
  ano_academico?: string;
  curso_id?: string;
  valor: number;
  mes_fim_cobranca: 6 | 7;
  metodos_pagamento: FinanceiroMetodoPagamento[];
  /**
   * Só é obrigatório quando já existe uma configuração vigente para este
   * escopo (nivel+ano_academico+curso_id) — ou seja, ao editar. Na
   * primeira configuração de um escopo o backend aceita omitido (ou "") e
   * aplica "cobrancas_pendentes" por padrão, porque nesse caso o campo não
   * tem nenhum efeito (ver Tarefa 108 do rastreio-backend — não pode
   * existir nada "pendente" sob um preço anterior quando ainda não havia
   * preço nenhum configurado).
   */
  modo_vigencia?: FinanceiroModoVigencia;
}

export interface MensalidadeConfiguracaoView extends MensalidadeConfiguracaoInput {
  vigente_em: string;
}

export interface ListarConfiguracoesMensalidadeResponse {
  codigo_academia: string;
  configuracoes: MensalidadeConfiguracaoView[];
}

/**
 * Corpo de DELETE /financeiro/mensalidades/configuracoes
 * (finance.RemoveMensalidadeConfiguracao). Remove a configuração vigente
 * do escopo (nivel + ano_academico + curso_id, quando aplicável) — nunca
 * apaga nem reescreve o preço de meses já cobrados antes da remoção.
 */
export interface RemoverMensalidadeConfiguracaoRequest {
  codigo_academia: string;
  nivel: FinanceiroNivel;
  ano_academico?: string;
  curso_id?: string;
}

export interface MesInicioCobrancaInput {
  codigo_academia: string;
  ano_letivo: string;
  mes_inicio: number;
}

/**
 * Corpo de DELETE /financeiro/mensalidades/inicio-cobranca
 * (finance.RemoveMesInicioCobranca). Remove a exceção de início de
 * cobrança de um ano letivo, revertendo ao mês natural (setembro para
 * fundamental/médio, outubro para superior).
 */
export interface RemoverMesInicioCobrancaRequest {
  codigo_academia: string;
  ano_letivo: string;
}

/** Resposta de GET /financeiro/mensalidades/inicio-cobranca (Tarefa 111). */
export interface ConsultarMesInicioCobrancaResponse {
  codigo_academia: string;
  ano_letivo: string;
  mes_inicio: number;
}

export interface ObrigacaoMensalidadeInput {
  codigo_estudante: string;
  codigo_academia: string;
  ano_letivo: string;
  meses: number[];
  motivo?: string;
}

export interface MensalidadeMesView {
  codigo_estudante: string;
  codigo_academia: string;
  ano_letivo: string;
  mes: number;
  data_referencia: string;
  nivel: FinanceiroNivel;
  /** Formato "N_ano_fundamental" | "N_ano_medio" — ver MensalidadeConfiguracaoInput.ano_academico. */
  ano_academico?: string;
  curso_id?: string;
  valor: number;
  mes_fim_cobranca: number;
  estado: FinanceiroEstadoMensalidade;
  eventos_auditoria?: unknown[];
}

export interface ConsultarMensalidadesEstudanteResponse {
  codigo_estudante: string;
  mensalidades: MensalidadeMesView[];
  metodos_pagamento_por_academia: Record<string, FinanceiroMetodoPagamento[]>;
  /**
   * Por academia, por que a lista de métodos veio vazia (só aparece a academia
   * que tem algo a explicar). Sempre presente no backend ≥ 2.9.0.
   */
  metodos_pagamento_avisos_por_academia?: Record<string, FinanceiroAvisoMetodos>;
}

export interface MensalidadePagamentoInput {
  codigo_academia: string;
  meses: { ano_letivo: string; mes: number }[];
  metodo_pagamento: FinanceiroMetodoPagamento;
  telefone?: string;
}

/** Plano 2, Parte 34: o que o pagador precisa para pagar por referência, igual em todos os provedores. */
export interface ReferenciaDePagamento {
  entidade: string;
  numero: string;
  /** Como o provedor a envia; ausente quando ele não dá prazo. */
  valido_ate?: string;
}

/** Por que uma cobrança por referência pendente ainda não tem o bloco. */
export type ReferenciaSituacao = 'a_gerar' | 'indisponivel';

export interface ChargeResult {
  id: string;
  /** PSP que emitiu a cobrança (ex.: "APPYPAY"). */
  provedor?: string;
  provider_charge_id?: string;
  merchant_transaction_id: string;
  status: string;
  response?: Record<string, unknown>;
  referencia?: ReferenciaDePagamento;
  referencia_situacao?: ReferenciaSituacao;
  /** Valor cobrado. */
  valor?: number;
  /**
   * Parte 8: referências de OUTRO provedor que esta cobrança substituiu (troca
   * de provedor). Só vêm na resposta da geração. O pagador deve ver
   * `aviso_substituicao` para não pagar pela referência antiga.
   */
  cobrancas_substituidas?: CobrancaSubstituida[];
  aviso_substituicao?: string;
}

export interface CobrancaSubstituida {
  id: string;
  provedor: string;
  metodo?: string;
  merchant_transaction_id?: string;
  /** true quando o provedor anterior fechou o pedido (PayPay): a antiga já não pode ser paga. */
  fechada_no_provedor: boolean;
  /** true quando a referência antiga continua válida no banco (AppyPay não fecha pedidos). */
  referencia_pode_ser_paga: boolean;
}

/** Formas de pagamento fora da plataforma (Parte 11). */
export type FormaPagamentoManual = 'dinheiro' | 'deposito' | 'transferencia' | 'outro';

/**
 * Marcação de um pagamento feito fora da plataforma (Parte 11). O motivo é
 * obrigatório (até 300 caracteres). `valor` só serve de conferência: tem de
 * ser igual ao cobrado (só se aceita o pagamento total). `data_pagamento`
 * (AAAA-MM-DD, não futura) vazia significa hoje.
 */
export interface PagamentoExternoInput {
  motivo: string;
  forma_pagamento?: FormaPagamentoManual;
  referencia_externa?: string;
  data_pagamento?: string;
  valor?: number;
}

export interface PagamentoExternoMensalidadesInput extends PagamentoExternoInput {
  codigo_estudante: string;
  meses: { ano_letivo: string; mes: number }[];
}

/** Lançamento (mensalidade) de um serviço extra, sem cobrança em aberto, pago fora da plataforma. */
export interface PagamentoExternoServicoExtraInput extends PagamentoExternoInput {
  solicitacao_id: string;
  tipo_lancamento: 'mensalidade';
  ano: number;
  mes: number;
}

export interface PagamentoExternoResultado extends ChargeResult {
  /** true quando a mesma cobrança já tinha sido marcada antes (a operação é idempotente). */
  ja_registrado?: boolean;
  valor?: number;
  meses?: { ano_letivo: string; mes: number }[];
}

export interface QRCodeChargeResult extends ChargeResult {
  qrCodeArr?: string;
}

export interface MensalidadePagamentoResponse {
  cobranca: QRCodeChargeResult;
  meses: { ano_letivo: string; mes: number }[];
}

export type FinanceiroOrigemCobranca = 'mensalidade' | 'servico_extra' | 'avulsa';

export interface CobrancaResumo {
  id: string;
  /** PSP que emitiu a cobrança ("EXTERNO" para pagamentos registrados fora da plataforma). */
  provedor?: string;
  provider_charge_id?: string;
  merchant_transaction_id: string;
  contexto_tipo: FinanceiroContextoTipo;
  codigo_academia?: string;
  origem: FinanceiroOrigemCobranca;
  status: string;
  referencia?: ReferenciaDePagamento;
  referencia_situacao?: ReferenciaSituacao;
  valor: number;
  moeda?: string;
  descricao?: string;
  /** "EXTERNO" aparece quando a cobrança foi criada já paga fora da plataforma (pendência sem cobrança marcada como paga). */
  metodo_pagamento?: FinanceiroMetodoPagamento | 'EXTERNO';
  codigo_estudante?: string;
  mensalidades?: { ano_letivo: string; mes: number }[];
  /** true quando a academia marcou manualmente a cobrança como paga fora da plataforma (status "Success"). */
  pagamento_externo?: boolean;
  /** Referência do comprovativo informada pela academia ao marcar o pagamento externo (opcional). */
  referencia_externa?: string;
  /**
   * true quando esta cobrança foi paga, mas outra cobrança já paga quita a mesma
   * dívida (ex.: o pagador pagou nos dois provedores depois de uma troca). Não é
   * aplicada a nenhuma dívida: a academia deve devolver o valor ao pagador.
   * `duplicidade_com` lista as outras cobranças.
   */
  pago_em_duplicidade?: boolean;
  duplicidade_com?: string[];
  /**
   * true quando o provedor confirmou o pagamento mas o valor do pedido não é o
   * cobrado: a cobrança NÃO é quitada e continua no estado em que estava.
   * `valor_pago_provedor` é o valor que o provedor informou (`valor` é o cobrado).
   */
  pagamento_divergente?: boolean;
  valor_pago_provedor?: number;
  /**
   * Ausente para um item sintético (`status === "pendente"`, ver
   * PagamentoResumo) — não existe nenhuma atividade real para reportar
   * nesse caso. Sempre presente para um item real.
   */
  atualizado_em?: string;
}

/**
 * PagamentoResumo é a unidade de ListarCobrancasResponse.pagamentos — ver
 * esse tipo para o porquê da unificação com as antigas
 * `pendencias_sem_cobranca`. Hoje é idêntico a CobrancaResumo.
 *
 * Existem dois casos possíveis por trás de cada item, e `status` sozinho
 * já diz qual é, sem precisar de nenhum campo booleano adicional:
 * - `status === "pendente"`: pendência sintética — o item foi sintetizado
 *   a partir de uma pendência de mensalidade sem NENHUMA cobrança criada
 *   (nem tentada); não existe uma cobrança real por trás dele, e por isso
 *   vários campos de CobrancaResumo (provider_charge_id,
 *   merchant_transaction_id, metodo_pagamento, atualizado_em) ficam
 *   ausentes.
 * - Qualquer outro `status` (incluindo `"aguardando_pagamento"`, o estado
 *   de uma cobrança real já gerada/tentada junto à AppyPay mas ainda sem
 *   resolução): cobrança real, com todos os campos preenchidos como
 *   sempre foi. Uma cobrança real NUNCA tem `status === "pendente"`.
 */
export type PagamentoResumo = CobrancaResumo;

export interface ListarCobrancasParams {
  contexto_tipo?: FinanceiroContextoTipo;
  codigo_academia?: string;
  estado?: string[];
  tipo?: FinanceiroOrigemCobranca[];
  /** Restringe a cobranças de mensalidade vinculadas a esta turma (tarefa 59/60 do backend). */
  turma_id?: string;
  /** Restringe a cobranças de mensalidade vinculadas a este curso. */
  curso_id?: string;
  /** Restringe a cobranças de mensalidade deste ano/classe (ex.: "7_ano_fundamental"). */
  ano_academico?: string;
  /** Restringe a cobranças de mensalidade deste ano letivo (ex.: "2026_2027"). */
  ano_letivo?: string;
  /** Restringe a um mês de calendário (1-12) — só tem efeito combinado com pelo menos um dos quatro filtros acima. */
  mes?: number;
  limit?: number;
  offset?: number;
}

export interface ListarCobrancasResponse {
  /**
   * Lista única de pagamentos — cobranças reais e pendências de
   * mensalidade sem nenhuma cobrança vinculada, juntas, paginadas como uma
   * lista só (ver PagamentoResumo: `status === "pendente"` distingue as
   * duas). Itens sintéticos vêm sempre primeiro (representam ação
   * pendente); cobranças reais depois, por atividade mais recente.
   * Substituiu os antigos campos separados `cobrancas` +
   * `pendencias_sem_cobranca` — ver GET /financeiro/cobrancas.
   */
  pagamentos: PagamentoResumo[];
  total: number;
  total_geral: number;
  limit: number;
  offset: number;
}

export interface ListarCobrancasEstudanteParams {
  estado?: string[];
  /** Filtro por tipo de cobrança — mesmo filtro que ListarCobrancasParams já oferece à academia/admin (tarefa 49). */
  tipo?: FinanceiroOrigemCobranca[];
  limit?: number;
  offset?: number;
}

export interface CategoriaNotaItem {
  id?: string;
  codigo_academia: string;
  codigo: string;
  nome: string;
  descricao?: string;
  /** Anos acadêmicos nos quais a categoria pode receber notas. */
  anos_academicos: string[];
  adicionado_por?: string;
  source?: 'system' | string;
  fixed?: boolean;
  readonly?: boolean;
  status: 'ativo' | 'inativo';
  created_at?: string;
  version?: number;
}

// ── Perfis ────────────────────────────────────────────────────────────────────

/** SEC-15: período de vínculo do estudante com uma academia. */
export interface PeriodoVinculoDTO {
  codigo_academia: string;
  vinculado_em: string; // ISO timestamp
  desvinculado_em?: string; // ISO timestamp, omitido se vínculo ainda ativo
  vinculo_ativo: boolean;
}

export interface EstudanteDetalhado {
  id: string;
  nome: string;
  codigo_estudante: string;
  /** true enquanto o estudante ainda usa a senha temporária (credenciais por confirmar). */
  deve_alterar_senha?: boolean;
  email?: string;
  telefone?: string;
  telefone_encarregado?: string;
  telefone_verificado: boolean;
  telefone_encarregado_verificado: boolean;
  email_verificado: boolean;
  bilhete_identidade?: string;
  bilhete_identidade_encarregado?: string;
  genero: Genero;
  data_nascimento: ApiDate;
  codigo_academia?: string;
  status: StatusGeral;
  status_escolar_fundamental: StatusEscolar;
  status_escolar_medio: StatusEscolar;
  status_superior: StatusSuperior;
  ano_escolar_fundamental?: string;
  ano_escolar_medio?: string;
  ano_superior?: string;
  semestre_atual?: number;
  curso_medio_id?: string;
  curso_superior_id?: string;
  total_notas?: number;
  total_faltas?: number;
  documentos?: Record<string, DocumentoMatricula | string | null | undefined>;
  created_at: string;
  updated_at: string;
  version: number;
  /** SEC-15: tipo de vínculo do estudante com a academia consultada — 'atual' ou 'anterior'. */
  tipo_acesso?: 'atual' | 'anterior';
  /**
   * SEC-15: relação REAL do estudante com a academia consultada na listagem —
   * 'atual' ou 'anterior' (o filtro pedido vai na resposta, em `vinculo` do envelope).
   */
  vinculo?: 'atual' | 'anterior' | 'todos';
  /**
   * SEC-15: 'reduzido' quando o estudante já seguiu para OUTRA academia: a linha só traz
   * nome, código e vínculo (os demais campos vêm nulos).
   */
  acesso?: 'reduzido';
  /** SEC-15: períodos de vínculo (devolvido quando tipo_acesso === 'anterior'). */
  periodos_vinculo?: PeriodoVinculoDTO[];
}

export interface AcademiaDetalhada {
  id: string;
  /** Só vem para admin: true enquanto a academia ainda usa a senha temporária. */
  deve_alterar_senha?: boolean;
  /**
   * Nível da academia: 'escola' | 'superior'.
   * Antes este papel era do campo type.
   */
  nivel: AcademiaNivel;
  /**
   * Natureza da academia: 'public' | 'private'.
   */
  type: AcademiaType;
  nome: string;
  nif?: string;
  codigo_academia: string;
  provincia: string;
  endereco: string;
  telefone?: string;
  telefone_verificado: boolean;
  email?: string;
  email_verificado: boolean;
  website?: string;
  nivel_escolar?: NivelEscolar;
  anos_academicos?: string[];
  status: string;
  cursos: string[];
  motivo_desativacao?: string;
  deleted_at?: string;
  deletado_por?: string;
  created_at: string;
  updated_at: string;
  total_estudantes: number;
  version: number;
  ano_letivo?: string;
  tipo_ano_letivo?: 'escolar' | 'superior';
  ano_letivo_ativado_em?: string;
  anos_letivos_lista: AnoLetivoItem[];
  documentos?: Record<string, DocumentoMatricula | string | null | undefined>;
  documentos_obrigatorios?: DocumentosObrigatorios;
}

export interface AdminDetalhado {
  id: string;
  nome: string;
  email: string;
  role: AdminRole;
  status: string;
  email_verificado: boolean;
  telefone?: string;
  telefone_verificado: boolean;
  /** true enquanto o admin ainda usa a senha temporária (credenciais por confirmar). */
  deve_alterar_senha?: boolean;
  created_by?: string;
  total_acoes_realizadas?: number;
  created_at: string;
  updated_at: string;
  version: number;
}

// ── Respostas de listagem ─────────────────────────────────────────────────────

export interface ListarCursosResponse {
  cursos: Curso[];
  total: number;
}

export interface ListarMateriasResponse {
  materias: Materia[];
  total: number;
}

export interface ListarTurmasResponse {
  turmas: Turma[];
}

export interface ListarCategoriasNotaResponse {
  categorias: CategoriaNotaItem[];
  total: number;
}

export interface CriarRegraAvaliacaoFinalResponse {
  message: string;
  id: string;
}

export interface ListarRegrasAvaliacaoFinalResponse {
  regras: RegraAvaliacaoFinal[];
  total: number;
}

export interface ListarNotasResponse {
  notas: Nota[];
  total: number;
  total_geral: number;
  limit: number;
  offset: number;
}

export interface ListarFaltasResponse {
  faltas: Falta[];
  total: number;
  total_geral: number;
  limit: number;
  offset: number;
}

export interface NotasEstudanteResponse {
  codigo_estudante: string;
  nome: string;
  notas: Nota[];
  total: number;
}

export interface FaltasEstudanteResponse {
  codigo_estudante: string;
  nome: string;
  faltas: Falta[];
  total: number;
}

export interface AprovacoesEstudanteResponse {
  codigo_estudante: string;
  nome: string;
  aprovacoes: AprovacaoAno[];
  total: number;
}

/** GET /avaliacoes e GET /estudante/minhas-avaliacoes */
export interface ListarAvaliacoesResponse {
  avaliacoes: AvaliacaoFinal[];
  total: number;
  total_geral?: number;
  limit?: number;
  offset?: number;
}

/** GET /avaliacoes-estudante/:codigo */
export interface AvaliacoesEstudanteResponse {
  codigo_estudante: string;
  nome: string;
  avaliacoes: AvaliacaoFinal[];
  total: number;
}

/** GET /aprovacoes */
export interface ListarAprovacoesResponse {
  aprovacoes: AvaliacaoFinal[];
  total: number;
  total_geral?: number;
  limit?: number;
  offset?: number;
}

/** GET /reprovacoes */
export interface ListarReprovacoesResponse {
  reprovacoes: AvaliacaoFinal[];
  total: number;
  total_geral?: number;
  limit?: number;
  offset?: number;
}

/** GET /academia/ano-letivo */
export interface AnoLetivoAcademiaResponse {
  ano_letivo: string;
  tipo?: 'escolar' | 'superior';
  ativado_em?: string;
  /** Ano letivo oficial global definido pelo sistema (admin FPP). */
  ano_letivo_oficial?: string;
}

/**
 * @deprecated Substituído por AnoLetivoAcademiaResponse.
 */
export interface AnoLetivoResponse {
  ano_letivo: string;
}

/** GET /academia/configuracao-status */
export interface ConfiguracaoStatusResponse {
  steps: {
    'ano-letivo': { completed: boolean };
    cursos?: { completed: boolean; total_ativos: number };
    materias: { completed: boolean };
    /** Tarefa 52 (back Tarefa 148): superior envia o guia de avaliação final (PDF) em vez de configurar categorias e regras. */
    'guia-avaliacao-final'?: { completed: boolean; versao: number };
    /** @deprecated Mantidos pelo back até a remoção da configuração (Partes 2 e 3 do Plano 2); o guia não os usa mais. */
    'categorias-superiores'?: { completed: boolean };
    /** @deprecated idem. */
    'regras-superiores'?: { completed: boolean; total_ativas: number };
    turmas: { completed: boolean };
    estudantes: { completed: boolean; total: number };
    'estudantes-turmas': { completed: boolean };
  };
}

export interface DefinirAnoLetivoResponse {
  message: string;
  ano_letivo: string;
  tipo?: AnoLetivoTipo;
  periodo: string;
  imutavel: boolean;
}

export interface DefinirAnoLetivoGlobalResponse {
  message: string;
  type: AnoLetivoTipo;
  ano_letivo: string;
  periodo: string;
  imutavel: boolean;
}

/** GET /ano-letivo */
export interface AnoLetivoGlobalResponse {
  type?: AnoLetivoTipo;
  ano_letivo: string;
  definido_em?: string;
  definido_por?: string;
}

/** GET /anos-letivos-lista */
export interface ListarAnosLetivosGlobalResponse {
  anos_letivos_lista: Array<{
    ano_letivo: string;
    type?: AnoLetivoTipo;
    definido_por?: string;
    definido_em?: string;
  }>;
}

/** GET /academia/anos-letivos-lista */
export interface ListarAnosLetivosAcademiaResponse {
  anos_letivos_lista: Array<{
    ano_letivo: string;
    type?: AnoLetivoTipo;
    tipo?: 'escolar' | 'superior';
    definido_por?: string;
    definido_em?: string;
  }>;
}

export type AnoLetivoTipo = 'escolar' | 'superior';

export interface AnoLetivoConfiguracao {
  type: AnoLetivoTipo;
  periodo: string;
  imutavel: boolean;
}

export interface ListarConfiguracoesAnoLetivoResponse {
  configuracoes: AnoLetivoConfiguracao[];
}

export interface AtualizarConfiguracaoAnoLetivoRequest {
  periodo: string;
}

export interface AtualizarConfiguracaoAnoLetivoResponse {
  message: string;
  type: AnoLetivoTipo;
  periodo: string;
}

export interface FinalizarAnoLetivoRequest {
  type: AnoLetivoTipo;
  ano_letivo: string;
  observacao?: string;
}

export interface FinalizarAnoLetivoResponse {
  message: string;
  academia_id: string;
  type: AnoLetivoTipo;
  /** Ano encerrado pela operação. */
  ano_letivo_finalizado: string;
  /** Novo ano letivo ativo da academia após a finalização. */
  ano_letivo: string;
  finalizado: boolean;
  /** Indica se o global foi atualizado automaticamente porque todas as academias ficaram alinhadas. */
  global_atualizado?: boolean;
}

export interface AnoLetivoFinalizacao {
  academia_id?: string;
  codigo_academia?: string;
  type: AnoLetivoTipo;
  ano_letivo: string;
  finalizado: boolean;
  finalizado_em?: string;
  observacao?: string;
}

export interface ListarFinalizacoesAnoLetivoResponse {
  finalizacoes: AnoLetivoFinalizacao[];
}

export interface AnoLetivoFinalizacaoLimite {
  type: AnoLetivoTipo;
  ano_letivo_finalizado_por_todas: string;
  minimo_global_permitido: string;
  academias_total: number;
  academias_finalizadas: number;
}

export interface ListarLimitesFinalizacaoAnoLetivoResponse {
  limites: AnoLetivoFinalizacaoLimite[];
}

export interface AlterarCursoResponse {
  message: string;
  codigo_estudante: string;
  tipo_ensino: string;
  curso_id: string;
  curso_nome: string;
}

export interface DeletarTurmaResponse {
  message: string;
  codigo_turma: string;
  auditavel: true;
}

export interface DeletarCursoResponse {
  message: string;
  curso_id: string;
  nome: string;
  materias_deletadas: string[];
  turmas_deletadas: string[];
  auditavel: true;
}

export type AuditoriaDelecaoTipo = 'academia' | 'admin' | 'estudante';

export interface AuditoriaDelecaoItem {
  id: string;
  tipo: AuditoriaDelecaoTipo;
  entidade_id?: string;
  identificador?: string;
  nome?: string;
  email?: string;
  motivo: string;
  deletado_por?: string;
  deletado_por_nome?: string;
  deleted_by?: string;
  deleted_by_nome?: string;
  created_at?: string;
  deleted_at?: string;
}

export interface ListarAuditoriaDelecoesParams {
  tipo?: AuditoriaDelecaoTipo | '';
  limit?: number;
  offset?: number;
  token?: string;
}

export interface ListarAuditoriaDelecoesResponse {
  delecoes: AuditoriaDelecaoItem[];
  total: number;
  limit?: number;
  offset?: number;
}

// ─── Configurações do sistema (Parte 3 do Plano de Atualizações) ─────────────

export type ConfiguracaoSistemaTipo = 'texto' | 'numero' | 'booleano' | 'segredo';

/** Quando a alteração passa a valer: na hora, ou só no próximo reinício do servidor. */
export type ConfiguracaoSistemaAplicacao = 'imediato' | 'reinicio';

/** De onde vem o valor efetivo: gravado pela tela (banco), variável de ambiente, ou lugar nenhum. */
export type ConfiguracaoSistemaOrigem = 'banco' | 'ambiente' | 'nao_definida';

export interface ConfiguracaoSistemaItem {
  chave: string;
  grupo: string;
  descricao: string;
  tipo: ConfiguracaoSistemaTipo;
  aplicacao: ConfiguracaoSistemaAplicacao;
  observacao?: string;
  exemplo?: string;
  opcoes?: string[];
  inteiro?: boolean;
  min?: number;
  max?: number;
  segredo: boolean;
  origem: ConfiguracaoSistemaOrigem;
  definida_no_banco: boolean;
  /** Valor efetivo. Sempre null para segredo e para origem "nao_definida". */
  valor: string | null;
  /** Só em segredo que tem valor efetivo: o valor nunca chega ao navegador. */
  mascara?: string;
  atualizado_em?: string;
  atualizado_por_id?: string;
  atualizado_por_nome?: string;
}

export interface ListarConfiguracoesSistemaResponse {
  data: ConfiguracaoSistemaItem[];
}

export interface SalvarConfiguracaoSistemaResponse {
  message: string;
  data: ConfiguracaoSistemaItem;
}

export interface ListarAdminsResponse {
  admins: AdminDetalhado[];
  total: number;
}

export interface PrimeiroAdminResponse {
  message: string;
  admin: AdminDetalhado;
}

/**
 * GET /turmas-estudante/:codigo
 * Retorna as turmas de um estudante com autorização por perfil.
 */
export interface TurmasEstudanteResponse {
  codigo_estudante: string;
  nome: string;
  turmas: Turma[];
  total: number;
}

// ── Perfil e consultas ────────────────────────────────────────────────────────

/**
 * GET /meu-perfil
 * Retorna { tipo, academia } | { tipo, admin } | { tipo, estudante }
 */
export interface MeuPerfilResponse {
  /**
   * No cookie "user" este campo guarda o tipo EFETIVO usado pela interface
   * (secretário → 'academia'; encarregado com educando escolhido → 'estudante').
   * O tipo REAL de quem entrou fica em `tipo_real` (ver lib/perfil-efetivo).
   */
  tipo: UserType;
  /** Tipo real da conta que fez login; só preenchido quando difere de `tipo`. */
  tipo_real?: UserType;
  /** Secretário: permissões concedidas pela academia (conjunto normalizado). */
  permissoes?: string[];
  /** Campos da conta de secretário, professor ou encarregado (GET /meu-perfil). */
  id?: string;
  codigo?: string;
  nome?: string;
  telefone?: string;
  email?: string | null;
  email_verificado?: boolean;
  status?: string;
  codigo_academia?: string;
  nome_academia?: string;
  /** Encarregado: educandos ativos. */
  educandos?: import('@/types/contas').EducandoEncarregado[];
  /** Encarregado: educando em nome de quem a interface está a agir. */
  educando_ativo?: import('@/types/contas').EducandoEncarregado;
  /** true enquanto a conta usa a senha temporária (troca obrigatória pendente). */
  deve_alterar_senha?: boolean;
  estudante?: EstudanteDetalhado & {
    /**
     * Informações da academia vinculada ao estudante.
     * - nivel: 'escola' | 'superior'
     * - type: 'public' | 'private'
     */
    academia_info?: {
      codigo: string;
      nome: string;
      nivel: AcademiaNivel;
      type: AcademiaType;
    };
    /** @deprecated Use academia_info */
    academia?: {
      codigo: string;
      nome: string;
      nivel: AcademiaNivel;
      type: AcademiaType;
    };
    curso_medio?: {
      id: string;
      nome: string;
      type: CursoType;
      status: string;
    };
    curso_superior?: {
      id: string;
      nome: string;
      type: CursoType;
      status: string;
    };
  };
  academia?: AcademiaDetalhada;
  admin?: AdminDetalhado;
}

export interface ConsultarEstudanteResponse {
  estudante: EstudanteDetalhado & {
    academia?: {
      codigo: string;
      nome: string;
      nivel: AcademiaNivel;
      type: AcademiaType;
    };
    curso_medio?: {
      id: string;
      nome: string;
      type: CursoType;
      status: string;
    };
    curso_superior?: {
      id: string;
      nome: string;
      type: CursoType;
      status: string;
    };
  };
}

export interface ConsultarAcademiaResponse {
  academia: AcademiaDetalhada & {
    motivo_desativacao?: string;
  };
}

export interface ConsultarAcademiasResponse {
  academias: AcademiaDetalhada[];
  total: number;
  total_geral?: number;
  limit?: number;
  offset?: number;
  tipo_usuario: UserType;
}

export interface ConsultarEstudantesResponse {
  estudantes: EstudanteDetalhado[];
  total: number;
  total_geral?: number;
  limit?: number;
  offset?: number;
  tipo_usuario: UserType;
  codigo_academia?: string;
  nome_academia?: string;
}

export interface BuscarUsuarioResponse {
  tipo: UserType;
  usuario: EstudanteDetalhado | AcademiaDetalhada | AdminDetalhado;
}

// ── Registros ────────────────────────────────────────────────────────────────

export interface RegistroCompleto {
  notas?: Nota[];
  total_notas?: number;
  total_notas_geral?: number;
  faltas?: Falta[];
  total_faltas?: number;
  total_faltas_geral?: number;
  estatisticas?: {
    total_estudantes: number;
    total_academias: number;
    total_notas: number;
    total_faltas: number;
  };
  limit?: number;
  offset?: number;
  filtro_tipo?: string;
}

// =====================
// PROVÍNCIAS
// =====================

export interface Provincia {
  nome: ProvinciaNome;
  codigo: ProvinciaCodigo;
}

export type ProvinciaNome =
  | 'BENGO' | 'BENGUELA' | 'BIE' | 'CABINDA' | 'CUANDO'
  | 'CUANZA NORTE' | 'CUANZA SUL' | 'CUBANGO' | 'CUNENE' | 'HUAMBO'
  | 'HUILA' | 'ICOLO E BENGO' | 'LUANDA' | 'LUNDA NORTE' | 'LUNDA SUL'
  | 'MALANJE' | 'MOXICO' | 'MOXICO LESTE' | 'NAMIBE' | 'UIGE' | 'ZAIRE';

export type ProvinciaCodigo =
  | 'BGO' | 'BGU' | 'BIE' | 'CAB' | 'CND' | 'CNO' | 'CUS'
  | 'CBG' | 'CNN' | 'HUA' | 'HUI' | 'IBG' | 'LUA'
  | 'LNO' | 'LSU' | 'MAL' | 'MOX' | 'MXL' | 'NAM'
  | 'UIG' | 'ZAI';

export const Provincias: Provincia[] = [
  { nome: 'BENGO',          codigo: 'BGO' },
  { nome: 'BENGUELA',       codigo: 'BGU' },
  { nome: 'BIE',            codigo: 'BIE' },
  { nome: 'CABINDA',        codigo: 'CAB' },
  { nome: 'CUANDO',         codigo: 'CND' },
  { nome: 'CUANZA NORTE',   codigo: 'CNO' },
  { nome: 'CUANZA SUL',     codigo: 'CUS' },
  { nome: 'CUBANGO',        codigo: 'CBG' },
  { nome: 'CUNENE',         codigo: 'CNN' },
  { nome: 'HUAMBO',         codigo: 'HUA' },
  { nome: 'HUILA',          codigo: 'HUI' },
  { nome: 'ICOLO E BENGO',  codigo: 'IBG' },
  { nome: 'LUANDA',         codigo: 'LUA' },
  { nome: 'LUNDA NORTE',    codigo: 'LNO' },
  { nome: 'LUNDA SUL',      codigo: 'LSU' },
  { nome: 'MALANJE',        codigo: 'MAL' },
  { nome: 'MOXICO',         codigo: 'MOX' },
  { nome: 'MOXICO LESTE',   codigo: 'MXL' },
  { nome: 'NAMIBE',         codigo: 'NAM' },
  { nome: 'UIGE',           codigo: 'UIG' },
  { nome: 'ZAIRE',          codigo: 'ZAI' },
];

// =====================
// HELPERS
// =====================

export function formatAnoLetivo(valor: string): string {
  return valor.replace('_', '/');
}

export const MESES_PT = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
] as const;

export function formatMesAnoLetivo(mes: string | number): string {
  const numero = typeof mes === 'number' ? mes : Number(String(mes).trim());
  return Number.isInteger(numero) && numero >= 1 && numero <= 12
    ? MESES_PT[numero - 1]
    : String(mes || '—');
}

export function formatPeriodoAnoLetivo(periodo?: string): string {
  if (!periodo) return '—';
  const [inicio, fim] = periodo.split('_');
  if (!inicio || !fim) return periodo;
  return `${formatMesAnoLetivo(inicio)} a ${formatMesAnoLetivo(fim)}`;
}

export function descreverJanelaFinalizacao(periodo?: string): string {
  if (!periodo) return 'Configure o período para visualizar a janela de finalização.';
  const [, fim] = periodo.split('_');
  return `A finalização pode ser solicitada a partir de ${formatMesAnoLetivo(fim)} e fica disponível até o mês anterior ao novo início letivo.`;
}

export function gerarOpcoesAnoLetivo(): { valor: string; label: string }[] {
  const anoAtual = new Date().getFullYear();
  return [
    { valor: `${anoAtual - 1}_${anoAtual}`, label: `${anoAtual - 1}/${anoAtual}` },
    { valor: `${anoAtual}_${anoAtual + 1}`, label: `${anoAtual}/${anoAtual + 1}` },
  ];
}

export function isAnoFundamentalValido(ano: string): ano is AnoFundamental {
  return /^[1-9]_ano_fundamental$/.test(ano);
}

export function isAnoMedioValido(ano: string): ano is AnoMedio {
  return /^[1-9]\d*_ano_medio$/.test(ano);
}

export function isAnoSuperiorValido(ano: string): ano is AnoSuperior {
  return /^[1-9]\d*_ano_superior$/.test(ano);
}

export function isSemestreValido(periodo: string): boolean {
  return /^[1-9]\d*_semestre$/.test(periodo);
}

export function gerarAnosFundamentais(): AnoFundamental[] {
  return Array.from({ length: 9 }, (_, i) => `${i + 1}_ano_fundamental` as AnoFundamental);
}

export function formatAnoAcademico(ano: string): string {
  const match = ano.match(/^(\d+)_ano_(fundamental|medio|superior)$/);
  if (!match) return ano;
  const [, n, tipo] = match;
  const label = { fundamental: 'Fundamental', medio: 'Médio', superior: 'Superior' }[tipo] ?? tipo;
  return `${n}.º Ano (${label})`;
}

export function formatDataNascimento(iso: string): string {
  if (!iso) return '';
  const [year, month, day] = iso.split('-');
  return `${day}/${month}/${year}`;
}

export function dateToIso(date: Date): string {
  return date.toISOString().split('T')[0];
}

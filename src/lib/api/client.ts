// src/lib/api/client.ts

import { getCookie, setCookieHours, removeCookie } from '@/lib/utils/cookies';
import { cabecalhosDoEducando, educandoStorage } from '@/lib/utils/educando';
import { apagarPerfilArmazenado } from '@/lib/sessao/perfil-armazenado';

// ✅ URL base com protocolo garantido
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || process.env.API_URL;

const DEFAULT_LOGIN_TOKEN_COOKIE_EXPIRATION_HOURS = 24;

export function getLoginTokenCookieExpirationHours(): number {
  const configuredHours = Number(process.env.NEXT_PUBLIC_LOGIN_TOKEN_COOKIE_EXPIRATION_HOURS);

  if (Number.isFinite(configuredHours) && configuredHours > 0) {
    return configuredHours;
  }

  return DEFAULT_LOGIN_TOKEN_COOKIE_EXPIRATION_HOURS;
}


export interface DecodedTokenClaims {
  user_id?: string;
  user_type?: string;
  exp?: number;
}

export function decodeTokenPayload(token: string): DecodedTokenClaims | null {
  try {
    const payload = token.split('.')[1];
    if (!payload) return null;
    const normalized = payload.replace(/-/g, '+').replace(/_/g, '/');
    const padded = normalized.padEnd(normalized.length + ((4 - (normalized.length % 4)) % 4), '=');
    const json = JSON.parse(atob(padded));
    return json as DecodedTokenClaims;
  } catch {
    return null;
  }
}

export const getApiBaseUrl = () => {
  const url = API_BASE_URL;
  
  if (url && !url.startsWith('http://') && !url.startsWith('https://')) {
    return `https://${url}`;
  }
  
  return url;
};

export interface ApiErrorDetail {
  field?: string;
  code?: string;
  message?: string;
}

export type ApiErrorCode =
  | 'VALIDATION_ERROR'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'RATE_LIMIT'
  | 'SERVICE_UNAVAILABLE'
  | 'INTERNAL_ERROR'
  | 'ERROR';

export interface ApiErrorEnvelope {
  error: ApiErrorCode;
  message: string;
  request_id: string;
  details?: ApiErrorDetail[];
  /**
   * Código de negócio opcional. 'SENHA_TEMPORARIA' (403): a conta ainda usa a
   * senha temporária e só pode ler o perfil, trocar a senha e sair.
   * 'SESSAO_INVALIDA' (401): a sessão deixou de valer. 'CONTA_DESVINCULADA'
   * (403): estudante desvinculado só consulta e paga.
   */
  code?: string;
  /** 429 do reenvio de credenciais: segundos até poder tentar de novo. */
  retry_after_segundos?: number;
  /** 403 SECRETARIO_SEM_PERMISSAO: a permissão que faltou (chave do catálogo). */
  permissao_necessaria?: string;
  /**
   * Parte 9 — 403 modulo_inativo / recurso_indisponivel e 409 limite_estudantes:
   * o módulo (e o recurso/plano), se quem recebeu o erro pode contratar e, no
   * limite, os números para mostrar o aviso do excedente.
   */
  modulo?: string;
  recurso?: string;
  plano?: string;
  pode_contratar?: boolean;
  limite?: number;
  estudantes_ativos?: number;
  vagas_restantes?: number;
  pode_comprar_excedente?: boolean;
  pedidos?: number;
}

/** Parte 9 — códigos de negócio do bloqueio por módulo e do limite de estudantes. */
export const CODIGO_MODULO_INATIVO = 'modulo_inativo';
export const CODIGO_RECURSO_INDISPONIVEL = 'recurso_indisponivel';
export const CODIGO_LIMITE_ESTUDANTES = 'limite_estudantes';

/** Código devolvido pelo backend enquanto a senha temporária não foi trocada. */
export const CODIGO_SENHA_TEMPORARIA = 'SENHA_TEMPORARIA';

/** Página da troca obrigatória da senha temporária. */
export const ROTA_TROCAR_SENHA = '/trocar-senha';

/**
 * Código dos 401 de autenticação do servidor (token ausente, inválido ou
 * expirado, conta bloqueada, sessão encerrada por reset/reenvio/troca da senha
 * temporária). Os 401 de negócio — ex.: senha atual errada — NÃO o trazem, por
 * isso não terminam a sessão.
 */
export const CODIGO_SESSAO_INVALIDA = 'SESSAO_INVALIDA';

/** 403 do estudante desvinculado ao tentar uma ação que não seja consulta/pagamento. */
export const CODIGO_CONTA_DESVINCULADA = 'CONTA_DESVINCULADA';

/** Destino do login quando a sessão foi encerrada pelo servidor. */
export const ROTA_LOGIN_SESSAO_ENCERRADA = '/login?motivo=sessao-encerrada';

/**
 * Sessão inválida (401 SESSAO_INVALIDA) numa chamada que levava token: limpa a
 * sessão local e leva ao login, seja qual for a tela que fez a chamada.
 */
function tratarSessaoInvalida(status: number, errorData: ApiErrorEnvelope | undefined, enviouToken: boolean) {
  if (status !== 401 || errorData?.code !== CODIGO_SESSAO_INVALIDA || !enviouToken) return;
  if (typeof window === 'undefined') return;
  tokenStorage.remove();
  const caminho = window.location.pathname;
  if (!caminho.startsWith('/login')) {
    window.location.assign(ROTA_LOGIN_SESSAO_ENCERRADA);
  }
}

export interface FetchOptions extends RequestInit {
  token?: string;
}

const GENERIC_PUBLIC_API_ERROR = 'Não foi possível concluir esta operação. Tente novamente mais tarde.';

/**
 * Erros operacionais podem conter rotas, configuração ou detalhes de
 * infraestrutura. Eles são úteis para administradores, mas nunca devem ser
 * mostrados a instituições, estudantes ou visitantes.
 */
export function isTechnicalApiMessage(message: string): boolean {
  return /\b(?:GET|POST|PUT|PATCH|DELETE)\s+\/|\b(?:NEXT_PUBLIC_)?API_URL\b|\b(?:stack trace|stacktrace)\b|\b(?:ECONN(?:REFUSED|RESET|TIMEDOUT)|ENOTFOUND|ETIMEDOUT)\b|\b(?:database|postgres(?:ql)?|mysql|mongo(?:db)?|redis|storage provider|provider ativo|MEGAcmd)\b/i.test(message);
}

function currentUserIsAdmin(): boolean {
  if (typeof window === 'undefined') return false;

  const token = getCookie('auth_token');
  return token ? decodeTokenPayload(token)?.user_type === 'admin' : false;
}

/** Returns a safe message for a non-administrative interface. */
export function sanitizeApiMessageForCurrentUser(message: string, fallback = GENERIC_PUBLIC_API_ERROR): string {
  if (!message || isTechnicalApiMessage(message)) {
    return currentUserIsAdmin() ? (message || fallback) : fallback;
  }

  return message;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

export const asApiErrorEnvelope = (value: unknown): ApiErrorEnvelope | undefined => {
  if (!isRecord(value)) return undefined;
  const details = Array.isArray(value.details)
    ? value.details.filter(isRecord).map((detail) => ({
        field: typeof detail.field === 'string' ? detail.field : undefined,
        code: typeof detail.code === 'string' ? detail.code : undefined,
        message: typeof detail.message === 'string' ? detail.message : undefined,
      }))
    : undefined;

  if (
    typeof value.error !== 'string' ||
    typeof value.message !== 'string' ||
    typeof value.request_id !== 'string'
  ) {
    return undefined;
  }

  return {
    error: value.error as ApiErrorCode,
    message: value.message,
    request_id: value.request_id,
    details,
    code: typeof value.code === 'string' ? value.code : undefined,
    retry_after_segundos:
      typeof value.retry_after_segundos === 'number' ? value.retry_after_segundos : undefined,
    permissao_necessaria:
      typeof value.permissao_necessaria === 'string' ? value.permissao_necessaria : undefined,
    modulo: typeof value.modulo === 'string' ? value.modulo : undefined,
    recurso: typeof value.recurso === 'string' ? value.recurso : undefined,
    plano: typeof value.plano === 'string' ? value.plano : undefined,
    pode_contratar: typeof value.pode_contratar === 'boolean' ? value.pode_contratar : undefined,
    limite: typeof value.limite === 'number' ? value.limite : undefined,
    estudantes_ativos: typeof value.estudantes_ativos === 'number' ? value.estudantes_ativos : undefined,
    vagas_restantes: typeof value.vagas_restantes === 'number' ? value.vagas_restantes : undefined,
    pode_comprar_excedente: typeof value.pode_comprar_excedente === 'boolean' ? value.pode_comprar_excedente : undefined,
    pedidos: typeof value.pedidos === 'number' ? value.pedidos : undefined,
  };
};

function sanitizeApiErrorEnvelopeForCurrentUser(data?: ApiErrorEnvelope): ApiErrorEnvelope | undefined {
  if (!data || currentUserIsAdmin()) return data;

  return {
    ...data,
    message: sanitizeApiMessageForCurrentUser(data.message),
    details: data.details?.map((detail) => ({
      ...detail,
      message: detail.message ? sanitizeApiMessageForCurrentUser(detail.message) : undefined,
    })),
  };
}

export const MENSAGEM_SEM_LIGACAO = 'Não foi possível ligar ao servidor. Verifique a sua ligação e tente novamente.';

/** `fetch` cujo erro de rede nunca chega cru à tela ("Failed to fetch"). Um pedido abortado segue como está. */
async function buscarNaRede(url: string, opcoes: RequestInit): Promise<Response> {
  try {
    return await fetch(url, opcoes);
  } catch (erro) {
    if (erro instanceof Error && erro.name === 'AbortError') throw erro;
    throw new Error(MENSAGEM_SEM_LIGACAO);
  }
}

export class ApiError extends Error {
  constructor(
    public status: number,
    public statusText: string,
    public data?: ApiErrorEnvelope
  ) {
    const safeData = sanitizeApiErrorEnvelopeForCurrentUser(data);
    const message = sanitizeApiMessageForCurrentUser(extractErrorMessage(safeData, statusText));
    super(message);
    this.data = safeData;
    this.name = 'ApiError';
  }
}

// ✅ EXPORTADO: Erro específico da API Spuri
export class SpuriApiError extends ApiError {
  constructor(
    status: number,
    statusText: string,
    data?: ApiErrorEnvelope
  ) {
    super(status, statusText, data);
    this.name = 'SpuriApiError';
  }
}

/**
 * Extrai a mensagem priorizando o envelope documentado pela API:
 * details[0].message > message > error > statusText.
 */
function extractErrorMessage(data: ApiErrorEnvelope | undefined, statusText: string): string {
  const detailMessage = data?.details?.find((detail) => detail.message)?.message;
  if (detailMessage) return detailMessage;
  if (data?.message) return data.message;
  if (data?.error) return data.error;
  return statusText || 'Erro desconhecido';
}

export function formatApiError(error: unknown, fallback: string): string {
  if (error instanceof ApiError) {
    return sanitizeApiMessageForCurrentUser(error.message, fallback);
  }
  if (error instanceof Error) return sanitizeApiMessageForCurrentUser(error.message, fallback);
  return fallback;
}

/**
 * Cliente HTTP base para fazer requisições à API
 */
async function fetchApi<T>(
  endpoint: string,
  options: FetchOptions = {}
): Promise<T> {
  const { token, ...fetchOptions } = options;

  const isFormData = typeof FormData !== 'undefined' && fetchOptions.body instanceof FormData;
  const headers: Record<string, string> = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    // Encarregado: age em nome do educando escolhido (cabeçalho X-Educando).
    ...cabecalhosDoEducando(endpoint),
    ...(fetchOptions.headers as Record<string, string>),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const baseUrl = getApiBaseUrl();
  
  if (!baseUrl) {
    throw new Error(MENSAGEM_SEM_LIGACAO);
  }

  const url = `${baseUrl}${endpoint}`;

  const response = await buscarNaRede(url, {
    ...fetchOptions,
    headers,
  });

  // ✅ Tratamento de erro ANTES do parse
  if (!response.ok) {
    let errorData: ApiErrorEnvelope | undefined;
    
    try {
      errorData = asApiErrorEnvelope(await response.json());
    } catch {
      errorData = undefined;
    }
    
    // ✅ Log detalhado do erro (apenas em dev)
    if (process.env.NODE_ENV === 'development') {
      console.error('❌ API Request Failed:', {
        url,
        status: response.status,
        statusText: response.statusText,
        errorData
      });
    }
    
    // SEC-04: o servidor recusa tudo (403 SENHA_TEMPORARIA) enquanto a senha
    // temporária não for trocada. Marca o estado e leva o titular à troca
    // obrigatória, seja qual for a tela que fez a chamada.
    if (response.status === 403 && errorData?.code === CODIGO_SENHA_TEMPORARIA && typeof window !== 'undefined') {
      tokenStorage.setDeveAlterarSenha(true);
      if (window.location.pathname !== ROTA_TROCAR_SENHA) {
        window.location.assign(ROTA_TROCAR_SENHA);
      }
    }

    tratarSessaoInvalida(response.status, errorData, Boolean(token));

    // ✅ SpuriApiError já extrai a mensagem no construtor
    throw new SpuriApiError(response.status, response.statusText, errorData);
  }

  // Se a resposta for 204 (No Content), retorna objeto vazio
  if (response.status === 204) {
    return {} as T;
  }

  return response.json();
}


export async function fetchApiBlob(endpoint: string, options: FetchOptions = {}): Promise<Blob> {
  const { token, ...fetchOptions } = options;
  const headers: Record<string, string> = {
    ...cabecalhosDoEducando(endpoint),
    ...(fetchOptions.headers as Record<string, string>),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const baseUrl = getApiBaseUrl();

  if (!baseUrl) {
    throw new Error(MENSAGEM_SEM_LIGACAO);
  }

  const response = await buscarNaRede(`${baseUrl}${endpoint}`, {
    ...fetchOptions,
    method: fetchOptions.method ?? 'GET',
    headers,
  });

  if (!response.ok) {
    let errorData: ApiErrorEnvelope | undefined;

    try {
      errorData = asApiErrorEnvelope(await response.json());
    } catch {
      errorData = undefined;
    }

    tratarSessaoInvalida(response.status, errorData, Boolean(token));

    throw new SpuriApiError(response.status, response.statusText, errorData);
  }

  return response.blob();
}

// Métodos HTTP convenientes
export const api = {
  get: <T>(endpoint: string, options?: FetchOptions) =>
    fetchApi<T>(endpoint, { ...options, method: 'GET' }),

  post: <T, TBody = unknown>(endpoint: string, data?: TBody, options?: FetchOptions) =>
    fetchApi<T>(endpoint, {
      ...options,
      method: 'POST',
      body: data ? JSON.stringify(data) : undefined,
    }),

  postForm: <T>(endpoint: string, data: FormData, options?: FetchOptions) =>
    fetchApi<T>(endpoint, {
      ...options,
      method: 'POST',
      body: data,
    }),

  putForm: <T>(endpoint: string, data: FormData, options?: FetchOptions) =>
    fetchApi<T>(endpoint, { ...options, method: 'PUT', body: data }),

  put: <T, TBody = unknown>(endpoint: string, data?: TBody, options?: FetchOptions) =>
    fetchApi<T>(endpoint, {
      ...options,
      method: 'PUT',
      body: data ? JSON.stringify(data) : undefined,
    }),

  delete: <T, TBody = unknown>(endpoint: string, dataOrOptions?: TBody | FetchOptions, options?: FetchOptions) => {
    const hasExplicitOptions = options !== undefined;
    const looksLikeOptions = !hasExplicitOptions && isRecord(dataOrOptions) && (
      'token' in dataOrOptions || 'headers' in dataOrOptions || 'signal' in dataOrOptions || 'method' in dataOrOptions
    );
    const data = looksLikeOptions ? undefined : dataOrOptions as TBody | undefined;
    const fetchOptions = (looksLikeOptions ? dataOrOptions : options) as FetchOptions | undefined;

    return fetchApi<T>(endpoint, {
      ...fetchOptions,
      method: 'DELETE',
      body: data ? JSON.stringify(data) : undefined,
    });
  },

  patch: <T, TBody = unknown>(endpoint: string, data?: TBody, options?: FetchOptions) =>
    fetchApi<T>(endpoint, {
      ...options,
      method: 'PATCH',
      body: data ? JSON.stringify(data) : undefined,
    }),
};

// Storage helpers para token (usando cookies)
export const tokenStorage = {
  get: () => {
    if (typeof window === 'undefined') return null;
    return getCookie('auth_token');
  },

  set: (token: string) => {
    if (typeof window === 'undefined') return;
    setCookieHours('auth_token', token, getLoginTokenCookieExpirationHours());
  },

  remove: () => {
    if (typeof window === 'undefined') return;
    removeCookie('auth_token');
    removeCookie('user_type');
    removeCookie('user');
    removeCookie('deve_alterar_senha');
    educandoStorage.clear();
    apagarPerfilArmazenado();
  },

  getWithType: () => {
    if (typeof window === 'undefined') return { token: null, type: null };
    const token = getCookie('auth_token');
    const type = getCookie('user_type');
    return { token, type };
  },

  setWithType: (token: string, type: string) => {
    if (typeof window === 'undefined') return;
    const expirationHours = getLoginTokenCookieExpirationHours();
    setCookieHours('auth_token', token, expirationHours);
    setCookieHours('user_type', type, expirationHours);
  },

  /**
   * True enquanto a conta usa a senha temporária (login devolveu
   * deve_alterar_senha, ou o servidor respondeu 403 SENHA_TEMPORARIA). É só
   * conveniência de navegação: quem impõe a regra é o servidor.
   */
  deveAlterarSenha: () => {
    if (typeof window === 'undefined') return false;
    return getCookie('deve_alterar_senha') === '1';
  },

  setDeveAlterarSenha: (deve: boolean) => {
    if (typeof window === 'undefined') return;
    if (deve) {
      setCookieHours('deve_alterar_senha', '1', getLoginTokenCookieExpirationHours());
    } else {
      removeCookie('deve_alterar_senha');
    }
  },
};

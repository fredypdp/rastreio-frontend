import { describe, it, expect } from 'vitest';
import { ApiError } from '@/lib/api/client';
import {
  canalPrevisto,
  ehReenvioIndisponivel,
  feedbackDoReenvio,
  textoConfirmacaoReenvio,
  textoErroDoReenvio,
} from './reenvio-credenciais';

describe('canalPrevisto', () => {
  it('secretário: e-mail quando tem e-mail, senão SMS', () => {
    expect(canalPrevisto('secretario', { email: 'a@b.ao' }, false)).toBe('email');
    expect(canalPrevisto('secretario', { email: null }, false)).toBe('sms');
    expect(canalPrevisto('secretario', { email: '  ' }, false)).toBe('sms');
    expect(canalPrevisto('secretario', {}, true)).toBe('sms');
  });
  it('professor: SMS, e-mail só na demonstração', () => {
    expect(canalPrevisto('professor', { email: 'a@b.ao' }, false)).toBe('sms');
    expect(canalPrevisto('professor', { email: 'a@b.ao' }, true)).toBe('email');
  });
  it('encarregado: sempre SMS', () => {
    expect(canalPrevisto('encarregado', { email: 'a@b.ao' }, false)).toBe('sms');
  });
});

describe('textoConfirmacaoReenvio', () => {
  it('diz o canal e avisa que a senha e as sessões deixam de valer', () => {
    const t = textoConfirmacaoReenvio('Ana', 'email');
    expect(t).toContain('por e-mail');
    expect(t).toContain('Ana');
    expect(t).toContain('sessões abertas');
    expect(textoConfirmacaoReenvio('Ana', 'sms')).toContain('por SMS');
  });
});

describe('feedbackDoReenvio', () => {
  const res = (credenciais: object) => ({ message: 'ok', credenciais }) as never;

  it('enviada: ok, com o canal real', () => {
    expect(feedbackDoReenvio(res({ canal: 'sms', enviada: true }), 'Ana')).toEqual({ tipo: 'ok', texto: 'Credenciais de Ana reenviadas por SMS.' });
    expect(feedbackDoReenvio(res({ canal: 'email', enviada: true }), 'Ana').texto).toContain('por e-mail');
  });

  it('envio que falhou: a senha foi redefinida e a conta continua ativa (não é erro de rede)', () => {
    const f = feedbackDoReenvio(res({ canal: 'sms', enviada: false, motivo: 'falha_envio' }), 'Ana');
    expect(f.tipo).toBe('erro');
    expect(f.texto).toContain('foi redefinida');
    expect(f.texto).toContain('continua ativa');
  });

  it('nunca mostra a causa interna da falha', () => {
    for (const motivo of ['ambiente_nao_producao', 'provedor_nao_configurado', 'canal_email_indisponivel', 'canal_indisponivel']) {
      const texto = feedbackDoReenvio(res({ canal: 'email', enviada: false, motivo: motivo as never }), 'Ana').texto;
      expect(texto).not.toMatch(/ambiente|produção|provedor|configurad/i);
    }
  });

  it('resposta sem credenciais não quebra', () => {
    expect(feedbackDoReenvio(undefined, 'Ana').tipo).toBe('erro');
  });
});

describe('erros do servidor', () => {
  it('recurso indisponível (demonstração) usa o aviso próprio', () => {
    expect(textoErroDoReenvio(new ApiError(403, 'Forbidden', { code: 'recurso_indisponivel' } as never))).toContain('demonstração gratuita');
  });
  it('as demais recusas mostram a mensagem do servidor', () => {
    expect(textoErroDoReenvio(new ApiError(429, 'Too Many Requests', { message: 'Aguarde 7 minutos.' } as never))).toContain('Aguarde 7 minutos');
    expect(textoErroDoReenvio('x')).toBe('Não foi possível reenviar as credenciais.');
  });
  it('reconhece o 403 reenvio_indisponivel', () => {
    expect(ehReenvioIndisponivel(new ApiError(403, 'Forbidden', { code: 'reenvio_indisponivel' } as never))).toBe(true);
    expect(ehReenvioIndisponivel(new ApiError(403, 'Forbidden', { code: 'outro' } as never))).toBe(false);
    expect(ehReenvioIndisponivel(new ApiError(404, 'x', { code: 'reenvio_indisponivel' } as never))).toBe(false);
  });
});

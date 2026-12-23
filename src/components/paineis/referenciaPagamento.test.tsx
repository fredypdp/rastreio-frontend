// @vitest-environment jsdom
// Plano 2, Parte 34 — entidade, referência, valor e validade vêm sempre do
// bloco `referencia`; o pagador nunca vê a resposta bruta.
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

vi.mock('@/components/ui/Icon', () => ({ default: () => null }));
vi.mock('@/context/ThemeContext', () => ({ useTheme: () => ({ theme: 'light', toggleTheme: () => {} }) }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ back: () => {}, push: () => {}, replace: () => {} }), usePathname: () => '/' }));

import { ReferenciaPagamento, SubtelaDetalheCobranca, formatarValidadeReferencia } from './financeiroShared';
import ServicoExtraPagamento from './ServicoExtraPagamento';
import type { PagamentoResumo, QRCodeChargeResult } from '@/types/api';

const bloco = { entidade: '00348', numero: '123456789', valido_ate: '2027-01-01T15:00:00' };
const texto = () => document.body.textContent ?? '';

describe('ReferenciaPagamento', () => {
  it('mostra entidade, referência, valor e validade', () => {
    render(<ReferenciaPagamento referencia={bloco} valor={1500} />);
    expect(screen.getByText('00348')).toBeTruthy();
    expect(screen.getByText('123456789')).toBeTruthy();
    expect(screen.getByText('01/01/2027 às 15:00')).toBeTruthy();
    expect(texto()).toMatch(/1[\s.]?500/);
  });

  it('copia a entidade e a referência', async () => {
    const user = userEvent.setup();
    const escrever = vi.spyOn(navigator.clipboard, 'writeText');
    render(<ReferenciaPagamento referencia={bloco} />);
    await user.click(screen.getByRole('button', { name: 'Copiar referência' }));
    expect(escrever).toHaveBeenLastCalledWith('123456789');
    await user.click(screen.getByRole('button', { name: 'Copiar entidade' }));
    expect(escrever).toHaveBeenLastCalledWith('00348');
  });

  it('assíncrono: diz que a referência está sendo gerada', () => {
    render(<ReferenciaPagamento situacao="a_gerar" />);
    expect(screen.getByRole('status').textContent).toContain('sendo gerada');
  });

  it('sem entidade e número é um erro claro, nunca JSON', () => {
    render(<ReferenciaPagamento situacao="indisponivel" />);
    expect(screen.getByRole('alert').textContent).toContain('Não pague ainda');
    expect(texto()).not.toContain('{');
  });

  it('validade ilegível aparece como veio', () => {
    expect(formatarValidadeReferencia('amanhã')).toBe('amanhã');
  });

  it('serviço extra: a resposta AppyPay da criação nunca é despejada na tela', async () => {
    const cobranca: QRCodeChargeResult = {
      id: 'c1', merchant_transaction_id: 'M1', status: 'aguardando_pagamento', valor: 2000, referencia: bloco,
      response: { id: 'x', responseStatus: { status: 'Pending' } },
    };
    render(<ServicoExtraPagamento metodos={['REF']} onPagar={vi.fn().mockResolvedValue({ cobranca })} />);
    await userEvent.click(screen.getByRole('button', { name: 'Confirmar pagamento' }));
    expect(await screen.findByText('123456789')).toBeTruthy();
    expect(texto()).not.toContain('responseStatus');
  });
});

describe('reabrir pelo histórico', () => {
  const cobranca: PagamentoResumo = {
    id: '', merchant_transaction_id: 'M1', provider_charge_id: 'PPM1', provedor: 'PAYPAY', contexto_tipo: 'academia',
    origem: 'mensalidade', status: 'aguardando_pagamento', valor: 1500, metodo_pagamento: 'REF', referencia: bloco,
  };

  it('cobrança pendente mostra a referência e não confunde com o identificador do provedor', () => {
    render(<SubtelaDetalheCobranca cobranca={cobranca} onVoltar={() => {}} />);
    expect(screen.getByText('123456789')).toBeTruthy();
    expect(screen.getByText('Identificador no provedor')).toBeTruthy();
  });

  it('cobrança paga já não pede pagamento', () => {
    render(<SubtelaDetalheCobranca cobranca={{ ...cobranca, status: 'Success' }} onVoltar={() => {}} />);
    expect(screen.queryByText('123456789')).toBeNull();
  });
});

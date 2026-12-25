import { describe, expect, it } from 'vitest';
import { erroDoNumero, normalizarPassaporte, passaporteValido, textoDoDocumento } from './documento-identificacao';

describe('documento de identificação', () => {
  it('aceita os formatos de passaporte de vários países', () => {
    for (const n of ['CS265436', 'H045489', '123456789', 'E58728453', 'A7186475', 'E3905107K']) {
      expect(passaporteValido(n), n).toBe(true);
    }
  });

  it('normaliza espaços, hífens e minúsculas', () => {
    expect(normalizarPassaporte(' cs 265-436 ')).toBe('CS265436');
  });

  it('recusa curto, longo, sem número ou com símbolo', () => {
    for (const n of ['12345', '1234567890', 'ABCDEFG', 'N123<456']) expect(passaporteValido(n), n).toBe(false);
    expect(erroDoNumero('passaporte', '123')).toContain('6 a 9');
    expect(erroDoNumero('bi', '123')).toBeNull();
  });

  it('descreve o estado do documento', () => {
    expect(textoDoDocumento(null)).toBe('Sem documento');
    expect(textoDoDocumento({ tipo: 'bi', numero: '1', completo: false })).toContain('falta o PDF');
  });
});

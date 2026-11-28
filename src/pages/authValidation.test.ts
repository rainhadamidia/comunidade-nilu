import { describe, expect, it } from 'vitest';
import { signupSchema } from './authValidation';

const validSignup = {
  firstName: 'Marina',
  lastName: 'Costa',
  phoneWhatsapp: '(11) 98765-4321',
  email: 'MARINA@EMPRESA.COM.BR',
  companyName: 'Resultado Norte',
  segment: 'Consultoria',
  username: 'MARINA.COSTA',
  password: 'jornada2026',
  confirmPassword: 'jornada2026',
};

describe('cadastro do Acelerador de Resultados', () => {
  it('exige que a confirmação seja igual à senha', () => {
    const result = signupSchema.safeParse({ ...validSignup, confirmPassword: 'outra-senha' });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]).toMatchObject({ path: ['confirmPassword'], message: 'As senhas não coincidem.' });
  });

  it('normaliza e valida o usuário único', () => {
    const result = signupSchema.parse(validSignup);
    expect(result.username).toBe('marina.costa');
    expect(result.email).toBe('marina@empresa.com.br');
    expect(signupSchema.safeParse({ ...validSignup, username: 'usuário inválido' }).success).toBe(false);
  });

  it('aceita telefone com DDD e recusa números incompletos', () => {
    expect(signupSchema.safeParse(validSignup).success).toBe(true);
    expect(signupSchema.safeParse({ ...validSignup, phoneWhatsapp: '1234' }).success).toBe(false);
  });
});

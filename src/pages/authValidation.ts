import { z } from 'zod';

const email = z.string().trim().toLowerCase().min(1, 'Informe seu e-mail.').max(255, 'Use um e-mail com até 255 caracteres.').email('Informe um e-mail válido.');
const password = z.string().min(8, 'A senha precisa ter pelo menos 8 caracteres.').max(72, 'A senha pode ter no máximo 72 caracteres.');

export const loginSchema = z.object({ email, password: z.string().min(1, 'Informe sua senha.') });
export const recoverySchema = z.object({ email });

export const signupSchema = z.object({
  firstName: z.string().trim().min(2, 'Informe seu nome.').max(60, 'Use até 60 caracteres.'),
  lastName: z.string().trim().min(2, 'Informe seu sobrenome.').max(60, 'Use até 60 caracteres.'),
  phoneWhatsapp: z.string().trim().min(8, 'Informe seu telefone/WhatsApp.').max(20, 'Use até 20 caracteres.').refine(
    (value) => /^[+()\d\s-]+$/.test(value) && value.replace(/\D/g, '').length >= 10 && value.replace(/\D/g, '').length <= 15,
    'Informe um telefone válido, com DDD.',
  ),
  email,
  companyName: z.string().trim().min(2, 'Informe o nome da empresa.').max(100, 'Use até 100 caracteres.'),
  segment: z.string().trim().min(2, 'Informe o segmento.').max(80, 'Use até 80 caracteres.'),
  username: z.string().trim().toLowerCase().regex(/^[a-z0-9._]{3,30}$/, 'Use de 3 a 30 caracteres: letras minúsculas, números, ponto ou _.'),
  password,
  confirmPassword: z.string().min(1, 'Confirme sua senha.'),
}).required().refine((data) => data.password === data.confirmPassword, {
  message: 'As senhas não coincidem.',
  path: ['confirmPassword'],
});

export const resetPasswordSchema = z.object({
  password,
  confirmPassword: z.string().min(1, 'Confirme sua nova senha.'),
}).refine((data) => data.password === data.confirmPassword, {
  message: 'As senhas não coincidem.',
  path: ['confirmPassword'],
});

export type SignupFormValues = z.infer<typeof signupSchema>;

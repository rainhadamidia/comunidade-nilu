import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';

export interface SignupDetails {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phoneWhatsapp: string;
  companyName: string;
  segment: string;
  username: string;
}

interface AuthResult { success: boolean; error?: string; needsConfirmation?: boolean }

interface AuthContextType {
  user: User | null;
  session: Session | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<AuthResult>;
  signup: (details: SignupDetails) => Promise<AuthResult>;
  resetPassword: (email: string) => Promise<AuthResult>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const translate = (msg: string) =>
  /invalid login/i.test(msg) ? 'E-mail ou senha incorretos.'
  : /not confirmed/i.test(msg) ? 'Confirme seu e-mail antes de entrar. Verifique sua caixa de entrada.'
  : /already registered/i.test(msg) ? 'Este e-mail já tem cadastro. Entre com sua senha.'
  : /pwned|leaked|weak/i.test(msg) ? 'Essa senha é fraca ou já vazou em outro site. Escolha outra.'
  : /psi_account_details_username_unique/i.test(msg) ? 'Este nome de usuário já está em uso. Escolha outro.'
  : /database error saving new user/i.test(msg) ? 'Não foi possível concluir o cadastro. Revise os dados ou tente outro nome de usuário.'
  : /rate limit/i.test(msg) ? 'Muitas tentativas em pouco tempo. Aguarde alguns minutos e tente novamente.'
  : /email address is not allowed/i.test(msg) ? 'Não foi possível enviar para este e-mail. Confira o endereço informado.'
  : msg;

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setIsLoading(false); });
    return () => sub.subscription.unsubscribe();
  }, []);

  const value: AuthContextType = {
    user: session?.user ?? null,
    session,
    isLoading,
    login: async (email, password) => {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      return error ? { success: false, error: translate(error.message) } : { success: true };
    },
    signup: async (details) => {
      const { data, error } = await supabase.auth.signUp({
        email: details.email,
        password: details.password,
        options: {
          emailRedirectTo: `${window.location.origin}/psi`,
          data: {
            display_name: `${details.firstName} ${details.lastName}`,
            first_name: details.firstName,
            last_name: details.lastName,
            phone_whatsapp: details.phoneWhatsapp,
            company_name: details.companyName,
            segment: details.segment,
            username: details.username,
          },
        },
      });
      if (error) return { success: false, error: translate(error.message) };
      return { success: true, needsConfirmation: !data.session };
    },
    resetPassword: async (email) => {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      return error ? { success: false, error: translate(error.message) } : { success: true };
    },
    logout: async () => { await supabase.auth.signOut(); },
  };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

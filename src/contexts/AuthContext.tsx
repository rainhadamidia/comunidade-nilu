import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  signup: (email: string, password: string, name: string) => Promise<{ success: boolean; error?: string; needsConfirmation?: boolean }>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const translate = (msg: string) =>
  /invalid login/i.test(msg) ? 'E-mail ou senha incorretos.'
  : /not confirmed/i.test(msg) ? 'Confirme seu e-mail antes de entrar. Verifique sua caixa de entrada.'
  : /already registered/i.test(msg) ? 'Este e-mail já tem cadastro. Entre com sua senha.'
  : /pwned|leaked|weak/i.test(msg) ? 'Essa senha é fraca ou já vazou em outro site. Escolha outra.'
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
    signup: async (email, password, name) => {
      const { data, error } = await supabase.auth.signUp({
        email, password, options: { emailRedirectTo: `${window.location.origin}/psi`, data: { display_name: name } },
      });
      if (error) return { success: false, error: translate(error.message) };
      return { success: true, needsConfirmation: !data.session };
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

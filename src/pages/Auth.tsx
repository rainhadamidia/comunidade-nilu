import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/contexts/AuthContext';
import { PsiLogo } from '@/features/psi/components/PsiLogo';

export default function Auth() {
  const { user, isLoading, login, signup } = useAuth();
  const [mode, setMode] = useState<'entrar' | 'criar'>('entrar');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [busy, setBusy] = useState(false);

  if (!isLoading && user) return <Navigate to="/psi" replace />;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setError(''); setInfo(''); setBusy(true);
    if (mode === 'entrar') {
      const r = await login(email, password);
      if (!r.success) setError(r.error ?? 'Não foi possível entrar.');
    } else {
      const r = await signup(email, password, name.trim());
      if (!r.success) setError(r.error ?? 'Não foi possível criar a conta.');
      else if (r.needsConfirmation) { setInfo('Enviamos um link para seu e-mail. Confirme para entrar.'); setMode('entrar'); }
    }
    setBusy(false);
  };

  return (
    <main className="theme-psi flex min-h-screen items-center justify-center bg-background px-5 py-12 text-foreground">
      <div className="w-full max-w-md">
        <div className="mb-10 flex justify-center"><PsiLogo /></div>
        <section className="psi-card">
          <h1 className="text-3xl font-extrabold">{mode === 'entrar' ? 'Entrar' : 'Criar conta'}</h1>
          <p className="mt-2 text-muted-foreground">Consciência em ação.</p>
          <form onSubmit={submit} className="mt-8 space-y-4">
            {mode === 'criar' && (
              <label className="block text-sm font-semibold">Como quer ser chamado?
                <Input required value={name} onChange={(e) => setName(e.target.value)} className="mt-1 h-12" autoComplete="name" />
              </label>
            )}
            <label className="block text-sm font-semibold">E-mail
              <Input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1 h-12" autoComplete="email" />
            </label>
            <label className="block text-sm font-semibold">Senha
              <Input required type="password" minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} className="mt-1 h-12" autoComplete={mode === 'entrar' ? 'current-password' : 'new-password'} />
            </label>
            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
            {info && <p role="status" className="text-sm text-primary">{info}</p>}
            <Button type="submit" disabled={busy} className="psi-gradient-bg h-12 w-full font-bold text-primary-foreground">{busy ? 'Aguarde…' : mode === 'entrar' ? 'ENTRAR' : 'CRIAR CONTA'}</Button>
          </form>
          <button type="button" onClick={() => { setMode(mode === 'entrar' ? 'criar' : 'entrar'); setError(''); }} className="mt-6 w-full text-center text-sm text-muted-foreground hover:text-foreground">
            {mode === 'entrar' ? 'Ainda não tem conta? Criar conta' : 'Já tem conta? Entrar'}
          </button>
        </section>
        <p className="mt-8 text-center text-xs text-muted-foreground">PSI — Projeto de Sucesso Integrado · Iluminnare</p>
      </div>
    </main>
  );
}

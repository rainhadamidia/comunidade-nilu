import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, LockKeyhole } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { supabase } from '@/integrations/supabase/client';
import { resetPasswordSchema } from './authValidation';

export function AcceleratorBrand() {
  return (
    <Link to="/auth" className="group inline-flex items-center gap-3" aria-label="Acelerador de Resultados — entrada">
      <span className="relative grid h-10 w-10 place-items-center rounded-full border border-primary/50">
        <span className="h-3.5 w-3.5 rotate-45 border-r-2 border-t-2 border-primary transition-transform duration-500 group-hover:rotate-[135deg]" />
      </span>
      <span className="leading-none">
        <span className="block text-sm font-extrabold tracking-[0.18em] text-foreground">ACELERADOR</span>
        <span className="mt-1.5 block text-[0.6rem] font-semibold tracking-[0.3em] text-primary">DE RESULTADOS</span>
      </span>
    </Link>
  );
}

export default function ResetPassword() {
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [isRecovery, setIsRecovery] = useState(() => new URLSearchParams(window.location.hash.slice(1)).get('type') === 'recovery');

  useEffect(() => {
    const checkHash = () => {
      if (new URLSearchParams(window.location.hash.slice(1)).get('type') === 'recovery') setIsRecovery(true);
    };
    window.addEventListener('hashchange', checkHash);
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') setIsRecovery(true);
    });
    return () => { window.removeEventListener('hashchange', checkHash); data.subscription.unsubscribe(); };
  }, []);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    const parsed = resetPasswordSchema.safeParse({ password, confirmPassword });
    if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? 'Revise os campos.'); return; }

    setBusy(true);
    const { error: updateError } = await supabase.auth.updateUser({ password: parsed.data.password });
    setBusy(false);
    if (updateError) { setError('Não foi possível atualizar sua senha. Abra novamente o link enviado por e-mail.'); return; }
    navigate('/psi', { replace: true });
  };

  if (!isRecovery) return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-background px-5 py-10 text-foreground">
      <div className="auth-ambient" aria-hidden="true" />
      <section className="relative w-full max-w-md rounded-2xl border border-border bg-card/80 p-7 text-center sm:p-9">
        <div className="flex justify-center"><AcceleratorBrand /></div>
        <LockKeyhole className="mx-auto mt-10 h-8 w-8 text-primary" />
        <h1 className="mt-5 text-2xl font-extrabold">Abra o link enviado por e-mail</h1>
        <p className="mt-3 text-sm leading-6 text-muted-foreground">Por segurança, a nova senha só pode ser criada pelo link de recuperação mais recente.</p>
        <Button asChild className="psi-gradient-bg mt-7 h-12 w-full font-bold text-primary-foreground"><Link to="/auth">VOLTAR PARA ENTRAR</Link></Button>
      </section>
    </main>
  );

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-background px-5 py-10 text-foreground">
      <div className="auth-ambient" aria-hidden="true" />
      <div className="relative w-full max-w-md">
        <AcceleratorBrand />
        <section className="mt-12 rounded-2xl border border-border bg-card/80 p-6 shadow-2xl sm:p-8">
          <span className="grid h-11 w-11 place-items-center rounded-full border border-primary/30 bg-primary/10 text-primary"><LockKeyhole className="h-5 w-5" /></span>
          <h1 className="mt-6 text-3xl font-extrabold">Crie uma nova senha</h1>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">Escolha uma senha com pelo menos 8 caracteres para continuar sua jornada.</p>
          <form onSubmit={submit} noValidate className="mt-8 space-y-5">
            <label className="block text-sm font-semibold" htmlFor="new-password">Nova senha
              <Input id="new-password" required type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="new-password" className="mt-2 h-12 bg-background" />
            </label>
            <label className="block text-sm font-semibold" htmlFor="confirm-new-password">Confirmar nova senha
              <Input id="confirm-new-password" required type="password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} autoComplete="new-password" className="mt-2 h-12 bg-background" />
            </label>
            {error && <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}
            <Button type="submit" disabled={busy} className="psi-gradient-bg h-12 w-full font-extrabold tracking-wide text-primary-foreground hover:opacity-90">
              {busy ? 'SALVANDO…' : 'SALVAR NOVA SENHA'} {!busy && <ArrowRight />}
            </Button>
          </form>
        </section>
        <Link to="/auth" className="mt-6 flex items-center justify-center gap-2 text-sm text-muted-foreground hover:text-primary"><ArrowLeft className="h-4 w-4" /> Voltar para entrar</Link>
      </div>
    </main>
  );
}

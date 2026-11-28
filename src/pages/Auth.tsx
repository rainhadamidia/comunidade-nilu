import { useState, type CSSProperties, type InputHTMLAttributes } from 'react';
import { Navigate } from 'react-router-dom';
import { ArrowRight, Check, LockKeyhole } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAuth, type SignupDetails } from '@/contexts/AuthContext';
import { cn } from '@/lib/utils';
import { loginSchema, recoverySchema, signupSchema } from './authValidation';
import { AcceleratorBrand } from './ResetPassword';

const steps = ['VISÃO', 'METAS', 'PLANEJAMENTO', 'ESTRATÉGIA', 'FOCO', 'DISCIPLINA', 'CONSTÂNCIA', 'EXECUÇÃO', 'LIDERANÇA', 'COMUNICAÇÃO', 'TECNOLOGIA'];
const outcomes = ['SUCESSO', 'CONQUISTA', 'RESULTADOS', 'VITÓRIA', 'PROSPERIDADE'];

type Mode = 'entrar' | 'criar' | 'recuperar';
type FieldName = 'firstName' | 'lastName' | 'phoneWhatsapp' | 'email' | 'companyName' | 'segment' | 'username' | 'password' | 'confirmPassword';

const initialForm: Record<FieldName, string> = {
  firstName: '', lastName: '', phoneWhatsapp: '', email: '', companyName: '', segment: '', username: '', password: '', confirmPassword: '',
};

interface FieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
}

function Field({ label, error, className, ...props }: FieldProps) {
  const id = props.id ?? props.name;
  return (
    <label className="block text-sm font-semibold text-foreground" htmlFor={id}>
      {label}
      <Input
        {...props}
        id={id}
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-error` : undefined}
        className={cn('mt-2 h-12 border-border/80 bg-secondary/35 px-4 text-foreground placeholder:text-muted-foreground/70 focus-visible:ring-primary/60', className)}
      />
      {error && <span id={`${id}-error`} className="mt-1.5 block text-xs font-medium leading-5 text-destructive">{error}</span>}
    </label>
  );
}

function GoldenStaircase() {
  return (
    <div className="auth-visual relative mx-auto w-full max-w-[590px]" role="img" aria-label="Escada dourada com degraus de visão a tecnologia, conduzindo a sucesso, conquista, resultados, vitória e prosperidade.">
      <div className="auth-light" aria-hidden="true" />
      <div className="auth-outcomes" aria-hidden="true">
        {outcomes.map((outcome, index) => <span key={outcome} style={{ '--outcome': index } as CSSProperties}>{outcome}</span>)}
      </div>
      <div className="absolute inset-x-0 bottom-0 top-20" aria-hidden="true">
        {steps.map((step, index) => (
          <div key={step} className="auth-stair-step" style={{ '--step': index } as CSSProperties}>
            <span>{step}</span>
          </div>
        ))}
      </div>
      <div className="auth-horizon" aria-hidden="true" />
    </div>
  );
}

export default function Auth() {
  const { user, isLoading, login, signup, resetPassword } = useAuth();
  const [mode, setMode] = useState<Mode>('criar');
  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState<Partial<Record<FieldName, string>>>({});
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [busy, setBusy] = useState(false);

  if (!isLoading && user) return <Navigate to="/psi" replace />;

  const update = (field: FieldName, value: string) => {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
    setError('');
  };

  const changeMode = (nextMode: Mode) => {
    setMode(nextMode);
    setErrors({});
    setError('');
    setInfo('');
    setForm((current) => ({ ...current, password: '', confirmPassword: '' }));
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(''); setInfo(''); setErrors({}); setBusy(true);

    if (mode === 'entrar') {
      const parsed = loginSchema.safeParse(form);
      if (!parsed.success) {
        const nextErrors: Partial<Record<FieldName, string>> = {};
        parsed.error.issues.forEach((issue) => { const key = issue.path[0] as FieldName; if (!nextErrors[key]) nextErrors[key] = issue.message; });
        setErrors(nextErrors); setBusy(false); return;
      }
      const result = await login(parsed.data.email, parsed.data.password);
      if (!result.success) setError(result.error ?? 'Não foi possível entrar.');
    } else if (mode === 'recuperar') {
      const parsed = recoverySchema.safeParse(form);
      if (!parsed.success) { setErrors({ email: parsed.error.issues[0]?.message }); setBusy(false); return; }
      const result = await resetPassword(parsed.data.email);
      if (!result.success) setError(result.error ?? 'Não foi possível enviar o link.');
      else setInfo(`Se houver uma conta para ${parsed.data.email}, enviaremos um link para redefinir a senha.`);
    } else {
      const parsed = signupSchema.safeParse(form);
      if (!parsed.success) {
        const nextErrors: Partial<Record<FieldName, string>> = {};
        parsed.error.issues.forEach((issue) => { const key = issue.path[0] as FieldName; if (!nextErrors[key]) nextErrors[key] = issue.message; });
        setErrors(nextErrors); setBusy(false); return;
      }
      // O projeto usa strictNullChecks desativado; o schema garante todos os campos em runtime.
      const result = await signup(parsed.data as SignupDetails);
      if (!result.success) setError(result.error ?? 'Não foi possível criar a conta.');
      else if (result.needsConfirmation) {
        setForm((current) => ({ ...current, password: '', confirmPassword: '' }));
        setMode('entrar');
        setInfo('Cadastro realizado. Enviamos um link para seu e-mail; confirme antes de entrar.');
      } else setInfo('Cadastro realizado com sucesso.');
    }
    setBusy(false);
  };

  const title = mode === 'criar' ? 'Seu próximo nível começa com você.' : mode === 'entrar' ? 'Continue sua jornada.' : 'Recupere seu acesso.';
  const subtitle = mode === 'criar'
    ? 'Entre onde você está hoje e onde deseja chegar, existem degraus que precisam ser construídos.'
    : mode === 'entrar' ? 'Entre com seus dados para continuar construindo resultados.' : 'Informe seu e-mail e enviaremos um link seguro para criar uma nova senha.';

  return (
    <main className="relative min-h-screen overflow-x-hidden bg-background text-foreground">
      <div className="auth-ambient" aria-hidden="true" />
      <div className="relative mx-auto grid min-h-screen max-w-[1600px] lg:grid-cols-[minmax(0,1.06fr)_minmax(520px,0.94fr)]">
        <section className="flex flex-col px-5 pb-2 pt-6 sm:px-10 lg:min-h-screen lg:px-12 lg:py-9 xl:px-20">
          <AcceleratorBrand />
          <div className="flex flex-1 flex-col items-center justify-center pb-2 pt-4 lg:pb-8 lg:pt-2">
            <GoldenStaircase />
            <p className="relative z-10 mt-5 text-center text-[0.65rem] font-semibold uppercase tracking-[0.22em] text-muted-foreground sm:text-xs">
              Crescimento pessoal <span className="mx-2 text-primary">·</span> profissional <span className="mx-2 text-primary">·</span> empresarial
            </p>
          </div>
        </section>

        <section className="flex items-start justify-center border-t border-border/60 px-5 py-9 sm:px-10 lg:min-h-screen lg:items-center lg:border-l lg:border-t-0 lg:px-10 lg:py-10 xl:px-16">
          <div className="w-full max-w-[620px]">
            <div className="mb-7 flex items-center gap-3 text-[0.65rem] font-bold uppercase tracking-[0.22em] text-primary">
              <span className="h-px w-8 bg-primary" /> Consciência em ação
            </div>
            <h1 className="max-w-xl text-3xl font-extrabold leading-[1.15] tracking-tight sm:text-4xl">{title}</h1>
            <p className="mt-4 max-w-xl text-sm leading-6 text-muted-foreground sm:text-base sm:leading-7">{subtitle}</p>

            <form onSubmit={submit} noValidate className="mt-8">
              {mode === 'criar' && (
                <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2">
                  <Field label="Nome" name="firstName" required maxLength={60} autoComplete="given-name" placeholder="Seu nome" value={form.firstName} onChange={(event) => update('firstName', event.target.value)} error={errors.firstName} />
                  <Field label="Sobrenome" name="lastName" required maxLength={60} autoComplete="family-name" placeholder="Seu sobrenome" value={form.lastName} onChange={(event) => update('lastName', event.target.value)} error={errors.lastName} />
                  <Field label="Telefone/WhatsApp" name="phoneWhatsapp" required maxLength={20} inputMode="tel" autoComplete="tel" placeholder="(00) 00000-0000" value={form.phoneWhatsapp} onChange={(event) => update('phoneWhatsapp', event.target.value)} error={errors.phoneWhatsapp} />
                  <Field label="E-mail" name="email" required type="email" maxLength={255} autoComplete="email" placeholder="voce@empresa.com.br" value={form.email} onChange={(event) => update('email', event.target.value)} error={errors.email} />
                  <Field label="Nome da empresa" name="companyName" required maxLength={100} autoComplete="organization" placeholder="Sua empresa" value={form.companyName} onChange={(event) => update('companyName', event.target.value)} error={errors.companyName} />
                  <Field label="Segmento" name="segment" required maxLength={80} autoComplete="organization-title" placeholder="Ex.: consultoria" value={form.segment} onChange={(event) => update('segment', event.target.value)} error={errors.segment} />
                  <div className="sm:col-span-2">
                    <Field label="Usuário" name="username" required minLength={3} maxLength={30} autoComplete="username" placeholder="seu.usuario" value={form.username} onChange={(event) => update('username', event.target.value)} error={errors.username} />
                  </div>
                </div>
              )}

              {mode !== 'criar' && (
                <div className="space-y-5">
                  <Field label="E-mail" name="email" required type="email" maxLength={255} autoComplete="email" placeholder="voce@empresa.com.br" value={form.email} onChange={(event) => update('email', event.target.value)} error={errors.email} />
                </div>
              )}

              {mode !== 'recuperar' && (
                <div className={cn('grid gap-x-4 gap-y-5', mode === 'criar' ? 'mt-5 sm:grid-cols-2' : 'mt-5')}>
                  <Field label="Senha" name="password" required type="password" minLength={8} maxLength={72} autoComplete={mode === 'entrar' ? 'current-password' : 'new-password'} placeholder={mode === 'criar' ? 'Mínimo de 8 caracteres' : 'Sua senha'} value={form.password} onChange={(event) => update('password', event.target.value)} error={errors.password} />
                  {mode === 'criar' && <Field label="Confirmar senha" name="confirmPassword" required type="password" minLength={8} maxLength={72} autoComplete="new-password" placeholder="Repita sua senha" value={form.confirmPassword} onChange={(event) => update('confirmPassword', event.target.value)} error={errors.confirmPassword} />}
                </div>
              )}

              {mode === 'entrar' && <div className="mt-3 text-right"><button type="button" onClick={() => changeMode('recuperar')} className="text-xs font-semibold text-muted-foreground underline-offset-4 hover:text-primary hover:underline">Esqueci minha senha</button></div>}

              {error && <p role="alert" className="mt-5 rounded-xl border border-destructive/30 bg-destructive/10 p-3.5 text-sm leading-6 text-destructive">{error}</p>}
              {info && <p role="status" className="mt-5 flex gap-3 rounded-xl border border-primary/30 bg-primary/10 p-3.5 text-sm leading-6 text-foreground"><Check className="mt-0.5 h-5 w-5 shrink-0 text-primary" />{info}</p>}

              <Button type="submit" disabled={busy || isLoading} className="psi-gradient-bg mt-7 h-14 w-full rounded-xl text-sm font-extrabold tracking-[0.08em] text-primary-foreground shadow-[var(--shadow-psi)] transition-all hover:-translate-y-0.5 hover:opacity-95">
                {busy ? 'AGUARDE…' : mode === 'criar' ? 'COMEÇAR MINHA JORNADA' : mode === 'entrar' ? 'ENTRAR' : 'ENVIAR LINK DE RECUPERAÇÃO'}
                {!busy && <ArrowRight className="h-5 w-5" />}
              </Button>
            </form>

            <div className="mt-6 text-center text-sm text-muted-foreground">
              {mode === 'criar' && <button type="button" onClick={() => changeMode('entrar')} className="font-medium underline-offset-4 hover:text-primary hover:underline">Já tenho uma conta — <span className="font-bold text-foreground">Entrar.</span></button>}
              {mode === 'entrar' && <button type="button" onClick={() => changeMode('criar')} className="font-medium underline-offset-4 hover:text-primary hover:underline">Ainda não tenho uma conta — <span className="font-bold text-foreground">Começar agora.</span></button>}
              {mode === 'recuperar' && <button type="button" onClick={() => changeMode('entrar')} className="font-medium underline-offset-4 hover:text-primary hover:underline">Voltar para <span className="font-bold text-foreground">Entrar.</span></button>}
            </div>
            <p className="mt-7 flex items-center justify-center gap-2 text-[0.68rem] text-muted-foreground"><LockKeyhole className="h-3.5 w-3.5 text-primary" /> Seus dados são protegidos e vinculados somente à sua conta.</p>
          </div>
        </section>
      </div>
    </main>
  );
}

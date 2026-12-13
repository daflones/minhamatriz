import * as React from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from './auth-context';
import { useMatrix } from '@/features/matrix/matrix-context';
import { isSupabaseConfigured } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { LogoSymbol } from '@/components/brand/LogoSymbol';
import { LogoWordmark } from '@/components/brand/LogoWordmark';
import { BrandEmblem } from '@/components/brand/BrandAtmosphere';

/** Login e cadastro: email + senha e Google (Supabase Auth). */
export function LoginPage() {
  const { signIn, signInWithGoogle, user } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = params.get('next') ?? '/app';
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [error, setError] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);

  React.useEffect(() => {
    if (user) navigate(next, { replace: true });
  }, [user, navigate, next]);

  if (!isSupabaseConfigured) {
    return <AuthShell title="Entrar"><OfflineAuthNotice /></AuthShell>;
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { error } = await signIn(email, password);
    setBusy(false);
    if (error) setError(error);
  };

  return (
    <AuthShell title="Entrar">
      <form onSubmit={submit} className="flex flex-col gap-4">
        <Field id="email" label="E-mail" type="email" value={email} onChange={setEmail} autoComplete="email" required />
        <Field id="password" label="Senha" type="password" value={password} onChange={setPassword} autoComplete="current-password" required />
        {error && <p role="alert" className="t-caption text-error">{error}</p>}
        <Button type="submit" size="lg" disabled={busy}>{busy ? 'Entrando…' : 'Entrar'}</Button>
      </form>
      <Button
        variant="outline"
        className="mt-3 w-full"
        onClick={async () => {
          const { error } = await signInWithGoogle();
          if (error) setError(error);
        }}
      >
        Continuar com Google
      </Button>
      <div className="t-caption mt-4 flex justify-between text-lavender">
        <Link to="/recuperar-senha" className="hover:text-ivory">Esqueci a senha</Link>
        <Link to={`/cadastro?next=${encodeURIComponent(next)}`} className="text-gold hover:underline">Criar conta</Link>
      </div>
    </AuthShell>
  );
}

export function RegisterPage() {
  const { signUp, signInWithGoogle, user } = useAuth();
  const { result, profile } = useMatrix();
  const navigate = useNavigate();
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [error, setError] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [confirmationSent, setConfirmationSent] = React.useState(false);

  React.useEffect(() => {
    if (user) navigate('/onboarding', { replace: true });
  }, [user, navigate]);

  if (!isSupabaseConfigured) {
    return <AuthShell title="Criar conta"><OfflineAuthNotice /></AuthShell>;
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 8) { setError('Use pelo menos 8 caracteres.'); return; }
    setBusy(true);
    setError(null);
    const { error } = await signUp(email, password, profile?.fullName);
    setBusy(false);
    if (error) setError(error); else setConfirmationSent(true);
  };

  if (confirmationSent) {
    return (
      <AuthShell title="Confirme seu e-mail">
        <p className="t-body text-lavender">
          Enviamos um link de confirmação para <strong className="text-ivory">{email}</strong>.
          {result && ' Sua matriz calculada será vinculada assim que você confirmar.'}
        </p>
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Criar conta">
      {result && (
        <p className="t-caption mb-4 rounded-lg border border-gold/25 bg-gold/5 p-3 text-lavender">
          Sua matriz calculada será vinculada à sua conta automaticamente.
        </p>
      )}
      <form onSubmit={submit} className="flex flex-col gap-4">
        <Field id="email" label="E-mail" type="email" value={email} onChange={setEmail} autoComplete="email" required />
        <Field id="password" label="Senha (mín. 8 caracteres)" type="password" value={password} onChange={setPassword} autoComplete="new-password" required />
        {error && <p role="alert" className="t-caption text-error">{error}</p>}
        <Button type="submit" size="lg" disabled={busy}>{busy ? 'Criando…' : 'Criar conta'}</Button>
      </form>
      <Button
        variant="outline"
        className="mt-3 w-full"
        onClick={async () => {
          const { error } = await signInWithGoogle();
          if (error) setError(error);
        }}
      >
        Continuar com Google
      </Button>
      <p className="t-caption mt-4 text-center text-lavender">
        Já tem conta? <Link to="/entrar" className="text-gold hover:underline">Entrar</Link>
      </p>
    </AuthShell>
  );
}

export function ForgotPasswordPage() {
  const { resetPassword } = useAuth();
  const [email, setEmail] = React.useState('');
  const [sent, setSent] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  if (!isSupabaseConfigured) {
    return <AuthShell title="Recuperar senha"><OfflineAuthNotice /></AuthShell>;
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const { error } = await resetPassword(email);
    if (error) setError(error); else setSent(true);
  };

  return (
    <AuthShell title="Recuperar senha">
      {sent ? (
        <p className="t-body text-lavender">Se o e-mail existir na base, enviaremos um link de redefinição.</p>
      ) : (
        <form onSubmit={submit} className="flex flex-col gap-4">
          <Field id="email" label="E-mail" type="email" value={email} onChange={setEmail} autoComplete="email" required />
          {error && <p role="alert" className="t-caption text-error">{error}</p>}
          <Button type="submit" size="lg">Enviar link</Button>
        </form>
      )}
      <p className="t-caption mt-4 text-center text-lavender">
        <Link to="/entrar" className="text-gold hover:underline">Voltar para o login</Link>
      </p>
    </AuthShell>
  );
}

export function AuthCallbackPage() {
  const navigate = useNavigate();
  const { user, loading } = useAuth();
  React.useEffect(() => {
    if (loading) return;
    navigate(user ? '/app' : '/entrar', { replace: true });
  }, [user, loading, navigate]);
  return (
    <AuthShell title="Autenticando…">
      <p className="t-body text-lavender">Aguarde enquanto validamos seu acesso.</p>
    </AuthShell>
  );
}

function OfflineAuthNotice() {
  return (
    <p className="t-body text-lavender">
      O backend (Supabase) ainda não está configurado neste ambiente — defina
      <code className="mx-1 rounded bg-obsidian-sunken px-1.5 py-0.5 text-gold">VITE_SUPABASE_URL</code>
      e
      <code className="mx-1 rounded bg-obsidian-sunken px-1.5 py-0.5 text-gold">VITE_SUPABASE_PUBLISHABLE_KEY</code>
      para habilitar autenticação. A calculadora funciona normalmente em modo local.
    </p>
  );
}

function AuthShell({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mm-auth-shell mx-auto grid min-h-[75vh] w-full max-w-[68rem] items-center gap-8 px-4 py-10 lg:grid-cols-[1fr_1fr] lg:gap-16">
      <div className="mm-auth-art"><div className="mm-auth-emblem"><BrandEmblem contained /></div><p className="t-eyebrow text-gold">O universo em você</p><h2 className="t-display mt-4 text-ivory">Existe mais <em className="editorial-accent">em você.</em></h2><p className="t-body mt-3 text-lavender">Descobrir · Compreender · Integrar</p></div>
      <Card className="mm-auth-card relative mx-auto w-full max-w-md">
        <CardHeader className="text-center">
          <LogoSymbol className="mx-auto mb-2 h-10 w-10 text-gold lg:hidden" />
          <LogoWordmark className="mx-auto mb-3 h-5 text-ivory" />
          <CardTitle className="t-card text-ivory">{title}</CardTitle>
          <CardDescription>O universo em você</CardDescription>
        </CardHeader>
        <CardContent>{children}</CardContent>
      </Card>
    </div>
  );
}

function Field({
  id, label, onChange, ...rest
}: {
  id: string;
  label: string;
  onChange: (v: string) => void;
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange'>) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="t-ui text-[0.85rem] text-ivory">{label}</label>
      <input
        id={id}
        className="rounded-lg border border-line bg-obsidian-sunken px-4 py-3 text-ivory placeholder:text-lavender/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
        onChange={(e) => onChange(e.target.value)}
        {...rest}
      />
    </div>
  );
}

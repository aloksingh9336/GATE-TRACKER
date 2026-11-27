import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { GraduationCap, Sparkles, Target, ChartNoAxesCombined, CalendarClock } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Button, Field, Input } from '../components/ui';

export default function Login() {
  const { login, register, user } = useAuth();
  const notify = useToast();
  const navigate = useNavigate();
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [busy, setBusy] = useState(false);
  if (user) return <Navigate to="/" replace />;

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (mode === 'login') await login(form.email, form.password);
      else await register(form.name, form.email, form.password);
      notify(mode === 'login' ? 'Welcome back!' : 'Your tracker is ready. The full GATE CSE syllabus has been added.');
      navigate('/', { replace: true });
    } catch (err) { notify(err.message, 'error'); }
    finally { setBusy(false); }
  };

  return (
    <div className="flex min-h-screen bg-slate-50 dark:bg-slate-950">
      <div className="hidden w-1/2 flex-col justify-between bg-gradient-to-br from-brand-700 via-brand-600 to-violet-700 p-12 text-white lg:flex">
        <div className="flex items-center gap-3"><div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15"><GraduationCap className="h-6 w-6" /></div><div><p className="font-bold">GATE CSE 2027</p><p className="text-xs text-white/70">Preparation & Progress Tracker</p></div></div>
        <div>
          <h1 className="max-w-md text-4xl font-bold leading-tight tracking-tight">Turn daily effort into a score you can trust.</h1>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-white/75">One place for your study logs, syllabus, PYQs, mock tests, mistakes, revisions and goals — with every number calculated from your own records.</p>
          <div className="mt-9 grid max-w-lg grid-cols-2 gap-3">
            {[[Target, 'Set real targets'], [ChartNoAxesCombined, 'See true accuracy'], [CalendarClock, 'Never miss a revision'], [Sparkles, 'Stay motivated']].map(([Icon, label]) => (
              <div key={label} className="flex items-center gap-3 rounded-xl bg-white/10 px-4 py-3 text-sm"><Icon className="h-4 w-4 text-white/80" />{label}</div>
            ))}
          </div>
        </div>
        <p className="text-xs text-white/50">Built for the long run — from today to GATE 2027.</p>
      </div>

      <div className="flex flex-1 items-center justify-center px-5 py-10">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center gap-3 lg:hidden"><div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600 text-white"><GraduationCap className="h-6 w-6" /></div><p className="font-bold text-slate-900 dark:text-white">GATE CSE 2027 Tracker</p></div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">{mode === 'login' ? 'Sign in to your workspace' : 'Create your workspace'}</h2>
          <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">{mode === 'login' ? 'Your progress is exactly where you left it.' : 'Your data stays private and persists after every login.'}</p>
          <form onSubmit={submit} className="mt-7 space-y-4">
            {mode === 'register' && <Field label="Full name"><Input value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="Your name" required /></Field>}
            <Field label="Email address"><Input type="email" value={form.email} onChange={(e) => set('email', e.target.value)} placeholder="you@example.com" required /></Field>
            <Field label="Password" hint={mode === 'register' ? 'At least 6 characters' : undefined}><Input type="password" value={form.password} onChange={(e) => set('password', e.target.value)} placeholder="••••••••" minLength={6} required /></Field>
            <Button className="w-full" loading={busy} type="submit">{mode === 'login' ? 'Sign in' : 'Create account'}</Button>
          </form>
          <p className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400">
            {mode === 'login' ? "Don't have an account?" : 'Already have an account?'}{' '}
            <button className="font-semibold text-brand-600 hover:underline dark:text-brand-400" onClick={() => setMode(mode === 'login' ? 'register' : 'login')}>{mode === 'login' ? 'Create one' : 'Sign in'}</button>
          </p>
        </div>
      </div>
    </div>
  );
}

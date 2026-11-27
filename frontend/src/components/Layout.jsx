import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, ListChecks, BookOpenText, Network, FileQuestion, ClipboardCheck,
  NotebookPen, CalendarClock, CalendarDays, ChartNoAxesCombined, Settings,
  Menu, X, Sun, Moon, Plus, LogOut, GraduationCap, ChevronRight, Sparkles,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Button, Field, Input, Modal, Select, Textarea } from './ui';
import { SUBJECTS, STUDY_TYPES } from '../utils/subjects';
import { post } from '../api/client';
import { duration, todayStr } from '../utils/format';

const NAV = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/daily', label: 'Daily Tracker', icon: ListChecks },
  { to: '/logs', label: 'Study Logs', icon: BookOpenText },
  { to: '/syllabus', label: 'Subjects & Syllabus', icon: Network },
  { to: '/pyqs', label: 'PYQ Tracker', icon: FileQuestion },
  { to: '/mocks', label: 'Mock Tests', icon: ClipboardCheck },
  { to: '/errors', label: 'Error Notebook', icon: NotebookPen },
  { to: '/revisions', label: 'Revision Planner', icon: CalendarClock },
  { to: '/calendar', label: 'Calendar', icon: CalendarDays },
  { to: '/analytics', label: 'Analytics', icon: ChartNoAxesCombined },
  { to: '/settings', label: 'Settings', icon: Settings },
];

const TITLES = Object.fromEntries(NAV.map((n) => [n.to, n.label]));

function QuickAdd({ open, onClose }) {
  const notify = useToast();
  const today = todayStr();
  const [form, setForm] = useState({ date: today, subject: SUBJECTS[0], topic: '', startTime: '09:00', endTime: '10:00', studyType: 'Lecture', questionsAttempted: 0, questionsCorrect: 0, questionsIncorrect: 0, notes: '' });
  const [saving, setSaving] = useState(false);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const mins = duration(form.startTime, form.endTime);

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await post('/logs', form);
      notify('Study session added');
      window.dispatchEvent(new Event('gate:refresh'));
      onClose();
      setForm({ date: today, subject: SUBJECTS[0], topic: '', startTime: '09:00', endTime: '10:00', studyType: 'Lecture', questionsAttempted: 0, questionsCorrect: 0, questionsIncorrect: 0, notes: '' });
    } catch (err) { notify(err.message, 'error'); } finally { setSaving(false); }
  };

  return (
    <Modal open={open} onClose={onClose} title="Quick add study session" subtitle="Log a session without leaving this page">
      <form onSubmit={submit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Date"><Input type="date" value={form.date} onChange={(e) => set('date', e.target.value)} required /></Field>
          <Field label="Subject"><Select value={form.subject} onChange={(e) => set('subject', e.target.value)}>{SUBJECTS.map((s) => <option key={s}>{s}</option>)}</Select></Field>
        </div>
        <Field label="Topic / chapter"><Input value={form.topic} onChange={(e) => set('topic', e.target.value)} placeholder="e.g. Binary search" required /></Field>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <Field label="Start"><Input type="time" value={form.startTime} onChange={(e) => set('startTime', e.target.value)} required /></Field>
          <Field label="End"><Input type="time" value={form.endTime} onChange={(e) => set('endTime', e.target.value)} required /></Field>
          <Field label="Study type"><Select value={form.studyType} onChange={(e) => set('studyType', e.target.value)}>{STUDY_TYPES.map((s) => <option key={s}>{s}</option>)}</Select></Field>
          <Field label="Duration"><Input readOnly value={`${Math.floor(mins / 60)}h ${mins % 60}m`} /></Field>
        </div>
        <div className="grid grid-cols-3 gap-3">
          {['questionsAttempted', 'questionsCorrect', 'questionsIncorrect'].map((k) => (
            <Field key={k} label={k.replace('questions', 'Q').replace(/([A-Z])/g, ' $1')}><Input type="number" min="0" value={form[k]} onChange={(e) => set(k, Number(e.target.value))} /></Field>
          ))}
        </div>
        <Field label="Notes"><Textarea value={form.notes} onChange={(e) => set('notes', e.target.value)} placeholder="What did you learn?" /></Field>
        {mins <= 0 && <p className="text-xs text-rose-500">End time must be after start time.</p>}
        <div className="flex justify-end gap-2 pt-2"><Button variant="secondary" type="button" onClick={onClose}>Cancel</Button><Button loading={saving} disabled={mins <= 0} type="submit">Save session</Button></div>
      </form>
    </Modal>
  );
}

export default function Layout() {
  const { user, logout, updateUser } = useAuth();
  const notify = useToast();
  const location = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [quick, setQuick] = useState(false);
  const [userMenu, setUserMenu] = useState(false);

  useEffect(() => { setOpen(false); setUserMenu(false); }, [location.pathname]);

  const toggleTheme = async () => {
    try { await updateUser({ theme: user.theme === 'dark' ? 'light' : 'dark' }); }
    catch (e) { notify(e.message, 'error'); }
  };

  const current = NAV.find((n) => n.to === location.pathname);
  const pageTitle = current?.label || TITLES[location.pathname] || 'Dashboard';

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      {open && <div className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden" onClick={() => setOpen(false)} />}
      <aside className={`fixed inset-y-0 left-0 z-40 flex w-[268px] flex-col border-r border-slate-200 bg-white transition-transform duration-200 dark:border-slate-800 dark:bg-slate-900 lg:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex h-16 items-center gap-3 border-b border-slate-100 px-5 dark:border-slate-800">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-600 text-white"><GraduationCap className="h-5 w-5" /></div>
          <div className="min-w-0 flex-1"><p className="truncate text-sm font-bold text-slate-900 dark:text-white">GATE CSE 2027</p><p className="text-[11px] text-slate-400">Preparation Tracker</p></div>
          <button className="rounded-lg p-1 text-slate-400 lg:hidden" onClick={() => setOpen(false)}><X className="h-5 w-5" /></button>
        </div>

        <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-4">
          <p className="px-3 pb-2 text-[10px] font-bold uppercase tracking-widest text-slate-400">Workspace</p>
          {NAV.slice(0, 8).map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${isActive ? 'bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-300' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100'}`}>
              <Icon className="h-[18px] w-[18px] shrink-0" /><span className="truncate">{label}</span>
            </NavLink>
          ))}
          <p className="px-3 pb-2 pt-5 text-[10px] font-bold uppercase tracking-widest text-slate-400">Insights & data</p>
          {NAV.slice(8).map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${isActive ? 'bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-300' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100'}`}>
              <Icon className="h-[18px] w-[18px] shrink-0" /><span className="truncate">{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="m-3 rounded-xl bg-gradient-to-br from-brand-600 to-violet-600 p-4 text-white">
          <div className="flex items-center gap-2 text-xs font-semibold"><Sparkles className="h-4 w-4" /> Stay consistent</div>
          <p className="mt-1.5 text-[11px] leading-relaxed text-white/80">Small, honest daily logs beat a perfect plan you never follow.</p>
          <button onClick={() => { setQuick(true); setOpen(false); }} className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-lg bg-white/15 py-2 text-xs font-semibold hover:bg-white/25"><Plus className="h-3.5 w-3.5" /> Quick add session</button>
        </div>
      </aside>

      <div className="lg:pl-[268px]">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-slate-200 bg-white/85 px-4 backdrop-blur dark:border-slate-800 dark:bg-slate-900/85 sm:px-6">
          <button className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 lg:hidden" onClick={() => setOpen(true)}><Menu className="h-5 w-5" /></button>
          <div className="min-w-0 flex-1"><h2 className="truncate text-base font-semibold text-slate-900 dark:text-white sm:text-lg">{pageTitle}</h2></div>
          <button onClick={() => setQuick(true)} className="hidden items-center gap-1.5 rounded-xl bg-brand-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-brand-700 sm:inline-flex"><Plus className="h-4 w-4" /><span className="hidden md:inline">Quick add</span></button>
          <button onClick={toggleTheme} title="Toggle theme" className="rounded-xl p-2.5 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800">{user?.theme === 'dark' ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}</button>
          <div className="relative">
            <button onClick={() => setUserMenu((v) => !v)} className="flex items-center gap-2 rounded-xl border border-slate-200 py-1.5 pl-1.5 pr-2 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-100 text-xs font-bold text-brand-700 dark:bg-brand-500/20 dark:text-brand-300">{user?.name?.[0]?.toUpperCase() || 'G'}</span>
              <span className="hidden max-w-[100px] truncate text-sm font-medium sm:block">{user?.name}</span>
              <ChevronRight className={`h-3.5 w-3.5 text-slate-400 transition ${userMenu ? 'rotate-90' : ''}`} />
            </button>
            {userMenu && (
              <div className="absolute right-0 mt-2 w-56 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl dark:border-slate-700 dark:bg-slate-800">
                <div className="px-3 py-2"><p className="truncate text-sm font-semibold">{user?.name}</p><p className="truncate text-xs text-slate-400">{user?.email}</p></div>
                <button onClick={() => navigate('/settings')} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700"><Settings className="h-4 w-4" /> Settings</button>
                <button onClick={() => { logout(); navigate('/login'); notify('Signed out'); }} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10"><LogOut className="h-4 w-4" /> Sign out</button>
              </div>
            )}
          </div>
        </header>
        <main className="mx-auto max-w-[1500px] px-4 py-6 sm:px-6 lg:py-8"><Outlet /></main>
      </div>
      <QuickAdd open={quick} onClose={() => setQuick(false)} />
    </div>
  );
}

import { useState } from 'react';
import { Plus, CalendarClock, CheckCircle2, AlertTriangle, Clock3, Trash2, CalendarCheck2, Pencil } from 'lucide-react';
import { useFetch } from '../api/useFetch';
import { api } from '../api/client';
import { useToast } from '../context/ToastContext';
import { Badge, Button, Card, ConfirmDialog, EmptyState, Field, Input, Modal, PageHeader, SectionTitle, Select, StatCard } from '../components/ui';
import { SUBJECTS } from '../utils/subjects';
import { fmtDate, shiftDate, todayStr } from '../utils/format';

const blank = () => ({ subject: SUBJECTS[0], topic: '', subtopic: '', stage: 1, dueDate: todayStr() });

export default function Revisions() {
  const notify = useToast();
  const { data, loading, reload } = useFetch('/revisions');
  const [tab, setTab] = useState('today');
  const [form, setForm] = useState(null);
  const [editing, setEditing] = useState(null);
  const [rescheduling, setRescheduling] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);
  const groups = data?.groups || { today: [], overdue: [], upcoming: [], completed: [] };
  const counts = data?.count || { today: 0, overdue: 0, upcoming: 0, completed: 0 };
  const list = groups[tab] || [];

  const mutate = async (fn, msg) => {
    setBusy(true);
    try { await fn(); reload(); window.dispatchEvent(new Event('gate:refresh')); if (msg) notify(msg); }
    catch (e) { notify(e.message, 'error'); } finally { setBusy(false); }
  };
  const submit = async (e) => {
    e.preventDefault();
    await mutate(async () => {
      if (editing) await api.put(`/revisions/${editing}`, { dueDate: form.dueDate });
      else await api.post('/revisions', form);
      setForm(null); setEditing(null); setRescheduling(null);
    }, editing ? 'Revision rescheduled' : 'Revision created');
  };

  return (
    <div className="fade-in">
      <PageHeader title="Revision Planner" subtitle="Spaced repetition: 1 day, 3 days and 7 days after you complete a topic." action={<Button onClick={() => { setEditing(null); setForm(blank()); }}><Plus className="h-4 w-4" /> Manual revision</Button>} />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={CalendarCheck2} label="Due today" value={counts.today} tone="brand" />
        <StatCard icon={AlertTriangle} label="Overdue" value={counts.overdue} tone="rose" />
        <StatCard icon={Clock3} label="Upcoming" value={counts.upcoming} tone="amber" />
        <StatCard icon={CheckCircle2} label="Completed" value={counts.completed} tone="emerald" />
      </div>

      <Card className="mt-5">
        <div className="mb-4 flex flex-wrap gap-2">
          {[['today', 'Today', CalendarCheck2], ['overdue', 'Overdue', AlertTriangle], ['upcoming', 'Upcoming', Clock3], ['completed', 'Completed', CheckCircle2]].map(([key, label, Icon]) => (
            <button key={key} onClick={() => setTab(key)} className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-semibold transition ${tab === key ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'}`}><Icon className="h-4 w-4" />{label}<span className={`rounded-full px-1.5 text-xs ${tab === key ? 'bg-white/20' : 'bg-white dark:bg-slate-700'}`}>{counts[key]}</span></button>
          ))}
        </div>
        <SectionTitle title={`${tab[0].toUpperCase() + tab.slice(1)} revisions`} subtitle={tab === 'today' || tab === 'overdue' ? 'Finish these to keep your momentum' : undefined} />
        {loading ? <p className="py-10 text-center text-sm text-slate-400">Loading…</p> : list.length === 0 ? <EmptyState message={`No ${tab} revisions`} hint="Revisions appear automatically when you mark a syllabus topic as Completed." /> : (
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {list.map((r) => (
              <div key={r._id} className={`rounded-xl border p-4 ${tab === 'overdue' ? 'border-rose-200 bg-rose-50/40 dark:border-rose-900/50 dark:bg-rose-900/10' : 'border-slate-200 dark:border-slate-800'}`}>
                <div className="flex items-start justify-between gap-2"><div className="min-w-0"><Badge>{r.subject}</Badge><span className="ml-2 text-xs font-semibold text-brand-600 dark:text-brand-400">Revision {r.stage}</span></div>{r.manual && <Badge>Manual</Badge>}</div>
                <p className="mt-2 font-semibold text-slate-900 dark:text-white">{r.topic}</p>
                {r.subtopic && <p className="text-xs text-slate-400">{r.subtopic}</p>}
                <p className={`mt-2 text-xs font-medium ${r.dueDate < todayStr() && !r.completedAt ? 'text-rose-600' : 'text-slate-500'}`}>Due {fmtDate(r.dueDate, 'DD MMM YYYY')}{r.completedAt ? ` · done ${fmtDate(r.completedAt, 'DD MMM')}` : ''}</p>
                <div className="mt-3 flex flex-wrap justify-end gap-1.5 border-t border-slate-100 pt-3 dark:border-slate-800">
                  {!r.completedAt && <button onClick={() => mutate(() => api.put(`/revisions/${r._id}`, { completed: true }), 'Revision completed')} className="rounded-lg bg-emerald-50 p-2 text-emerald-600 hover:bg-emerald-100 dark:bg-emerald-500/15" title="Mark complete"><CheckCircle2 className="h-4 w-4" /></button>}
                  <button onClick={() => { setEditing(r._id); setForm({ subject: r.subject, topic: r.topic, subtopic: r.subtopic, stage: r.stage, dueDate: r.dueDate }); }} className="rounded-lg bg-slate-100 p-2 text-slate-500 hover:text-brand-600 dark:bg-slate-800" title="Reschedule"><Pencil className="h-4 w-4" /></button>
                  <button onClick={() => setDeleting(r._id)} className="rounded-lg bg-slate-100 p-2 text-slate-500 hover:text-rose-600 dark:bg-slate-800" title="Delete"><Trash2 className="h-4 w-4" /></button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card className="mt-5"><SectionTitle title="How automatic revisions work" /><div className="grid gap-3 sm:grid-cols-3">
        {[[1, '1 day after completion'], [3, '3 days after completion'], [7, '7 days after completion']].map(([d, label]) => <div key={d} className="rounded-xl bg-slate-50 p-4 dark:bg-slate-800/50"><p className="text-sm font-bold text-brand-600 dark:text-brand-400">Revision {d === 1 ? '1' : d === 3 ? '2' : '3'} · +{d}d</p><p className="mt-1 text-xs text-slate-500">{label}. Reschedule any time with the edit button.</p></div>)}
      </div></Card>

      <Modal open={!!form} onClose={() => setForm(null)} title={editing ? 'Reschedule revision' : 'Add manual revision'}>
        {form && <form onSubmit={submit} className="space-y-4">
          {!editing && <div className="grid gap-4 sm:grid-cols-2"><Field label="Subject"><Select value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })}>{SUBJECTS.map((x) => <option key={x}>{x}</option>)}</Select></Field><Field label="Revision stage"><Select value={form.stage} onChange={(e) => setForm({ ...form, stage: Number(e.target.value) })}><option value={1}>Revision 1</option><option value={2}>Revision 2</option><option value={3}>Revision 3</option></Select></Field></div>}
          {!editing && <Field label="Topic"><Input value={form.topic} onChange={(e) => setForm({ ...form, topic: e.target.value })} required /></Field>}
          {!editing && <Field label="Subtopic"><Input value={form.subtopic} onChange={(e) => setForm({ ...form, subtopic: e.target.value })} /></Field>}
          <Field label="Due date"><Input type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} required /></Field>
          <div className="flex gap-2 justify-end"><Button variant="secondary" type="button" onClick={() => setForm(null)}>Cancel</Button><Button loading={busy} type="submit">{editing ? 'Save date' : 'Add revision'}</Button></div>
        </form>}
      </Modal>
      <ConfirmDialog open={!!deleting} onClose={() => setDeleting(null)} onConfirm={() => mutate(async () => { await api.delete(`/revisions/${deleting}`); setDeleting(null); }, 'Revision deleted')} loading={busy} title="Delete revision?" />
    </div>
  );
}

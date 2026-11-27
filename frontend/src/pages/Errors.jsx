import { useState } from 'react';
import { Plus, Pencil, Trash2, NotebookPen, CheckCircle2, CircleAlert, Search } from 'lucide-react';
import { useFetch } from '../api/useFetch';
import { api } from '../api/client';
import { useToast } from '../context/ToastContext';
import { Badge, Button, Card, ConfirmDialog, EmptyState, Field, Input, Modal, PageHeader, SectionTitle, Select, StatCard, Textarea } from '../components/ui';
import { MISTAKE_TYPES, SUBJECTS } from '../utils/subjects';
import { fmtDate, STATUS_COLORS, todayStr } from '../utils/format';

const blank = () => ({ date: todayStr(), subject: SUBJECTS[0], topic: '', question: '', mistake: '', explanation: '', mistakeType: 'Conceptual', resolved: false });

export default function Errors() {
  const notify = useToast();
  const [filters, setFilters] = useState({ subject: '', mistakeType: '', resolved: '', search: '' });
  const { data, loading, reload } = useFetch('/errors', filters);
  const [form, setForm] = useState(null);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const errors = data?.errors || [];
  const unresolved = errors.filter((e) => !e.resolved).length;

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const payload = { ...form };
      delete payload._id; delete payload.user; delete payload.createdAt; delete payload.updatedAt; delete payload.__v; delete payload.resolvedAt;
      if (editing) await api.put(`/errors/${editing}`, payload); else await api.post('/errors', payload);
      notify(editing ? 'Error note updated' : 'Mistake recorded');
      setForm(null); reload(); window.dispatchEvent(new Event('gate:refresh'));
    } catch (err) { notify(err.message, 'error'); } finally { setBusy(false); }
  };
  const remove = async () => {
    setBusy(true);
    try { await api.delete(`/errors/${deleting}`); notify('Error note deleted'); setDeleting(null); reload(); window.dispatchEvent(new Event('gate:refresh')); }
    catch (e) { notify(e.message, 'error'); } finally { setBusy(false); }
  };
  const toggleResolved = async (err) => {
    try { await api.put(`/errors/${err._id}`, { resolved: !err.resolved }); reload(); window.dispatchEvent(new Event('gate:refresh')); notify(err.resolved ? 'Marked unresolved' : 'Mistake resolved — nicely done'); }
    catch (e) { notify(e.message, 'error'); }
  };

  return (
    <div className="fade-in">
      <PageHeader title="Error Notebook" subtitle="Your mistakes are data. Record them, understand them, resolve them." action={<Button onClick={() => { setEditing(null); setForm(blank()); }}><Plus className="h-4 w-4" /> Add mistake</Button>} />

      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard icon={NotebookPen} label="Mistakes recorded" value={errors.length} tone="brand" />
        <StatCard icon={CircleAlert} label="Unresolved" value={unresolved} tone="rose" />
        <StatCard icon={CheckCircle2} label="Resolved" value={errors.length - unresolved} tone="emerald" />
      </div>

      <Card className="mt-5">
        <div className="mb-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <Select value={filters.subject} onChange={(e) => setFilters({ ...filters, subject: e.target.value })}><option value="">All subjects</option>{SUBJECTS.map((x) => <option key={x}>{x}</option>)}</Select>
          <Select value={filters.mistakeType} onChange={(e) => setFilters({ ...filters, mistakeType: e.target.value })}><option value="">All mistake types</option>{MISTAKE_TYPES.map((x) => <option key={x}>{x}</option>)}</Select>
          <Select value={filters.resolved} onChange={(e) => setFilters({ ...filters, resolved: e.target.value })}><option value="">All statuses</option><option value="false">Unresolved</option><option value="true">Resolved</option></Select>
          <div className="relative"><Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" /><Input className="pl-9" value={filters.search} onChange={(e) => setFilters({ ...filters, search: e.target.value })} placeholder="Search mistakes" /></div>
        </div>
        <SectionTitle title="Mistake entries" subtitle={`${errors.length} match(es)`} />
        {loading ? <p className="py-10 text-center text-sm text-slate-400">Loading…</p> : errors.length === 0 ? <EmptyState message="No mistakes found" hint="Record a mistake here after a mock test or PYQ session." action={<Button onClick={() => setForm(blank())}>Add mistake</Button>} /> : (
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {errors.map((e) => (
              <div key={e._id} className={`rounded-xl border p-4 ${e.resolved ? 'border-emerald-100 bg-emerald-50/30 dark:border-emerald-900/40 dark:bg-emerald-900/10' : 'border-slate-200 dark:border-slate-800'}`}>
                <div className="flex items-start justify-between gap-2"><div className="min-w-0"><Badge color={STATUS_COLORS[e.mistakeType]}>{e.mistakeType}</Badge><p className="mt-2 text-xs text-slate-400">{fmtDate(e.date, 'DD MMM YYYY')} · {e.subject}</p></div><button onClick={() => toggleResolved(e)} title={e.resolved ? 'Mark unresolved' : 'Mark resolved'} className={`rounded-lg p-2 ${e.resolved ? 'bg-emerald-100 text-emerald-600 dark:bg-emerald-500/20' : 'bg-slate-100 text-slate-400 hover:text-emerald-600 dark:bg-slate-800'}`}>{e.resolved ? <CheckCircle2 className="h-4 w-4" /> : <CircleAlert className="h-4 w-4" />}</button></div>
                <p className="mt-2 text-sm font-semibold text-slate-900 dark:text-white">{e.topic}</p>
                {e.question && <p className="mt-1 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">Q: {e.question}</p>}
                <p className="mt-2 text-sm text-rose-600 dark:text-rose-400"><span className="font-semibold">Mistake:</span> {e.mistake}</p>
                {e.explanation && <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-slate-600 dark:text-slate-300"><span className="font-semibold">Correct:</span> {e.explanation}</p>}
                <div className="mt-3 flex justify-end gap-1 border-t border-slate-100 pt-2 dark:border-slate-800"><button onClick={() => { setEditing(e._id); setForm({ ...e }); }} className="rounded-lg p-1.5 text-slate-400 hover:text-brand-600"><Pencil className="h-3.5 w-3.5" /></button><button onClick={() => setDeleting(e._id)} className="rounded-lg p-1.5 text-slate-400 hover:text-rose-600"><Trash2 className="h-3.5 w-3.5" /></button></div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Modal open={!!form} onClose={() => setForm(null)} title={editing ? 'Edit error note' : 'Record a mistake'} size="lg">
        {form && <form onSubmit={submit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Date"><Input type="date" value={form.date} onChange={(e) => set('date', e.target.value)} required /></Field>
            <Field label="Subject"><Select value={form.subject} onChange={(e) => set('subject', e.target.value)}>{SUBJECTS.map((x) => <option key={x}>{x}</option>)}</Select></Field>
            <Field label="Mistake type"><Select value={form.mistakeType} onChange={(e) => set('mistakeType', e.target.value)}>{MISTAKE_TYPES.map((x) => <option key={x}>{x}</option>)}</Select></Field>
          </div>
          <Field label="Topic"><Input value={form.topic} onChange={(e) => set('topic', e.target.value)} required /></Field>
          <Field label="Question or concept"><Input value={form.question} onChange={(e) => set('question', e.target.value)} placeholder="e.g. GATE 2019 Q24 — DFA minimisation" /></Field>
          <Field label="What mistake did I make?"><Textarea value={form.mistake} onChange={(e) => set('mistake', e.target.value)} rows={2} required /></Field>
          <Field label="Correct explanation"><Textarea value={form.explanation} onChange={(e) => set('explanation', e.target.value)} rows={3} placeholder="The right approach and why it works" /></Field>
          <div className="flex items-center justify-between"><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!form.resolved} onChange={(e) => set('resolved', e.target.checked)} className="checkbox" /> Already resolved after revision</label><div className="flex gap-2"><Button variant="secondary" type="button" onClick={() => setForm(null)}>Cancel</Button><Button loading={busy} type="submit">{editing ? 'Update' : 'Save mistake'}</Button></div></div>
        </form>}
      </Modal>
      <ConfirmDialog open={!!deleting} onClose={() => setDeleting(null)} onConfirm={remove} loading={busy} title="Delete error note?" />
    </div>
  );
}

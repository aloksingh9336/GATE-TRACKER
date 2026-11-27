import { useState } from 'react';
import { Plus, Pencil, Trash2, FileQuestion, CheckCircle2, XCircle, Target, BarChart3 } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useFetch } from '../api/useFetch';
import { api } from '../api/client';
import { useToast } from '../context/ToastContext';
import { Badge, Button, Card, ChartCard, ConfirmDialog, EmptyState, Field, Input, Modal, PageHeader, ProgressBar, SectionTitle, Select, StatCard, Textarea } from '../components/ui';
import { DIFFICULTIES, MISTAKE_CATEGORIES, PYQ_STATUSES, SUBJECTS } from '../utils/subjects';
import { fmtDate, STATUS_COLORS, todayStr } from '../utils/format';

const blank = () => ({ subject: SUBJECTS[0], topic: '', year: new Date().getFullYear() - 1, questionNo: '', marks: 2, difficulty: 'Medium', status: 'Not Attempted', timeTakenMin: 0, mistakeCategory: 'Not applicable', solutionNotes: '', date: todayStr() });

export default function Pyqs() {
  const notify = useToast();
  const [filters, setFilters] = useState({ subject: '', year: '', topic: '', difficulty: '', status: '', search: '' });
  const { data, loading, reload } = useFetch('/pyqs', filters);
  const [form, setForm] = useState(null);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const payload = { ...form, year: Number(form.year), marks: Number(form.marks), timeTakenMin: Number(form.timeTakenMin) };
      delete payload._id; delete payload.user; delete payload.createdAt; delete payload.updatedAt; delete payload.__v;
      if (editing) await api.put(`/pyqs/${editing}`, payload); else await api.post('/pyqs', payload);
      notify(editing ? 'PYQ updated' : 'PYQ added');
      setForm(null); reload(); window.dispatchEvent(new Event('gate:refresh'));
    } catch (err) { notify(err.message, 'error'); } finally { setBusy(false); }
  };
  const remove = async () => {
    setBusy(true);
    try { await api.delete(`/pyqs/${deleting}`); notify('PYQ deleted'); setDeleting(null); reload(); window.dispatchEvent(new Event('gate:refresh')); }
    catch (e) { notify(e.message, 'error'); } finally { setBusy(false); }
  };
  const s = data?.stats || {};
  const years = [...new Set((data?.pyqs || []).map((p) => p.year))].sort((a, b) => b - a);

  return (
    <div className="fade-in">
      <PageHeader title="PYQ Tracker" subtitle="Track every previous-year question, its result and the reason behind every mistake." action={<Button onClick={() => { setEditing(null); setForm(blank()); }}><Plus className="h-4 w-4" /> Add PYQ</Button>} />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard icon={FileQuestion} label="Attempted PYQs" value={s.attempted || 0} sub={`${s.total || 0} tracked`} tone="brand" />
        <StatCard icon={CheckCircle2} label="Correct" value={s.correct || 0} tone="emerald" />
        <StatCard icon={XCircle} label="Incorrect" value={s.incorrect || 0} tone="rose" />
        <StatCard icon={Target} label="Accuracy" value={s.accuracy || 0} suffix="%" tone="amber" />
        <StatCard icon={BarChart3} label="Skipped" value={s.skipped || 0} tone="violet" />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        <ChartCard title="Year-wise distribution" subtitle="Attempted questions per GATE year">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={s.byYear || []} margin={{ top: 5, right: 8, left: -22, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
              <XAxis dataKey="year" tick={{ fontSize: 11 }} /><YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
              <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} /><Bar dataKey="count" name="Questions" fill="#6366f1" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
        <Card>
          <SectionTitle title="Subject-wise accuracy" />
          {(s.bySubject || []).length === 0 ? <EmptyState message="No PYQs attempted yet" /> : <div className="max-h-64 space-y-3 overflow-y-auto">{(s.bySubject || []).map((x) => <div key={x.subject}><div className="mb-1 flex justify-between gap-2 text-xs"><span className="truncate text-slate-600 dark:text-slate-300">{x.subject}</span><span className="shrink-0 font-semibold">{x.accuracy}% <span className="font-normal text-slate-400">({x.total})</span></span></div><ProgressBar value={x.accuracy} height="h-1.5" color={x.accuracy >= 70 ? 'bg-emerald-500' : x.accuracy >= 40 ? 'bg-amber-500' : 'bg-rose-500'} /></div>)}</div>}
        </Card>
        <Card>
          <SectionTitle title="Difficulty mix" />
          {(s.byDifficulty || []).length === 0 ? <EmptyState message="No data yet" /> : <div className="space-y-3">{s.byDifficulty.map((d) => <div key={d.difficulty} className="flex items-center justify-between"><Badge color={STATUS_COLORS[d.difficulty]}>{d.difficulty}</Badge><span className="text-sm font-semibold">{d.count}</span></div>)}</div>}
        </Card>
      </div>

      <Card className="mt-5">
        <SectionTitle title="PYQ records" subtitle={`${data?.pyqs?.length || 0} record(s)`} />
        <div className="mb-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          <Select value={filters.subject} onChange={(e) => setFilters({ ...filters, subject: e.target.value })}><option value="">All subjects</option>{SUBJECTS.map((x) => <option key={x}>{x}</option>)}</Select>
          <Select value={filters.year} onChange={(e) => setFilters({ ...filters, year: e.target.value })}><option value="">All years</option>{years.map((y) => <option key={y}>{y}</option>)}</Select>
          <Input value={filters.topic} onChange={(e) => setFilters({ ...filters, topic: e.target.value })} placeholder="Filter topic" />
          <Select value={filters.difficulty} onChange={(e) => setFilters({ ...filters, difficulty: e.target.value })}><option value="">All difficulty</option>{DIFFICULTIES.map((x) => <option key={x}>{x}</option>)}</Select>
          <Select value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })}><option value="">All statuses</option>{PYQ_STATUSES.map((x) => <option key={x}>{x}</option>)}</Select>
          <Input value={filters.search} onChange={(e) => setFilters({ ...filters, search: e.target.value })} placeholder="Search notes / Q no." />
        </div>
        {loading ? <p className="py-10 text-center text-sm text-slate-400">Loading…</p> : (data?.pyqs || []).length === 0 ? <EmptyState message="No PYQs match your filters" hint="Add a PYQ or clear the filters." /> : (
          <div className="table-wrap"><table className="table"><thead><tr><th className="th">Year / Q</th><th className="th">Subject / topic</th><th className="th">Marks</th><th className="th">Difficulty</th><th className="th">Status</th><th className="th">Time</th><th className="th" /></tr></thead><tbody>
            {(data?.pyqs || []).map((p) => (
              <tr key={p._id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                <td className="td"><p className="font-medium">GATE {p.year}</p><p className="text-xs text-slate-400">Q {p.questionNo || '—'} · {fmtDate(p.date, 'DD MMM')}</p></td>
                <td className="td"><p className="font-medium">{p.subject}</p><p className="text-xs text-slate-400">{p.topic}</p></td>
                <td className="td">{p.marks}</td>
                <td className="td"><Badge color={STATUS_COLORS[p.difficulty]}>{p.difficulty}</Badge></td>
                <td className="td"><Badge color={STATUS_COLORS[p.status]}>{p.status}</Badge>{p.status === 'Incorrect' && p.mistakeCategory !== 'Not applicable' && <p className="mt-1 text-[11px] text-rose-500">{p.mistakeCategory}</p>}</td>
                <td className="td text-xs">{p.timeTakenMin || 0}m</td>
                <td className="td"><div className="flex justify-end gap-1"><button onClick={() => { setEditing(p._id); setForm({ ...p }); }} className="rounded-lg p-1.5 text-slate-400 hover:text-brand-600"><Pencil className="h-3.5 w-3.5" /></button><button onClick={() => setDeleting(p._id)} className="rounded-lg p-1.5 text-slate-400 hover:text-rose-600"><Trash2 className="h-3.5 w-3.5" /></button></div></td>
              </tr>
            ))}
          </tbody></table></div>
        )}
      </Card>

      <Modal open={!!form} onClose={() => setForm(null)} title={editing ? 'Edit PYQ' : 'Add PYQ'} size="lg">
        {form && <form onSubmit={submit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Subject"><Select value={form.subject} onChange={(e) => set('subject', e.target.value)}>{SUBJECTS.map((x) => <option key={x}>{x}</option>)}</Select></Field>
            <Field label="Topic"><Input value={form.topic} onChange={(e) => set('topic', e.target.value)} required /></Field>
            <Field label="GATE year"><Input type="number" min="1990" max="2100" value={form.year} onChange={(e) => set('year', e.target.value)} required /></Field>
          </div>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <Field label="Question no."><Input value={form.questionNo} onChange={(e) => set('questionNo', e.target.value)} placeholder="e.g. 42" /></Field>
            <Field label="Marks"><Input type="number" min="0" step="0.5" value={form.marks} onChange={(e) => set('marks', e.target.value)} /></Field>
            <Field label="Difficulty"><Select value={form.difficulty} onChange={(e) => set('difficulty', e.target.value)}>{DIFFICULTIES.map((x) => <option key={x}>{x}</option>)}</Select></Field>
            <Field label="Time taken (min)"><Input type="number" min="0" value={form.timeTakenMin} onChange={(e) => set('timeTakenMin', e.target.value)} /></Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Status"><Select value={form.status} onChange={(e) => set('status', e.target.value)}>{PYQ_STATUSES.map((x) => <option key={x}>{x}</option>)}</Select></Field>
            <Field label="Mistake category"><Select value={form.mistakeCategory} onChange={(e) => set('mistakeCategory', e.target.value)}>{MISTAKE_CATEGORIES.map((x) => <option key={x}>{x}</option>)}</Select></Field>
            <Field label="Date"><Input type="date" value={form.date || todayStr()} onChange={(e) => set('date', e.target.value)} /></Field>
          </div>
          <Field label="Solution notes"><Textarea value={form.solutionNotes} onChange={(e) => set('solutionNotes', e.target.value)} placeholder="Correct approach, key step, formula used…" rows={3} /></Field>
          <div className="flex justify-end gap-2"><Button variant="secondary" type="button" onClick={() => setForm(null)}>Cancel</Button><Button loading={busy} type="submit">{editing ? 'Update' : 'Save PYQ'}</Button></div>
        </form>}
      </Modal>
      <ConfirmDialog open={!!deleting} onClose={() => setDeleting(null)} onConfirm={remove} loading={busy} title="Delete PYQ record?" />
    </div>
  );
}

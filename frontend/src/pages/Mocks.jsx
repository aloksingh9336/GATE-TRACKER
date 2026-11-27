import { useState } from 'react';
import { Plus, Pencil, Trash2, ClipboardCheck, Trophy, TrendingUp, Activity } from 'lucide-react';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useFetch } from '../api/useFetch';
import { api } from '../api/client';
import { useToast } from '../context/ToastContext';
import { Button, Card, ChartCard, ConfirmDialog, EmptyState, Field, Input, Modal, PageHeader, SectionTitle, StatCard, Textarea } from '../components/ui';
import { SUBJECTS } from '../utils/subjects';
import { fmtDate, todayStr } from '../utils/format';

const blank = () => ({ name: '', date: todayStr(), totalMarks: 100, marksObtained: '', correct: 0, incorrect: 0, unattempted: 0, durationMin: 180, strongSubjects: '', weakSubjects: '', notes: '' });

export default function Mocks() {
  const notify = useToast();
  const { data, loading, reload } = useFetch('/mocks');
  const [form, setForm] = useState(null);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const s = data?.stats || {};

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const payload = { ...form, totalMarks: Number(form.totalMarks), marksObtained: Number(form.marksObtained), correct: Number(form.correct), incorrect: Number(form.incorrect), unattempted: Number(form.unattempted), durationMin: Number(form.durationMin) };
      delete payload._id; delete payload.user; delete payload.createdAt; delete payload.updatedAt; delete payload.__v; delete payload.accuracy;
      if (editing) await api.put(`/mocks/${editing}`, payload); else await api.post('/mocks', payload);
      notify(editing ? 'Mock test updated' : 'Mock test added');
      setForm(null); reload(); window.dispatchEvent(new Event('gate:refresh'));
    } catch (err) { notify(err.message, 'error'); } finally { setBusy(false); }
  };
  const remove = async () => {
    setBusy(true);
    try { await api.delete(`/mocks/${deleting}`); notify('Mock test deleted'); setDeleting(null); reload(); window.dispatchEvent(new Event('gate:refresh')); }
    catch (e) { notify(e.message, 'error'); } finally { setBusy(false); }
  };

  return (
    <div className="fade-in">
      <PageHeader title="Mock Tests" subtitle="Measure scores, accuracy and improvement across every full-length test." action={<Button onClick={() => { setEditing(null); setForm(blank()); }}><Plus className="h-4 w-4" /> Add test</Button>} />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard icon={ClipboardCheck} label="Tests taken" value={s.count || 0} tone="brand" />
        <StatCard icon={Trophy} label="Best score" value={s.best || 0} suffix="%" tone="emerald" />
        <StatCard icon={Activity} label="Average score" value={s.average || 0} suffix="%" tone="amber" />
        <StatCard icon={ClipboardCheck} label="Latest score" value={s.latest || 0} suffix="%" tone="sky" />
        <StatCard icon={TrendingUp} label="Improvement" value={`${s.improvement >= 0 ? '+' : ''}${s.improvement || 0}`} suffix="%" tone={s.improvement >= 0 ? 'emerald' : 'rose'} />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <ChartCard title="Score improvement" subtitle="Percentage score over time">
          {(s.trend || []).length === 0 ? <EmptyState message="Add mock tests to see the trend" /> : <ResponsiveContainer width="100%" height="100%"><LineChart data={s.trend} margin={{ top: 8, right: 8, left: -22, bottom: 0 }}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" /><XAxis dataKey="date" tick={{ fontSize: 11 }} tickFormatter={(v) => v.slice(5)} /><YAxis domain={[0, 100]} tick={{ fontSize: 11 }} /><Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} /><Line type="monotone" dataKey="score" name="Score %" stroke="#4f46e5" strokeWidth={2.5} dot={{ r: 3 }} activeDot={{ r: 5 }} /></LineChart></ResponsiveContainer>}
        </ChartCard>
        <ChartCard title="Accuracy trend" subtitle="Correct / attempted per test">
          {(s.accuracyTrend || []).length === 0 ? <EmptyState message="No accuracy data yet" /> : <ResponsiveContainer width="100%" height="100%"><LineChart data={s.accuracyTrend} margin={{ top: 8, right: 8, left: -22, bottom: 0 }}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" /><XAxis dataKey="date" tick={{ fontSize: 11 }} tickFormatter={(v) => v.slice(5)} /><YAxis domain={[0, 100]} tick={{ fontSize: 11 }} /><Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} /><Line type="monotone" dataKey="accuracy" name="Accuracy %" stroke="#10b981" strokeWidth={2.5} dot={{ r: 3 }} /></LineChart></ResponsiveContainer>}
        </ChartCard>
      </div>

      <Card className="mt-5">
        <SectionTitle title="Subject-wise performance" subtitle="How often each subject appears as strong or weak in your mocks" />
        <div className="grid gap-4 sm:grid-cols-2">
          <div><p className="mb-2 text-xs font-semibold uppercase tracking-wide text-emerald-600 dark:text-emerald-400">Strong subjects</p>{s.strongSubjects?.length ? <div className="flex flex-wrap gap-2">{s.strongSubjects.map((x) => <span key={x.subject} className="rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">{x.subject} · {x.count}</span>)}</div> : <p className="text-sm text-slate-400">No strong subjects recorded yet.</p>}</div>
          <div><p className="mb-2 text-xs font-semibold uppercase tracking-wide text-rose-600 dark:text-rose-400">Weak subjects</p>{s.weakSubjects?.length ? <div className="flex flex-wrap gap-2">{s.weakSubjects.map((x) => <span key={x.subject} className="rounded-full bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-700 dark:bg-rose-500/10 dark:text-rose-300">{x.subject} · {x.count}</span>)}</div> : <p className="text-sm text-slate-400">No weak subjects recorded yet.</p>}</div>
        </div>
      </Card>

      <Card className="mt-5">
        <SectionTitle title="Mock test history" subtitle={`${data?.tests?.length || 0} test(s)`} />
        {loading ? <p className="py-10 text-center text-sm text-slate-400">Loading…</p> : (data?.tests || []).length === 0 ? <EmptyState message="No mock tests recorded" hint="Add your first test to start tracking improvement." action={<Button onClick={() => setForm(blank())}>Add test</Button>} /> : (
          <div className="table-wrap"><table className="table"><thead><tr><th className="th">Test / date</th><th className="th">Score</th><th className="th">Accuracy</th><th className="th">Correct / Wrong / Skip</th><th className="th">Duration</th><th className="th">Focus areas</th><th className="th" /></tr></thead><tbody>
            {data.tests.map((t) => (
              <tr key={t._id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                <td className="td"><p className="font-medium">{t.name}</p><p className="text-xs text-slate-400">{fmtDate(t.date, 'DD MMM YYYY')}</p></td>
                <td className="td"><span className="text-base font-bold text-slate-900 dark:text-white">{t.marksObtained}</span><span className="text-xs text-slate-400">/{t.totalMarks}</span></td>
                <td className="td"><span className="font-semibold">{Math.round((t.correct / Math.max(1, t.correct + t.incorrect + t.unattempted)) * 1000) / 10}%</span></td>
                <td className="td text-xs"><span className="text-emerald-600">{t.correct}✓</span> · <span className="text-rose-500">{t.incorrect}✗</span> · <span className="text-slate-400">{t.unattempted}–</span></td>
                <td className="td text-xs">{Math.floor(t.durationMin / 60)}h {t.durationMin % 60}m</td>
                <td className="td"><p className="max-w-[180px] truncate text-xs text-emerald-600 dark:text-emerald-400" title={t.strongSubjects}>Strong: {t.strongSubjects || '—'}</p><p className="max-w-[180px] truncate text-xs text-rose-500" title={t.weakSubjects}>Weak: {t.weakSubjects || '—'}</p></td>
                <td className="td"><div className="flex justify-end gap-1"><button onClick={() => { setEditing(t._id); setForm({ ...t }); }} className="rounded-lg p-1.5 text-slate-400 hover:text-brand-600"><Pencil className="h-3.5 w-3.5" /></button><button onClick={() => setDeleting(t._id)} className="rounded-lg p-1.5 text-slate-400 hover:text-rose-600"><Trash2 className="h-3.5 w-3.5" /></button></div></td>
              </tr>
            ))}
          </tbody></table></div>
        )}
      </Card>

      <Modal open={!!form} onClose={() => setForm(null)} title={editing ? 'Edit mock test' : 'Add mock test'} size="lg">
        {form && <form onSubmit={submit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Test name"><Input value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="e.g. Full Mock 3" required /></Field>
            <Field label="Test date"><Input type="date" value={form.date} onChange={(e) => set('date', e.target.value)} required /></Field>
          </div>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <Field label="Total marks"><Input type="number" min="1" value={form.totalMarks} onChange={(e) => set('totalMarks', e.target.value)} required /></Field>
            <Field label="Marks obtained"><Input type="number" min="0" value={form.marksObtained} onChange={(e) => set('marksObtained', e.target.value)} required /></Field>
            <Field label="Duration (min)"><Input type="number" min="0" value={form.durationMin} onChange={(e) => set('durationMin', e.target.value)} /></Field>
            <Field label="Accuracy" hint="Calculated from correct / (correct + incorrect + unattempted)"><Input readOnly value={`${(Number(form.correct) / Math.max(1, Number(form.correct) + Number(form.incorrect) + Number(form.unattempted)) * 100).toFixed(1)}%`} /></Field>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <Field label="Correct"><Input type="number" min="0" value={form.correct} onChange={(e) => set('correct', e.target.value)} /></Field>
            <Field label="Incorrect"><Input type="number" min="0" value={form.incorrect} onChange={(e) => set('incorrect', e.target.value)} /></Field>
            <Field label="Unattempted"><Input type="number" min="0" value={form.unattempted} onChange={(e) => set('unattempted', e.target.value)} /></Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Strong subjects" hint="Comma-separated"><Input value={form.strongSubjects} onChange={(e) => set('strongSubjects', e.target.value)} placeholder="Algorithms, Databases" /></Field>
            <Field label="Weak subjects" hint="Comma-separated"><Input value={form.weakSubjects} onChange={(e) => set('weakSubjects', e.target.value)} placeholder="TOC, Networks" /></Field>
          </div>
          <Field label="Mistakes & improvement notes"><Textarea value={form.notes} onChange={(e) => set('notes', e.target.value)} rows={3} placeholder="What went wrong? What will you change?" /></Field>
          <div className="flex justify-end gap-2"><Button variant="secondary" type="button" onClick={() => setForm(null)}>Cancel</Button><Button loading={busy} type="submit">{editing ? 'Update test' : 'Save test'}</Button></div>
        </form>}
      </Modal>
      <ConfirmDialog open={!!deleting} onClose={() => setDeleting(null)} onConfirm={remove} loading={busy} title="Delete mock test?" />
    </div>
  );
}

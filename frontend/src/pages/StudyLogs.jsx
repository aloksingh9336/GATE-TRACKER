import { useMemo, useState } from 'react';
import { Plus, Pencil, Trash2, Clock3, ListOrdered, Target, Filter } from 'lucide-react';
import { useFetch } from '../api/useFetch';
import { api } from '../api/client';
import { useToast } from '../context/ToastContext';
import { Badge, Button, Card, ConfirmDialog, EmptyState, Field, Input, Modal, PageHeader, SectionTitle, Select, StatCard, Textarea } from '../components/ui';
import { SUBJECTS, STUDY_TYPES } from '../utils/subjects';
import { duration, fmtDate, fmtHours, todayStr } from '../utils/format';

const blank = () => ({ date: todayStr(), subject: SUBJECTS[0], topic: '', startTime: '09:00', endTime: '10:00', studyType: 'Lecture', questionsAttempted: 0, questionsCorrect: 0, questionsIncorrect: 0, notes: '' });

export default function StudyLogs() {
  const notify = useToast();
  const [filters, setFilters] = useState({ from: '', to: '', subject: '', studyType: '' });
  const { data, loading, reload } = useFetch('/logs', filters);
  const [form, setForm] = useState(null);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);

  const logs = data?.logs || [];
  const mins = duration(form?.startTime, form?.endTime);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const openNew = () => { setEditing(null); setForm(blank()); };
  const openEdit = (log) => { setEditing(log._id); setForm({ ...log }); };
  const submit = async (e) => {
    e.preventDefault();
    if (mins <= 0) return notify('End time must be after start time', 'error');
    setBusy(true);
    try {
      const payload = { ...form, questionsAttempted: Number(form.questionsAttempted), questionsCorrect: Number(form.questionsCorrect), questionsIncorrect: Number(form.questionsIncorrect) };
      delete payload._id; delete payload.user; delete payload.durationMinutes; delete payload.createdAt; delete payload.updatedAt; delete payload.__v;
      if (editing) await api.put(`/logs/${editing}`, payload); else await api.post('/logs', payload);
      notify(editing ? 'Session updated' : 'Session logged');
      setForm(null); reload(); window.dispatchEvent(new Event('gate:refresh'));
    } catch (err) { notify(err.message, 'error'); }
    finally { setBusy(false); }
  };
  const remove = async () => {
    setBusy(true);
    try { await api.delete(`/logs/${deleting}`); notify('Session deleted'); setDeleting(null); reload(); window.dispatchEvent(new Event('gate:refresh')); }
    catch (e) { notify(e.message, 'error'); } finally { setBusy(false); }
  };

  const { byDate, bySubject } = data?.summary || {};
  const maxSubject = Math.max(1, ...(bySubject || []).map((s) => s.minutes));

  return (
    <div className="fade-in">
      <PageHeader title="Study Logs" subtitle="Multiple sessions a day, with duration and accuracy calculated for you." action={<Button onClick={openNew}><Plus className="h-4 w-4" /> Add session</Button>} />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={Clock3} label="Total in filter" value={(data?.summary?.totalHours || 0)} suffix="h" tone="brand" />
        <StatCard icon={ListOrdered} label="Questions attempted" value={data?.summary?.questions || 0} tone="sky" />
        <StatCard icon={Target} label="Accuracy" value={data?.summary?.accuracy || 0} suffix="%" tone="emerald" />
        <StatCard icon={Filter} label="Sessions" value={logs.length} tone="violet" />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <SectionTitle title="Sessions" subtitle={`${logs.length} record(s)`} />
          <div className="mb-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            <Input type="date" value={filters.from} onChange={(e) => setFilters({ ...filters, from: e.target.value })} title="From date" />
            <Input type="date" value={filters.to} onChange={(e) => setFilters({ ...filters, to: e.target.value })} title="To date" />
            <Select value={filters.subject} onChange={(e) => setFilters({ ...filters, subject: e.target.value })}><option value="">All subjects</option>{SUBJECTS.map((s) => <option key={s}>{s}</option>)}</Select>
            <Select value={filters.studyType} onChange={(e) => setFilters({ ...filters, studyType: e.target.value })}><option value="">All types</option>{STUDY_TYPES.map((s) => <option key={s}>{s}</option>)}</Select>
          </div>
          {loading ? <p className="py-8 text-center text-sm text-slate-400">Loading…</p> : logs.length === 0 ? <EmptyState message="No study sessions found" hint="Add a session or adjust your filters." action={<Button onClick={openNew}>Add session</Button>} /> : (
            <div className="table-wrap"><table className="table"><thead><tr><th className="th">Date & time</th><th className="th">Subject / topic</th><th className="th">Type</th><th className="th">Duration</th><th className="th">Questions</th><th className="th" /></tr></thead><tbody>
              {logs.map((l) => (
                <tr key={l._id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                  <td className="td"><p className="font-medium">{fmtDate(l.date, 'DD MMM')}</p><p className="text-xs text-slate-400">{l.startTime} – {l.endTime}</p></td>
                  <td className="td"><p className="font-medium">{l.subject}</p><p className="text-xs text-slate-400">{l.topic}</p></td>
                  <td className="td"><Badge>{l.studyType}</Badge></td>
                  <td className="td font-medium">{fmtHours(l.durationMinutes)}</td>
                  <td className="td text-xs">{l.questionsAttempted} att · <span className="text-emerald-600 dark:text-emerald-400">{l.questionsCorrect}✓</span> · <span className="text-rose-500">{l.questionsIncorrect}✗</span></td>
                  <td className="td"><div className="flex justify-end gap-1"><button onClick={() => openEdit(l)} className="rounded-lg p-1.5 text-slate-400 hover:text-brand-600"><Pencil className="h-3.5 w-3.5" /></button><button onClick={() => setDeleting(l._id)} className="rounded-lg p-1.5 text-slate-400 hover:text-rose-600"><Trash2 className="h-3.5 w-3.5" /></button></div></td>
                </tr>
              ))}
            </tbody></table></div>
          )}
        </Card>

        <div className="space-y-5">
          <Card><SectionTitle title="Subject-wise time" subtitle="Within the current filter" />{(bySubject || []).length === 0 ? <EmptyState message="No data yet" /> : <div className="space-y-3">{bySubject.map((s) => <div key={s.subject}><div className="mb-1 flex justify-between text-xs"><span className="truncate text-slate-600 dark:text-slate-300">{s.subject}</span><span className="font-semibold">{s.hours}h</span></div><div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800"><div className="h-full rounded-full bg-brand-500" style={{ width: `${(s.minutes / maxSubject) * 100}%` }} /></div></div>)}</div>}</Card>
          <Card><SectionTitle title="Daily totals" />{(byDate || []).length === 0 ? <EmptyState message="No data yet" /> : <div className="max-h-72 space-y-2 overflow-y-auto">{[...byDate].reverse().slice(0, 20).map((d) => <div key={d.date} className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-sm dark:bg-slate-800/50"><span>{fmtDate(d.date, 'DD MMM')}</span><span className="font-semibold">{d.hours}h</span></div>)}</div>}</Card>
        </div>
      </div>

      <Modal open={!!form} onClose={() => setForm(null)} title={editing ? 'Edit study session' : 'Add study session'} subtitle="Study duration is calculated from start and end time" size="lg">
        {form && <form onSubmit={submit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Date"><Input type="date" value={form.date} onChange={(e) => set('date', e.target.value)} required /></Field>
            <Field label="Subject"><Select value={form.subject} onChange={(e) => set('subject', e.target.value)}>{SUBJECTS.map((s) => <option key={s}>{s}</option>)}</Select></Field>
            <Field label="Study type"><Select value={form.studyType} onChange={(e) => set('studyType', e.target.value)}>{STUDY_TYPES.map((s) => <option key={s}>{s}</option>)}</Select></Field>
          </div>
          <Field label="Topic / chapter"><Input value={form.topic} onChange={(e) => set('topic', e.target.value)} placeholder="e.g. Asymptotic notation" required /></Field>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <Field label="Start time"><Input type="time" value={form.startTime} onChange={(e) => set('startTime', e.target.value)} required /></Field>
            <Field label="End time"><Input type="time" value={form.endTime} onChange={(e) => set('endTime', e.target.value)} required /></Field>
            <Field label="Duration"><Input readOnly value={`${Math.floor(mins / 60)}h ${mins % 60}m`} className="font-semibold" /></Field>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <Field label="Questions attempted"><Input type="number" min="0" value={form.questionsAttempted} onChange={(e) => set('questionsAttempted', e.target.value)} /></Field>
            <Field label="Questions correct"><Input type="number" min="0" value={form.questionsCorrect} onChange={(e) => set('questionsCorrect', e.target.value)} /></Field>
            <Field label="Questions incorrect"><Input type="number" min="0" value={form.questionsIncorrect} onChange={(e) => set('questionsIncorrect', e.target.value)} /></Field>
          </div>
          <Field label="Notes"><Textarea value={form.notes} onChange={(e) => set('notes', e.target.value)} placeholder="What did you learn today?" rows={3} /></Field>
          {mins <= 0 && <p className="text-xs text-rose-500">End time must be after start time.</p>}
          <div className="flex justify-end gap-2 pt-1"><Button variant="secondary" type="button" onClick={() => setForm(null)}>Cancel</Button><Button loading={busy} disabled={mins <= 0} type="submit">{editing ? 'Update session' : 'Save session'}</Button></div>
        </form>}
      </Modal>
      <ConfirmDialog open={!!deleting} onClose={() => setDeleting(null)} onConfirm={remove} loading={busy} title="Delete study session?" message="This study session will be permanently removed and all totals will update." />
    </div>
  );
}

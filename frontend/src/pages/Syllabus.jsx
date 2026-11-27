import { useMemo, useState } from 'react';
import {
  Plus, Pencil, Trash2, Network, CheckCircle2, Clock3, Download,
  Layers3, LoaderCircle,
} from 'lucide-react';
import { useFetch } from '../api/useFetch';
import { api } from '../api/client';
import { useToast } from '../context/ToastContext';
import { Badge, Button, Card, Checkbox, ConfirmDialog, EmptyState, Field, Input, Modal, PageHeader, ProgressBar, SectionTitle, Select, StatCard, Textarea } from '../components/ui';
import { STATUSES, SUBJECTS, UNDERSTANDING } from '../utils/subjects';
import { STATUS_COLORS } from '../utils/format';

const FLAGS = [
  ['lecture', 'L'], ['notes', 'N'], ['pyq', 'P'], ['revision1', 'R1'], ['revision2', 'R2'], ['revision3', 'R3'],
];
const blank = (subject) => ({ subject, topic: '', subtopic: '', status: 'Not Started', understanding: 'Weak', notes: '' });

export default function Syllabus() {
  const notify = useToast();
  const [subject, setSubject] = useState('All');
  const [statusFilter, setStatusFilter] = useState('');
  const { data, loading, reload } = useFetch('/syllabus');
  const [form, setForm] = useState(null);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);
  const [seeding, setSeeding] = useState(false);

  const topics = data?.topics || [];
  const summary = data?.summary;
  const selectedSubjects = subject === 'All' ? SUBJECTS : [subject];
  const filtered = topics.filter((t) => (subject === 'All' || t.subject === subject) && (!statusFilter || t.status === statusFilter));

  const update = async (topic, patch, msg) => {
    try { await api.put(`/syllabus/${topic._id}`, patch); reload(); window.dispatchEvent(new Event('gate:refresh')); if (msg) notify(msg); }
    catch (e) { notify(e.message, 'error'); }
  };
  const toggleFlag = (topic, key) => update(topic, { flags: { ...topic.flags, [key]: !topic.flags[key] } });
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (editing) await api.put(`/syllabus/${editing}`, form); else await api.post('/syllabus', form);
      notify(editing ? 'Topic updated' : 'Topic added');
      setForm(null); reload(); window.dispatchEvent(new Event('gate:refresh'));
    } catch (err) { notify(err.message, 'error'); } finally { setBusy(false); }
  };
  const remove = async () => {
    setBusy(true);
    try { await api.delete(`/syllabus/${deleting._id}`); notify('Topic deleted'); setDeleting(null); reload(); window.dispatchEvent(new Event('gate:refresh')); }
    catch (e) { notify(e.message, 'error'); } finally { setBusy(false); }
  };
  const seedMissing = async () => {
    setSeeding(true);
    try {
      const { data: catalog } = await api.get('/syllabus/catalog');
      const existing = new Set(topics.map((t) => `${t.subject}|${t.topic}|${t.subtopic}`));
      const missing = [];
      for (const [sub, list] of Object.entries(catalog.catalog)) {
        for (const [topic, subs] of list) {
          for (const s of subs.length ? subs : ['General']) {
            const key = `${sub}|${topic}|${s}`;
            if (!existing.has(key)) missing.push({ user: undefined, subject: sub, topic, subtopic: s, status: 'Not Started', understanding: 'Weak' });
          }
        }
      }
      let added = 0;
      for (const row of missing) { try { await api.post('/syllabus', row); added += 1; } catch { /* already exists */ } }
      notify(added ? `Added ${added} missing standard topic(s)` : 'Syllabus is complete');
      reload();
    } catch (e) { notify(e.message, 'error'); } finally { setSeeding(false); }
  };

  const summaryCards = useMemo(() => ({
    overall: summary?.overall ?? 0,
    done: topics.filter((t) => t.status === 'Completed').length,
    active: topics.filter((t) => t.status === 'In Progress').length,
  }), [summary, topics]);

  return (
    <div className="fade-in">
      <PageHeader title="Subjects & Syllabus" subtitle="Every GATE CSE subject, topic by topic — with lectures, notes, PYQs and three revision passes." action={<div className="flex flex-wrap gap-2"><Button variant="secondary" onClick={seedSeedClick(seeding, seedMissing)} disabled={seeding}>{seeding ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Layers3 className="h-4 w-4" />} Load missing topics</Button><Button onClick={() => { setEditing(null); setForm(blank(subject === 'All' ? SUBJECTS[0] : subject)); }}><Plus className="h-4 w-4" /> Add topic</Button></div>} />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={Network} label="Overall completion" value={summaryCards.overall} suffix="%" tone="brand" />
        <StatCard icon={CheckCircle2} label="Topics completed" value={summaryCards.done} sub={`of ${topics.length} total`} tone="emerald" />
        <StatCard icon={Clock3} label="In progress" value={summaryCards.active} tone="amber" />
        <StatCard icon={Layers3} label="Subjects tracked" value={SUBJECTS.length} tone="violet" />
      </div>

      <Card className="mt-5">
        <SectionTitle title="Subject-wise completion" subtitle="Weighted by status and the six study checkpoints" />
        <div className="grid gap-x-8 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
          {(summary?.bySubject || SUBJECTS.map((s) => ({ subject: s, percent: 0, total: 0 }))).map((s) => (
            <button key={s.subject} onClick={() => setSubject(s.subject)} className={`text-left ${subject === s.subject ? 'opacity-100' : 'opacity-80 hover:opacity-100'}`}>
              <div className="mb-1.5 flex justify-between gap-2 text-xs"><span className={`truncate ${subject === s.subject ? 'font-bold text-brand-600 dark:text-brand-400' : 'text-slate-600 dark:text-slate-300'}`}>{s.subject}</span><span className="shrink-0 font-semibold">{s.percent}% <span className="font-normal text-slate-400">({s.total})</span></span></div>
              <ProgressBar value={s.percent} height="h-1.5" color={s.percent >= 70 ? 'bg-emerald-500' : s.percent >= 30 ? 'bg-brand-600' : 'bg-amber-500'} />
            </button>
          ))}
        </div>
      </Card>

      <Card className="mt-5">
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <Select value={subject} onChange={(e) => setSubject(e.target.value)} className="w-auto min-w-[190px]"><option value="All">All subjects</option>{SUBJECTS.map((s) => <option key={s}>{s}</option>)}</Select>
          <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="w-auto min-w-[150px]"><option value="">All statuses</option>{STATUSES.map((s) => <option key={s}>{s}</option>)}</Select>
          <span className="ml-auto text-xs text-slate-400">{filtered.length} topic(s)</span>
        </div>
        {loading ? <p className="py-10 text-center text-sm text-slate-400">Loading syllabus…</p> : filtered.length === 0 ? <EmptyState message="No topics found" hint="Add a topic or load the standard GATE CSE topics." action={<Button onClick={() => { setEditing(null); setForm(blank(subject === 'All' ? SUBJECTS[0] : subject)); }}>Add topic</Button>} /> : (
          <div className="table-wrap"><table className="table">
            <thead><tr><th className="th">Topic / subtopic</th><th className="th">Status</th><th className="th">Level</th><th className="th" title="Lecture, Notes, PYQ, Revision 1-3">L · N · P · R1 · R2 · R3</th><th className="th">Progress</th><th className="th" /></tr></thead>
            <tbody>
              {filtered.map((t) => {
                const flagCount = Object.values(t.flags).filter(Boolean).length;
                const progress = Math.round((flagCount / 6) * 60 + (t.status === 'Completed' ? 40 : t.status === 'In Progress' ? 20 : 0));
                return (
                  <tr key={t._id} className="group hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                    <td className="td"><p className="font-medium">{t.topic}</p><p className="text-xs text-slate-400">{t.subtopic} · {t.subject}</p>{t.notes && <p className="mt-1 max-w-[260px] truncate text-[11px] text-slate-400" title={t.notes}>📝 {t.notes}</p>}</td>
                    <td className="td"><Select value={t.status} onChange={(e) => update(t, { status: e.target.value })} className="!w-auto !py-1.5 !text-xs"><option>Not Started</option><option>In Progress</option><option>Completed</option></Select></td>
                    <td className="td"><Select value={t.understanding} onChange={(e) => update(t, { understanding: e.target.value })} className="!w-auto !py-1.5 !text-xs"><option>Weak</option><option>Average</option><option>Strong</option></Select></td>
                    <td className="td"><div className="flex gap-1.5">{FLAGS.map(([key, label]) => <label key={key} title={key} className="flex cursor-pointer flex-col items-center gap-0.5"><input type="checkbox" checked={!!t.flags[key]} onChange={() => toggleFlag(t, key)} className="checkbox" /><span className="text-[9px] text-slate-400">{label}</span></label>)}</div></td>
                    <td className="td"><div className="flex items-center gap-2"><ProgressBar value={progress} height="h-1.5" className="w-16" /><span className="text-xs font-semibold">{progress}%</span></div></td>
                    <td className="td"><div className="flex justify-end gap-1"><button onClick={() => { setEditing(t._id); setForm({ ...t }); }} className="rounded-lg p-1.5 text-slate-400 hover:text-brand-600"><Pencil className="h-3.5 w-3.5" /></button><button onClick={() => setDeleting(t)} className="rounded-lg p-1.5 text-slate-400 hover:text-rose-600"><Trash2 className="h-3.5 w-3.5" /></button></div></td>
                  </tr>
                );
              })}
            </tbody>
          </table></div>
        )}
      </Card>

      <Modal open={!!form} onClose={() => setForm(null)} title={editing ? 'Edit topic' : 'Add topic'} subtitle="Topic + subtopic must be unique within a subject" size="lg">
        {form && <form onSubmit={submit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Subject"><Select value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })}>{SUBJECTS.map((s) => <option key={s}>{s}</option>)}</Select></Field>
            <Field label="Topic"><Input value={form.topic} onChange={(e) => setForm({ ...form, topic: e.target.value })} placeholder="e.g. Graph Theory" required /></Field>
            <Field label="Subtopic"><Input value={form.subtopic} onChange={(e) => setForm({ ...form, subtopic: e.target.value })} placeholder="e.g. Planar graphs" required /></Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Status"><Select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>{STATUSES.map((s) => <option key={s}>{s}</option>)}</Select></Field>
            <Field label="Understanding level"><Select value={form.understanding} onChange={(e) => setForm({ ...form, understanding: e.target.value })}>{UNDERSTANDING.map((s) => <option key={s}>{s}</option>)}</Select></Field>
          </div>
          {form.status === 'Completed' && <p className="rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">Completing this topic schedules revisions after 1, 3 and 7 days automatically.</p>}
          <Field label="Personal notes"><Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Formulas, shortcuts, tricky points…" rows={3} /></Field>
          <div className="flex justify-end gap-2"><Button variant="secondary" type="button" onClick={() => setForm(null)}>Cancel</Button><Button loading={busy} type="submit">{editing ? 'Update topic' : 'Add topic'}</Button></div>
        </form>}
      </Modal>
      <ConfirmDialog open={!!deleting} onClose={() => setDeleting(null)} onConfirm={remove} loading={busy} title="Delete topic?" message={`“${deleting?.topic} / ${deleting?.subtopic}” and its scheduled revisions will be removed.`} />
    </div>
  );
}

function seedSeedClick(seeding, fn) { return seeding ? undefined : fn; }

import { useState } from 'react';
import { ChevronLeft, ChevronRight, Plus, Pencil, Trash2, Coffee, CheckCircle2, Circle, CalendarCheck2 } from 'lucide-react';
import { useFetch } from '../api/useFetch';
import { api } from '../api/client';
import { useToast } from '../context/ToastContext';
import { Button, Card, Checkbox, EmptyState, Field, Input, Loading, Modal, PageHeader, ProgressBar, SectionTitle } from '../components/ui';
import { fmtDate, shiftDate, todayStr } from '../utils/format';

export default function DailyTracker() {
  const notify = useToast();
  const [date, setDate] = useState(todayStr());
  const { data, loading, reload } = useFetch('/days/' + date, {}, { enabled: !!date });
  const [newTask, setNewTask] = useState('');
  const [editing, setEditing] = useState(null);
  const [adding, setAdding] = useState(false);
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(null);

  const mutate = async (fn, msg) => {
    setBusy(true);
    try { await fn(); reload(); window.dispatchEvent(new Event('gate:refresh')); if (msg) notify(msg); }
    catch (e) { notify(e.message, 'error'); }
    finally { setBusy(false); }
  };

  const day = data?.day;
  const tasks = day?.tasks || [];
  const done = tasks.filter((t) => t.done).length;
  const percent = tasks.length ? Math.round((done / tasks.length) * 100) : 0;

  const toggle = (t) => mutate(() => api.put(`/days/${date}/tasks/${t.id}`, { done: !t.done }));
  const addTask = (e) => {
    e.preventDefault();
    if (!newTask.trim()) return;
    mutate(async () => { await api.post(`/days/${date}/tasks`, { title: newTask.trim() }); setNewTask(''); setAdding(false); }, 'Task added');
  };
  const saveEdit = async (e) => {
    e.preventDefault();
    mutate(async () => { await api.put(`/days/${date}/tasks/${editing.id}`, { title: editing.title }); setEditing(null); }, 'Task updated');
  };
  const resetDefaults = () => mutate(() => api.post('/days/reset-defaults', { date }), 'Default tasks restored');

  return (
    <div className="fade-in">
      <PageHeader title="Daily Tracker" subtitle="One checklist a day. Honest checkmarks build real consistency." />
      <div className="grid gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <Card>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button onClick={() => setDate(shiftDate(date, -1))} className="rounded-lg border border-slate-200 p-2 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"><ChevronLeft className="h-4 w-4" /></button>
                <input type="date" value={date} max={todayStr()} onChange={(e) => setDate(e.target.value)} className="input w-auto py-2 text-center font-semibold" />
                <button onClick={() => setDate(shiftDate(date, 1))} disabled={date >= todayStr()} className="rounded-lg border border-slate-200 p-2 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:hover:bg-slate-800"><ChevronRight className="h-4 w-4" /></button>
              </div>
              <div className="flex items-center gap-2"><span className="text-xs text-slate-400">{fmtDate(date, 'dddd, DD MMM YYYY')}</span>{date !== todayStr() && <button onClick={() => setDate(todayStr())} className="text-xs font-semibold text-brand-600 hover:underline">Today</button>}</div>
            </div>

            {loading ? <Loading /> : (
              <>
                <div className="mt-5 rounded-xl border border-slate-100 p-4 dark:border-slate-800">
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2"><CalendarCheck2 className="h-4 w-4 text-brand-600" /><span className="text-sm font-semibold">Daily completion</span></div>
                    <span className="text-sm font-bold text-brand-600 dark:text-brand-400">{percent}%</span>
                  </div>
                  <ProgressBar value={percent} color={percent === 100 ? 'bg-emerald-500' : 'bg-brand-600'} />
                  <p className="mt-2 text-xs text-slate-400">{done} completed · {tasks.length - done} pending · {tasks.length} total tasks</p>
                </div>

                <div className="mt-4 flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Checklist</h2>
                  <div className="flex gap-2">
                    <Button variant="ghost" className="!px-2 !py-1.5 text-xs" onClick={resetDefaults} disabled={busy}>Restore defaults</Button>
                    <Button variant="secondary" className="!px-2.5 !py-1.5 text-xs" onClick={() => setAdding(true)}><Plus className="h-3.5 w-3.5" /> Add task</Button>
                  </div>
                </div>

                <div className="mt-3 space-y-1">
                  {tasks.map((t) => (
                    <div key={t.id} className="group flex items-center gap-3 rounded-xl border border-transparent px-3 py-3 hover:border-slate-100 hover:bg-slate-50/70 dark:hover:border-slate-800 dark:hover:bg-slate-800/40">
                      <Checkbox checked={t.done} onChange={() => toggle(t)} />
                      <span className={`min-w-0 flex-1 text-sm ${t.done ? 'text-slate-400 line-through' : 'text-slate-700 dark:text-slate-200'}`}>{t.title}</span>
                      {t.custom && <><button onClick={() => setEditing({ id: t.id, title: t.title })} className="rounded-lg p-1.5 text-slate-400 hover:bg-white hover:text-brand-600 dark:hover:bg-slate-700"><Pencil className="h-3.5 w-3.5" /></button><button onClick={() => setConfirmDelete(t)} className="rounded-lg p-1.5 text-slate-400 hover:bg-white hover:text-rose-600 dark:hover:bg-slate-700"><Trash2 className="h-3.5 w-3.5" /></button></>}
                      {!t.custom && (t.done ? <CheckCircle2 className="h-4 w-4 text-emerald-500" /> : <Circle className="h-4 w-4 text-slate-300" />)}
                    </div>
                  ))}
                </div>

                <div className="mt-4 flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3 dark:bg-slate-800/50">
                  <div className="flex items-center gap-2 text-sm"><Coffee className="h-4 w-4 text-amber-500" /><span>Rest day</span><span className="text-xs text-slate-400">— breaks your streak counting</span></div>
                  <button onClick={() => mutate(() => api.put(`/days/${date}`, { restDay: !day.restDay }), day.restDay ? 'Rest day removed' : 'Marked as rest day')} className={`relative h-6 w-11 rounded-full transition ${day.restDay ? 'bg-brand-600' : 'bg-slate-300 dark:bg-slate-600'}`}><span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition ${day.restDay ? 'left-[22px]' : 'left-0.5'}`} /></button>
                </div>
              </>
            )}
          </Card>
        </div>

        <div className="space-y-5">
          <Card>
            <SectionTitle title="Completed" subtitle={`${done} of ${tasks.length}`} />
            {done === 0 ? <EmptyState message="No tasks completed yet" hint="Start with the smallest one." /> : <ul className="space-y-2">{tasks.filter((t) => t.done).map((t) => <li key={t.id} className="flex items-start gap-2 text-sm text-slate-600 dark:text-slate-300"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />{t.title}</li>)}</ul>}
          </Card>
          <Card>
            <SectionTitle title="Pending" subtitle={`${tasks.length - done} to go`} />
            {done === tasks.length ? <EmptyState message="Everything is done for this day" hint="Nice work. Come back tomorrow." /> : <ul className="space-y-2">{tasks.filter((t) => !t.done).map((t) => <li key={t.id} className="flex items-start gap-2 text-sm text-slate-600 dark:text-slate-300"><Circle className="mt-0.5 h-4 w-4 shrink-0 text-slate-300" />{t.title}</li>)}</ul>}
          </Card>
          <Card>
            <SectionTitle title="Historical records" subtitle="Every checklist day is saved" />
            <p className="text-sm text-slate-500 dark:text-slate-400">Use the date picker above to revisit any previous day. Checkbox states, custom tasks and rest-day marks are stored per date and never overwritten by later days.</p>
          </Card>
        </div>
      </div>

      <Modal open={adding} onClose={() => setAdding(false)} title="Add a custom task">
        <form onSubmit={addTask} className="space-y-4"><Field label="Task name"><Input autoFocus value={newTask} onChange={(e) => setNewTask(e.target.value)} placeholder="e.g. Revise CVT questions" required /></Field><div className="flex justify-end gap-2"><Button variant="secondary" type="button" onClick={() => setAdding(false)}>Cancel</Button><Button type="submit" loading={busy}>Add task</Button></div></form>
      </Modal>
      <Modal open={!!editing} onClose={() => setEditing(null)} title="Edit task">
        <form onSubmit={saveEdit} className="space-y-4"><Field label="Task name"><Input autoFocus value={editing?.title || ''} onChange={(e) => setEditing({ ...editing, title: e.target.value })} required /></Field><div className="flex justify-end gap-2"><Button variant="secondary" type="button" onClick={() => setEditing(null)}>Cancel</Button><Button type="submit" loading={busy}>Save</Button></div></form>
      </Modal>
      <Modal open={!!confirmDelete} onClose={() => setConfirmDelete(null)} title="Delete custom task?">
        <p className="text-sm text-slate-600 dark:text-slate-300">“{confirmDelete?.title}” will be removed from {fmtDate(date)}.</p>
        <div className="mt-5 flex justify-end gap-2"><Button variant="secondary" onClick={() => setConfirmDelete(null)}>Cancel</Button><Button variant="danger" loading={busy} onClick={() => mutate(async () => { await api.delete(`/days/${date}/tasks/${confirmDelete.id}`); setConfirmDelete(null); }, 'Task deleted')}>Delete</Button></div>
      </Modal>
    </div>
  );
}

import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, BookOpenText, ClipboardCheck, CalendarClock, ListChecks, Cigarette } from 'lucide-react';
import { useFetch } from '../api/useFetch';
import { api } from '../api/client';
import { useToast } from '../context/ToastContext';
import { Badge, Button, Card, Checkbox, EmptyState, Loading, Modal, PageHeader, ProgressBar, SectionTitle, StatCard } from '../components/ui';
import { fmtDate, todayStr } from '../utils/format';

const DOW = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export default function CalendarPage() {
  const notify = useToast();
  const [month, setMonth] = useState(todayStr().slice(0, 7));
  const { data, loading, reload } = useFetch('/calendar', { month });
  const [selected, setSelected] = useState(null);
  const [detail, setDetail] = useState(null);

  useEffect(() => { if (selected) openDay(selected); }, [selected]);

  const openDay = async (date) => {
    setDetail(null);
    try {
      const [day, logs, mocks, revisions] = await Promise.all([
        api.get(`/days/${date}`), api.get('/logs', { params: { date } }),
        api.get('/mocks', { params: { from: date, to: date } }), api.get('/revisions'),
      ]);
      setDetail({ date, day: day.data, logs: logs.data.logs, mocks: mocks.data.tests, revisions: (revisions.data.revisions || []).filter((r) => r.dueDate === date) });
    } catch (e) { notify(e.message, 'error'); }
  };
  const shiftMonth = (n) => {
    const [y, m] = month.split('-').map(Number);
    const d = new Date(Date.UTC(y, m - 1 + n, 1));
    setMonth(d.toISOString().slice(0, 7));
  };
  const toggleTask = async (t) => {
    try { await api.put(`/days/${selected}/tasks/${t.id}`, { done: !t.done }); openDay(selected); reload(); window.dispatchEvent(new Event('gate:refresh')); }
    catch (e) { notify(e.message, 'error'); }
  };

  const days = data?.days || [];
  const offset = days.length ? (new Date(`${days[0].date}T00:00:00Z`).getUTCDay() + 6) % 7 : 0;
  const summary = data?.summary || {};

  return (
    <div className="fade-in">
      <PageHeader title="Calendar" subtitle="See every studied day, mock test, checklist and revision deadline at a glance." action={<Button variant="secondary" onClick={() => setMonth(todayStr().slice(0, 7))}>This month</Button>} />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={BookOpenText} label="Study days" value={summary.studied || 0} tone="brand" />
        <StatCard icon={Cigarette} label="Missed days" value={summary.missed || 0} tone="rose" />
        <StatCard icon={ClipboardCheck} label="Mock test days" value={summary.mocks || 0} tone="amber" />
        <StatCard icon={CalendarClock} label="Revision deadlines" value={summary.revisions || 0} tone="violet" />
      </div>

      <Card className="mt-5">
        <div className="mb-5 flex items-center justify-between"><button onClick={() => shiftMonth(-1)} className="rounded-lg border border-slate-200 p-2 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"><ChevronLeft className="h-4 w-4" /></button><h2 className="text-lg font-bold">{fmtDate(`${month}-01`, 'MMMM YYYY')}</h2><button onClick={() => shiftMonth(1)} className="rounded-lg border border-slate-200 p-2 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"><ChevronRight className="h-4 w-4" /></button></div>
        <div className="mb-2 grid grid-cols-7 gap-1 text-center text-[11px] font-semibold uppercase text-slate-400">{DOW.map((d) => <span key={d}>{d}</span>)}</div>
        {loading ? <Loading /> : (
          <div className="grid grid-cols-7 gap-1 sm:gap-2">
            {Array.from({ length: offset }, (_, i) => <div key={`blank-${i}`} />)}
            {days.map((d) => (
              <button key={d.date} onClick={() => setSelected(d.date)} className={`min-h-[76px] rounded-xl border p-1.5 text-left transition hover:ring-2 hover:ring-brand-400 sm:min-h-[96px] sm:p-2 ${d.date === todayStr() ? 'border-brand-500 bg-brand-50/50 dark:bg-brand-500/10' : d.date > todayStr() ? 'border-slate-100 bg-slate-50/50 dark:border-slate-800 dark:bg-slate-900/40' : 'border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800/40'} ${d.missed ? 'opacity-70' : ''}`}>
                <div className="flex items-center justify-between"><span className={`text-xs font-semibold ${d.date === todayStr() ? 'text-brand-700 dark:text-brand-300' : 'text-slate-600 dark:text-slate-300'}`}>{Number(d.date.slice(8))}</span>{d.restDay && <span className="text-[10px] text-amber-500">rest</span>}</div>
                {d.hours > 0 && <p className="mt-1 text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">{d.hours}h</p>}
                <div className="mt-1 flex flex-wrap gap-1">
                  {d.mock && <span title="Mock test" className="rounded bg-amber-100 px-1 py-0.5 text-[9px] text-amber-700 dark:bg-amber-900/50 dark:text-amber-300">Mock</span>}
                  {d.revisions > 0 && <span title="Revision deadline" className="rounded bg-violet-100 px-1 py-0.5 text-[9px] text-violet-700 dark:bg-violet-900/50 dark:text-violet-300">R{d.revisions}</span>}
                  {d.pyq > 0 && <span title="PYQs solved" className="rounded bg-sky-100 px-1 py-0.5 text-[9px] text-sky-700 dark:bg-sky-900/50 dark:text-sky-300">P{d.pyq}</span>}
                  {d.missed && <span title="Missed study day" className="rounded bg-rose-100 px-1 py-0.5 text-[9px] text-rose-700 dark:bg-rose-900/50 dark:text-rose-300">miss</span>}
                </div>
                {d.completion > 0 && <div className="mt-auto pt-1"><ProgressBar value={d.completion} height="h-1" color="bg-emerald-500" /></div>}
              </button>
            ))}
          </div>
        )}
        <div className="mt-5 flex flex-wrap gap-4 text-[11px] text-slate-500"><span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded bg-indigo-500" /> Study hours</span><span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded bg-amber-500" /> Mock test</span><span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded bg-violet-500" /> Revision deadline</span><span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded bg-rose-500" /> Missed day</span></div>
      </Card>

      <Modal open={!!selected} onClose={() => setSelected(null)} title={fmtDate(selected, 'dddd, DD MMM YYYY')} subtitle="That day's complete preparation record" size="lg">
        {!detail ? <Loading /> : <div className="space-y-5">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60"><p className="text-[11px] text-slate-400">Study time</p><p className="text-lg font-bold">{detail.day.day?.tasks ? (detail.logs.reduce((a, l) => a + l.durationMinutes, 0) / 60).toFixed(2) : 0}h</p></div>
            <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60"><p className="text-[11px] text-slate-400">Checklist</p><p className="text-lg font-bold">{detail.day.completion}%</p></div>
            <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60"><p className="text-[11px] text-slate-400">Sessions</p><p className="text-lg font-bold">{detail.logs.length}</p></div>
            <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60"><p className="text-[11px] text-slate-400">Mock tests</p><p className="text-lg font-bold">{detail.mocks.length}</p></div>
          </div>
          <div><SectionTitle title="Checklist" />{detail.day.day?.tasks?.length ? <div className="grid gap-x-6 gap-y-2 sm:grid-cols-2">{detail.day.day.tasks.map((t) => <Checkbox key={t.id} checked={t.done} onChange={() => toggleTask(t)} label={t.title} />)}</div> : <EmptyState message="No checklist" />}</div>
          <div><SectionTitle title="Study sessions" />{detail.logs.length ? <div className="space-y-2">{detail.logs.map((l) => <div key={l._id} className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-sm dark:bg-slate-800/50"><span className="truncate">{l.subject} · {l.topic}</span><span className="shrink-0 font-semibold">{(l.durationMinutes / 60).toFixed(2)}h</span></div>)}</div> : <EmptyState message="No study sessions on this day" />}</div>
          {detail.revisions.length > 0 && <div><SectionTitle title="Revision deadlines" />{detail.revisions.map((r) => <div key={r._id} className="mb-2 flex items-center justify-between rounded-lg bg-violet-50 px-3 py-2 text-sm dark:bg-violet-900/20"><span>{r.topic} · R{r.stage}</span><Badge>{r.completedAt ? 'Done' : 'Pending'}</Badge></div>)}</div>}
          {detail.mocks.length > 0 && <div><SectionTitle title="Mock tests" />{detail.mocks.map((m) => <div key={m._id} className="mb-2 flex items-center justify-between rounded-lg bg-amber-50 px-3 py-2 text-sm dark:bg-amber-900/20"><span>{m.name}</span><span className="font-semibold">{m.marksObtained}/{m.totalMarks}</span></div>)}</div>}
        </div>}
      </Modal>
    </div>
  );
}

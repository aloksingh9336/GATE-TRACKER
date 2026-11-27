import { Link } from 'react-router-dom';
import {
  Clock3, Sun, CheckCircle2, FileQuestion, Target, Flame, ListChecks,
  CalendarDays, Sparkles, ArrowRight, NotebookPen, BookOpenText, CircleAlert,
} from 'lucide-react';
import { useFetch } from '../api/useFetch';
import { useAuth } from '../context/AuthContext';
import { Badge, Button, Card, Checkbox, EmptyState, Loading, PageHeader, ProgressBar, SectionTitle, StatCard } from '../components/ui';
import { put } from '../api/client';
import { useToast } from '../context/ToastContext';
import { fmtDate, fmtNumber, shiftDate, todayStr } from '../utils/format';

function GoalRow({ label, actual, target, percent, suffix = 'h' }) {
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between text-sm">
        <span className="text-slate-600 dark:text-slate-300">{label}</span>
        <span className="font-semibold text-slate-900 dark:text-white">{actual}{suffix} <span className="font-normal text-slate-400">/ {target}{suffix}</span></span>
      </div>
      <ProgressBar value={percent} color={percent >= 100 ? 'bg-emerald-500' : percent >= 60 ? 'bg-brand-600' : 'bg-amber-500'} />
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const { data, loading, reload } = useFetch('/dashboard');
  const notify = useToast();

  if (loading) return <Loading />;
  if (!data) return <EmptyState message="Could not load dashboard" hint="Check your connection and try again." action={<Button onClick={reload}>Retry</Button>} />;
  const { stats, today, week, syllabus, revisions, stale, errors, goals, motivation } = data;

  const toggleTask = async (task) => {
    try {
      await put(`/days/${todayStr()}/tasks/${task.id}`, { done: !task.done });
      reload();
    } catch (e) { notify(e.message, 'error'); }
  };
  const markRest = async () => {
    try { await put(`/days/${todayStr()}`, { restDay: !today.tasks?.restDay }); reload(); notify(today.tasks?.restDay ? 'Rest day removed' : 'Marked as a rest day'); }
    catch (e) { notify(e.message, 'error'); }
  };
  const resolveRevision = async (id) => {
    try { await put(`/revisions/${id}`, { completed: true }); reload(); window.dispatchEvent(new Event('gate:refresh')); notify('Revision completed'); }
    catch (e) { notify(e.message, 'error'); }
  };

  return (
    <div className="space-y-6 fade-in">
      <PageHeader
        title={`Good to see you, ${user?.name?.split(' ')[0] || ' aspirant'} 👋`}
        subtitle="Here is the honest picture of your preparation today."
        action={<div className="flex flex-wrap gap-2"><Button variant="secondary" onClick={markRest}>{today.tasks?.restDay ? 'Unmark rest day' : 'Mark as rest day'}</Button><Link to="/logs"><Button><BookOpenText className="h-4 w-4" /> Add study log</Button></Link></div>}
      />

      <div className="flex flex-col gap-4 rounded-2xl border border-brand-100 bg-gradient-to-r from-indigo-50 via-white to-violet-50 p-5 dark:border-brand-900/60 dark:from-indigo-950/50 dark:via-slate-900 dark:to-violet-950/40 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-brand-600 dark:text-brand-400" />
          <div><p className="text-sm font-semibold text-slate-900 dark:text-white">{motivation}</p><p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Your streak is <strong className="text-slate-800 dark:text-slate-100">{stats.streak} days</strong>. Weekly consistency: <strong className="text-slate-800 dark:text-slate-100">{week.consistency}%</strong>.</p></div>
        </div>
        <div className="flex shrink-0 items-center gap-4 rounded-xl bg-white/80 px-4 py-3 dark:bg-slate-800/70">
          <div className="text-center"><p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">Exam date</p><p className="text-sm font-semibold">{fmtDate(stats.examDate, 'DD MMM YY')}</p></div>
          <div className="h-8 w-px bg-slate-200 dark:bg-slate-700" />
          <div className="text-center"><p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">Days left</p><p className="text-2xl font-bold leading-none text-brand-600 dark:text-brand-400">{Math.max(0, stats.daysLeft)}</p></div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 xl:grid-cols-8">
        <StatCard icon={Clock3} label="Total study hours" value={fmtNumber(stats.totalHours)} suffix="h" tone="brand" />
        <StatCard icon={Sun} label="Today's study" value={stats.todayHours} suffix="h" tone="sky" />
        <StatCard icon={CheckCircle2} label="Completed topics" value={stats.completedTopics} sub={`of ${stats.totalTopics} topics`} tone="emerald" />
        <StatCard icon={FileQuestion} label="PYQs solved" value={fmtNumber(stats.pyqAttempted)} sub={`${stats.pyqAccuracy}% accuracy`} tone="violet" />
        <StatCard icon={Target} label="Avg mock score" value={stats.averageMockScore} suffix="%" tone="amber" />
        <StatCard icon={Flame} label="Study streak" value={stats.streak} suffix="days" tone="rose" />
        <StatCard icon={ListChecks} label="Syllabus complete" value={stats.syllabusPercent} suffix="%" tone="emerald" />
        <StatCard icon={CalendarDays} label="Days to GATE" value={Math.max(0, stats.daysLeft)} suffix="days" tone="brand" />
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <SectionTitle title="Today's checklist" subtitle={`${today.tasks?.done || 0} of ${today.tasks?.total || 0} tasks complete`} action={<Link to="/daily" className="flex items-center gap-1 text-xs font-semibold text-brand-600 hover:underline dark:text-brand-400">Open daily tracker <ArrowRight className="h-3.5 w-3.5" /></Link>} />
          <ProgressBar value={today.tasks?.percent || 0} className="mb-4" />
          <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
            <DailyTasks tasks={today.taskList || []} onToggle={toggleTask} />
          </div>
          <div className="mt-5 border-t border-slate-100 pt-4 dark:border-slate-800">
            <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-400">Today at a glance</p>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <MiniStat label="Study time" value={`${stats.todayHours}h`} />
              <MiniStat label="Questions" value={today.questions} />
              <MiniStat label="Subjects" value={today.subjects.length} />
              <MiniStat label="PYQ accuracy" value={`${stats.pyqAccuracy}%`} />
            </div>
            {today.subjects.length > 0 && <div className="mt-4 flex flex-wrap gap-2">{today.subjects.map((s) => <Badge key={s.subject} className="bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">{s.subject} · {s.hours}h</Badge>)}</div>}
          </div>
        </Card>

        <Card>
          <SectionTitle title="Revision reminders" subtitle={`${revisions.todayCount} due today · ${revisions.overdueCount} overdue`} action={<Link to="/revisions" className="text-xs font-semibold text-brand-600 hover:underline dark:text-brand-400">Plan</Link>} />
          {revisions.pending.length === 0 ? <EmptyState message="All revisions are clear" hint="Revisions are scheduled automatically when you complete a topic." /> : (
            <div className="space-y-2">
              {revisions.pending.slice(0, 5).map((r) => (
                <div key={r._id} className="flex items-center gap-3 rounded-xl border border-slate-100 p-3 dark:border-slate-800">
                  <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${r.dueDate < todayStr() ? 'bg-rose-50 text-rose-600 dark:bg-rose-500/15' : 'bg-amber-50 text-amber-600 dark:bg-amber-500/15'}`}><CircleAlert className="h-4 w-4" /></div>
                  <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{r.topic}{r.subtopic ? ` · ${r.subtopic}` : ''}</p><p className="truncate text-[11px] text-slate-400">{r.subject} · R{r.stage} · due {fmtDate(r.dueDate, 'DD MMM')}</p></div>
                  <button onClick={() => resolveRevision(r._id)} className="rounded-lg bg-emerald-50 p-2 text-emerald-600 hover:bg-emerald-100 dark:bg-emerald-500/15" title="Mark done"><CheckCircle2 className="h-4 w-4" /></button>
                </div>
              ))}
            </div>
          )}
          {revisions.upcoming.length > 0 && <p className="mt-3 text-xs text-slate-400">{revisions.upcoming.length} upcoming revision(s) scheduled.</p>}
        </Card>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <Card>
          <SectionTitle title="Daily & weekly targets" action={<Link to="/settings" className="text-xs font-semibold text-brand-600 hover:underline dark:text-brand-400">Edit</Link>} />
          <div className="space-y-4">
            <GoalRow label="Daily study hours" actual={goals.dailyHours.actual} target={goals.dailyHours.target} percent={goals.dailyHours.percent} />
            <GoalRow label="Daily questions" actual={goals.dailyQuestions.actual} target={goals.dailyQuestions.target} percent={goals.dailyQuestions.percent} suffix="" />
            <GoalRow label="Weekly study hours" actual={goals.weeklyHours.actual} target={goals.weeklyHours.target} percent={goals.weeklyHours.percent} />
            <GoalRow label="Weekly PYQs" actual={goals.weeklyPyq.actual} target={goals.weeklyPyq.target} percent={goals.weeklyPyq.percent} suffix="" />
          </div>
        </Card>

        <Card>
          <SectionTitle title="Syllabus progress" action={<Link to="/syllabus" className="text-xs font-semibold text-brand-600 hover:underline dark:text-brand-400">Details</Link>} />
          <div className="mb-4 flex items-baseline gap-2"><span className="text-3xl font-bold text-slate-900 dark:text-white">{stats.syllabusPercent}%</span><span className="text-xs text-slate-400">overall</span></div>
          <div className="space-y-3">
            {syllabus.filter((s) => s.total > 0).slice(0, 6).map((s) => (
              <div key={s.subject}><div className="mb-1 flex justify-between text-xs"><span className="truncate text-slate-600 dark:text-slate-300">{s.subject}</span><span className="font-semibold">{s.percent}%</span></div><ProgressBar value={s.percent} height="h-1.5" /></div>
            ))}
          </div>
        </Card>

        <Card>
          <SectionTitle title="Needs attention" subtitle="Subjects not studied recently" />
          {stale.length === 0 ? <EmptyState message="Every subject is fresh" hint="You have touched all subjects in the last 7 days." /> : (
            <div className="space-y-2">{stale.slice(0, 5).map((s) => <div key={s.subject} className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2.5 dark:bg-slate-800/60"><span className="truncate text-sm text-slate-700 dark:text-slate-200">{s.subject}</span><span className="shrink-0 text-xs font-medium text-amber-600 dark:text-amber-400">{s.daysAgo === null ? 'Not studied' : `${s.daysAgo}d ago`}</span></div>)}</div>
          )}
          <div className="mt-4 flex items-center gap-2 rounded-xl bg-rose-50 px-3 py-2.5 text-xs text-rose-700 dark:bg-rose-500/10 dark:text-rose-300"><NotebookPen className="h-4 w-4 shrink-0" /> {errors.unresolved} unresolved mistake(s) in your error notebook.</div>
        </Card>
      </div>

      <Card>
        <SectionTitle title="Weekly consistency" subtitle="Study days in the last 7 days" action={<Link to="/analytics" className="text-xs font-semibold text-brand-600 hover:underline dark:text-brand-400">Full analytics <ArrowRight className="inline h-3 w-3" /></Link>} />
        <div className="flex items-center gap-4">
          <div className="text-3xl font-bold text-slate-900 dark:text-white">{week.consistency}%</div>
          <div className="flex flex-1 gap-2">
            {data.dailyStudy.map((d, i) => (
              <div key={d.date} className="flex-1 text-center">
                <div className={`h-10 rounded-lg ${d.hours > 0 ? 'bg-brand-600' : 'bg-slate-100 dark:bg-slate-800'}`} style={d.hours > 0 ? { opacity: Math.max(0.45, Math.min(1, d.hours / 4)) } : undefined} title={`${d.hours}h`} />
                <span className="mt-1 block text-[10px] text-slate-400">{i === 6 ? 'Today' : d.date.slice(8)}</span>
              </div>
            ))}
          </div>
        </div>
        <p className="mt-3 text-xs text-slate-400">You studied {Math.round((week.consistency / 100) * 7)} of the last 7 days. See Analytics for daily hour charts.</p>
      </Card>
    </div>
  );
}

function MiniStat({ label, value }) {
  return <div className="rounded-xl bg-slate-50 px-3 py-2.5 dark:bg-slate-800/60"><p className="text-[11px] text-slate-400">{label}</p><p className="text-lg font-bold text-slate-900 dark:text-white">{value}</p></div>;
}

function DailyTasks({ tasks, onToggle }) {
  if (!tasks.length) return null;
  return <>{tasks.map((t) => <Checkbox key={t.id} checked={t.done} onChange={() => onToggle(t)} label={t.title} />)}</>;
}

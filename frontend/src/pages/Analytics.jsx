import { useState } from 'react';
import { ChartNoAxesCombined, Clock3, Target, Flame, Download } from 'lucide-react';
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Line, LineChart,
  Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import { useFetch } from '../api/useFetch';
import { downloadText } from '../utils/format';
import { Button, Card, ChartCard, EmptyState, Field, Input, Loading, PageHeader, Select, StatCard } from '../components/ui';
import { SUBJECT_COLORS } from '../utils/format';

const ranges = [['7', '7 days'], ['30', '30 days'], ['90', '90 days'], ['custom', 'Custom']];

export default function Analytics() {
  const [range, setRange] = useState('30');
  const [custom, setCustom] = useState({ from: new Date(Date.now() - 29 * 864e5).toISOString().slice(0, 10), to: new Date().toISOString().slice(0, 10) });
  const params = range === 'custom' ? { range, ...custom } : { range };
  const { data, loading, error, reload } = useFetch('/analytics', params);

  const exportCsv = () => {
    if (!data) return;
    const rows = data.daily.map((d) => `${d.date},${d.hours}`);
    downloadText(`gate-study-${data.range.from}-${data.range.to}.csv`, 'date,hours\n' + rows.join('\n'), 'text/csv;charset=utf-8');
  };

  if (loading) return <Loading />;
  if (error) return <EmptyState message="Could not load analytics" hint={error} action={<Button onClick={reload}>Retry</Button>} />;
  const t = data.totals;

  return (
    <div className="fade-in">
      <PageHeader title="Analytics & Reports" subtitle="Every chart is computed from your own study logs, PYQs, tests and syllabus." action={<div className="flex flex-wrap gap-2"><Select value={range} onChange={(e) => setRange(e.target.value)} className="w-auto">{ranges.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select><Button variant="secondary" onClick={exportCsv}><Download className="h-4 w-4" /> CSV</Button></div>} />
      {range === 'custom' && <div className="mb-5 flex flex-wrap gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"><Field label="From"><Input type="date" value={custom.from} onChange={(e) => setCustom({ ...custom, from: e.target.value })} /></Field><Field label="To"><Input type="date" value={custom.to} onChange={(e) => setCustom({ ...custom, to: e.target.value })} /></Field></div>}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard icon={Clock3} label="Study hours" value={t.hours} suffix="h" tone="brand" />
        <StatCard icon={Target} label="Questions solved" value={t.questions} sub={`${t.correct} correct`} tone="emerald" />
        <StatCard icon={ChartNoAxesCombined} label="PYQs attempted" value={t.pyqAttempted} tone="violet" />
        <StatCard icon={Flame} label="Current streak" value={t.streak} suffix="days" tone="rose" />
        <StatCard icon={ChartNoAxesCombined} label="Consistency" value={t.rangeConsistency} suffix="%" sub={`${t.activeDays} active days`} tone="amber" />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <ChartCard title="Daily study hours" subtitle={`${data.range.days}-day view`}>
          <ResponsiveContainer width="100%" height="100%"><AreaChart data={data.daily} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}><defs><linearGradient id="hours" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#6366f1" stopOpacity={0.35} /><stop offset="100%" stopColor="#6366f1" stopOpacity={0} /></linearGradient></defs><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" /><XAxis dataKey="date" tick={{ fontSize: 10 }} tickFormatter={(v) => v.slice(5)} minTickGap={20} /><YAxis tick={{ fontSize: 10 }} /><Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} /><Area type="monotone" dataKey="hours" name="Hours" stroke="#4f46e5" strokeWidth={2} fill="url(#hours)" /></AreaChart></ResponsiveContainer>
        </ChartCard>
        <ChartCard title="Weekly study hours" subtitle="Grouped by week (Monday start)">
          <ResponsiveContainer width="100%" height="100%"><BarChart data={data.weekly} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" /><XAxis dataKey="week" tick={{ fontSize: 10 }} tickFormatter={(v) => v.slice(5)} /><YAxis tick={{ fontSize: 10 }} /><Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} /><Bar dataKey="hours" name="Hours" fill="#0ea5e9" radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer>
        </ChartCard>
        <ChartCard title="Monthly study hours" subtitle="Long-term consistency">
          <ResponsiveContainer width="100%" height="100%"><BarChart data={data.monthly} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" /><XAxis dataKey="month" tick={{ fontSize: 10 }} /><YAxis tick={{ fontSize: 10 }} /><Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} /><Bar dataKey="hours" name="Hours" fill="#14b8a6" radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer>
        </ChartCard>
        <ChartCard title="Subject-wise time distribution" subtitle="Where your hours actually went">
          {data.subjects.length === 0 ? <EmptyState message="No study time in this range" /> : <ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={data.subjects} dataKey="hours" nameKey="subject" cx="50%" cy="50%" outerRadius="75%" label={({ name, percent }) => `${(name || '').split(' ')[0]} ${Math.round(percent * 100)}%`} labelLine={false}>{data.subjects.map((_, i) => <Cell key={i} fill={SUBJECT_COLORS[i % SUBJECT_COLORS.length]} />)}</Pie><Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} /></PieChart></ResponsiveContainer>}
        </ChartCard>
        <ChartCard title="Syllabus completion by subject" subtitle="Weighted progress across all 12 subjects">
          <ResponsiveContainer width="100%" height="100%"><BarChart layout="vertical" data={data.syllabus.filter((s) => s.total > 0)} margin={{ top: 4, right: 16, left: 40, bottom: 0 }}><CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" /><XAxis type="number" domain={[0, 100]} tick={{ fontSize: 10 }} /><YAxis type="category" dataKey="subject" width={110} tick={{ fontSize: 9 }} /><Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} /><Bar dataKey="percent" name="Completion %" fill="#8b5cf6" radius={[0, 4, 4, 0]} /></BarChart></ResponsiveContainer>
        </ChartCard>
        <ChartCard title="PYQ accuracy" subtitle="Attempted previous-year questions over time">
          {data.pyqAccuracy.length === 0 ? <EmptyState message="No PYQs attempted in this range" /> : <ResponsiveContainer width="100%" height="100%"><LineChart data={data.pyqAccuracy} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" /><XAxis dataKey="date" tick={{ fontSize: 10 }} tickFormatter={(v) => v.slice(5)} /><YAxis domain={[0, 100]} tick={{ fontSize: 10 }} /><Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} /><Line type="monotone" dataKey="accuracy" name="Accuracy %" stroke="#f59e0b" strokeWidth={2.5} dot={{ r: 2.5 }} /></LineChart></ResponsiveContainer>}
        </ChartCard>
        <ChartCard title="Mock test score trend" subtitle="Every test score in the selected range">
          {data.mockTrend.length === 0 ? <EmptyState message="No mock tests in this range" /> : <ResponsiveContainer width="100%" height="100%"><LineChart data={data.mockTrend} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" /><XAxis dataKey="date" tick={{ fontSize: 10 }} tickFormatter={(v) => v.slice(5)} /><YAxis domain={[0, 100]} tick={{ fontSize: 10 }} /><Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} /><Line type="monotone" dataKey="score" name="Score %" stroke="#4f46e5" strokeWidth={2.5} dot={{ r: 3 }} /><Line type="monotone" dataKey="accuracy" name="Accuracy %" stroke="#10b981" strokeWidth={2} strokeDasharray="4 3" dot={false} /></LineChart></ResponsiveContainer>}
        </ChartCard>
        <ChartCard title="Study consistency & streak" subtitle="Daily hours with active-day trend">
          <ResponsiveContainer width="100%" height="100%"><AreaChart data={data.daily} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" /><XAxis dataKey="date" tick={{ fontSize: 10 }} tickFormatter={(v) => v.slice(5)} minTickGap={20} /><YAxis tick={{ fontSize: 10 }} /><Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} /><Area type="stepAfter" dataKey="hours" name="Study hours" stroke="#ec4899" strokeWidth={2} fill="#ec4899" fillOpacity={0.12} /></AreaChart></ResponsiveContainer>
        </ChartCard>
      </div>

      <Card className="mt-5"><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-base font-semibold">PYQ accuracy by subject</h2><p className="text-xs text-slate-500">Within the selected range</p></div><span className="text-sm font-bold text-brand-600">Overall syllabus: {data.overallSyllabus}%</span></div><div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{data.pyqSubjects.map((s) => <div key={s.subject} className="rounded-xl border border-slate-100 p-3 dark:border-slate-800"><p className="truncate text-xs text-slate-500">{s.subject}</p><p className="mt-1 text-lg font-bold">{s.accuracy}%</p><p className="text-[11px] text-slate-400">{s.attempted} attempted</p></div>)}</div></Card>
    </div>
  );
}

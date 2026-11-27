import { useRef, useState } from 'react';
import { Settings as SettingsIcon, Target, CalendarDays, Download, Upload, FileText, KeyRound, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useFetch } from '../api/useFetch';
import { api, download } from '../api/client';
import { useToast } from '../context/ToastContext';
import { Button, Card, EmptyState, Field, Input, PageHeader, SectionTitle, Select } from '../components/ui';
import { SUBJECTS } from '../utils/subjects';
import { daysUntil, downloadText, fmtDate, todayStr } from '../utils/format';

export default function Settings() {
  const { user, updateUser } = useAuth();
  const notify = useToast();
  const fileRef = useRef(null);
  const { data: goalsData, reload: reloadGoals } = useFetch('/syllabus/goals');
  const [profile, setProfile] = useState({ name: user?.name || '', examDate: user?.examDate || todayStr(), theme: user?.theme || 'light', dailyHoursTarget: user?.dailyHoursTarget ?? 4, dailyQuestionsTarget: user?.dailyQuestionsTarget ?? 40, weeklyHoursTarget: user?.weeklyHoursTarget ?? 25, weeklyPyqTarget: user?.weeklyPyqTarget ?? 100 });
  const [deadlineSubject, setDeadlineSubject] = useState(SUBJECTS[0]);
  const [deadline, setDeadline] = useState('');
  const [saving, setSaving] = useState(false);
  const [reportType, setReportType] = useState('daily');
  const [reportDate, setReportDate] = useState(todayStr());
  const [csvType, setCsvType] = useState('logs');
  const [password, setPassword] = useState({ currentPassword: '', newPassword: '' });
  const [importMode, setImportMode] = useState('merge');

  const saveProfile = async (e) => {
    e.preventDefault(); setSaving(true);
    try { await updateUser(profile); notify('Settings saved'); window.dispatchEvent(new Event('gate:refresh')); }
    catch (err) { notify(err.message, 'error'); } finally { setSaving(false); }
  };
  const saveDeadline = async (e) => {
    e.preventDefault();
    try { await api.put(`/syllabus/goals/${deadlineSubject}`, { deadline }); notify(`Deadline set for ${deadlineSubject}`); setDeadline(''); reloadGoals(); window.dispatchEvent(new Event('gate:refresh')); }
    catch (err) { notify(err.message, 'error'); }
  };
  const exportBackup = async () => { try { await download('/data/export?format=json', `gate-backup-${todayStr()}.json`); notify('Backup downloaded'); } catch (e) { notify(e.message, 'error'); } };
  const exportCsv = async () => { try { await download(`/data/export?format=csv&type=${csvType}`, `gate-${csvType}-${todayStr()}.csv`); notify('CSV downloaded'); } catch (e) { notify(e.message, 'error'); } };
  const downloadReport = async () => {
    try { const d = await api.get('/data/report', { params: { type: reportType, date: reportDate } }); downloadText(`gate-${reportType}-report-${reportDate}.txt`, d.report.text); notify('Report downloaded'); }
    catch (e) { notify(e.message, 'error'); }
  };
  const restore = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (importMode === 'replace' && !window.confirm('Replace all existing records with the backup? This cannot be undone.')) { e.target.value = ''; return; }
    setSaving(true);
    try {
      const text = await file.text();
      const payload = JSON.parse(text);
      const d = await api.post('/data/import', { ...payload, mode: importMode });
      notify(d.message + ` (${Object.values(d.report).reduce((a, b) => a + b, 0)} records imported)`);
      window.dispatchEvent(new Event('gate:refresh'));
    } catch (err) { notify(err.message, 'error'); } finally { e.target.value = ''; setSaving(false); }
  };
  const changePassword = async (e) => {
    e.preventDefault(); setSaving(true);
    try { await api.put('/auth/password', password); setPassword({ currentPassword: '', newPassword: '' }); notify('Password changed'); }
    catch (err) { notify(err.message, 'error'); } finally { setSaving(false); }
  };

  return (
    <div className="fade-in">
      <PageHeader title="Settings" subtitle="Targets, exam date, deadlines, backups and account security." />

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <SectionTitle title="Profile & exam" subtitle="Countdown and goals update everywhere instantly" />
          <form onSubmit={saveProfile} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2"><Field label="Name"><Input value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} required /></Field><Field label="GATE CSE 2027 exam date" hint={`${daysUntil(profile.examDate)} days away`}><Input type="date" value={profile.examDate} onChange={(e) => setProfile({ ...profile, examDate: e.target.value })} required /></Field></div>
            <Field label="Theme"><Select value={profile.theme} onChange={(e) => setProfile({ ...profile, theme: e.target.value })}><option value="light">Light</option><option value="dark">Dark</option></Select></Field>
            <div className="grid grid-cols-2 gap-3"><Field label="Daily hours target"><Input type="number" min="0" step="0.5" value={profile.dailyHoursTarget} onChange={(e) => setProfile({ ...profile, dailyHoursTarget: e.target.value })} /></Field><Field label="Daily questions target"><Input type="number" min="0" value={profile.dailyQuestionsTarget} onChange={(e) => setProfile({ ...profile, dailyQuestionsTarget: e.target.value })} /></Field><Field label="Weekly hours target"><Input type="number" min="0" step="0.5" value={profile.weeklyHoursTarget} onChange={(e) => setProfile({ ...profile, weeklyHoursTarget: e.target.value })} /></Field><Field label="Weekly PYQ target"><Input type="number" min="0" value={profile.weeklyPyqTarget} onChange={(e) => setProfile({ ...profile, weeklyPyqTarget: e.target.value })} /></Field></div>
            <Button loading={saving} type="submit"><CheckCircle2 className="h-4 w-4" /> Save settings</Button>
          </form>
        </Card>

        <Card>
          <SectionTitle title="Subject completion deadlines" subtitle="Tracked against real syllabus progress" />
          <form onSubmit={saveDeadline} className="mb-4 grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
            <Select value={deadlineSubject} onChange={(e) => setDeadlineSubject(e.target.value)}>{SUBJECTS.map((s) => <option key={s}>{s}</option>)}</Select>
            <Input type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} required />
            <Button type="submit">Set</Button>
          </form>
          {(goalsData?.goals || []).length === 0 ? <EmptyState message="No deadlines set" hint="Set subject deadlines above to track them on the dashboard." /> : <div className="space-y-2">{(goalsData?.goals || []).map((g) => <div key={g._id} className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-sm dark:bg-slate-800/50"><span className="truncate">{g.subject}</span><div className="flex items-center gap-2"><span className="text-xs text-slate-400">{fmtDate(g.deadline, 'DD MMM YY')} · {daysUntil(g.deadline)}d</span><button onClick={async () => { try { await api.delete(`/syllabus/goals/${g.subject}`); reloadGoals(); window.dispatchEvent(new Event('gate:refresh')); notify('Deadline removed'); } catch (e) { notify(e.message, 'error'); } }} className="text-xs font-semibold text-rose-500 hover:underline">Remove</button></div></div>)}</div>}
        </Card>

        <Card>
          <SectionTitle title="Export data" subtitle="JSON is a full backup; CSV is one record type" />
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2"><Button onClick={exportBackup}><Download className="h-4 w-4" /> Download full backup (JSON)</Button></div>
            <div className="flex flex-wrap items-center gap-2"><Select value={csvType} onChange={(e) => setCsvType(e.target.value)} className="w-auto">{[['logs', 'Study logs'], ['syllabus', 'Syllabus'], ['pyqs', 'PYQs'], ['mocks', 'Mock tests'], ['errors', 'Error notebook'], ['revisions', 'Revisions'], ['days', 'Daily checklists'], ['goals', 'Deadlines']].map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select><Button variant="secondary" onClick={exportCsv}><Download className="h-4 w-4" /> CSV</Button></div>
            <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4 dark:border-slate-800"><Select value={reportType} onChange={(e) => setReportType(e.target.value)} className="w-auto"><option value="daily">Daily report</option><option value="weekly">Weekly report</option></Select><Input type="date" value={reportDate} onChange={(e) => setReportDate(e.target.value)} className="w-auto" /><Button variant="secondary" onClick={downloadReport}><FileText className="h-4 w-4" /> Download report</Button></div>
          </div>
        </Card>

        <Card>
          <SectionTitle title="Backup & restore" subtitle="Your data stays yours — restore it on any device" />
          <div className="space-y-4">
            <Field label="Import mode"><Select value={importMode} onChange={(e) => setImportMode(e.target.value)}><option value="merge">Merge (skip duplicates)</option><option value="replace">Replace all my records</option></Select></Field>
            <input ref={fileRef} type="file" accept="application/json,.json" onChange={restore} className="hidden" />
            <Button variant="secondary" onClick={() => fileRef.current?.click()} disabled={saving}><Upload className="h-4 w-4" /> Choose backup file</Button>
            <p className="text-xs leading-relaxed text-slate-400">Merge is safest: it keeps existing records and skips duplicates. Replace clears your current data first. A full backup file exported from this app is required.</p>
          </div>
        </Card>

        <Card>
          <SectionTitle title="Account security" />
          <form onSubmit={changePassword} className="space-y-3">
            <Field label="Current password"><Input type="password" value={password.currentPassword} onChange={(e) => setPassword({ ...password, currentPassword: e.target.value })} required /></Field>
            <Field label="New password" hint="At least 6 characters"><Input type="password" minLength={6} value={password.newPassword} onChange={(e) => setPassword({ ...password, newPassword: e.target.value })} required /></Field>
            <Button loading={saving} type="submit"><KeyRound className="h-4 w-4" /> Change password</Button>
          </form>
        </Card>

        <Card>
          <SectionTitle title="About your data" />
          <div className="space-y-3 text-sm text-slate-600 dark:text-slate-300">
            <p className="flex items-start gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />All records are saved in MongoDB and linked to your account.</p>
            <p className="flex items-start gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />Nothing is hardcoded — every dashboard number is computed from your logs.</p>
            <p className="flex items-start gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />Logout and login again: your data is still there.</p>
            <p className="flex items-start gap-2"><CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-brand-500" />Exam date: {fmtDate(user?.examDate)}.</p>
          </div>
        </Card>
      </div>
    </div>
  );
}

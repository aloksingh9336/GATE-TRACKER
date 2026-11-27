import { Navigate, Route, Routes } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import Layout from './components/Layout';
import { useAuth } from './context/AuthContext';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import DailyTracker from './pages/DailyTracker';
import StudyLogs from './pages/StudyLogs';
import Syllabus from './pages/Syllabus';
import Pyqs from './pages/Pyqs';
import Mocks from './pages/Mocks';
import Errors from './pages/Errors';
import Revisions from './pages/Revisions';
import CalendarPage from './pages/Calendar';
import Analytics from './pages/Analytics';
import Settings from './pages/Settings';

function Private({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="flex min-h-screen items-center justify-center gap-2 text-slate-500"><Loader2 className="h-5 w-5 animate-spin" /> Loading…</div>;
  return user ? children : <Navigate to="/login" replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<Private><Layout /></Private>}>
        <Route index element={<Dashboard />} />
        <Route path="daily" element={<DailyTracker />} />
        <Route path="logs" element={<StudyLogs />} />
        <Route path="syllabus" element={<Syllabus />} />
        <Route path="pyqs" element={<Pyqs />} />
        <Route path="mocks" element={<Mocks />} />
        <Route path="errors" element={<Errors />} />
        <Route path="revisions" element={<Revisions />} />
        <Route path="calendar" element={<CalendarPage />} />
        <Route path="analytics" element={<Analytics />} />
        <Route path="settings" element={<Settings />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

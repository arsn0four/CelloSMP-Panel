import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { useStore } from './store';
import Home from './pages/Home';
import Login from './pages/Login';
import './index.css';

// Import pages one by one to isolate the crash
import Dashboard from './pages/Dashboard';
import Console from './pages/Console';
import Files from './pages/Files';
import Players from './pages/Players';
import Plugins from './pages/Plugins';
import Backups from './pages/Backups';
import Bots from './pages/Bots';
import Scheduler from './pages/Scheduler';
import Users from './pages/Users';
import Worlds from './pages/Worlds';
import Layout from './components/Layout';

function ProtectedRoute({ children }) {
  const token = useStore(s => s.token);
  if (!token) return <Navigate to="/login" replace />;
  return children;
}

function AppContent() {
  const activeTab = useStore(s => s.activeTab);
  const user = useStore(s => s.user);
  const role = user?.role;

  const canAccess = (tab) => {
    if (role === 'owner') return true;
    if (role === 'admin') return tab !== 'users';
    if (role === 'moderator') return ['dashboard', 'players', 'console'].includes(tab);    return false;
  };

  const pages = {
    dashboard: <Dashboard />,
    console:   <Console />,
    files:     <Files />,
    players:   <Players />,
    plugins:   <Plugins />,
    backups:   <Backups />,
    bots:      <Bots />,
    scheduler: <Scheduler />,
    users:     <Users />,
    worlds:    <Worlds />,
  };

  const safeTab = canAccess(activeTab) ? activeTab : 'dashboard';

  return (
    <ProtectedRoute>
      <Layout>
        {pages[safeTab] || <Dashboard />}
      </Layout>
    </ProtectedRoute>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: 'var(--bg-800)',
            color: 'var(--text-primary)',
            border: '1px solid var(--border-em)',
            fontFamily: 'var(--font-mono)',
            fontSize: 13,
          },
          success: { iconTheme: { primary: 'var(--yellow)', secondary: '#000' } },
          error: { iconTheme: { primary: 'var(--red)', secondary: '#fff' } },
        }}
      />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/panel/*" element={<AppContent />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

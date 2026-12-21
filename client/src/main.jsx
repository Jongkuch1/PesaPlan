import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './auth.jsx';
import Layout from './components/Layout.jsx';
import Landing from './pages/Landing.jsx';
import { Login, Register } from './pages/AuthPages.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Transactions from './pages/Transactions.jsx';
import Budgets from './pages/Budgets.jsx';
import Settings from './pages/Settings.jsx';
import './styles.css';

function Private({ children }) {
  const { user } = useAuth();
  if (user === undefined) return <div className="page-loading">Loading…</div>;
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

function PublicOnly({ children }) {
  const { user } = useAuth();
  if (user === undefined) return <div className="page-loading">Loading…</div>;
  if (user) return <Navigate to="/app" replace />;
  return children;
}

function NotFound() {
  return (
    <div className="narrow center">
      <h1>Page not found</h1>
      <p className="muted">That page doesn’t exist.</p>
      <a className="btn" href="/">Go home</a>
    </div>
  );
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <Layout>
          <Routes>
            <Route path="/" element={<PublicOnly><Landing /></PublicOnly>} />
            <Route path="/login" element={<PublicOnly><Login /></PublicOnly>} />
            <Route path="/register" element={<PublicOnly><Register /></PublicOnly>} />
            <Route path="/app" element={<Private><Dashboard /></Private>} />
            <Route path="/app/transactions" element={<Private><Transactions /></Private>} />
            <Route path="/app/budgets" element={<Private><Budgets /></Private>} />
            <Route path="/app/settings" element={<Private><Settings /></Private>} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Layout>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
);

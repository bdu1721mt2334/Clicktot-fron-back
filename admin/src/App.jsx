import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './auth.jsx';
import { Spinner } from './components/ui.jsx';
import { ToastContainer } from 'react-toastify/unstyled';

const Login = lazy(() => import('./pages/Login.jsx'));
const Layout = lazy(() => import('./components/Layout.jsx'));
const Dashboard = lazy(() => import('./pages/Dashboard.jsx'));
const Enquiries = lazy(() => import('./pages/Enquiries.jsx'));
const Applications = lazy(() => import('./pages/Applications.jsx'));
const Emails = lazy(() => import('./pages/Emails.jsx'));
const Users = lazy(() => import('./pages/Users.jsx'));
const Audit = lazy(() => import('./pages/Audit.jsx'));
const Website = lazy(() => import('./pages/Website.jsx'));
const Jobs = lazy(() => import('./pages/Jobs.jsx'));

const only = (roles, el) => (roles.includes(useAuth().user.role) ? el : <Navigate to="/" replace />);

function Gate() {
  const { user } = useAuth();
  if (user === undefined) return <Spinner full />;
  if (!user) return <Login />;
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Dashboard />} />
        <Route path="enquiries" element={only(['super_admin', 'sales'], <Enquiries />)} />
        <Route path="applications" element={only(['super_admin', 'hr'], <Applications />)} />
        <Route path="jobs" element={only(['super_admin', 'hr'], <Jobs />)} />
        <Route path="emails" element={<Emails />} />
        <Route path="users" element={only(['super_admin'], <Users />)} />
        <Route path="audit" element={only(['super_admin'], <Audit />)} />
        <Route path="website" element={only(['super_admin'], <Website />)} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
export default function App() {
  return (
    <AuthProvider>
      <Suspense fallback={<Spinner full />}><Gate /></Suspense>
      <ToastContainer position="top-right" theme="colored" autoClose={5000} newestOnTop closeOnClick pauseOnHover style={{ top: 76 }} />
    </AuthProvider>
  );
}

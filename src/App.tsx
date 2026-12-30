import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import Layout from './components/layout/Layout';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import Results from './pages/Results';
import EventInfo from './pages/EventInfo';
import TimingStation from './pages/volunteer/TimingStation';
import AdminDashboard from './pages/admin/AdminDashboard';
import Events from './pages/admin/Events';
import Participants from './pages/admin/Participants';
import TimingAdmin from './pages/admin/TimingAdmin';
import AdminResults from './pages/admin/AdminResults';
import Reports from './pages/admin/Reports';
import Settings from './pages/admin/Settings';
import Volunteers from './pages/admin/Volunteers';
import PoolJudge from './pages/PoolJudge';
import ChooseRole from './pages/ChooseRole';
import Registrants from './pages/Registrants';
import LaneView from './pages/admin/LaneView';
import Roles from './pages/admin/Roles';
import Equipment from './pages/admin/Equipment';
import ReserveBibs from './pages/admin/ReserveBibs';
import ChooseApp from './pages/ChooseApp';
import PPHome from './pages/pingpong/PPHome';
import PPRegister from './pages/pingpong/PPRegister';
import PPRegistered from './pages/pingpong/PPRegistered';
import PPAdmin from './pages/pingpong/PPAdmin';
import PPTournament from './pages/pingpong/PPTournament';
import NavHome from './pages/nav/NavHome';
import NavRegister from './pages/nav/NavRegister';
import NavAdmin from './pages/nav/NavAdmin';
import NavResults from './pages/nav/NavResults';
import NavPoints from './pages/nav/NavPoints';

function ProtectedRoute({ children, role, roles }: { children: React.ReactNode; role?: 'admin' | 'volunteer'; roles?: string[] }) {
  const { user, appUser, loading } = useAuth();
  if (loading) return <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#6b7280', fontFamily: 'system-ui' }}>טוען...</div>;
  if (!user) return <Navigate to="/login" />;
  if (roles && !roles.includes(appUser?.role || '')) return <Navigate to="/" />;
  if (role === 'admin' && appUser?.role !== 'admin') return <Navigate to="/" />;
  if (role === 'volunteer' && appUser?.role !== 'admin' && appUser?.role !== 'volunteer') return <Navigate to="/" />;
  return <>{children}</>;
}

function AppRoutes() {
  return (
    <Routes>
      {/* Full-screen pages — no sidebar layout */}
      {/* Landing chooser + table-tennis tournament (shares this deployment) */}
      <Route path="/" element={<ChooseApp />} />
      <Route path="/pingpong" element={<PPHome />} />
      <Route path="/pingpong/register" element={<PPRegister />} />
      <Route path="/pingpong/registered" element={<PPRegistered />} />
      <Route path="/pingpong/tournament" element={<PPTournament />} />
      <Route path="/pingpong/admin" element={<PPAdmin />} />
      <Route path="/nav" element={<NavHome />} />
      <Route path="/nav/register" element={<NavRegister />} />
      <Route path="/nav/admin" element={<NavAdmin />} />
      <Route path="/nav/results" element={<NavResults />} />
      <Route path="/nav/points" element={<NavPoints />} />
      <Route path="/volunteer" element={
        <ProtectedRoute role="volunteer"><TimingStation /></ProtectedRoute>
      } />
      <Route path="/pool" element={
        <ProtectedRoute role="volunteer"><PoolJudge /></ProtectedRoute>
      } />
      <Route path="/choose-role" element={
        <ProtectedRoute role="volunteer"><ChooseRole /></ProtectedRoute>
      } />
      {/* Read-only registrants list — any logged-in user (incl. viewer) */}
      <Route path="/registrants" element={
        <ProtectedRoute><Registrants /></ProtectedRoute>
      } />

      {/* Pages with sidebar layout */}
      <Route path="/*" element={
        <Layout>
          <Routes>
            <Route path="/triathlon" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/info" element={<EventInfo />} />
            <Route path="/results" element={<Results />} />
            <Route path="/admin" element={
              <ProtectedRoute role="admin"><AdminDashboard /></ProtectedRoute>
            } />
            <Route path="/admin/events" element={
              <ProtectedRoute role="admin"><Events /></ProtectedRoute>
            } />
            <Route path="/admin/participants" element={
              <ProtectedRoute roles={['admin', 'registration']}><Participants /></ProtectedRoute>
            } />
            <Route path="/admin/reserve" element={
              <ProtectedRoute role="admin"><ReserveBibs /></ProtectedRoute>
            } />
            <Route path="/admin/timing" element={
              <ProtectedRoute role="admin"><TimingAdmin /></ProtectedRoute>
            } />
            <Route path="/admin/results" element={
              <ProtectedRoute role="admin"><AdminResults /></ProtectedRoute>
            } />
            <Route path="/admin/volunteers" element={
              <ProtectedRoute role="admin"><Volunteers /></ProtectedRoute>
            } />
            <Route path="/admin/lanes" element={
              <ProtectedRoute role="admin"><LaneView /></ProtectedRoute>
            } />
            <Route path="/admin/roles" element={
              <ProtectedRoute role="admin"><Roles /></ProtectedRoute>
            } />
            <Route path="/admin/equipment" element={
              <ProtectedRoute role="admin"><Equipment /></ProtectedRoute>
            } />
            <Route path="/admin/reports" element={
              <ProtectedRoute role="admin"><Reports /></ProtectedRoute>
            } />
            <Route path="/admin/settings" element={
              <ProtectedRoute role="admin"><Settings /></ProtectedRoute>
            } />
            <Route path="*" element={<Navigate to="/triathlon" />} />
          </Routes>
        </Layout>
      } />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Toaster position="top-center" toastOptions={{
          style: { direction: 'rtl', fontFamily: 'inherit' },
          duration: 3000,
        }} />
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}

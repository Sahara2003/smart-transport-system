import React from 'react';
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useLocation,
} from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import { LanguageProvider } from './context/LanguageContext';
import { ThemeProvider } from './context/ThemeContext';
import ProtectedRoute from './components/ProtectedRoute';
import Navbar from './components/Navbar';
import Feedback from './components/Feedback';

// Pages
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Booking from './pages/Booking';
import RoutePlanner from './pages/RoutePlanner';
import AnalyticsDashboard from './pages/AnalyticsDashboard';
import ConductorLogin from './pages/ConductorLogin';
import ConductorDashboard from './pages/ConductorDashboard';
import AdminDashboard from './pages/AdminDashboard';
import Profile from './pages/Profile';
import Contact from './pages/Contact';
import FAQ from './pages/FAQ';

// Admin nested suite
import AdminLayout from './pages/admin/AdminLayout';
import Overview from './pages/admin/Overview';
import BusManagement from './pages/admin/BusManagement';
import PassengerManagement from './pages/admin/PassengerManagement';
import Monitoring from './pages/admin/Monitoring';
import Payments from './pages/admin/Payments';
import FeedbackManagement from './pages/admin/FeedbackManagement';

function AppShell() {
  const location = useLocation();
  const isStandaloneLayout =
    location.pathname.startsWith('/admin') ||
    location.pathname.startsWith('/conductor') ||
    location.pathname === '/login' ||
    location.pathname === '/register';

  return (
    <div className="app-container">
      {!isStandaloneLayout && <Navbar />}
      <Routes>
        {/* Public Auth Routes */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/conductor-login" element={<ConductorLogin />} />

        {/* Passenger & Shared Protected Routes */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/planner"
          element={
            <ProtectedRoute>
              <RoutePlanner />
            </ProtectedRoute>
          }
        />
        <Route
          path="/booking"
          element={
            <ProtectedRoute>
              <Booking />
            </ProtectedRoute>
          }
        />
        <Route
          path="/analytics"
          element={
            <ProtectedRoute>
              <AnalyticsDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <Profile />
            </ProtectedRoute>
          }
        />
        <Route
          path="/faq"
          element={
            <ProtectedRoute>
              <FAQ />
            </ProtectedRoute>
          }
        />
        <Route
          path="/contact"
          element={
            <ProtectedRoute>
              <Contact />
            </ProtectedRoute>
          }
        />

        {/* Conductor Route */}
        <Route
          path="/conductor"
          element={
            <ProtectedRoute requiredRole="conductor">
              <ConductorDashboard />
            </ProtectedRoute>
          }
        />

        {/* Admin Suite */}
        <Route
          path="/admin"
          element={
            <ProtectedRoute requiredRole="admin">
              <AdminLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Overview />} />
          <Route path="overview" element={<AdminDashboard />} />
          <Route path="buses/*" element={<BusManagement />} />
          <Route path="passengers/*" element={<PassengerManagement />} />
          <Route path="monitoring/*" element={<Monitoring />} />
          <Route path="payments/*" element={<Payments />} />
          <Route path="feedback/*" element={<FeedbackManagement />} />
        </Route>

        {/* Fallbacks */}
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
      {!isStandaloneLayout && <Feedback />}
      <Toaster position="top-right" />
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <AuthProvider>
          <SocketProvider>
            <BrowserRouter>
              <AppShell />
            </BrowserRouter>
          </SocketProvider>
        </AuthProvider>
      </LanguageProvider>
    </ThemeProvider>
  );
}

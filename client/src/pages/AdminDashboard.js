import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import API from '../services/api';
import ExportButton from '../components/ExportButton';
import './AdminDashboard.css';

const AdminDashboard = () => {
  const { user, logout, loading } = useAuth();
  const navigate = useNavigate();
  const [currentTime, setCurrentTime] = useState(new Date());
  const [stats, setStats] = useState({
    totalBuses: 0,
    activeBuses: 0,
    totalStops: 0,
    totalRoutes: 0,
    totalUsers: 0,
    totalTrips: 0,
    avgResponse: 0,
    requests: 0,
    busesOnTime: 0,
    delayedBuses: 0,
    cancelledBuses: 0,
  });

  useEffect(() => {
    API.get('/stats/dashboard')
      .then((res) => setStats((prev) => ({ ...prev, ...res.data })))
      .catch((err) => console.error('Error loading admin stats:', err));
  }, []);

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (loading) return;
    
    if (!user) {
    navigate('/admin-login');
      return;
    }
    
    if (user.role !== 'admin') {
      navigate('/');
      return;
    }
  }, [user, loading, navigate]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navigateTo = (path) => {
    navigate(path);
  };

  if (loading) {
    return (
      <div className="admin-loading">
        <div className="loading-spinner"></div>
        <p>Loading Admin Dashboard...</p>
      </div>
    );
  }

  return (
    <div className="admin-dashboard">
      {/* Top Bar */}
      <div className="admin-top-bar">
        <div className="top-bar-left">
          <span className="logo">👨‍💼</span>
          <span className="title">Admin Dashboard</span>
          <span className="user-name">👋 {user?.name}</span>
        </div>
        <div className="top-bar-center">
          <span className="time">{currentTime.toLocaleTimeString()}</span>
          <span className="date">{currentTime.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</span>
        </div>
        <div className="top-bar-right">
          <button className="logout-btn" onClick={handleLogout}>🚪 Logout</button>
        </div>
      </div>

      {/* Main Content */}
      <div className="admin-main-content">
        {/* Sidebar - All Navigation Links */}
        <div className="admin-sidebar">
          <div className="sidebar-user">
            <div className="user-avatar">👨‍💼</div>
            <div className="user-info">
              <span className="user-name">{user?.name}</span>
              <span className="user-role">Admin</span>
            </div>
          </div>
          
          <nav className="sidebar-nav">
            <button 
              className="nav-item active" 
              onClick={() => navigateTo('/admin')}
            >
              <span className="nav-icon">📊</span> Dashboard
            </button>
            <button 
              className="nav-item" 
              onClick={() => navigateTo('/planner')}
            >
              <span className="nav-icon">🛣️</span> Route Planner
            </button>
            <button 
              className="nav-item" 
              onClick={() => navigateTo('/booking')}
            >
              <span className="nav-icon">🎫</span> Book Seat
            </button>
            <button 
              className="nav-item" 
              onClick={() => navigateTo('/analytics')}
            >
              <span className="nav-icon">📈</span> Analytics
            </button>
            <button 
              className="nav-item" 
              onClick={() => navigateTo('/faq')}
            >
              <span className="nav-icon">❓</span> FAQ
            </button>
            <button 
              className="nav-item" 
              onClick={() => navigateTo('/contact')}
            >
              <span className="nav-icon">📞</span> Contact
            </button>
            <button 
              className="nav-item" 
              onClick={() => navigateTo('/')}
            >
              <span className="nav-icon">🏠</span> Passenger View
            </button>
          </nav>
          
          <div className="sidebar-footer">
            <span className="version">v2.0.0</span>
          </div>
        </div>

        {/* Content Area */}
        <div className="admin-content-area">
          {/* Export Section */}
          <div className="export-section">
            <h3>📤 Export Reports</h3>
            <p className="export-subtitle">Export data as CSV files for analysis</p>
            <div className="export-buttons">
              <ExportButton type="buses" label="🚌 Export Buses" />
              <ExportButton type="stops" label="🚏 Export Stops" />
              <ExportButton type="routes" label="🛣️ Export Routes" />
              <ExportButton type="analytics" label="📈 Export Analytics" />
            </div>
          </div>

          {/* Stats Cards */}
          <div className="admin-stats-grid">
            <div className="stat-card">
              <div className="stat-icon">🚌</div>
              <div className="stat-info">
                <span className="stat-number">{stats.totalBuses}</span>
                <span className="stat-label">Total Buses</span>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-icon">🟢</div>
              <div className="stat-info">
                <span className="stat-number">{stats.activeBuses}</span>
                <span className="stat-label">Active Buses</span>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-icon">🚏</div>
              <div className="stat-info">
                <span className="stat-number">{stats.totalStops}</span>
                <span className="stat-label">Bus Stops</span>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-icon">🛣️</div>
              <div className="stat-info">
                <span className="stat-number">{stats.totalRoutes}</span>
                <span className="stat-label">Routes</span>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-icon">👤</div>
              <div className="stat-info">
                <span className="stat-number">{stats.totalUsers}</span>
                <span className="stat-label">Users</span>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-icon">📊</div>
              <div className="stat-info">
                <span className="stat-number">{stats.totalTrips}</span>
                <span className="stat-label">Trips</span>
              </div>
            </div>
          </div>

          {/* System Monitoring */}
          <div className="monitoring-section">
            <h3>📊 System Monitoring</h3>
            <div className="monitoring-grid">
              <div className="monitoring-card">
                <h4>🚦 Performance</h4>
                <div className="metric-item">
                  <span className="metric-label">Avg Response</span>
                  <span className="metric-value">{stats.avgResponse} ms</span>
                </div>
                <div className="metric-item">
                  <span className="metric-label">Requests</span>
                  <span className="metric-value">{stats.requests.toLocaleString()}</span>
                </div>
                <div className="metric-item">
                  <span className="metric-label">API Status</span>
                  <span className="metric-value status-online">🟢 Operational</span>
                </div>
              </div>
              <div className="monitoring-card">
                <h4>🕐 ETA Status</h4>
                <div className="metric-item">
                  <span className="metric-label">Buses on Time</span>
                  <span className="metric-value">{stats.busesOnTime} 🟢 75%</span>
                </div>
                <div className="metric-item">
                  <span className="metric-label">Delayed</span>
                  <span className="metric-value">{stats.delayedBuses} 🟡 17%</span>
                </div>
                <div className="metric-item">
                  <span className="metric-label">Cancelled</span>
                  <span className="metric-value">{stats.cancelledBuses} 🔴 8%</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import Notification from './Notification';
import LanguageSelector from './LanguageSelector';
import './Navbar.css';

const Navbar = () => {
  const { user, logout } = useAuth();
  const { t } = useLanguage();
  const location = useLocation();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const isActive = (path) => location.pathname === path;

  const toggleDrawer = () => setDrawerOpen(!drawerOpen);
  const closeDrawer = () => setDrawerOpen(false);

  if (!user) return null;

  return (
    <>
      <nav className="navbar">
        {/* Brand / Logo */}
        <Link to="/" className="navbar-brand">
          <img 
            src="/logo192.png" 
            alt="Public Transport Tracking System" 
            className="navbar-logo"
            onError={(e) => {
              e.target.style.display = 'none';
            }}
          />
          <div className="brand-text">
            <span className="brand-title">Public Transport</span>
            <span className="brand-subtitle">Tracking System</span>
          </div>
        </Link>

        {/* Desktop Navigation Links */}
        <div className="navbar-links">
          <Link to="/" className={isActive('/') || isActive('/dashboard') ? 'active' : ''}>
            📊 Dashboard
          </Link>
          <Link to="/planner" className={isActive('/planner') ? 'active' : ''}>
            🛣️ Route Planner
          </Link>
          <Link to="/analytics" className={isActive('/analytics') ? 'active' : ''}>
            📈 Analytics
          </Link>
          <Link to="/booking" className={isActive('/booking') ? 'active' : ''}>
            🎫 Book Seat
          </Link>
          <Link to="/faq" className={isActive('/faq') ? 'active' : ''}>
            ❓ FAQ
          </Link>
          <Link to="/contact" className={isActive('/contact') ? 'active' : ''}>
            📞 Contact
          </Link>
          {user.role === 'admin' && (
            <Link to="/admin" className={isActive('/admin') ? 'active' : ''}>
              👨‍💼 Admin
            </Link>
          )}
          {user.role === 'conductor' && (
            <Link to="/conductor" className={isActive('/conductor') ? 'active' : ''}>
              👨‍✈️ Conductor
            </Link>
          )}
        </div>

        {/* Desktop User Info */}
        <div className="navbar-user">
          <LanguageSelector />
          <Link to="/profile" className="user-info" style={{ textDecoration: 'none', color: 'inherit' }}>
            <span className="user-avatar">
              {user.name?.charAt(0).toUpperCase() || 'U'}
            </span>
            <span className="user-name">{user.name}</span>
            <span className="user-role">{user.role}</span>
          </Link>
          <Notification />
          <button className="logout-btn" onClick={logout}>
            Logout
          </button>
        </div>

        {/* Mobile Menu Toggle */}
        <button className="menu-toggle" onClick={toggleDrawer}>
          ☰
        </button>
      </nav>

      {/* Mobile Drawer */}
      <div className={`mobile-drawer ${drawerOpen ? 'open' : ''}`}>
        <div className="drawer-header">
          <div className="drawer-brand">
            <img 
              src="/logo192.png" 
              alt="Public Transport Tracking System" 
              className="drawer-logo"
              onError={(e) => {
                e.target.style.display = 'none';
              }}
            />
            <div className="brand-text">
              <span className="brand-title">Public Transport</span>
              <span className="brand-subtitle">Tracking System</span>
            </div>
          </div>
          <button className="drawer-close" onClick={closeDrawer}>
            ✕
          </button>
        </div>

        {/* Mobile User Info */}
        <div className="drawer-user">
          <div className="drawer-avatar">
            {user.name?.charAt(0).toUpperCase() || 'U'}
          </div>
          <div className="drawer-user-info">
            <span className="drawer-user-name">{user.name}</span>
            <span className="drawer-user-role">{user.role}</span>
          </div>
        </div>

        {/* Mobile Language Selector */}
        <div className="drawer-language">
          <LanguageSelector />
        </div>

        {/* Mobile Navigation Links */}
        <div className="drawer-links">
          <Link to="/" onClick={closeDrawer}>📊 Dashboard</Link>
          <Link to="/planner" onClick={closeDrawer}>🛣️ Route Planner</Link>
          <Link to="/analytics" onClick={closeDrawer}>📈 Analytics</Link>
          <Link to="/booking" onClick={closeDrawer}>🎫 Book Seat</Link>
          <Link to="/profile" onClick={closeDrawer}>👤 Profile</Link>
          <Link to="/faq" onClick={closeDrawer}>❓ FAQ</Link>
          <Link to="/contact" onClick={closeDrawer}>📞 Contact</Link>
          {user.role === 'admin' && (
            <Link to="/admin" onClick={closeDrawer}>👨‍💼 Admin</Link>
          )}
          {user.role === 'conductor' && (
            <Link to="/conductor" onClick={closeDrawer}>👨‍✈️ Conductor</Link>
          )}
        </div>

        {/* Mobile Logout */}
        <div className="drawer-footer">
          <button 
            className="drawer-logout-btn" 
            onClick={() => { 
              logout(); 
              closeDrawer(); 
            }}
          >
            🚪 Logout
          </button>
        </div>
      </div>

      {/* Overlay */}
      {drawerOpen && (
        <div
          className="drawer-overlay"
          onClick={closeDrawer}
        />
      )}
    </>
  );
};

export default Navbar;
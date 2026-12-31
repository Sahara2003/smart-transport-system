import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BusFront,
  LockKeyhole,
  ShieldCheck,
  UsersRound,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import './Login.css';

export default function AdminLogin() {
  const { loginAsAdmin } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const onSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      await loginAsAdmin(email.trim(), password);
      navigate('/admin');
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          'Unable to sign in. Please check your administrator credentials.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="auth-page admin-auth-page">
      <div className="auth-glow auth-glow-one" />
      <div className="auth-glow auth-glow-two" />

      <header className="auth-topbar">
        <Link className="auth-brand" to="/admin-login" aria-label="TransitFlow admin">
          <span className="auth-brand-icon"><BusFront size={21} /></span>
          <span>Transit<span>Flow</span></span>
        </Link>
        <div className="auth-security-label">
          <ShieldCheck size={16} />
          SECURE ADMIN ACCESS
        </div>
      </header>

      <div className="auth-layout">
        <section className="auth-intro" aria-labelledby="admin-welcome">
          <div className="auth-eyebrow"><span className="status-dot" /> OPERATIONS PORTAL</div>
          <h1 id="admin-welcome">The whole network,<br /><span>in your hands.</span></h1>
          <p className="auth-intro-copy">
            Manage routes, buses, passengers, and daily operations from one
            secure workspace.
          </p>

          <div className="admin-access-card">
            <span className="admin-access-icon"><UsersRound size={20} /></span>
            <div>
              <strong>Administrator workspace</strong>
              <span>Authorized team members only</span>
            </div>
            <ShieldCheck className="admin-access-check" size={20} />
          </div>

          <div className="auth-admin-note">
            <LockKeyhole size={17} />
            <span>Protected with role-verified authentication</span>
          </div>
        </section>

        <section className="auth-card admin-auth-card" aria-labelledby="admin-login-title">
          <div className="auth-card-heading">
            <div className="auth-card-icon admin-card-icon"><ShieldCheck size={22} /></div>
            <div className="auth-card-kicker">ADMINISTRATOR PORTAL</div>
            <h2 id="admin-login-title">Admin sign in</h2>
            <p>Use your administrator account to continue.</p>
          </div>

          {error && <div className="auth-error" role="alert">{error}</div>}

          <form className="auth-form" onSubmit={onSubmit}>
            <label htmlFor="admin-email">Admin email</label>
            <input
              id="admin-email"
              type="email"
              autoComplete="username"
              placeholder="admin@example.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
            <label htmlFor="admin-password">Admin password</label>
            <input
              id="admin-password"
              type="password"
              autoComplete="current-password"
              placeholder="Enter your password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
            <button className="auth-submit admin-submit" type="submit" disabled={submitting}>
              {submitting ? 'Verifying…' : 'Admin login'}
              {!submitting && <ArrowRight size={17} />}
            </button>
          </form>

          <div className="admin-secure-caption">
            <LockKeyhole size={14} />
            Administrator access is verified by the server.
          </div>
          <div className="auth-divider"><span>PASSENGER?</span></div>
          <p className="admin-passenger-link">
            <Link to="/login">Continue to passenger login <ArrowRight size={15} /></Link>
          </p>
        </section>
      </div>

      <footer className="auth-footer">
        <span>© {new Date().getFullYear()} TransitFlow</span>
        <span className="auth-footer-separator">•</span>
        <span>Administrator access only</span>
      </footer>
    </main>
  );
}

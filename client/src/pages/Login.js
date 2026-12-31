import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BellRing,
  BusFront,
  CreditCard,
  LocateFixed,
  MapPinned,
  ShieldCheck,
  TicketCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import './Login.css';

const passengerFeatures = [
  { icon: MapPinned, label: 'Search buses and routes' },
  { icon: LocateFixed, label: 'Track buses as they move' },
  { icon: TicketCheck, label: 'Choose and book your seat' },
  { icon: CreditCard, label: 'Pay online and get notified' },
];

export default function Login() {
  const { login, joinAsPassenger, logout } = useAuth();
  const navigate = useNavigate();
  const [accountMode, setAccountMode] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const onGuestSubmit = async (event) => {
    event.preventDefault();
    setError('');

    if (!name.trim()) {
      setError('Please enter your name to continue as a guest.');
      return;
    }

    setSubmitting(true);

    try {
      await joinAsPassenger(name.trim());
      navigate('/dashboard');
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          'Unable to join right now. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const onAccountSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const data = await login(email.trim(), password);
      const role = data?.user?.role;
      navigate(role === 'admin' ? '/admin' : role === 'conductor' ? '/conductor' : '/dashboard');
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          'Unable to sign in. Please check your details.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="auth-page passenger-auth-page">
      <div className="auth-glow auth-glow-one" />
      <div className="auth-glow auth-glow-two" />

      <header className="auth-topbar">
        <Link className="auth-brand" to="/login" aria-label="TransitFlow home">
          <span className="auth-brand-icon"><BusFront size={21} /></span>
          <span>Transit<span>Flow</span></span>
        </Link>
        <nav className="auth-top-links" aria-label="Other sign-in portals">
          <Link className="auth-top-link" to="/conductor-login">
            <BusFront className="auth-top-link-icon" size={16} />
            Conductor
          </Link>
          <Link className="auth-top-link" to="/admin-login">
            <ShieldCheck className="auth-top-link-icon" size={16} />
            Admin portal
            <ArrowRight size={15} />
          </Link>
        </nav>
      </header>

      <div className="auth-layout">
        <section className="auth-intro" aria-labelledby="passenger-welcome">
          <div className="auth-eyebrow"><span className="status-dot" /> YOUR CITY, CONNECTED</div>
          <h1 id="passenger-welcome">Every journey,<br /><span>within reach.</span></h1>
          <p className="auth-intro-copy">
            Find your bus, follow it live, and get where you’re going with less
            guesswork.
          </p>

          <div className="auth-feature-list">
            {passengerFeatures.map(({ icon: Icon, label }) => (
              <div className="auth-feature" key={label}>
                <span className="auth-feature-icon"><Icon size={18} /></span>
                <span>{label}</span>
              </div>
            ))}
          </div>

          <div className="auth-live-card">
            <span className="auth-live-icon"><BellRing size={18} /></span>
            <div>
              <strong>Stay one stop ahead</strong>
              <span>Live updates and booking details, together.</span>
            </div>
            <span className="auth-live-indicator" aria-label="Live" />
          </div>
        </section>

        <section className="auth-card" aria-labelledby="passenger-login-title">
          <div className="auth-card-heading">
            <div className="auth-card-icon"><BusFront size={22} /></div>
            <div className="auth-card-kicker">PASSENGER ACCESS</div>
            <h2 id="passenger-login-title">
              {accountMode ? 'Welcome back' : 'Smart Transport Login'}
            </h2>
            <p>
              {accountMode
                ? 'Sign in to your passenger account.'
                : 'No account or password needed to get started.'}
            </p>
          </div>

          {error && <div className="auth-error" role="alert">{error}</div>}

          {accountMode ? (
            <form className="auth-form" onSubmit={onAccountSubmit}>
              <label htmlFor="passenger-email">Email address</label>
              <input
                id="passenger-email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />
              <label htmlFor="passenger-password">Password</label>
              <input
                id="passenger-password"
                type="password"
                autoComplete="current-password"
                placeholder="Enter your password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
              />
              <button className="auth-submit" type="submit" disabled={submitting}>
                {submitting ? 'Signing in…' : 'Sign in'}
                {!submitting && <ArrowRight size={17} />}
              </button>
            </form>
          ) : (
            <form className="auth-form" onSubmit={onGuestSubmit}>
              <label htmlFor="passenger-name">Your name</label>
              <input
                id="passenger-name"
                type="text"
                autoComplete="name"
                placeholder="e.g. Alex Morgan"
                value={name}
                onChange={(event) => setName(event.target.value)}
                minLength={1}
                maxLength={80}
                required
              />
              <div className="auth-no-password">
                <span className="auth-check">✓</span>
                Guest access is free. No password required.
              </div>
              <button className="auth-submit" type="submit" disabled={submitting}>
                {submitting ? 'Joining…' : 'Join as Guest'}
                {!submitting && <ArrowRight size={17} />}
              </button>
            </form>
          )}

          <div className="auth-card-footer">
            {accountMode ? (
              <>
                <span>New to TransitFlow?</span>
                <Link className="auth-text-link" to="/register">Create account</Link>
                <span aria-hidden="true">·</span>
                <button
                  className="auth-text-button"
                  type="button"
                  onClick={() => {
                    setAccountMode(false);
                    setError('');
                  }}
                >
                  Join as a guest
                </button>
              </>
            ) : (
              <>
                <span>Already have an account?</span>
                <button
                  className="auth-text-button"
                  type="button"
                  onClick={() => {
                    setAccountMode(true);
                    setError('');
                  }}
                >
                  Sign in
                </button>
              </>
            )}
          </div>
          <div className="auth-divider"><span>SAFE TRAVELS</span></div>
          <p className="auth-privacy-note">
            Your trip information is protected and only used to support your journey.
          </p>
        </section>
      </div>

      <footer className="auth-footer">
        <span>© {new Date().getFullYear()} TransitFlow</span>
        <span className="auth-footer-separator">•</span>
        <span>Better journeys start here</span>
      </footer>
    </main>
  );
}

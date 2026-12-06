import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';

const ConductorLogin = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    
    try {
      const response = await login(email, password);
      console.log('✅ Login response:', response);
      
      if (response?.user?.role === 'conductor') {
        navigate('/conductor');
      } else {
        setError('Access denied. This page is for conductors only.');
        setLoading(false);
      }
    } catch (error) {
      console.error('❌ Login error:', error);
      setError(error.response?.data?.message || 'Login failed');
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
      padding: '20px'
    }}>
      <div style={{
        width: '100%',
        maxWidth: '420px',
        background: '#1e293b',
        borderRadius: '16px',
        padding: '40px 32px',
        border: '1px solid #334155',
        boxShadow: '0 20px 60px rgba(0,0,0,0.5)'
      }}>
        <div style={{ textAlign: 'center', marginBottom: '28px' }}>
          <span style={{ fontSize: '48px', display: 'block', marginBottom: '8px' }}>👨‍✈️</span>
          <h1 style={{ color: '#f8fafc', fontSize: '24px', margin: '0' }}>Conductor Login</h1>
          <p style={{ color: '#94a3b8', fontSize: '14px', margin: '4px 0 0 0' }}>Access your conductor dashboard</p>
        </div>
        
        {error && (
          <div style={{
            background: '#7f1d1d',
            color: '#fca5a5',
            padding: '12px 16px',
            borderRadius: '8px',
            marginBottom: '16px',
            fontSize: '14px',
            border: '1px solid #991b1b'
          }}>
            ❌ {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: '18px' }}>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#94a3b8', marginBottom: '6px' }}>
              Email Address
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="Enter your email"
              style={{
                width: '100%',
                padding: '12px 16px',
                border: '1px solid #334155',
                borderRadius: '8px',
                fontSize: '15px',
                background: '#0f172a',
                color: '#f8fafc',
                outline: 'none'
              }}
            />
          </div>

          <div style={{ marginBottom: '18px' }}>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#94a3b8', marginBottom: '6px' }}>
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              placeholder="Enter your password"
              style={{
                width: '100%',
                padding: '12px 16px',
                border: '1px solid #334155',
                borderRadius: '8px',
                fontSize: '15px',
                background: '#0f172a',
                color: '#f8fafc',
                outline: 'none'
              }}
            />
          </div>

          <button 
            type="submit" 
            disabled={loading}
            style={{
              width: '100%',
              padding: '14px',
              background: 'linear-gradient(135deg, #3b82f6, #2563eb)',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              fontSize: '16px',
              fontWeight: '600',
              cursor: 'pointer',
              transition: 'all 0.3s ease',
              opacity: loading ? 0.6 : 1
            }}
          >
            {loading ? 'Logging in...' : 'Login'}
          </button>
        </form>

        <div style={{ marginTop: '20px', textAlign: 'center', borderTop: '1px solid #334155', paddingTop: '20px' }}>
          <p style={{ color: '#94a3b8', fontSize: '13px', margin: '6px 0' }}>
            <Link to="/register" style={{ color: '#3b82f6', textDecoration: 'none' }}>Need a conductor account? Register</Link>
          </p>
          <p style={{ color: '#94a3b8', fontSize: '13px', margin: '6px 0' }}>
            <Link to="/login" style={{ color: '#3b82f6', textDecoration: 'none' }}>← Back to Passenger Login</Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default ConductorLogin;
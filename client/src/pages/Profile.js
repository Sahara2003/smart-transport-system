import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import API from '../services/api';

const Profile = () => {
  const { user, updateUser } = useAuth();
  const [tickets, setTickets] = useState([]);
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    setName(user?.name || '');
    setPhone(user?.phone || '');
  }, [user]);

  useEffect(() => {
    const fetchMyTickets = async () => {
      try {
        const res = await API.get('/tickets/my');
        setTickets(Array.isArray(res.data) ? res.data : []);
      } catch (error) {
        console.error('Error loading user tickets:', error);
      }
    };
    if (user) fetchMyTickets();
  }, [user]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage('');
    try {
      const res = await API.put('/auth/profile', { name: name.trim(), phone: phone.trim() });
      if (res.data?.user && updateUser) updateUser(res.data.user);
      setMessage('Profile updated successfully');
    } catch (error) {
      setMessage(error.response?.data?.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const completedTrips = tickets.filter((t) => t.status === 'used').length;
  const activeTickets = tickets.filter((t) =>
    ['confirmed', 'checked-in'].includes(t.status)
  ).length;

  return (
    <div style={{ maxWidth: 800, margin: '32px auto', padding: '0 20px' }}>
      <div
        style={{
          background: '#fff',
          borderRadius: 16,
          padding: 28,
          boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 24 }}>
          <div
            style={{
              width: 64,
              height: 64,
              borderRadius: '50%',
              background: 'linear-gradient(135deg, #3b82f6, #8b5cf6)',
              color: '#fff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 26,
              fontWeight: 700,
            }}
          >
            {user?.name?.charAt(0).toUpperCase() || 'U'}
          </div>
          <div>
            <h2 style={{ margin: 0 }}>{user?.name}</h2>
            <p style={{ margin: '4px 0', color: '#64748b' }}>{user?.email}</p>
            <span
              style={{
                display: 'inline-block',
                padding: '2px 10px',
                borderRadius: 12,
                background: '#eff6ff',
                color: '#2563eb',
                fontSize: 12,
                fontWeight: 600,
                textTransform: 'capitalize',
              }}
            >
              {user?.role}
            </span>
          </div>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: 16,
            marginBottom: 28,
          }}
        >
          <div style={{ background: '#f8fafc', padding: 16, borderRadius: 12, textAlign: 'center' }}>
            <div style={{ color: '#64748b', fontSize: 13 }}>Completed Trips</div>
            <strong style={{ fontSize: 24 }}>{completedTrips}</strong>
          </div>
          <div style={{ background: '#f8fafc', padding: 16, borderRadius: 12, textAlign: 'center' }}>
            <div style={{ color: '#64748b', fontSize: 13 }}>Active Tickets</div>
            <strong style={{ fontSize: 24 }}>{activeTickets}</strong>
          </div>
          <div style={{ background: '#f8fafc', padding: 16, borderRadius: 12, textAlign: 'center' }}>
            <div style={{ color: '#64748b', fontSize: 13 }}>Total Bookings</div>
            <strong style={{ fontSize: 24 }}>{tickets.length}</strong>
          </div>
        </div>

        <form onSubmit={handleSave} style={{ display: 'grid', gap: 14 }}>
          <h3 style={{ margin: 0 }}>Account Details</h3>
          <div>
            <label style={{ display: 'block', fontSize: 13, marginBottom: 6, color: '#475569' }}>
              Full Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              style={{ width: '100%', padding: 10, borderRadius: 8, border: '1px solid #cbd5e1' }}
            />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: 13, marginBottom: 6, color: '#475569' }}>
              Phone Number
            </label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="e.g. 0771234567"
              style={{ width: '100%', padding: 10, borderRadius: 8, border: '1px solid #cbd5e1' }}
            />
          </div>
          {message && (
            <p style={{ margin: 0, color: message.includes('success') ? '#16a34a' : '#dc2626' }}>
              {message}
            </p>
          )}
          <button
            type="submit"
            disabled={saving}
            style={{
              padding: '10px 18px',
              background: '#2563eb',
              color: '#fff',
              border: 'none',
              borderRadius: 8,
              fontWeight: 600,
              cursor: 'pointer',
              width: 'fit-content',
            }}
          >
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default Profile;

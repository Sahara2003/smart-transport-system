import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import API from '../services/api';

const Profile = () => {
  const { user, updateUser } = useAuth();
  const [tickets, setTickets] = useState([]);
  const [payments, setPayments] = useState([]);
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  // Password management state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwdMessage, setPwdMessage] = useState('');
  const [changingPwd, setChangingPwd] = useState(false);

  useEffect(() => {
    setName(user?.name || '');
    setPhone(user?.phone || '');
  }, [user]);

  const loadAccountData = async () => {
    try {
      const [ticketsRes, paymentsRes] = await Promise.all([
        API.get('/tickets/my'),
        API.get('/payments'),
      ]);
      setTickets(Array.isArray(ticketsRes.data) ? ticketsRes.data : []);
      setPayments(paymentsRes.data?.transactions || []);
    } catch (error) {
      console.error('Error loading account history:', error);
    }
  };

  useEffect(() => {
    if (user) loadAccountData();
  }, [user]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage('');
    try {
      const res = await API.put('/auth/profile', {
        name: name.trim(),
        phone: phone.trim(),
      });
      if (res.data?.user && updateUser) updateUser(res.data.user);
      setMessage('✅ Profile updated successfully');
    } catch (error) {
      setMessage(`❌ ${error.response?.data?.message || 'Failed to update profile'}`);
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setPwdMessage('');
    if (newPassword !== confirmPassword) {
      setPwdMessage('❌ New passwords do not match');
      return;
    }
    setChangingPwd(true);
    try {
      await API.put('/auth/password', { currentPassword, newPassword });
      setPwdMessage('✅ Password changed successfully');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (error) {
      setPwdMessage(`❌ ${error.response?.data?.message || 'Failed to change password'}`);
    } finally {
      setChangingPwd(false);
    }
  };

  const handleCancelTicket = async (ticketId) => {
    try {
      await API.put(`/tickets/${ticketId}/cancel`);
      loadAccountData();
    } catch (err) {
      alert(err.response?.data?.message || 'Could not cancel booking');
    }
  };

  const completedTrips = tickets.filter((t) => t.status === 'used').length;
  const activeTickets = tickets.filter((t) =>
    ['confirmed', 'checked-in'].includes(t.status)
  ).length;

  return (
    <div style={{ maxWidth: 900, margin: '32px auto', padding: '0 20px', display: 'grid', gap: 24 }}>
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
              {user?.isGuest ? 'Guest Passenger' : user?.role}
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

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 24 }}>
          {/* Personal & Contact Info */}
          <form onSubmit={handleSave} style={{ display: 'grid', gap: 12 }}>
            <h3 style={{ margin: 0 }}>Account & Contact Details</h3>
            <div>
              <label style={{ display: 'block', fontSize: 13, marginBottom: 4, color: '#475569' }}>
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
              <label style={{ display: 'block', fontSize: 13, marginBottom: 4, color: '#475569' }}>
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
              <p style={{ margin: 0, fontSize: 13, color: message.startsWith('✅') ? '#16a34a' : '#dc2626' }}>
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

          {/* Password Management */}
          {!user?.isGuest && (
            <form onSubmit={handlePasswordChange} style={{ display: 'grid', gap: 12 }}>
              <h3 style={{ margin: 0 }}>Change Password</h3>
              <div>
                <label style={{ display: 'block', fontSize: 13, marginBottom: 4, color: '#475569' }}>
                  Current Password
                </label>
                <input
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  required
                  style={{ width: '100%', padding: 10, borderRadius: 8, border: '1px solid #cbd5e1' }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 13, marginBottom: 4, color: '#475569' }}>
                  New Password (min 6 chars)
                </label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  minLength={6}
                  required
                  style={{ width: '100%', padding: 10, borderRadius: 8, border: '1px solid #cbd5e1' }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 13, marginBottom: 4, color: '#475569' }}>
                  Confirm New Password
                </label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  minLength={6}
                  required
                  style={{ width: '100%', padding: 10, borderRadius: 8, border: '1px solid #cbd5e1' }}
                />
              </div>
              {pwdMessage && (
                <p style={{ margin: 0, fontSize: 13, color: pwdMessage.startsWith('✅') ? '#16a34a' : '#dc2626' }}>
                  {pwdMessage}
                </p>
              )}
              <button
                type="submit"
                disabled={changingPwd}
                style={{
                  padding: '10px 18px',
                  background: '#0f172a',
                  color: '#fff',
                  border: 'none',
                  borderRadius: 8,
                  fontWeight: 600,
                  cursor: 'pointer',
                  width: 'fit-content',
                }}
              >
                {changingPwd ? 'Updating...' : 'Update Password'}
              </button>
            </form>
          )}
        </div>
      </div>

      {/* Booking History */}
      <div style={{ background: '#fff', borderRadius: 16, padding: 24, boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }}>
        <h3 style={{ marginTop: 0 }}>🎫 Booking History ({tickets.length})</h3>
        {tickets.length === 0 ? (
          <p style={{ color: '#64748b' }}>No bookings yet.</p>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
              <thead>
                <tr style={{ background: '#f8fafc', textAlign: 'left' }}>
                  <th style={{ padding: 10 }}>Ticket</th>
                  <th style={{ padding: 10 }}>Route</th>
                  <th style={{ padding: 10 }}>Bus / Seat</th>
                  <th style={{ padding: 10 }}>Travel Date</th>
                  <th style={{ padding: 10 }}>Fare</th>
                  <th style={{ padding: 10 }}>Status</th>
                  <th style={{ padding: 10 }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {tickets.map((t) => (
                  <tr key={t._id} style={{ borderTop: '1px solid #e2e8f0' }}>
                    <td style={{ padding: 10, fontWeight: 600 }}>{t.ticketNumber}</td>
                    <td style={{ padding: 10 }}>{t.route?.routeNumber} • {t.fromStop?.name} → {t.toStop?.name}</td>
                    <td style={{ padding: 10 }}>{t.bus?.busNumber} • {t.seatNumber}</td>
                    <td style={{ padding: 10 }}>{new Date(t.travelDate).toLocaleDateString()}</td>
                    <td style={{ padding: 10 }}>Rs. {t.fare}</td>
                    <td style={{ padding: 10, textTransform: 'capitalize' }}>{t.status}</td>
                    <td style={{ padding: 10 }}>
                      {['pending', 'confirmed'].includes(t.status) && (
                        <button
                          onClick={() => handleCancelTicket(t._id)}
                          style={{ padding: '4px 10px', background: '#ef4444', color: '#fff', border: 'none', borderRadius: 6, cursor: 'pointer', fontSize: 12 }}
                        >
                          Cancel
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Payment History */}
      <div style={{ background: '#fff', borderRadius: 16, padding: 24, boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }}>
        <h3 style={{ marginTop: 0 }}>💳 Payment History ({payments.length})</h3>
        {payments.length === 0 ? (
          <p style={{ color: '#64748b' }}>No payment transactions yet.</p>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
              <thead>
                <tr style={{ background: '#f8fafc', textAlign: 'left' }}>
                  <th style={{ padding: 10 }}>Ticket</th>
                  <th style={{ padding: 10 }}>Amount</th>
                  <th style={{ padding: 10 }}>Method</th>
                  <th style={{ padding: 10 }}>Status</th>
                  <th style={{ padding: 10 }}>Date</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((p) => (
                  <tr key={p._id} style={{ borderTop: '1px solid #e2e8f0' }}>
                    <td style={{ padding: 10, fontWeight: 600 }}>{p.ticket?.ticketNumber || p._id.slice(-8)}</td>
                    <td style={{ padding: 10 }}>Rs. {p.amount}</td>
                    <td style={{ padding: 10, textTransform: 'capitalize' }}>{p.method}</td>
                    <td style={{ padding: 10, textTransform: 'capitalize' }}>{p.status}</td>
                    <td style={{ padding: 10 }}>{new Date(p.createdAt).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default Profile;

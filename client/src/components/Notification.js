import React, { useState, useEffect } from 'react';
import API from '../services/api';
import { useSocket } from '../context/SocketContext';
import { useAuth } from '../context/AuthContext';

const Notification = () => {
  const { socket } = useSocket();
  const { user } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 30000);
    return () => clearInterval(interval);
  }, [user]);

  useEffect(() => {
    if (!socket) return;

    const pushRealtime = (title, message, type = 'INFO', paymentStatus) => {
      setNotifications((prev) => {
        if (prev.some((n) => n.type === type && n.message === message)) {
          return prev;
        }
        return [
          {
            _id: `rt_${Date.now()}`,
            type,
            title,
            message,
            data: paymentStatus ? { paymentStatus } : undefined,
            read: false,
            createdAt: new Date().toISOString(),
          },
          ...prev,
        ];
      });
    };

    const onPassengerNotif = (data) => {
      const isFailure = data?.type === 'PAYMENT_FAILED';
      pushRealtime(
        data?.title || (isFailure ? '❌ Payment Failed' : '🎫 Booking Update'),
        data?.message ||
          (isFailure
            ? `Payment failed for ticket ${data?.ticketNumber || ''}`
            : `Ticket ${data?.ticketNumber || ''} confirmed`),
        data?.type || 'BOOKING_CONFIRMED',
        data?.paymentStatus
      );
      fetchNotifications();
    };

    const onTripStatus = (data) => {
      pushRealtime(
        data.status === 'delayed' ? '⏰ Trip Delay' : '🚍 Trip Update',
        data.message || `Bus ${data.busNumber || ''} status: ${data.status}`,
        data.status === 'delayed' ? 'DELAY' : 'TRIP_STARTED'
      );
    };

    const onBoarded = (data) => {
      pushRealtime(
        '✅ Boarding Update',
        `${data.passengerName || 'Passenger'} boarded ${data.busNumber || 'bus'} (Seat ${data.seatNumber || ''})`,
        'PASSENGER_CHECKED_IN'
      );
    };

    socket.on('passenger_notification', onPassengerNotif);
    socket.on('trip_status_updated', onTripStatus);
    socket.on('passenger_boarded', onBoarded);

    return () => {
      socket.off('passenger_notification', onPassengerNotif);
      socket.off('trip_status_updated', onTripStatus);
      socket.off('passenger_boarded', onBoarded);
    };
  }, [socket]);

  const fetchNotifications = async () => {
    try {
      const response = await API.get('/notifications');
      const list = Array.isArray(response.data)
        ? response.data
        : response.data?.notifications || [];
      setNotifications(list);
    } catch (error) {
      if (error.response?.status !== 404 && error.response?.status !== 401) {
        console.error('Error fetching notifications:', error);
      }
      setNotifications([]);
    }
  };

  const markAsRead = async (id) => {
    try {
      if (!String(id).startsWith('rt_')) {
        await API.put(`/notifications/${id}/read`);
      }
      setNotifications((prev) =>
        prev.map((n) => (n._id === id ? { ...n, read: true } : n))
      );
    } catch (err) {
      console.error('Mark read error:', err);
    }
  };

  const markAllAsRead = async () => {
    try {
      await API.put('/notifications/read-all');
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    } catch (err) {
      console.error('Mark all read error:', err);
    }
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div style={{ position: 'relative', display: 'inline-block' }}>
      <button
        onClick={() => setShowNotifications(!showNotifications)}
        style={{
          position: 'relative',
          padding: '6px 12px',
          background: 'transparent',
          color: 'white',
          border: 'none',
          borderRadius: '8px',
          cursor: 'pointer',
          fontSize: '18px',
        }}
      >
        🔔
        {unreadCount > 0 && (
          <span
            style={{
              position: 'absolute',
              top: '-4px',
              right: '-4px',
              background: '#ef4444',
              color: 'white',
              borderRadius: '50%',
              padding: '2px 8px',
              fontSize: '11px',
              minWidth: '18px',
              textAlign: 'center',
            }}
          >
            {unreadCount}
          </span>
        )}
      </button>

      {showNotifications && (
        <div
          style={{
            position: 'absolute',
            top: '40px',
            right: '-10px',
            width: '340px',
            maxHeight: '420px',
            overflowY: 'auto',
            background: 'white',
            color: '#1e293b',
            borderRadius: '12px',
            boxShadow: '0 10px 40px rgba(0,0,0,0.2)',
            zIndex: 1000,
            padding: '12px',
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '12px',
              paddingBottom: '10px',
              borderBottom: '1px solid #e2e8f0',
            }}
          >
            <strong style={{ fontSize: '16px' }}>🔔 Notifications</strong>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              {unreadCount > 0 && (
                <button
                  onClick={markAllAsRead}
                  style={{
                    background: '#eff6ff',
                    color: '#2563eb',
                    border: 'none',
                    borderRadius: 6,
                    padding: '4px 8px',
                    fontSize: 12,
                    cursor: 'pointer',
                  }}
                >
                  Mark all read
                </button>
              )}
              <button
                onClick={() => setShowNotifications(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  fontSize: '20px',
                  cursor: 'pointer',
                }}
              >
                ✕
              </button>
            </div>
          </div>

          {notifications.length === 0 ? (
            <p style={{ textAlign: 'center', color: '#666', padding: '20px 0' }}>
              No notifications
            </p>
          ) : (
            notifications.map((notification) => (
              <div
                key={notification._id}
                onClick={() => !notification.read && markAsRead(notification._id)}
                style={{
                  padding: '12px',
                  marginBottom: '8px',
                  background: notification.read ? '#f8fafc' : '#eff6ff',
                  borderRadius: '8px',
                  border: notification.read
                    ? '1px solid #e2e8f0'
                    : '1px solid #3b82f6',
                  cursor: notification.read ? 'default' : 'pointer',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                  }}
                >
                  <strong style={{ fontSize: '14px' }}>
                    {notification.title}
                  </strong>
                  <small style={{ color: '#666', fontSize: '11px' }}>
                    {new Date(notification.createdAt).toLocaleTimeString()}
                  </small>
                </div>
                <p
                  style={{
                    margin: '6px 0 0 0',
                    fontSize: '13px',
                    color: '#475569',
                  }}
                >
                  {notification.message}
                </p>
                {notification.data?.paymentStatus && (
                  <div style={{ marginTop: 6, fontSize: '11px', fontWeight: 600, color: notification.data.paymentStatus === 'failed' ? '#dc2626' : '#16a34a' }}>
                    Payment status: {notification.data.paymentStatus.toUpperCase()}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};

export default Notification;

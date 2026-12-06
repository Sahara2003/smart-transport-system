import React, { useState, useEffect } from 'react';
import API from '../services/api';

const Notification = () => {
  const [notifications, setNotifications] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 30000);
    return () => clearInterval(interval);
  }, []);

  const fetchNotifications = async () => {
    try {
      const response = await API.get('/notifications');
      const list = Array.isArray(response.data)
        ? response.data
        : response.data?.notifications || [];
      setNotifications(list);
    } catch (error) {
      if (error.response?.status !== 404) {
        console.error('Error fetching notifications:', error);
      }
      setNotifications([]);
    }
  };

  const unreadCount = notifications.filter(n => !n.read).length;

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
          fontSize: '18px'
        }}
      >
        🔔
        {unreadCount > 0 && (
          <span style={{
            position: 'absolute',
            top: '-4px',
            right: '-4px',
            background: '#ef4444',
            color: 'white',
            borderRadius: '50%',
            padding: '2px 8px',
            fontSize: '11px',
            minWidth: '18px',
            textAlign: 'center'
          }}>
            {unreadCount}
          </span>
        )}
      </button>

      {showNotifications && (
        <div style={{
          position: 'absolute',
          top: '40px',
          right: '-10px',
          width: '320px',
          maxHeight: '400px',
          overflowY: 'auto',
          background: 'white',
          borderRadius: '12px',
          boxShadow: '0 10px 40px rgba(0,0,0,0.2)',
          zIndex: 1000,
          padding: '12px'
        }}>
          <div style={{ 
            display: 'flex', 
            justifyContent: 'space-between', 
            alignItems: 'center',
            marginBottom: '12px',
            paddingBottom: '10px',
            borderBottom: '1px solid #e2e8f0'
          }}>
            <strong style={{ fontSize: '16px' }}>🔔 Notifications</strong>
            <button
              onClick={() => setShowNotifications(false)}
              style={{ background: 'none', border: 'none', fontSize: '20px', cursor: 'pointer' }}
            >
              ✕
            </button>
          </div>
          
          {notifications.length === 0 ? (
            <p style={{ textAlign: 'center', color: '#666', padding: '20px 0' }}>
              No notifications
            </p>
          ) : (
            notifications.map(notification => (
              <div key={notification._id} style={{
                padding: '12px',
                marginBottom: '8px',
                background: notification.read ? '#f8fafc' : '#eff6ff',
                borderRadius: '8px',
                border: notification.read ? '1px solid #e2e8f0' : '1px solid #3b82f6'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <strong style={{ fontSize: '14px' }}>{notification.title}</strong>
                  <small style={{ color: '#666', fontSize: '11px' }}>
                    {new Date(notification.createdAt).toLocaleTimeString()}
                  </small>
                </div>
                <p style={{ margin: '6px 0 0 0', fontSize: '13px', color: '#475569' }}>
                  {notification.message}
                </p>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};

export default Notification;
import React, { useState, useEffect } from 'react';
import { useSocket } from '../context/SocketContext';
import toast from 'react-hot-toast';
import './ConductorNotification.css';

const ConductorNotification = () => {
  const { socket } = useSocket();
  const [notifications, setNotifications] = useState([]);
  const [showPanel, setShowPanel] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (socket) {
      socket.on('conductor_notification', (data) => {
        console.log('👨‍✈️ New conductor notification:', data);
        
        // Add to notifications list
        const newNotif = {
          ...data,
          id: Date.now(),
          read: false,
          timestamp: new Date()
        };
        
        setNotifications(prev => [newNotif, ...prev]);
        setUnreadCount(prev => prev + 1);
        
        // Show toast notification
        showToastNotification(newNotif);
        
        // Play sound
        playNotificationSound();
      });
    }

    return () => {
      if (socket) socket.off('conductor_notification');
    };
  }, [socket]);

  const showToastNotification = (notification) => {
    toast.custom((t) => (
      <div className={`toast-notification ${t.visible ? 'show' : ''}`}>
        <div className="toast-header">
          <span className="toast-icon">🚌</span>
          <span className="toast-title">New Booking Alert!</span>
          <button className="toast-close" onClick={() => toast.dismiss(t.id)}>✕</button>
        </div>
        <div className="toast-body">
          <div className="toast-row">
            <span className="toast-label">Ticket:</span>
            <span className="toast-value">{notification.ticketNumber}</span>
          </div>
          <div className="toast-row">
            <span className="toast-label">Seat:</span>
            <span className="toast-value">{notification.seatNumber}</span>
          </div>
          <div className="toast-row">
            <span className="toast-label">Passenger:</span>
            <span className="toast-value">{notification.passengerName}</span>
          </div>
          <div className="toast-row">
            <span className="toast-label">Bus:</span>
            <span className="toast-value">{notification.busNumber}</span>
          </div>
        </div>
        <div className="toast-footer">
          <span className="toast-time">{new Date().toLocaleTimeString()}</span>
          <button 
            className="toast-action"
            onClick={() => {
              toast.dismiss(t.id);
              setShowPanel(true);
            }}
          >
            View Details
          </button>
        </div>
      </div>
    ), {
      duration: 8000,
      position: 'top-right',
    });
  };

  const playNotificationSound = () => {
    try {
      const audio = new Audio('/notification.mp3');
      audio.play().catch(() => {
        // Fallback - use Web Speech API
        if ('speechSynthesis' in window) {
          const utterance = new SpeechSynthesisUtterance('New booking alert');
          utterance.rate = 0.8;
          speechSynthesis.speak(utterance);
        }
      });
    } catch (error) {
      console.log('Sound not available');
    }
  };

  const markAsRead = (id) => {
    setNotifications(prev => 
      prev.map(n => n.id === id ? { ...n, read: true } : n)
    );
    setUnreadCount(prev => Math.max(0, prev - 1));
  };

  const markAllAsRead = () => {
    setNotifications(prev => 
      prev.map(n => ({ ...n, read: true }))
    );
    setUnreadCount(0);
  };

  const clearAll = () => {
    setNotifications([]);
    setUnreadCount(0);
  };

  const getStatusColor = (type) => {
    switch(type) {
      case 'NEW_BOOKING': return '#3b82f6';
      case 'PASSENGER_CHECKED_IN': return '#22c55e';
      case 'PASSENGER_LEFT': return '#f59e0b';
      default: return '#64748b';
    }
  };

  const getStatusIcon = (type) => {
    switch(type) {
      case 'NEW_BOOKING': return '🎫';
      case 'PASSENGER_CHECKED_IN': return '✅';
      case 'PASSENGER_LEFT': return '🚪';
      default: return '📢';
    }
  };

  return (
    <>
      {/* Notification Bell */}
      <div className="notification-bell" onClick={() => setShowPanel(!showPanel)}>
        <span className="bell-icon">🔔</span>
        {unreadCount > 0 && (
          <span className="bell-badge">{unreadCount}</span>
        )}
        <span className="bell-label">Notifications</span>
      </div>

      {/* Notification Panel */}
      {showPanel && (
        <div className="notification-panel">
          <div className="panel-header">
            <h3>🔔 Notifications</h3>
            <div className="panel-actions">
              {notifications.length > 0 && (
                <>
                  <button className="panel-btn" onClick={markAllAsRead}>
                    Mark All Read
                  </button>
                  <button className="panel-btn danger" onClick={clearAll}>
                    Clear All
                  </button>
                </>
              )}
              <button className="panel-close" onClick={() => setShowPanel(false)}>
                ✕
              </button>
            </div>
          </div>

          <div className="panel-body">
            {notifications.length === 0 ? (
              <div className="empty-notifications">
                <span className="empty-icon">🔕</span>
                <p>No notifications</p>
                <span className="empty-sub">New bookings will appear here</span>
              </div>
            ) : (
              notifications.map((notif) => (
                <div 
                  key={notif.id} 
                  className={`notification-item ${notif.read ? 'read' : 'unread'}`}
                  onClick={() => markAsRead(notif.id)}
                >
                  <div className="notification-left">
                    <span className="notification-status-dot" style={{ background: getStatusColor(notif.type) }}></span>
                    <span className="notification-icon">{getStatusIcon(notif.type)}</span>
                  </div>
                  <div className="notification-center">
                    <div className="notification-title">{notif.type?.replace(/_/g, ' ')}</div>
                    <div className="notification-details">
                      <span>🎫 {notif.ticketNumber}</span>
                      <span>💺 {notif.seatNumber}</span>
                      <span>👤 {notif.passengerName}</span>
                      <span>🚌 {notif.busNumber}</span>
                    </div>
                    <div className="notification-time">
                      {notif.timestamp ? new Date(notif.timestamp).toLocaleTimeString() : new Date().toLocaleTimeString()}
                    </div>
                  </div>
                  <div className="notification-right">
                    <span className={`notification-badge ${notif.read ? 'read' : 'unread'}`}>
                      {notif.read ? 'Read' : 'New'}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="panel-footer">
            <span className="footer-count">{notifications.length} notifications</span>
            <span className="footer-unread">{unreadCount} unread</span>
          </div>
        </div>
      )}
    </>
  );
};

export default ConductorNotification;
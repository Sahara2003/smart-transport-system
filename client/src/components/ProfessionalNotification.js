import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import API from '../services/api';
import toast from 'react-hot-toast';
import './ProfessionalNotification.css';

const ProfessionalNotification = () => {
  const { user } = useAuth();
  const { socket } = useSocket();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showPanel, setShowPanel] = useState(false);
  const [loading, setLoading] = useState(true);

  // Load notifications
  useEffect(() => {
    fetchNotifications();
  }, []);

  // Socket listener for real-time notifications
  useEffect(() => {
    if (socket) {
      socket.on('conductor_notification', (data) => {
        console.log('📢 New notification:', data);
        
        // Add to notifications list
        const newNotif = {
          _id: Date.now(),
          type: data.type,
          title: getNotificationTitle(data.type),
          message: getNotificationMessage(data.type, data),
          data: data,
          read: false,
          createdAt: new Date().toISOString(),
          deliveredVia: { socket: true }
        };
        
        setNotifications(prev => [newNotif, ...prev]);
        setUnreadCount(prev => prev + 1);
        
        // Show toast
        toast.success(
          <div className="toast-notification">
            <div className="toast-header">
              <span className="toast-icon">🚌</span>
              <span className="toast-title">New Booking!</span>
            </div>
            <div className="toast-body">
              <p><strong>{data.passengerName}</strong> booked seat <strong>{data.seatNumber}</strong></p>
              <p className="toast-sub">Bus: {data.busNumber} | Ticket: {data.ticketNumber}</p>
            </div>
          </div>,
          { duration: 8000 }
        );
      });
    }

    return () => {
      if (socket) socket.off('conductor_notification');
    };
  }, [socket]);

  const fetchNotifications = async () => {
    try {
      const response = await API.get('/notifications');
      setNotifications(response.data.notifications || []);
      setUnreadCount(response.data.unreadCount || 0);
    } catch (error) {
      console.error('Error fetching notifications:', error);
    } finally {
      setLoading(false);
    }
  };

  const markAsRead = async (id) => {
    try {
      await API.put(`/notifications/${id}/read`);
      setNotifications(prev => 
        prev.map(n => n._id === id ? { ...n, read: true } : n)
      );
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  };

  const markAllAsRead = async () => {
    try {
      await API.put('/notifications/read-all');
      setNotifications(prev => 
        prev.map(n => ({ ...n, read: true }))
      );
      setUnreadCount(0);
    } catch (error) {
      console.error('Error marking all as read:', error);
    }
  };

  const getNotificationTitle = (type) => {
    const titles = {
      'NEW_BOOKING': '🎫 New Booking',
      'PASSENGER_CHECKED_IN': '✅ Checked In',
      'PASSENGER_LEFT': '🚪 Left',
      'DELAY': '⏰ Delay Alert',
      'CANCELLATION': '❌ Cancelled'
    };
    return titles[type] || '📢 Notification';
  };

  const getNotificationMessage = (type, data) => {
    const messages = {
      'NEW_BOOKING': `${data.passengerName} booked seat ${data.seatNumber}`,
      'PASSENGER_CHECKED_IN': `${data.passengerName} checked in`,
      'PASSENGER_LEFT': `${data.passengerName} left the bus`,
      'DELAY': `Bus ${data.busNumber} delayed by ${data.delayMinutes} min`,
      'CANCELLATION': `Booking ${data.ticketNumber} cancelled`
    };
    return messages[type] || 'New notification';
  };

  const getNotificationIcon = (type) => {
    const icons = {
      'NEW_BOOKING': '🎫',
      'PASSENGER_CHECKED_IN': '✅',
      'PASSENGER_LEFT': '🚪',
      'DELAY': '⏰',
      'CANCELLATION': '❌'
    };
    return icons[type] || '📢';
  };

  const getNotificationColor = (type) => {
    const colors = {
      'NEW_BOOKING': '#3b82f6',
      'PASSENGER_CHECKED_IN': '#22c55e',
      'PASSENGER_LEFT': '#f59e0b',
      'DELAY': '#ef4444',
      'CANCELLATION': '#ef4444'
    };
    return colors[type] || '#64748b';
  };

  const formatTime = (date) => {
    const diff = Date.now() - new Date(date).getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    return `${days}d ago`;
  };

  if (loading) {
    return <div className="notification-loading">Loading...</div>;
  }

  return (
    <div className="notification-container">
      {/* Notification Bell */}
      <button 
        className={`notification-bell ${unreadCount > 0 ? 'has-notifications' : ''}`}
        onClick={() => setShowPanel(!showPanel)}
      >
        🔔
        {unreadCount > 0 && (
          <span className="bell-badge">{unreadCount}</span>
        )}
      </button>

      {/* Notification Panel */}
      {showPanel && (
        <div className="notification-panel">
          <div className="panel-header">
            <h3>🔔 Notifications</h3>
            <div className="panel-actions">
              {notifications.length > 0 && (
                <button className="panel-btn" onClick={markAllAsRead}>
                  Mark All Read
                </button>
              )}
              <button className="panel-close" onClick={() => setShowPanel(false)}>
                ✕
              </button>
            </div>
          </div>

          <div className="panel-body">
            {notifications.length === 0 ? (
              <div className="empty-state">
                <span className="empty-icon">🔕</span>
                <p>No notifications</p>
                <span className="empty-sub">New bookings will appear here</span>
              </div>
            ) : (
              notifications.map((notif) => (
                <div 
                  key={notif._id}
                  className={`notification-item ${notif.read ? 'read' : 'unread'}`}
                  onClick={() => !notif.read && markAsRead(notif._id)}
                >
                  <div className="notification-icon-wrapper" style={{ background: getNotificationColor(notif.type) }}>
                    <span className="notification-icon">{getNotificationIcon(notif.type)}</span>
                  </div>
                  <div className="notification-content">
                    <div className="notification-header">
                      <span className="notification-title">{notif.title}</span>
                      <span className="notification-time">{formatTime(notif.createdAt)}</span>
                    </div>
                    <p className="notification-message">{notif.message}</p>
                    {notif.data && notif.data.ticketNumber && (
                      <div className="notification-meta">
                        <span>🎫 {notif.data.ticketNumber}</span>
                        <span>💺 {notif.data.seatNumber}</span>
                        <span>🚌 {notif.data.busNumber}</span>
                      </div>
                    )}
                    {!notif.read && (
                      <div className="notification-badge">New</div>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="panel-footer">
            <span>{notifications.length} notifications</span>
            <span className="unread-count">{unreadCount} unread</span>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProfessionalNotification;
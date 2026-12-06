// client/src/components/common/NotificationBell.js
import React, { useState, useEffect } from 'react';
import { Bell, X, Check, AlertCircle, Info, Clock, CheckCircle } from 'lucide-react';
import { useSocket } from '../../context/SocketContext';
import API from '../../services/api';

const NotificationBell = () => {
  const { socket } = useSocket();
  const [showDropdown, setShowDropdown] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    const fetchNotifications = async () => {
      try {
        const res = await API.get('/notifications');
        const list = res.data?.notifications || [];
        setNotifications(list);
        setUnreadCount(res.data?.unreadCount || list.filter((n) => !n.read).length);
      } catch (err) {
        console.error('Error loading notifications:', err);
      }
    };
    fetchNotifications();
  }, []);

  useEffect(() => {
    if (!socket) return;

    const handleRealtime = (data) => {
      const newNotification = {
        _id: 'rt_' + Date.now(),
        type: data.type || 'info',
        title: data.title || data.type || 'Notification',
        message:
          data.message ||
          (data.passengerName
            ? `${data.passengerName} - Seat ${data.seatNumber || ''}`
            : 'System event received'),
        createdAt: new Date().toISOString(),
        read: false,
      };
      setNotifications((prev) => [newNotification, ...prev]);
      setUnreadCount((prev) => prev + 1);
    };

    socket.on('new-notification', handleRealtime);
    socket.on('conductor_notification', handleRealtime);

    return () => {
      socket.off('new-notification', handleRealtime);
      socket.off('conductor_notification', handleRealtime);
    };
  }, [socket]);

  const markAsRead = async (id) => {
    try {
      if (!String(id).startsWith('rt_')) {
        await API.put(`/notifications/${id}/read`);
      }
      setNotifications((prev) =>
        prev.map((n) => (n._id === id ? { ...n, read: true } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch (err) {
      console.error('Error marking read:', err);
    }
  };

  const markAllAsRead = async () => {
    try {
      await API.put('/notifications/read-all');
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      setUnreadCount(0);
    } catch (err) {
      console.error('Error marking all read:', err);
    }
  };

  const deleteNotification = async (id) => {
    try {
      if (!String(id).startsWith('rt_')) {
        await API.delete(`/notifications/${id}`);
      }
      setNotifications((prev) => prev.filter((n) => n._id !== id));
    } catch (err) {
      console.error('Error deleting notification:', err);
    }
  };

  const getNotificationIcon = (type) => {
    if (type === 'DELAY' || type === 'warning')
      return <AlertCircle className="w-5 h-5 text-yellow-500" />;
    if (type === 'PASSENGER_CHECKED_IN' || type === 'success')
      return <CheckCircle className="w-5 h-5 text-green-500" />;
    if (type === 'CANCELLATION' || type === 'error')
      return <AlertCircle className="w-5 h-5 text-red-500" />;
    if (type === 'NEW_BOOKING' || type === 'info')
      return <Info className="w-5 h-5 text-blue-500" />;
    return <Clock className="w-5 h-5 text-gray-500" />;
  };

  const formatTime = (timestamp) => {
    const diff = Date.now() - new Date(timestamp).getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    return `${Math.floor(diff / 86400000)}d ago`;
  };

  return (
    <div className="relative">
      <button
        onClick={() => setShowDropdown(!showDropdown)}
        className="relative p-2 rounded-lg hover:bg-gray-100 transition-colors"
        aria-label="Notifications"
      >
        <Bell className="w-5 h-5 text-gray-600" />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 flex items-center justify-center w-5 h-5 bg-red-500 text-white text-xs font-bold rounded-full">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {showDropdown && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setShowDropdown(false)}
          />
          <div className="absolute right-0 mt-2 w-96 bg-white rounded-xl shadow-lg border border-gray-200 z-50 overflow-hidden">
            <div className="flex items-center justify-between p-4 border-b border-gray-200">
              <div>
                <h3 className="font-semibold text-gray-800">Notifications</h3>
                <p className="text-xs text-gray-500">
                  {unreadCount} unread • {notifications.length} total
                </p>
              </div>
              {unreadCount > 0 && (
                <button
                  onClick={markAllAsRead}
                  className="text-xs text-blue-600 hover:text-blue-700 font-medium"
                >
                  Mark all read
                </button>
              )}
            </div>

            <div className="max-h-96 overflow-y-auto">
              {notifications.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-8 text-gray-400">
                  <Bell className="w-12 h-12 mb-2" />
                  <p className="text-sm">No notifications</p>
                </div>
              ) : (
                notifications.map((notification) => (
                  <div
                    key={notification._id}
                    className={`group relative flex items-start gap-3 p-3 hover:bg-gray-50 border-b border-gray-100 ${
                      !notification.read ? 'bg-blue-50/30' : ''
                    }`}
                  >
                    <div className="flex-shrink-0 mt-0.5">
                      {getNotificationIcon(notification.type)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-medium text-gray-800">
                            {notification.title}
                          </p>
                          <p className="text-sm text-gray-600">
                            {notification.message}
                          </p>
                          <span className="text-xs text-gray-400 mt-1 block">
                            {formatTime(notification.createdAt)}
                          </span>
                        </div>
                        <div className="flex items-center gap-1">
                          {!notification.read && (
                            <button
                              onClick={() => markAsRead(notification._id)}
                              className="p-1 text-blue-500 hover:bg-blue-50 rounded"
                              title="Mark as read"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            onClick={() => deleteNotification(notification._id)}
                            className="p-1 text-gray-400 hover:text-gray-600 rounded"
                            title="Delete"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default NotificationBell;

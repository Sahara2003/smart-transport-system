import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { useNavigate } from 'react-router-dom';
import API from '../services/api';
import toast from 'react-hot-toast';
import './ConductorDashboard.css';

const ConductorDashboard = () => {
  const { user, logout, loading } = useAuth();
  const { socket, isConnected, sendLocation } = useSocket();
  const navigate = useNavigate();
  const [isTrackingGPS, setIsTrackingGPS] = useState(false);
  const [gpsCoords, setGpsCoords] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showPanel, setShowPanel] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [filter, setFilter] = useState('all');
  const [isLoading, setIsLoading] = useState(true);
  const [selectedBus, setSelectedBus] = useState(null);
  const [availableBuses, setAvailableBuses] = useState([]);
  const [busOccupancy, setBusOccupancy] = useState(null);
  const [passengers, setPassengers] = useState([]);
  const [ticketNumber, setTicketNumber] = useState('');
  const [stopId, setStopId] = useState('');
  const [stops, setStops] = useState([]);
  const [boardingMessage, setBoardingMessage] = useState('');
  const [messageType, setMessageType] = useState('info');
  const [boardingLoading, setBoardingLoading] = useState(false);
  const [selectedPassenger, setSelectedPassenger] = useState(null);
  const [showPassengerDetails, setShowPassengerDetails] = useState(false);
  const [ticketDetails, setTicketDetails] = useState(null);

  const [stats, setStats] = useState({
    totalPassengers: 0,
    activeBookings: 0,
    completedTrips: 0,
    todayBookings: 0,
    totalNotifications: 0,
    unreadNotifications: 0,
    totalBookings: 0,
    availableSeats: 0,
    occupancyRate: 0,
    currentPassengers: 0
  });

  // Broadcast live GPS updates for the selected bus when enabled
  useEffect(() => {
    if (!isTrackingGPS || !selectedBus?._id) return;
    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported in this browser');
      setIsTrackingGPS(false);
      return;
    }

    const watchId = navigator.geolocation.watchPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        const speed = pos.coords.speed ? Math.round(pos.coords.speed * 3.6) : 35;
        setGpsCoords({ lat, lng, speed });
        sendLocation(selectedBus._id, { lat, lng, lastUpdated: new Date() }, speed, 'on-trip');
        try {
          await API.post(`/buses/${selectedBus._id}/location`, {
            lat,
            lng,
            speed,
            status: 'on-trip',
          });
        } catch (err) {
          console.error('GPS API update failed:', err.message);
        }
      },
      (err) => {
        toast.error(`GPS error: ${err.message}`);
        setIsTrackingGPS(false);
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 10000 }
    );

    return () => navigator.geolocation.clearWatch(watchId);
  }, [isTrackingGPS, selectedBus, sendLocation]);

  // Update time every second
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Check user and load data
  useEffect(() => {
    if (loading) return;
    
    if (!user) {
      navigate('/conductor-login');
      return;
    }
    
    if (user.role !== 'conductor') {
      navigate('/login');
      return;
    }
    
    console.log('👨‍✈️ Conductor logged in:', user.name);
    fetchNotifications();
    fetchAvailableBuses();
    fetchStops();
    setIsLoading(false);
  }, [user, loading, navigate]);

  // Socket listeners
  useEffect(() => {
    if (!socket || !isConnected || !user || user.role !== 'conductor') {
      return;
    }
    
    console.log('👨‍✈️ Conductor socket connected');
    socket.emit('join-conductor', user.id);
    
    socket.on('passenger_boarded', (data) => {
      console.log('🚍 Passenger boarded:', data);
      toast.success(`🚍 ${data.passengerName} boarded! Seat ${data.seatNumber}`);
      updateOccupancyStats(data.busId);
      fetchNotifications();
    });
    
    socket.on('passenger_exited', (data) => {
      console.log('🚪 Passenger exited:', data);
      toast.info(`🚪 ${data.passengerName} exited`);
      updateOccupancyStats(data.busId);
      fetchNotifications();
    });
    
    socket.on('seat_availability_updated', (data) => {
      console.log('💺 Seat availability updated:', data);
      setStats(prev => ({
        ...prev,
        availableSeats: data.availableSeats,
        occupancyRate: Math.round((data.totalPassengers / data.capacity) * 100)
      }));
    });

    socket.on('conductor_notification', (data) => {
      console.log('📢 Conductor notification:', data);
      
      const newNotif = {
        _id: 'temp_' + Date.now(),
        type: data.type || 'NEW_BOOKING',
        title: data.type === 'NEW_BOOKING' ? '🎫 New Booking' : '📢 Notification',
        message: data.passengerName ? 
          `${data.passengerName} booked seat ${data.seatNumber}` : 
          'New notification',
        data: data,
        read: false,
        createdAt: new Date().toISOString()
      };
      
      setNotifications(prev => [newNotif, ...prev]);
      setUnreadCount(prev => prev + 1);
      calculateStats([newNotif, ...notifications]);
      
      toast.success(`🎫 New Booking! ${data.passengerName} booked seat ${data.seatNumber}`, {
        duration: 8000,
        position: 'top-right'
      });
      
      if ('Notification' in window && Notification.permission === 'granted') {
        new Notification('🚌 New Bus Booking!', {
          body: `${data.passengerName} booked seat ${data.seatNumber} on bus ${data.busNumber}`,
          icon: '/logo192.png'
        });
      }
    });

    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }

    return () => {
      if (socket) {
        socket.off('passenger_boarded');
        socket.off('passenger_exited');
        socket.off('seat_availability_updated');
        socket.off('conductor_notification');
      }
    };
  }, [socket, isConnected, user]);

  const fetchNotifications = async () => {
    try {
      const response = await API.get('/notifications');
      const data = response.data;
      setNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);
      calculateStats(data.notifications || []);
    } catch (error) {
      console.error('Error fetching notifications:', error);
    }
  };

  const fetchAvailableBuses = async () => {
    try {
      const response = await API.get('/buses');
      setAvailableBuses(response.data);
      if (response.data.length > 0) {
        setSelectedBus(response.data[0]);
        fetchBusOccupancy(response.data[0]._id);
      }
    } catch (error) {
      console.error('Error fetching buses:', error);
    }
  };

  const fetchStops = async () => {
    try {
      const response = await API.get('/stops');
      setStops(response.data);
    } catch (error) {
      console.error('Error fetching stops:', error);
    }
  };

  const fetchBusOccupancy = async (busId) => {
    try {
      const response = await API.get(`/boarding/occupancy/${busId}`);
      setBusOccupancy(response.data);
      setPassengers(response.data.onBoardPassengers || []);
      
      setStats(prev => ({
        ...prev,
        availableSeats: response.data.availableSeats || 0,
        occupancyRate: response.data.occupancyPercentage || 0,
        currentPassengers: response.data.passengerCount || 0
      }));
    } catch (error) {
      console.error('Error fetching occupancy:', error);
    }
  };

  const fetchTicketDetails = async (ticketNumber) => {
    try {
      const response = await API.get(`/bookings/ticket/${ticketNumber}`);
      setTicketDetails(response.data);
      setShowPassengerDetails(true);
      setSelectedPassenger(response.data);
      return response.data;
    } catch (error) {
      console.error('Error fetching ticket:', error);
      toast.error('Ticket not found');
      return null;
    }
  };

  const updateOccupancyStats = async (busId) => {
    await fetchBusOccupancy(busId || selectedBus?._id);
  };

  const calculateStats = (notifList) => {
    const totalBookings = notifList.filter(n => n.type === 'NEW_BOOKING').length;
    const checkedIn = notifList.filter(n => n.type === 'PASSENGER_CHECKED_IN').length;
    const completed = notifList.filter(n => n.type === 'PASSENGER_LEFT').length;
    
    const today = new Date();
    const todayBookings = notifList.filter(n => {
      const notifDate = new Date(n.createdAt || n.timestamp);
      return n.type === 'NEW_BOOKING' && 
             notifDate.toDateString() === today.toDateString();
    }).length;

    const unread = notifList.filter(n => !n.read).length;

    setStats(prev => ({
      ...prev,
      totalPassengers: checkedIn + completed,
      activeBookings: totalBookings - completed,
      completedTrips: completed,
      todayBookings: todayBookings,
      totalNotifications: notifList.length,
      unreadNotifications: unread,
      totalBookings: totalBookings
    }));
  };

  const handleBusSelect = (busId) => {
    const bus = availableBuses.find(b => b._id === busId);
    setSelectedBus(bus);
    if (busId) {
      fetchBusOccupancy(busId);
    }
  };

  const handleBoard = async (e) => {
    e.preventDefault();
    if (!ticketNumber || !stopId) {
      setBoardingMessage('Please enter ticket number and select stop');
      setMessageType('error');
      return;
    }
    
    setBoardingLoading(true);
    setBoardingMessage('');
    
    try {
      const response = await API.post('/boarding/board', {
        ticketNumber,
        busId: selectedBus._id,
        stopId
      });
      
      if (response.data.success) {
        setBoardingMessage(`✅ ${response.data.message}`);
        setMessageType('success');
        setTicketNumber('');
        fetchBusOccupancy(selectedBus._id);
        fetchNotifications();
      } else {
        setBoardingMessage(`❌ ${response.data.message}`);
        setMessageType('error');
      }
    } catch (error) {
      setBoardingMessage(`❌ ${error.response?.data?.message || 'Boarding failed'}`);
      setMessageType('error');
    } finally {
      setBoardingLoading(false);
    }
  };

  const handleExit = async (e) => {
    e.preventDefault();
    if (!ticketNumber || !stopId) {
      setBoardingMessage('Please enter ticket number and select stop');
      setMessageType('error');
      return;
    }
    
    setBoardingLoading(true);
    setBoardingMessage('');
    
    try {
      const response = await API.post('/boarding/exit', {
        ticketNumber,
        busId: selectedBus._id,
        stopId
      });
      
      if (response.data.success) {
        setBoardingMessage(`✅ ${response.data.message}`);
        setMessageType('success');
        setTicketNumber('');
        fetchBusOccupancy(selectedBus._id);
        fetchNotifications();
      } else {
        setBoardingMessage(`❌ ${response.data.message}`);
        setMessageType('error');
      }
    } catch (error) {
      setBoardingMessage(`❌ ${error.response?.data?.message || 'Exit failed'}`);
      setMessageType('error');
    } finally {
      setBoardingLoading(false);
    }
  };

  const handleViewPassenger = async (passenger) => {
    const ticket = await fetchTicketDetails(passenger.ticketNumber || passenger._id);
    if (ticket) {
      setSelectedPassenger(ticket);
      setShowPassengerDetails(true);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/conductor-login');
  };

  const markAsRead = async (id) => {
    try {
      await API.put(`/notifications/${id}/read`);
      setNotifications(prev => 
        prev.map(n => n._id === id ? { ...n, read: true } : n)
      );
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (error) {
      console.error('Error marking as read:', error);
    }
  };

  const markAllAsRead = async () => {
    try {
      await API.put('/notifications/read-all');
      setNotifications(prev => 
        prev.map(n => ({ ...n, read: true }))
      );
      setUnreadCount(0);
      toast.success('All notifications marked as read');
    } catch (error) {
      console.error('Error marking all as read:', error);
    }
  };

  const clearAll = async () => {
    try {
      await API.delete('/notifications/clear-all');
      setNotifications([]);
      setUnreadCount(0);
      calculateStats([]);
      toast.success('All notifications cleared');
    } catch (error) {
      console.error('Error clearing all:', error);
    }
  };

  const getFilteredNotifications = () => {
    if (filter === 'all') return notifications;
    if (filter === 'unread') return notifications.filter(n => !n.read);
    if (filter === 'read') return notifications.filter(n => n.read);
    return notifications;
  };

  const getStatusIcon = (type) => {
    switch(type) {
      case 'NEW_BOOKING': return '🎫';
      case 'TEST': return '📢';
      case 'PASSENGER_CHECKED_IN': return '✅';
      case 'PASSENGER_LEFT': return '🚪';
      default: return '📢';
    }
  };

  const getStatusColor = (type) => {
    switch(type) {
      case 'NEW_BOOKING': return '#3b82f6';
      case 'TEST': return '#8b5cf6';
      case 'PASSENGER_CHECKED_IN': return '#22c55e';
      case 'PASSENGER_LEFT': return '#f59e0b';
      default: return '#64748b';
    }
  };

  const getOccupancyColor = (percentage) => {
    if (percentage < 50) return '#22c55e';
    if (percentage < 75) return '#f59e0b';
    if (percentage < 90) return '#f97316';
    return '#ef4444';
  };

  const filteredNotifications = getFilteredNotifications();

  if (loading || isLoading) {
    return (
      <div className="loading-screen">
        <div className="loading-spinner"></div>
        <p>Loading Conductor Dashboard...</p>
      </div>
    );
  }

  return (
    <div className="conductor-dashboard">
      {/* Top Bar */}
      <div className="top-bar">
        <div className="top-bar-left">
          <span className="logo">🚌</span>
          <span className="title">Conductor Dashboard</span>
          <span className="user-name">👋 {user?.name}</span>
          <span className={`connection-status ${isConnected ? 'connected' : 'disconnected'}`}>
            {isConnected ? '🟢 Live' : '🔴 Offline'}
          </span>
        </div>
        <div className="top-bar-center">
          <span className="time">{currentTime.toLocaleTimeString()}</span>
          <span className="date">{currentTime.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</span>
        </div>
        <div className="top-bar-right">
          <button className="logout-btn" onClick={handleLogout}>🚪 Logout</button>
        </div>
      </div>

      {/* Main Content */}
      <div className="main-content">
        {/* Sidebar */}
        <div className="sidebar">
          <div className="sidebar-user">
            <div className="user-avatar">👨‍✈️</div>
            <div className="user-info">
              <span className="user-name">{user?.name}</span>
              <span className="user-role">Conductor</span>
            </div>
          </div>
          <nav className="sidebar-nav">
            <button className="nav-item active">
              <span className="nav-icon">📊</span> Dashboard
            </button>
            <button className="nav-item" onClick={() => setShowPanel(!showPanel)}>
              <span className="nav-icon">🔔</span> Notifications
              {unreadCount > 0 && <span className="nav-badge">{unreadCount}</span>}
            </button>
            <button className="nav-item">
              <span className="nav-icon">🚌</span> My Bus
            </button>
            <button className="nav-item">
              <span className="nav-icon">📋</span> Reports
            </button>
            <button className="nav-item">
              <span className="nav-icon">⚙️</span> Settings
            </button>
          </nav>
          <div className="sidebar-footer">
            <span className="version">v2.0.0</span>
          </div>
        </div>

        {/* Content Area */}
        <div className="content-area">
          {/* Stats Cards */}
          <div className="stats-cards">
            <div className="stat-card">
              <div className="stat-icon">👥</div>
              <div className="stat-info">
                <span className="stat-number">{stats.totalPassengers}</span>
                <span className="stat-label">Total Passengers</span>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-icon">🎫</div>
              <div className="stat-info">
                <span className="stat-number">{stats.activeBookings}</span>
                <span className="stat-label">Active Bookings</span>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-icon">✅</div>
              <div className="stat-info">
                <span className="stat-number">{stats.completedTrips}</span>
                <span className="stat-label">Completed Trips</span>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-icon">📅</div>
              <div className="stat-info">
                <span className="stat-number">{stats.todayBookings}</span>
                <span className="stat-label">Today's Bookings</span>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-icon">💺</div>
              <div className="stat-info">
                <span className="stat-number">{stats.availableSeats}</span>
                <span className="stat-label">Available Seats</span>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-icon">📊</div>
              <div className="stat-info">
                <span className="stat-number">{stats.occupancyRate}%</span>
                <span className="stat-label">Occupancy Rate</span>
              </div>
            </div>
          </div>

          {/* Bus Selector */}
          <div className="bus-selector">
            <label>Select Bus:</label>
            <select 
              value={selectedBus?._id || ''} 
              onChange={(e) => handleBusSelect(e.target.value)}
              className="bus-select"
            >
              {availableBuses.map(bus => (
                <option key={bus._id} value={bus._id}>
                  {bus.busNumber} - {bus.route?.routeNumber || 'No Route'} ({bus.passengerCount || 0}/{bus.capacity || 45})
                </option>
              ))}
            </select>
            <button 
              className="refresh-btn"
              onClick={() => selectedBus && fetchBusOccupancy(selectedBus._id)}
            >
              🔄 Refresh
            </button>
            <button
              className="refresh-btn"
              style={{
                background: isTrackingGPS ? '#dc2626' : '#16a34a',
                color: '#fff',
                marginLeft: 8,
              }}
              onClick={() => setIsTrackingGPS((prev) => !prev)}
            >
              {isTrackingGPS ? '⏹ Stop GPS Broadcast' : '📡 Share Live GPS'}
            </button>
            {gpsCoords && (
              <span style={{ fontSize: 12, color: '#94a3b8', marginLeft: 8 }}>
                📍 {gpsCoords.lat.toFixed(4)}, {gpsCoords.lng.toFixed(4)} ({gpsCoords.speed} km/h)
              </span>
            )}
          </div>

          {/* Bus Status Card */}
          {selectedBus && busOccupancy && (
            <div className="bus-status-card">
              <div className="bus-status-header">
                <span className="bus-number">🚌 {selectedBus.busNumber}</span>
                <span className={`bus-status ${selectedBus.status}`}>{selectedBus.status}</span>
              </div>
              <div className="bus-status-grid">
                <div className="status-item">
                  <span className="label">Capacity</span>
                  <span className="value">{busOccupancy.capacity}</span>
                </div>
                <div className="status-item">
                  <span className="label">On Board</span>
                  <span className="value">{busOccupancy.passengerCount}</span>
                </div>
                <div className="status-item">
                  <span className="label">Available</span>
                  <span className="value" style={{ color: busOccupancy.availableSeats > 0 ? '#22c55e' : '#ef4444' }}>
                    {busOccupancy.availableSeats}
                  </span>
                </div>
                <div className="status-item">
                  <span className="label">Occupancy</span>
                  <span className="value" style={{ color: getOccupancyColor(busOccupancy.occupancyPercentage) }}>
                    {busOccupancy.occupancyPercentage}%
                  </span>
                </div>
              </div>
              
              {/* Occupancy Bar */}
              <div className="occupancy-bar-container">
                <div className="occupancy-bar">
                  <div 
                    className="occupancy-fill" 
                    style={{ 
                      width: `${busOccupancy.occupancyPercentage}%`,
                      background: getOccupancyColor(busOccupancy.occupancyPercentage)
                    }}
                  />
                </div>
                <div className="occupancy-labels">
                  <span>Empty</span>
                  <span>Full</span>
                </div>
              </div>
            </div>
          )}

          {/* Boarding Form */}
          {selectedBus && (
            <div className="boarding-form">
              <h4>🎫 Passenger Boarding</h4>
              
              {boardingMessage && (
                <div className={`message ${messageType}`}>
                  {boardingMessage}
                </div>
              )}
              
              <form onSubmit={handleBoard}>
                <div className="form-row">
                  <input
                    type="text"
                    placeholder="Enter Ticket Number"
                    value={ticketNumber}
                    onChange={(e) => setTicketNumber(e.target.value)}
                    className="form-input"
                  />
                  <select 
                    value={stopId} 
                    onChange={(e) => setStopId(e.target.value)}
                    className="form-select"
                  >
                    <option value="">Select Stop</option>
                    {stops.map(stop => (
                      <option key={stop._id} value={stop._id}>
                        {stop.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-actions">
                  <button 
                    type="submit"
                    disabled={boardingLoading || !ticketNumber || !stopId}
                    className="btn-board"
                  >
                    🚍 Board Passenger
                  </button>
                  <button 
                    type="button"
                    onClick={handleExit}
                    disabled={boardingLoading || !ticketNumber || !stopId}
                    className="btn-exit"
                  >
                    🚪 Exit Passenger
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* On-Board Passengers with Ticket Details */}
          {passengers.length > 0 && (
            <div className="passengers-list">
              <h4>👥 On-Board Passengers ({passengers.length})</h4>
              <div className="passengers-grid">
                {passengers.map((p, index) => (
                  <div 
                    key={index} 
                    className="passenger-item"
                    onClick={() => handleViewPassenger(p)}
                  >
                    <span className="passenger-name">👤 {p.name}</span>
                    <span className="passenger-seat">💺 {p.seatNumber}</span>
                    <span className="passenger-view">👁️ View</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Passenger Ticket Details Modal */}
          {showPassengerDetails && selectedPassenger && (
            <div className="ticket-modal-overlay" onClick={() => setShowPassengerDetails(false)}>
              <div className="ticket-modal" onClick={(e) => e.stopPropagation()}>
                <button 
                  className="modal-close" 
                  onClick={() => setShowPassengerDetails(false)}
                >
                  ✕
                </button>
                <h3>🎫 Passenger Ticket Details</h3>
                
                <div className="ticket-details">
                  <div className="ticket-row">
                    <span className="ticket-label">Ticket Number</span>
                    <span className="ticket-value">{selectedPassenger.ticketNumber || 'N/A'}</span>
                  </div>
                  <div className="ticket-row">
                    <span className="ticket-label">Passenger Name</span>
                    <span className="ticket-value">{selectedPassenger.passengerName || selectedPassenger.name}</span>
                  </div>
                  <div className="ticket-row">
                    <span className="ticket-label">Email</span>
                    <span className="ticket-value">{selectedPassenger.passengerEmail || selectedPassenger.email}</span>
                  </div>
                  <div className="ticket-row">
                    <span className="ticket-label">Phone</span>
                    <span className="ticket-value">{selectedPassenger.passengerPhone || selectedPassenger.phone}</span>
                  </div>
                  <div className="ticket-row">
                    <span className="ticket-label">Seat Number</span>
                    <span className="ticket-value">💺 {selectedPassenger.seatNumber || 'N/A'}</span>
                  </div>
                  <div className="ticket-row">
                    <span className="ticket-label">Bus</span>
                    <span className="ticket-value">🚌 {selectedPassenger.bus?.busNumber || selectedPassenger.busNumber}</span>
                  </div>
                  <div className="ticket-row">
                    <span className="ticket-label">Route</span>
                    <span className="ticket-value">{selectedPassenger.route?.routeNumber || selectedPassenger.routeNumber}</span>
                  </div>
                  <div className="ticket-row">
                    <span className="ticket-label">Status</span>
                    <span className={`ticket-status ${selectedPassenger.status || 'active'}`}>
                      {selectedPassenger.status || 'Active'}
                    </span>
                  </div>
                  <div className="ticket-row">
                    <span className="ticket-label">Boarded At</span>
                    <span className="ticket-value">
                      {selectedPassenger.checkedInAt ? new Date(selectedPassenger.checkedInAt).toLocaleString() : 'N/A'}
                    </span>
                  </div>
                  <div className="ticket-row">
                    <span className="ticket-label">Fare</span>
                    <span className="ticket-value">Rs. {selectedPassenger.fare || selectedPassenger.amount}</span>
                  </div>
                </div>

                {selectedPassenger.qrCode && (
                  <div className="ticket-qr">
                    <img src={selectedPassenger.qrCode} alt="QR Code" />
                  </div>
                )}

                <div className="ticket-actions">
                  <button 
                    className="btn-close"
                    onClick={() => setShowPassengerDetails(false)}
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Notification Bell */}
          <div className="bell-section">
            <button className="bell-btn" onClick={() => setShowPanel(!showPanel)}>
              🔔
              {unreadCount > 0 && <span className="bell-badge">{unreadCount}</span>}
            </button>
            <span className="bell-label">
              {unreadCount > 0 ? `${unreadCount} new notifications` : 'No new notifications'}
            </span>
            <button 
              className="test-notif-btn"
              onClick={() => {
                if (socket && isConnected) {
                  socket.emit('conductor_notification', {
                    type: 'TEST',
                    ticketNumber: 'TK-TEST-' + Date.now().toString().slice(-4),
                    seatNumber: 'A' + Math.floor(Math.random() * 5 + 1),
                    passengerName: 'Test Passenger ' + Math.floor(Math.random() * 100),
                    busNumber: 'SL-00' + Math.floor(Math.random() * 5 + 1),
                    timestamp: new Date()
                  });
                  toast.success('📢 Test notification sent!');
                } else {
                  toast.error('❌ Socket not connected!');
                }
              }}
            >
              📢 Test Notification
            </button>
            <button className="refresh-btn" onClick={fetchNotifications}>
              🔄 Refresh
            </button>
          </div>

          {/* Notification Panel */}
          {showPanel && (
            <div className="notification-panel">
              <div className="panel-header">
                <h3>🔔 Notifications</h3>
                <div className="panel-actions">
                  <div className="filter-buttons">
                    <button 
                      className={`filter-btn ${filter === 'all' ? 'active' : ''}`}
                      onClick={() => setFilter('all')}
                    >
                      All ({notifications.length})
                    </button>
                    <button 
                      className={`filter-btn ${filter === 'unread' ? 'active' : ''}`}
                      onClick={() => setFilter('unread')}
                    >
                      Unread ({unreadCount})
                    </button>
                  </div>
                  {notifications.length > 0 && (
                    <>
                      <button className="panel-btn" onClick={markAllAsRead}>Mark All Read</button>
                      <button className="panel-btn danger" onClick={clearAll}>Clear All</button>
                    </>
                  )}
                  <button className="panel-close" onClick={() => setShowPanel(false)}>✕</button>
                </div>
              </div>

              <div className="panel-body">
                {filteredNotifications.length === 0 ? (
                  <div className="empty-state">
                    <span className="empty-icon">🔕</span>
                    <p>No notifications</p>
                  </div>
                ) : (
                  filteredNotifications.map((notif) => (
                    <div 
                      key={notif._id || notif.id} 
                      className={`notification-item ${notif.read ? 'read' : 'unread'}`} 
                      onClick={() => !notif.read && markAsRead(notif._id)}
                      style={{ borderLeftColor: getStatusColor(notif.type) }}
                    >
                      <div className="notif-icon">{getStatusIcon(notif.type)}</div>
                      <div className="notif-content">
                        <div className="notif-title">{notif.type?.replace(/_/g, ' ')}</div>
                        <div className="notif-details">
                          <span>🎫 {notif.data?.ticketNumber || notif.ticketNumber}</span>
                          <span>💺 {notif.data?.seatNumber || notif.seatNumber}</span>
                          <span>👤 {notif.data?.passengerName || notif.passengerName}</span>
                          <span>🚌 {notif.data?.busNumber || notif.busNumber}</span>
                        </div>
                        <div className="notif-time">
                          {notif.createdAt ? new Date(notif.createdAt).toLocaleTimeString() : new Date().toLocaleTimeString()}
                        </div>
                      </div>
                      <div className="notif-status">
                        <span className={`badge ${notif.read ? 'read' : 'unread'}`}>
                          {notif.read ? 'Read' : 'New'}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="panel-footer">
                <span>{filteredNotifications.length} notifications</span>
                <span className="unread-count">{unreadCount} unread</span>
              </div>
            </div>
          )}

          {/* Live Feed */}
          <div className="live-feed">
            <div className="feed-header">
              <h3>📡 Live Feed</h3>
              <span className="feed-count">{notifications.length} events</span>
            </div>
            {notifications.length === 0 ? (
              <div className="feed-empty">⏳ Waiting for notifications...</div>
            ) : (
              <div className="feed-items">
                {notifications.slice(0, 15).map((notif) => (
                  <div key={notif._id || notif.id} className="feed-item">
                    <span className="feed-time">
                      {notif.createdAt ? new Date(notif.createdAt).toLocaleTimeString() : new Date().toLocaleTimeString()}
                    </span>
                    <span className="feed-icon">{getStatusIcon(notif.type)}</span>
                    <span className="feed-text">
                      <strong>{notif.data?.passengerName || notif.passengerName}</strong> booked seat <strong>{notif.data?.seatNumber || notif.seatNumber}</strong>
                      <span className={`feed-status ${notif.read ? 'read' : 'unread'}`}>
                        {notif.read ? '✓ Read' : '● New'}
                      </span>
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Quick Actions */}
          <div className="quick-actions">
            <h3>⚡ Quick Actions</h3>
            <div className="action-buttons">
              <button className="action-btn" onClick={() => setShowPanel(true)}>
                🔔 View All Notifications
              </button>
              <button className="action-btn" onClick={markAllAsRead}>
                ✅ Mark All Read
              </button>
              <button className="action-btn" onClick={clearAll}>
                🗑️ Clear All
              </button>
              <button className="action-btn" onClick={fetchNotifications}>
                🔄 Refresh
              </button>
              {selectedBus && (
                <button className="action-btn" onClick={() => fetchBusOccupancy(selectedBus._id)}>
                  🚌 Update Occupancy
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ConductorDashboard;
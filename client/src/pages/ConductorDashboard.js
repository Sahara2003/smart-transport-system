import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { useNavigate } from 'react-router-dom';
import API from '../services/api';
import toast from 'react-hot-toast';
import './ConductorDashboard.css';

const ConductorDashboard = () => {
  const { user, logout, loading, updateUser } = useAuth();
  const { socket, isConnected, sendLocation } = useSocket();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isTrackingGPS, setIsTrackingGPS] = useState(false);
  const [gpsCoords, setGpsCoords] = useState(null);
  const [busTrips, setBusTrips] = useState([]);
  const [busReservations, setBusReservations] = useState([]);
  const [busReport, setBusReport] = useState(null);
  const [reportLoading, setReportLoading] = useState(false);
  const [profileName, setProfileName] = useState('');
  const [profilePhone, setProfilePhone] = useState('');
  const [profileMsg, setProfileMsg] = useState('');
  const [profileError, setProfileError] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordMsg, setPasswordMsg] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [incidentDesc, setIncidentDesc] = useState('');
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
    setProfileName(user.name || '');
    setProfilePhone(user.phone || '');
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
        _id: 'temp_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
        type: data.type || 'NEW_BOOKING',
        title: data.type === 'NEW_BOOKING' ? '🎫 New Booking' : '📢 Notification',
        message: data.passengerName
          ? `${data.passengerName} booked seat ${data.seatNumber} on bus ${data.busNumber || 'N/A'}`
          : 'New notification',
        data: data,
        read: false,
        createdAt: new Date().toISOString()
      };

      setNotifications((prev) => {
        if (
          data.ticketNumber &&
          prev.some(
            (n) =>
              n.data?.ticketNumber === data.ticketNumber &&
              n.type === (data.type || 'NEW_BOOKING')
          )
        ) {
          return prev;
        }
        const updated = [newNotif, ...prev];
        calculateStats(updated);
        return updated;
      });
      setUnreadCount((prev) => prev + 1);

      const formattedDate = data.travelDate
        ? new Date(data.travelDate).toLocaleString()
        : new Date().toLocaleString();
      const routeLabel = data.routeName || data.routeNumber || 'Assigned Route';
      const statusLabel = `${data.bookingStatus || 'confirmed'} / ${data.paymentStatus || 'paid'}`;

      toast.success(
        `🎫 ${data.passengerName || 'Passenger'} • Bus ${data.busNumber || 'N/A'} (${routeLabel}) • Seat ${data.seatNumber} • ${formattedDate} • Status: ${statusLabel}`,
        {
          duration: 9000,
          position: 'top-right'
        }
      );

      if (selectedBus?._id && (!data.busId || String(data.busId) === String(selectedBus._id))) {
        fetchBusOccupancy(selectedBus._id);
        fetchBusTripsAndReservations(selectedBus._id);
        fetchBusReport(selectedBus._id);
      }
      setTimeout(() => {
        fetchNotifications();
      }, 600);

      if ('Notification' in window && Notification.permission === 'granted') {
        new Notification('🚌 New Bus Booking!', {
          body: `${data.passengerName} booked seat ${data.seatNumber} on bus ${data.busNumber} (${routeLabel})`,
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
      const list = Array.isArray(response.data) ? response.data : [];
      setAvailableBuses(list);
      if (list.length > 0) {
        const assignedId = user?.assignedBus?._id || user?.assignedBus;
        const initialBus =
          list.find((b) => String(b._id) === String(assignedId)) || list[0];
        setSelectedBus(initialBus);
        fetchBusOccupancy(initialBus._id);
        fetchBusTripsAndReservations(initialBus._id);
        fetchBusReport(initialBus._id);
      }
    } catch (error) {
      console.error('Error fetching buses:', error);
    }
  };

  const fetchBusReport = async (busId) => {
    if (!busId) return;
    setReportLoading(true);
    try {
      const response = await API.get(`/boarding/bus-report/${busId}`);
      setBusReport(response.data);
    } catch (error) {
      console.error('Error fetching bus report:', error);
    } finally {
      setReportLoading(false);
    }
  };

  const fetchBusTripsAndReservations = async (busId) => {
    if (!busId) return;
    try {
      const [tripsRes, ticketsRes] = await Promise.all([
        API.get(`/trips?bus=${busId}`),
        API.get(`/tickets?busId=${busId}`),
      ]);
      setBusTrips(Array.isArray(tripsRes.data) ? tripsRes.data : []);
      setBusReservations(Array.isArray(ticketsRes.data) ? ticketsRes.data : []);
    } catch (error) {
      console.error('Error loading trips/reservations:', error);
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
      fetchBusTripsAndReservations(busId);
      fetchBusReport(busId);
    }
  };

  const handleTripStatusUpdate = async (tripId, status, delayMinutes = 0) => {
    try {
      await API.put(`/trips/${tripId}/status`, { status, delayMinutes });
      toast.success(`Trip updated to ${status}`);
      if (selectedBus?._id) fetchBusTripsAndReservations(selectedBus._id);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update trip');
    }
  };

  const handleStartNewTrip = async () => {
    if (!selectedBus?._id || !selectedBus?.route?._id) {
      toast.error('Selected bus must have an assigned route');
      return;
    }
    try {
      await API.post('/trips', {
        bus: selectedBus._id,
        route: selectedBus.route._id,
        conductor: user?.id,
        status: 'in-progress',
      });
      toast.success('Trip started!');
      fetchBusTripsAndReservations(selectedBus._id);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to start trip');
    }
  };

  const handleLogIncident = async (tripId) => {
    if (!incidentDesc.trim()) return;
    try {
      await API.post(`/trips/${tripId}/incident`, {
        type: 'delay',
        description: incidentDesc.trim(),
      });
      setIncidentDesc('');
      toast.success('Incident logged');
      if (selectedBus?._id) fetchBusTripsAndReservations(selectedBus._id);
    } catch (error) {
      toast.error('Failed to log incident');
    }
  };

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setProfileMsg('');
    setProfileError('');
    try {
      const res = await API.put('/auth/profile', {
        name: profileName.trim(),
        phone: profilePhone.trim(),
      });
      if (res.data?.user && updateUser) updateUser(res.data.user);
      setProfileMsg('Profile and contact details updated successfully.');
      toast.success('Profile updated');
    } catch (error) {
      const msg = error.response?.data?.message || 'Profile update failed';
      setProfileError(msg);
      toast.error(msg);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPasswordMsg('');
    setPasswordError('');

    if (!currentPassword || !newPassword) {
      setPasswordError('Please fill in both current and new password.');
      return;
    }
    if (newPassword.length < 6) {
      setPasswordError('New password must be at least 6 characters.');
      return;
    }
    if (confirmPassword && newPassword !== confirmPassword) {
      setPasswordError('New password and confirmation do not match.');
      return;
    }

    try {
      const res = await API.put('/auth/password', {
        currentPassword,
        newPassword,
      });
      setPasswordMsg(res.data?.message || 'Password changed successfully.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      toast.success('Password changed');
    } catch (error) {
      const msg = error.response?.data?.message || 'Failed to change password';
      setPasswordError(msg);
      toast.error(msg);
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
            <button
              className={`nav-item ${activeTab === 'dashboard' ? 'active' : ''}`}
              onClick={() => setActiveTab('dashboard')}
            >
              <span className="nav-icon">📊</span> Dashboard
            </button>
            <button className="nav-item" onClick={() => setShowPanel(!showPanel)}>
              <span className="nav-icon">🔔</span> Notifications
              {unreadCount > 0 && <span className="nav-badge">{unreadCount}</span>}
            </button>
            <button
              className={`nav-item ${activeTab === 'trips' ? 'active' : ''}`}
              onClick={() => setActiveTab('trips')}
            >
              <span className="nav-icon">🚌</span> My Bus & Trips
            </button>
            <button
              className={`nav-item ${activeTab === 'reservations' ? 'active' : ''}`}
              onClick={() => setActiveTab('reservations')}
            >
              <span className="nav-icon">🎫</span> Reservations ({busReservations.length})
            </button>
            <button
              className={`nav-item ${activeTab === 'reports' ? 'active' : ''}`}
              onClick={() => {
                setActiveTab('reports');
                if (selectedBus?._id) fetchBusReport(selectedBus._id);
              }}
            >
              <span className="nav-icon">📈</span> My Bus Report
            </button>
            <button
              className={`nav-item ${activeTab === 'settings' || activeTab === 'profile' ? 'active' : ''}`}
              onClick={() => setActiveTab('settings')}
            >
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
                  <button
                    type="button"
                    onClick={() => ticketNumber && fetchTicketDetails(ticketNumber)}
                    disabled={!ticketNumber}
                    className="refresh-btn"
                  >
                    🔍 Verify Ticket
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Reservations & Bookings Panel */}
          {(activeTab === 'reservations' || activeTab === 'dashboard') && selectedBus && (
            <div className="passengers-list" style={{ marginTop: 16 }}>
              <h4>🎫 Passenger Reservations & Bookings ({busReservations.length})</h4>
              {busReservations.length === 0 ? (
                <p style={{ color: '#94a3b8', fontSize: 13 }}>No bookings on this bus yet.</p>
              ) : (
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                    <thead>
                      <tr style={{ textAlign: 'left', borderBottom: '1px solid #334155', color: '#94a3b8' }}>
                        <th style={{ padding: 8 }}>Ticket</th>
                        <th style={{ padding: 8 }}>Passenger</th>
                        <th style={{ padding: 8 }}>Seat</th>
                        <th style={{ padding: 8 }}>Route Stops</th>
                        <th style={{ padding: 8 }}>Status</th>
                        <th style={{ padding: 8 }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {busReservations.slice(0, 20).map((t) => (
                        <tr key={t._id} style={{ borderBottom: '1px solid #1e293b' }}>
                          <td style={{ padding: 8, fontWeight: 600 }}>{t.ticketNumber}</td>
                          <td style={{ padding: 8 }}>{t.passengerName || t.user?.name}</td>
                          <td style={{ padding: 8 }}>💺 {t.seatNumber}</td>
                          <td style={{ padding: 8 }}>{t.fromStop?.name || 'Start'} → {t.toStop?.name || 'End'}</td>
                          <td style={{ padding: 8, textTransform: 'capitalize' }}>{t.status}</td>
                          <td style={{ padding: 8, display: 'flex', gap: 6 }}>
                            <button
                              type="button"
                              onClick={() => fetchTicketDetails(t.ticketNumber)}
                              style={{ padding: '4px 8px', borderRadius: 4, border: 'none', background: '#3b82f6', color: '#fff', cursor: 'pointer' }}
                            >
                              Verify
                            </button>
                            <button
                              type="button"
                              onClick={() => setTicketNumber(t.ticketNumber)}
                              style={{ padding: '4px 8px', borderRadius: 4, border: 'none', background: '#22c55e', color: '#fff', cursor: 'pointer' }}
                            >
                              Select
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* My Bus & Trip Management Panel */}
          {(activeTab === 'trips' || activeTab === 'dashboard') && selectedBus && (
            <div className="bus-status-card" style={{ marginTop: 16 }}>
              <div className="bus-status-header">
                <span className="bus-number">🛣️ Assigned Route & Trip Management</span>
                <button type="button" className="refresh-btn" onClick={handleStartNewTrip}>
                  ▶ Start New Trip
                </button>
              </div>
              {selectedBus.route && (
                <div style={{ marginBottom: 12, fontSize: 13 }}>
                  <strong>{selectedBus.route.routeNumber} - {selectedBus.route.name}</strong>
                  {selectedBus.route.stops?.length > 0 && (
                    <div style={{ marginTop: 6, color: '#94a3b8' }}>
                      Stops: {selectedBus.route.stops.map((s) => s.stop?.name || 'Stop').join(' → ')}
                    </div>
                  )}
                </div>
              )}
              {busTrips.length === 0 ? (
                <p style={{ color: '#94a3b8', fontSize: 13 }}>No trips logged for this bus yet.</p>
              ) : (
                <div style={{ display: 'grid', gap: 10 }}>
                  {busTrips.slice(0, 5).map((trip) => (
                    <div key={trip._id} style={{ padding: 12, borderRadius: 8, background: 'rgba(15,23,42,0.4)', border: '1px solid #334155' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                        <div>
                          <strong>{trip.route?.routeNumber || 'Route'}</strong> • Status: <span style={{ textTransform: 'capitalize' }}>{trip.status}</span>
                          {trip.delayMinutes > 0 && <span> (Delayed {trip.delayMinutes}m)</span>}
                          <div style={{ fontSize: 12, color: '#94a3b8' }}>
                            Started: {new Date(trip.startTime).toLocaleString()}
                          </div>
                        </div>
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                          <button type="button" onClick={() => handleTripStatusUpdate(trip._id, 'in-progress')} style={{ padding: '4px 8px', borderRadius: 4, border: 'none', background: '#22c55e', color: '#fff', cursor: 'pointer' }}>In Progress</button>
                          <button type="button" onClick={() => handleTripStatusUpdate(trip._id, 'delayed', 15)} style={{ padding: '4px 8px', borderRadius: 4, border: 'none', background: '#f59e0b', color: '#fff', cursor: 'pointer' }}>Delay +15m</button>
                          <button type="button" onClick={() => handleTripStatusUpdate(trip._id, 'completed')} style={{ padding: '4px 8px', borderRadius: 4, border: 'none', background: '#3b82f6', color: '#fff', cursor: 'pointer' }}>Complete</button>
                        </div>
                      </div>
                      <div style={{ marginTop: 8, display: 'flex', gap: 6 }}>
                        <input
                          type="text"
                          placeholder="Report traffic or delay incident..."
                          value={incidentDesc}
                          onChange={(e) => setIncidentDesc(e.target.value)}
                          style={{ flex: 1, padding: '6px 8px', borderRadius: 4, border: '1px solid #334155', background: '#0f172a', color: '#fff' }}
                        />
                        <button type="button" onClick={() => handleLogIncident(trip._id)} style={{ padding: '6px 10px', borderRadius: 4, border: 'none', background: '#64748b', color: '#fff', cursor: 'pointer' }}>Log Incident</button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* My Bus Report Panel */}
          {activeTab === 'reports' && (
            <div className="bus-status-card" style={{ marginTop: 16 }}>
              <div className="bus-status-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <span className="bus-number">📈 My Bus Report</span>
                {selectedBus && (
                  <button
                    type="button"
                    className="refresh-btn"
                    onClick={() => fetchBusReport(selectedBus._id)}
                    disabled={reportLoading}
                  >
                    {reportLoading ? '⏳ Loading...' : '🔄 Refresh Report'}
                  </button>
                )}
              </div>

              {!selectedBus ? (
                <p style={{ color: '#94a3b8' }}>No assigned bus selected.</p>
              ) : reportLoading && !busReport ? (
                <p style={{ color: '#94a3b8' }}>Loading bus report...</p>
              ) : (
                <>
                  <div className="stats-cards" style={{ marginBottom: 16 }}>
                    <div className="stat-card">
                      <div className="stat-icon">🚌</div>
                      <div className="stat-info">
                        <span className="stat-value">{busReport?.bus?.busNumber || selectedBus.busNumber}</span>
                        <span className="stat-label">
                          Plate: {busReport?.bus?.plateNumber || selectedBus.plateNumber || 'N/A'}
                        </span>
                      </div>
                    </div>
                    <div className="stat-card">
                      <div className="stat-icon">🛣️</div>
                      <div className="stat-info">
                        <span className="stat-value">{busReport?.route?.routeNumber || selectedBus.route?.routeNumber || 'N/A'}</span>
                        <span className="stat-label">{busReport?.route?.name || selectedBus.route?.name || 'Route'}</span>
                      </div>
                    </div>
                    <div className="stat-card">
                      <div className="stat-icon">🔄</div>
                      <div className="stat-info">
                        <span className="stat-value">
                          {busReport?.summary?.totalTrips ?? busTrips.length} ({busReport?.summary?.completedTrips ?? 0} done)
                        </span>
                        <span className="stat-label">Total / Completed Trips</span>
                      </div>
                    </div>
                    <div className="stat-card">
                      <div className="stat-icon">💺</div>
                      <div className="stat-info">
                        <span className="stat-value">{busReport?.summary?.totalBookedSeats ?? 0} / {busReport?.bus?.capacity || selectedBus.capacity || 45}</span>
                        <span className="stat-label">Booked Seats ({busReport?.summary?.passengerCount ?? 0} passengers)</span>
                      </div>
                    </div>
                  </div>

                  {/* Daily & Monthly Summary */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16, marginBottom: 20 }}>
                    <div style={{ padding: 14, borderRadius: 10, background: 'rgba(15,23,42,0.45)', border: '1px solid #334155' }}>
                      <h4 style={{ margin: '0 0 10px' }}>📅 Daily Report Breakdown</h4>
                      {(!busReport?.dailyReport || busReport.dailyReport.length === 0) ? (
                        <p style={{ color: '#94a3b8', fontSize: 13 }}>No daily activity recorded yet.</p>
                      ) : (
                        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
                          <thead>
                            <tr style={{ textAlign: 'left', color: '#94a3b8', borderBottom: '1px solid #334155' }}>
                              <th style={{ padding: 6 }}>Date</th>
                              <th style={{ padding: 6 }}>Trips</th>
                              <th style={{ padding: 6 }}>Bookings</th>
                              <th style={{ padding: 6 }}>Passengers</th>
                              <th style={{ padding: 6 }}>Revenue</th>
                            </tr>
                          </thead>
                          <tbody>
                            {busReport.dailyReport.map((row) => (
                              <tr key={row.period} style={{ borderBottom: '1px solid #1e293b' }}>
                                <td style={{ padding: 6 }}>{row.period}</td>
                                <td style={{ padding: 6 }}>{row.trips} ({row.completedTrips} done)</td>
                                <td style={{ padding: 6 }}>{row.bookings}</td>
                                <td style={{ padding: 6 }}>{row.passengers}</td>
                                <td style={{ padding: 6 }}>Rs. {Number(row.revenue || 0).toLocaleString()}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      )}
                    </div>

                    <div style={{ padding: 14, borderRadius: 10, background: 'rgba(15,23,42,0.45)', border: '1px solid #334155' }}>
                      <h4 style={{ margin: '0 0 10px' }}>🗓️ Monthly Report Breakdown</h4>
                      {(!busReport?.monthlyReport || busReport.monthlyReport.length === 0) ? (
                        <p style={{ color: '#94a3b8', fontSize: 13 }}>No monthly activity recorded yet.</p>
                      ) : (
                        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
                          <thead>
                            <tr style={{ textAlign: 'left', color: '#94a3b8', borderBottom: '1px solid #334155' }}>
                              <th style={{ padding: 6 }}>Month</th>
                              <th style={{ padding: 6 }}>Trips</th>
                              <th style={{ padding: 6 }}>Bookings</th>
                              <th style={{ padding: 6 }}>Passengers</th>
                              <th style={{ padding: 6 }}>Revenue</th>
                            </tr>
                          </thead>
                          <tbody>
                            {busReport.monthlyReport.map((row) => (
                              <tr key={row.period} style={{ borderBottom: '1px solid #1e293b' }}>
                                <td style={{ padding: 6 }}>{row.period}</td>
                                <td style={{ padding: 6 }}>{row.trips} ({row.completedTrips} done)</td>
                                <td style={{ padding: 6 }}>{row.bookings}</td>
                                <td style={{ padding: 6 }}>{row.passengers}</td>
                                <td style={{ padding: 6 }}>Rs. {Number(row.revenue || 0).toLocaleString()}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      )}
                    </div>
                  </div>

                  {/* Bus Bookings Detail Table */}
                  <div>
                    <h4 style={{ marginBottom: 10 }}>🎫 Booking Records ({busReport?.bookings?.length ?? 0})</h4>
                    {(!busReport?.bookings || busReport.bookings.length === 0) ? (
                      <p style={{ color: '#94a3b8', fontSize: 13 }}>No bookings recorded for this bus.</p>
                    ) : (
                      <div style={{ overflowX: 'auto' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                          <thead>
                            <tr style={{ textAlign: 'left', color: '#94a3b8', borderBottom: '1px solid #334155' }}>
                              <th style={{ padding: 8 }}>Ticket #</th>
                              <th style={{ padding: 8 }}>Passenger</th>
                              <th style={{ padding: 8 }}>Seat</th>
                              <th style={{ padding: 8 }}>Journey</th>
                              <th style={{ padding: 8 }}>Travel Date</th>
                              <th style={{ padding: 8 }}>Fare</th>
                              <th style={{ padding: 8 }}>Booking / Payment</th>
                            </tr>
                          </thead>
                          <tbody>
                            {busReport.bookings.map((b) => (
                              <tr key={b._id} style={{ borderBottom: '1px solid #1e293b' }}>
                                <td style={{ padding: 8, fontWeight: 600 }}>{b.ticketNumber}</td>
                                <td style={{ padding: 8 }}>{b.passengerName}</td>
                                <td style={{ padding: 8 }}>💺 {b.seatNumber}</td>
                                <td style={{ padding: 8 }}>{b.fromStop?.name || 'Start'} → {b.toStop?.name || 'End'}</td>
                                <td style={{ padding: 8 }}>{b.travelDate ? new Date(b.travelDate).toLocaleString() : 'N/A'}</td>
                                <td style={{ padding: 8 }}>Rs. {Number(b.fare || 0).toLocaleString()}</td>
                                <td style={{ padding: 8, textTransform: 'capitalize' }}>
                                  {b.status} / {b.paymentStatus || 'pending'}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          )}

          {/* Conductor Settings & Profile Panel */}
          {(activeTab === 'settings' || activeTab === 'profile') && (
            <div className="bus-status-card" style={{ marginTop: 16 }}>
              <h3>⚙️ Conductor Settings & Profile</h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 24, marginTop: 12 }}>
                {/* Profile & Contact Details */}
                <form onSubmit={handleUpdateProfile} style={{ display: 'grid', gap: 12 }}>
                  <h4 style={{ margin: 0 }}>👨‍✈️ Personal & Contact Information</h4>
                  <div>
                    <label style={{ display: 'block', fontSize: 13, marginBottom: 4 }}>Full Name</label>
                    <input
                      type="text"
                      value={profileName}
                      onChange={(e) => setProfileName(e.target.value)}
                      required
                      className="form-input"
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: 13, marginBottom: 4 }}>Contact Phone</label>
                    <input
                      type="text"
                      value={profilePhone}
                      onChange={(e) => setProfilePhone(e.target.value)}
                      placeholder="0771234567"
                      className="form-input"
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: 13, marginBottom: 4 }}>Email Address</label>
                    <input type="text" value={user?.email || ''} disabled className="form-input" />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: 13, marginBottom: 4 }}>Assigned Bus</label>
                    <input
                      type="text"
                      value={selectedBus ? `${selectedBus.busNumber}${selectedBus.plateNumber ? ` (${selectedBus.plateNumber})` : ''}` : 'Not assigned'}
                      disabled
                      className="form-input"
                    />
                  </div>
                  {profileMsg && (
                    <p style={{ margin: 0, color: '#22c55e', fontSize: 13, fontWeight: 600 }}>✅ {profileMsg}</p>
                  )}
                  {profileError && (
                    <p style={{ margin: 0, color: '#ef4444', fontSize: 13, fontWeight: 600 }}>❌ {profileError}</p>
                  )}
                  <button type="submit" className="btn-board" style={{ width: 'fit-content' }}>
                    Save Settings
                  </button>
                </form>

                {/* Password Management */}
                <form onSubmit={handleChangePassword} style={{ display: 'grid', gap: 12, alignContent: 'start' }}>
                  <h4 style={{ margin: 0 }}>🔒 Change Password</h4>
                  <div>
                    <label style={{ display: 'block', fontSize: 13, marginBottom: 4 }}>Current Password</label>
                    <input
                      type="password"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      required
                      className="form-input"
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: 13, marginBottom: 4 }}>New Password</label>
                    <input
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      minLength={6}
                      required
                      className="form-input"
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: 13, marginBottom: 4 }}>Confirm New Password</label>
                    <input
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      minLength={6}
                      required
                      className="form-input"
                    />
                  </div>
                  {passwordMsg && (
                    <p style={{ margin: 0, color: '#22c55e', fontSize: 13, fontWeight: 600 }}>✅ {passwordMsg}</p>
                  )}
                  {passwordError && (
                    <p style={{ margin: 0, color: '#ef4444', fontSize: 13, fontWeight: 600 }}>❌ {passwordError}</p>
                  )}
                  <button type="submit" className="btn-board" style={{ width: 'fit-content' }}>
                    Update Password
                  </button>
                </form>
              </div>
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
                          <span>💺 Seat {notif.data?.seatNumber || notif.seatNumber}</span>
                          <span>👤 {notif.data?.passengerName || notif.passengerName}</span>
                          <span>🚌 {notif.data?.busNumber || notif.busNumber}</span>
                          {(notif.data?.routeName || notif.data?.routeNumber) && (
                            <span>🛣️ {notif.data?.routeName || notif.data?.routeNumber}</span>
                          )}
                          {notif.data?.travelDate && (
                            <span>📅 {new Date(notif.data.travelDate).toLocaleString()}</span>
                          )}
                          {(notif.data?.bookingStatus || notif.data?.paymentStatus) && (
                            <span>
                              💳 {notif.data?.bookingStatus || 'confirmed'} / {notif.data?.paymentStatus || 'paid'}
                            </span>
                          )}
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
                      <strong>{notif.data?.passengerName || notif.passengerName}</strong> booked seat{' '}
                      <strong>{notif.data?.seatNumber || notif.seatNumber}</strong>
                      {notif.data?.busNumber ? ` on bus ${notif.data.busNumber}` : ''}
                      {notif.data?.routeName ? ` (${notif.data.routeName})` : ''}
                      {notif.data?.paymentStatus ? ` [${notif.data.bookingStatus || 'confirmed'} / ${notif.data.paymentStatus}]` : ''}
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
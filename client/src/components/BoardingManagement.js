import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import API from '../services/api';
import './BoardingManagement.css';

const BoardingManagement = ({ busId }) => {
  const { user } = useAuth();
  const { socket } = useSocket();
  const [busInfo, setBusInfo] = useState(null);
  const [ticketNumber, setTicketNumber] = useState('');
  const [stopId, setStopId] = useState('');
  const [stops, setStops] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('info');
  const [passengers, setPassengers] = useState([]);
  const [availableSeats, setAvailableSeats] = useState(0);
  const [occupancyData, setOccupancyData] = useState(null);

  useEffect(() => {
    if (busId) {
      fetchBusStatus();
      fetchStops();
    }
    
    if (socket) {
      socket.on('passenger_boarded', (data) => {
        console.log('🚍 Passenger boarded:', data);
        fetchBusStatus();
        setMessage(`✅ ${data.passengerName} boarded successfully!`);
        setMessageType('success');
      });
      
      socket.on('passenger_exited', (data) => {
        console.log('🚪 Passenger exited:', data);
        fetchBusStatus();
        setMessage(`✅ ${data.passengerName} exited successfully!`);
        setMessageType('success');
      });
      
      socket.on('seat_availability_updated', (data) => {
        console.log('💺 Seat availability updated:', data);
        setAvailableSeats(data.availableSeats);
      });
    }
    
    return () => {
      if (socket) {
        socket.off('passenger_boarded');
        socket.off('passenger_exited');
        socket.off('seat_availability_updated');
      }
    };
  }, [busId, socket]);

  const fetchBusStatus = async () => {
    try {
      const response = await API.get(`/boarding/status/${busId}`);
      setBusInfo(response.data);
      setAvailableSeats(response.data.availableSeats);
      
      // Fetch occupancy
      const occupancyRes = await API.get(`/boarding/occupancy/${busId}`);
      setOccupancyData(occupancyRes.data);
      setPassengers(occupancyRes.data.onBoardPassengers || []);
    } catch (error) {
      console.error('Error fetching bus status:', error);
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

  const handleBoard = async (e) => {
    e.preventDefault();
    if (!ticketNumber || !stopId) {
      setMessage('Please enter ticket number and select stop');
      setMessageType('error');
      return;
    }
    
    setLoading(true);
    setMessage('');
    
    try {
      const response = await API.post('/boarding/board', {
        ticketNumber,
        busId,
        stopId
      });
      
      if (response.data.success) {
        setMessage(`✅ ${response.data.message}`);
        setMessageType('success');
        setTicketNumber('');
        fetchBusStatus();
      } else {
        setMessage(`❌ ${response.data.message}`);
        setMessageType('error');
      }
    } catch (error) {
      setMessage(`❌ ${error.response?.data?.message || 'Boarding failed'}`);
      setMessageType('error');
    } finally {
      setLoading(false);
    }
  };

  const handleExit = async (e) => {
    e.preventDefault();
    if (!ticketNumber || !stopId) {
      setMessage('Please enter ticket number and select stop');
      setMessageType('error');
      return;
    }
    
    setLoading(true);
    setMessage('');
    
    try {
      const response = await API.post('/boarding/exit', {
        ticketNumber,
        busId,
        stopId
      });
      
      if (response.data.success) {
        setMessage(`✅ ${response.data.message}`);
        setMessageType('success');
        setTicketNumber('');
        fetchBusStatus();
      } else {
        setMessage(`❌ ${response.data.message}`);
        setMessageType('error');
      }
    } catch (error) {
      setMessage(`❌ ${error.response?.data?.message || 'Exit failed'}`);
      setMessageType('error');
    } finally {
      setLoading(false);
    }
  };

  const getOccupancyColor = (percentage) => {
    if (percentage < 50) return '#22c55e';
    if (percentage < 75) return '#f59e0b';
    if (percentage < 90) return '#f97316';
    return '#ef4444';
  };

  return (
    <div className="boarding-management">
      <h3>🚌 Real-Time Boarding Management</h3>
      
      {/* Bus Status */}
      {busInfo && (
        <div className="bus-status-card">
          <div className="bus-status-header">
            <span className="bus-number">🚌 {busInfo.busNumber}</span>
            <span className={`bus-status ${busInfo.status}`}>{busInfo.status}</span>
          </div>
          <div className="bus-status-grid">
            <div className="status-item">
              <span className="label">Capacity</span>
              <span className="value">{busInfo.capacity}</span>
            </div>
            <div className="status-item">
              <span className="label">Passengers</span>
              <span className="value">{busInfo.passengerCount}</span>
            </div>
            <div className="status-item">
              <span className="label">Available Seats</span>
              <span className="value" style={{ color: availableSeats > 0 ? '#22c55e' : '#ef4444' }}>
                {availableSeats}
              </span>
            </div>
            <div className="status-item">
              <span className="label">Occupancy</span>
              <span className="value" style={{ color: getOccupancyColor(busInfo.passengerCount / busInfo.capacity * 100) }}>
                {Math.round((busInfo.passengerCount / busInfo.capacity) * 100)}%
              </span>
            </div>
          </div>
          
          {/* Occupancy Bar */}
          <div className="occupancy-bar-container">
            <div className="occupancy-bar">
              <div 
                className="occupancy-fill" 
                style={{ 
                  width: `${(busInfo.passengerCount / busInfo.capacity) * 100}%`,
                  background: getOccupancyColor((busInfo.passengerCount / busInfo.capacity) * 100)
                }}
              />
            </div>
            <div className="occupancy-labels">
              <span>Empty</span>
              <span>Full</span>
            </div>
          </div>
          
          {busInfo.currentStop && (
            <div className="bus-location">
              <span>📍 Current Stop: {busInfo.currentStop.name}</span>
            </div>
          )}
        </div>
      )}
      
      {/* Message */}
      {message && (
        <div className={`message ${messageType}`}>
          {message}
        </div>
      )}
      
      {/* Boarding Form */}
      <div className="boarding-form">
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
            onClick={handleBoard}
            disabled={loading || !ticketNumber || !stopId}
            className="btn-board"
          >
            🚍 Board Passenger
          </button>
          <button 
            onClick={handleExit}
            disabled={loading || !ticketNumber || !stopId}
            className="btn-exit"
          >
            🚪 Exit Passenger
          </button>
        </div>
      </div>
      
      {/* On-Board Passengers */}
      {passengers.length > 0 && (
        <div className="passengers-list">
          <h4>👥 On-Board Passengers ({passengers.length})</h4>
          <div className="passengers-grid">
            {passengers.map((p, index) => (
              <div key={index} className="passenger-item">
                <span className="passenger-name">👤 {p.name}</span>
                <span className="passenger-seat">💺 {p.seatNumber}</span>
              </div>
            ))}
          </div>
        </div>
      )}
      
      {/* Occupancy Details */}
      {occupancyData && (
        <div className="occupancy-details">
          <h4>📊 Occupancy Details</h4>
          <div className="details-grid">
            <div className="detail-item">
              <span className="detail-label">Total Capacity</span>
              <span className="detail-value">{occupancyData.capacity}</span>
            </div>
            <div className="detail-item">
              <span className="detail-label">On Board</span>
              <span className="detail-value">{occupancyData.passengerCount}</span>
            </div>
            <div className="detail-item">
              <span className="detail-label">Available</span>
              <span className="detail-value" style={{ color: '#22c55e' }}>
                {occupancyData.availableSeats}
              </span>
            </div>
            <div className="detail-item">
              <span className="detail-label">Occupancy</span>
              <span className="detail-value" style={{ color: getOccupancyColor(occupancyData.occupancyPercentage) }}>
                {occupancyData.occupancyPercentage}%
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default BoardingManagement;
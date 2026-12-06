import React, { useState, useEffect } from 'react';
import API from '../services/api';
import './BusETA.css';

const BusETA = ({ busId, stopId }) => {
  const [eta, setEta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchETA();
    const interval = setInterval(fetchETA, 30000); // Update every 30 seconds
    return () => clearInterval(interval);
  }, [busId, stopId]);

  const fetchETA = async () => {
    try {
      setLoading(true);
      const response = await API.get(`/eta/bus/${busId}/stop/${stopId}`);
      setEta(response.data);
      setError('');
    } catch (error) {
      console.error('ETA error:', error);
      setError('ETA not available');
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status) => {
    switch(status) {
      case 'arriving': return '#22c55e';
      case 'soon': return '#f59e0b';
      default: return '#3b82f6';
    }
  };

  const getStatusText = (status) => {
    switch(status) {
      case 'arriving': return '🟢 Arriving';
      case 'soon': return '🟡 Coming Soon';
      default: return '🔵 On Time';
    }
  };

  if (loading) {
    return <div className="eta-loading">⏳ Calculating ETA...</div>;
  }

  if (error || !eta) {
    return <div className="eta-error">❌ {error || 'ETA unavailable'}</div>;
  }

  return (
    <div className="eta-container">
      <div className="eta-header">
        <span className="eta-bus">🚌 {eta.busNumber}</span>
        <span className="eta-status" style={{ color: getStatusColor(eta.status) }}>
          {getStatusText(eta.status)}
        </span>
      </div>
      
      <div className="eta-details">
        <div className="eta-row">
          <span className="eta-label">📍 Stop</span>
          <span className="eta-value">{eta.stopName}</span>
        </div>
        <div className="eta-row">
          <span className="eta-label">📏 Distance</span>
          <span className="eta-value">{eta.distance} km</span>
        </div>
        <div className="eta-row">
          <span className="eta-label">⚡ Speed</span>
          <span className="eta-value">{eta.speed} km/h</span>
        </div>
        <div className="eta-row eta-time-row">
          <span className="eta-label">⏱️ ETA</span>
          <span className="eta-value eta-time">
            {eta.etaMinutes} min
            <small> ({eta.etaTime})</small>
          </span>
        </div>
      </div>

      {/* ETA Progress Bar */}
      <div className="eta-progress">
        <div 
          className="eta-progress-fill"
          style={{ 
            width: `${Math.min(100, (eta.etaMinutes / 30) * 100)}%`,
            background: getStatusColor(eta.status)
          }}
        ></div>
      </div>
    </div>
  );
};

export default BusETA;
import React from 'react';
import './BusCapacity.css';

const BusCapacity = ({ current, capacity }) => {
  const percentage = Math.min((current / capacity) * 100, 100);
  
  const getStatus = () => {
    if (percentage < 50) return { color: '#22c55e', label: 'Low', icon: '🟢' };
    if (percentage < 70) return { color: '#f59e0b', label: 'Moderate', icon: '🟡' };
    if (percentage < 85) return { color: '#f97316', label: 'High', icon: '🟠' };
    return { color: '#ef4444', label: 'Full', icon: '🔴' };
  };

  const status = getStatus();

  return (
    <div className="capacity-container">
      <div className="capacity-header">
        <span className="capacity-label">Bus Capacity</span>
        <span className="capacity-status" style={{ color: status.color }}>
          {status.icon} {status.label}
        </span>
      </div>
      <div className="capacity-bar-container">
        <div 
          className="capacity-bar-fill"
          style={{
            width: `${percentage}%`,
            background: status.color
          }}
        />
      </div>
      <div className="capacity-details">
        <span className="capacity-current">{current}</span>
        <span className="capacity-total">/ {capacity}</span>
        <span className="capacity-percentage">{Math.round(percentage)}%</span>
      </div>
    </div>
  );
};

export default BusCapacity;
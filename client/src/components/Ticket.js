import React, { useState } from 'react';
import './Ticket.css';

const Ticket = ({ ticket, onUse, onCancel }) => {
  const [isUsed, setIsUsed] = useState(ticket.status === 'used');

  const handleUse = async () => {
    if (onUse) {
      await onUse(ticket._id);
      setIsUsed(true);
    }
  };

  return (
    <div className={`ticket ${isUsed ? 'used' : ''}`}>
      <div className="ticket-header">
        <div className="ticket-type">🎫 DIGITAL TICKET</div>
        <div className="ticket-number">{ticket.ticketNumber}</div>
      </div>
      
      <div className="ticket-body">
        <div className="ticket-route">
          <div className="ticket-stop">
            <span className="stop-icon">🚏</span>
            <span className="stop-name">{ticket.fromStop?.name || 'N/A'}</span>
          </div>
          <div className="ticket-arrow">→</div>
          <div className="ticket-stop">
            <span className="stop-icon">📍</span>
            <span className="stop-name">{ticket.toStop?.name || 'N/A'}</span>
          </div>
        </div>
        
        <div className="ticket-details">
          <div className="detail-row">
            <span className="detail-label">Bus</span>
            <span className="detail-value">{ticket.bus?.busNumber || ticket.busNumber || 'N/A'}</span>
          </div>
          <div className="detail-row">
            <span className="detail-label">Seat</span>
            <span className="detail-value">{ticket.seatNumber || 'N/A'}</span>
          </div>
          <div className="detail-row">
            <span className="detail-label">Route</span>
            <span className="detail-value">{ticket.route?.routeNumber || 'N/A'}</span>
          </div>
          <div className="detail-row">
            <span className="detail-label">Passenger</span>
            <span className="detail-value">{ticket.passengerName}</span>
          </div>
          <div className="detail-row">
            <span className="detail-label">Date</span>
            <span className="detail-value">{new Date(ticket.travelDate).toLocaleDateString()}</span>
          </div>
          <div className="detail-row">
            <span className="detail-label">Fare</span>
            <span className="detail-value">Rs. {ticket.fare}</span>
          </div>
        </div>
        
        <div className="ticket-qr">
          {ticket.qrCode ? (
            <img
              src={ticket.qrCode}
              alt={`QR code for ${ticket.ticketNumber}`}
              style={{ width: 140, height: 140, margin: '0 auto' }}
            />
          ) : (
            <div className="qr-placeholder">
              <span>📱</span>
              <p>Scan QR to validate</p>
              <p className="qr-hint">{ticket.ticketNumber}</p>
            </div>
          )}
        </div>
      </div>
      
      <div className="ticket-footer">
        <span className={`ticket-status status-${ticket.status}`}>
          {ticket.status.toUpperCase()}
        </span>
        {ticket.status === 'active' && (
          <button className="use-ticket-btn" onClick={handleUse}>
            ✅ Use Ticket
          </button>
        )}
        {['pending', 'confirmed'].includes(ticket.status) && onCancel && (
          <button
            className="use-ticket-btn"
            style={{ background: '#ef4444' }}
            onClick={() => onCancel(ticket._id)}
          >
            ❌ Cancel Booking
          </button>
        )}
      </div>
    </div>
  );
};

export default Ticket;
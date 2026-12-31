import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import API from '../services/api';
import Payment from '../components/Payment';
import Ticket from '../components/Ticket';
import './Booking.css';

const Booking = () => {
  const { user } = useAuth();
  const { socket } = useSocket();
  const locationState = useLocation().state;

  const [routes, setRoutes] = useState([]);
  const [selectedRoute, setSelectedRoute] = useState(null);
  const [fromStopId, setFromStopId] = useState('');
  const [toStopId, setToStopId] = useState('');
  const [travelDate, setTravelDate] = useState(
    () => new Date().toISOString().split('T')[0]
  );
  const [selectedBus, setSelectedBus] = useState(null);
  const [seats, setSeats] = useState([]);
  const [selectedSeat, setSelectedSeat] = useState(null);
  const [loading, setLoading] = useState(true);
  const [booking, setBooking] = useState(null);
  const [showPayment, setShowPayment] = useState(false);
  const [ticket, setTicket] = useState(null);
  const [myTickets, setMyTickets] = useState([]);
  const [myPayments, setMyPayments] = useState([]);
  const [notification, setNotification] = useState(null);
  const [paymentProcessing, setPaymentProcessing] = useState(false);
  const [availableBuses, setAvailableBuses] = useState([]);
  const [error, setError] = useState('');
  const [bookingSuccess, setBookingSuccess] = useState(false);
  const [showTicketModal, setShowTicketModal] = useState(false);

  useEffect(() => {
    fetchInitialData();
    fetchMyTickets();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!socket) return;

    const handlePassengerNotif = (data) => {
      if (data.type === 'BOOKING_CONFIRMED') {
        setNotification({
          type: 'success',
          message: `✅ Booking confirmed! Ticket: ${data.ticketNumber}`,
          ticket: data,
        });
        setShowTicketModal(true);
        fetchMyTickets();
      }
    };

    const handleSeatUpdate = (data) => {
      if (selectedBus?._id && String(data.busId) === String(selectedBus._id)) {
        fetchSeats(selectedBus._id);
      }
    };

    socket.on('passenger_notification', handlePassengerNotif);
    socket.on('seat_availability_updated', handleSeatUpdate);

    return () => {
      socket.off('passenger_notification', handlePassengerNotif);
      socket.off('seat_availability_updated', handleSeatUpdate);
    };
  }, [socket, selectedBus?._id]);

  const fetchInitialData = async () => {
    try {
      const [routesRes, busesRes] = await Promise.all([
        API.get('/routes'),
        API.get('/buses'),
      ]);
      const routesList = Array.isArray(routesRes.data) ? routesRes.data : [];
      const busesList = Array.isArray(busesRes.data) ? busesRes.data : [];
      setRoutes(routesList);
      setAvailableBuses(busesList);

      if (locationState?.routeId) {
        const pre = routesList.find((r) => r._id === locationState.routeId);
        if (pre) {
          selectRouteWithBuses(pre, busesList, locationState.fromStopId, locationState.toStopId);
        }
      }
    } catch (err) {
      console.error('Error loading booking data:', err);
      setError('Failed to load routes and buses. Please refresh.');
    } finally {
      setLoading(false);
    }
  };

  const fetchMyTickets = async () => {
    try {
      const [ticketsRes, paymentsRes] = await Promise.all([
        API.get('/tickets/my'),
        API.get('/payments'),
      ]);
      setMyTickets(Array.isArray(ticketsRes.data) ? ticketsRes.data : []);
      setMyPayments(paymentsRes.data?.transactions || []);
    } catch (err) {
      console.error('Error loading my tickets:', err);
    }
  };

  const handleCancelTicket = async (ticketId) => {
    try {
      await API.put(`/tickets/${ticketId}/cancel`);
      fetchMyTickets();
      if (selectedBus) fetchSeats(selectedBus._id);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not cancel booking');
    }
  };

  const fetchSeats = async (busId) => {
    try {
      const response = await API.get(`/bookings/seats/${busId}`);
      setSeats(response.data.seatLayout || []);
    } catch (err) {
      console.error('Error fetching seats:', err);
      setSeats([]);
      setError('Unable to load seat availability from server.');
    }
  };

  const selectRouteWithBuses = (route, busesList, preFrom, preTo) => {
    setSelectedRoute(route);
    setSelectedBus(null);
    setSelectedSeat(null);
    setSeats([]);
    setTicket(null);
    setNotification(null);
    setBooking(null);
    setShowPayment(false);
    setError('');
    setBookingSuccess(false);
    setShowTicketModal(false);

    const routeStops = route.stops || [];
    const firstId = routeStops[0]?.stop?._id || routeStops[0]?.stop || '';
    const lastId =
      routeStops[routeStops.length - 1]?.stop?._id ||
      routeStops[routeStops.length - 1]?.stop ||
      '';
    setFromStopId(preFrom || firstId);
    setToStopId(preTo || lastId);

    const matchingBuses = busesList.filter(
      (b) => b.route && (b.route._id === route._id || b.route === route._id)
    );
    if (matchingBuses.length > 0) {
      setSelectedBus(matchingBuses[0]);
      fetchSeats(matchingBuses[0]._id);
    } else {
      setError('No active bus assigned to this route yet.');
    }
  };

  const handleRouteSelect = (route) => {
    selectRouteWithBuses(route, availableBuses);
  };

  const handleBusChange = (busId) => {
    const bus = availableBuses.find((b) => b._id === busId);
    setSelectedBus(bus || null);
    setSelectedSeat(null);
    if (bus) fetchSeats(bus._id);
  };

  const handleSeatSelect = (seat) => {
    if (seat.status === 'available') {
      setSelectedSeat(seat.seatNumber);
      setError('');
    } else if (seat.status === 'booked') {
      setError('This seat is already booked');
    } else if (seat.status === 'occupied') {
      setError('This seat is currently occupied');
    }
  };

  const calculateFare = () => {
    if (!selectedRoute) return 200;
    const stops = selectedRoute.stops || [];
    if (stops.length < 2 || !fromStopId || !toStopId) {
      return selectedRoute.fare || 200;
    }
    const fromIndex = stops.findIndex(
      (s) => String(s.stop?._id || s.stop) === String(fromStopId)
    );
    const toIndex = stops.findIndex(
      (s) => String(s.stop?._id || s.stop) === String(toStopId)
    );
    if (fromIndex === -1 || toIndex === -1 || fromIndex === toIndex) {
      return selectedRoute.fare || 200;
    }
    const stopsBetween = Math.abs(toIndex - fromIndex);
    const distancePerStop = (selectedRoute.distance || 40) / stops.length;
    return Math.round(30 + stopsBetween * distancePerStop * 10);
  };

  const handleBook = async () => {
    if (!selectedSeat) {
      setError('Please select a seat first');
      return;
    }
    if (!selectedBus) {
      setError('No bus available for this route');
      return;
    }
    if (!fromStopId || !toStopId || fromStopId === toStopId) {
      setError('Please select different boarding and destination stops');
      return;
    }

    setPaymentProcessing(true);
    setNotification(null);
    setError('');

    try {
      const bookResponse = await API.post('/bookings/book', {
        routeId: selectedRoute._id,
        busId: selectedBus._id,
        fromStopId,
        toStopId,
        seatNumber: selectedSeat,
        travelDate: travelDate ? new Date(travelDate) : new Date(),
        passengerPhone: user?.phone || '0770000000',
      });

      if (bookResponse.data.success) {
        setBooking(bookResponse.data);
        setShowPayment(true);
        fetchSeats(selectedBus._id);
      } else {
        setError(bookResponse.data.message || 'Booking failed. Please try again.');
      }
    } catch (err) {
      console.error('❌ Booking error:', err);
      setError(
        err.response?.data?.message || 'Booking failed. Please try again.'
      );
      if (selectedBus) fetchSeats(selectedBus._id);
    } finally {
      setPaymentProcessing(false);
    }
  };

  const handlePaymentSuccess = async (paymentIntent) => {
    try {
      const confirmResponse = await API.post('/bookings/confirm-payment', {
        paymentIntentId: paymentIntent.id,
        ticketId: booking.ticket._id,
      });

      if (confirmResponse.data.success) {
        const ticketData = confirmResponse.data.ticket;
        setTicket(ticketData);
        setShowPayment(false);
        setBookingSuccess(true);
        setShowTicketModal(true);
        setNotification({
          type: 'success',
          message: `✅ Ticket ${ticketData.ticketNumber} confirmed!`,
          ticket: ticketData,
        });
        if (selectedBus) fetchSeats(selectedBus._id);
        fetchMyTickets();
      }
    } catch (err) {
      console.error('❌ Payment confirmation error:', err);
      setError(
        err.response?.data?.message || 'Payment confirmation failed'
      );
    }
  };

  const handlePaymentCancel = async () => {
    if (booking?.ticket?._id) {
      try {
        await API.post('/bookings/cancel-pending', {
          ticketId: booking.ticket._id,
        });
      } catch (err) {
        console.error('Error releasing pending seat:', err);
      }
    }
    setShowPayment(false);
    setBooking(null);
    if (selectedBus) fetchSeats(selectedBus._id);
  };

  const handleViewTicket = () => {
    setShowTicketModal(true);
    if (ticket) {
      setNotification({
        type: 'success',
        message: `🎫 Ticket ${ticket.ticketNumber}`,
        ticket,
      });
    }
  };

  const handleCloseTicket = () => {
    setShowTicketModal(false);
    setNotification(null);
  };

  const getStatusBadge = (status) => {
    const badges = {
      pending: '🟡 Pending',
      confirmed: '🟢 Confirmed',
      'checked-in': '🔵 On Board',
      used: '⚪ Completed',
      cancelled: '🔴 Cancelled',
    };
    return badges[status] || status;
  };

  const routeBuses = selectedRoute
    ? availableBuses.filter(
        (b) =>
          b.route &&
          (b.route._id === selectedRoute._id || b.route === selectedRoute._id)
      )
    : [];

  if (loading) return <div className="booking-loading">Loading routes...</div>;

  return (
    <div className="booking-page">
      <div className="booking-container">
        <h1>🎫 Book a Seat</h1>
        <p className="booking-subtitle">Select your route, stops, and reserve a seat</p>

        {error && (
          <div className="booking-error">
            <span className="error-icon">❌</span>
            <span className="error-message">{error}</span>
          </div>
        )}

        {/* Ticket Modal */}
        {showTicketModal && notification && notification.ticket && (
          <div className="ticket-modal-overlay">
            <div className="ticket-modal">
              <div className="ticket-modal-header">
                <span className="modal-title">🎫 Ticket Details</span>
                <button className="modal-close" onClick={handleCloseTicket}>
                  ✕
                </button>
              </div>
              <div className="ticket-modal-body">
                <div className="ticket-number-large">
                  {notification.ticket.ticketNumber}
                </div>
                <div className="ticket-info-grid">
                  <div className="ticket-info-item">
                    <span className="info-label">Passenger</span>
                    <span className="info-value">
                      {notification.ticket.passengerName || user?.name}
                    </span>
                  </div>
                  <div className="ticket-info-item">
                    <span className="info-label">Seat</span>
                    <span className="info-value">
                      💺 {notification.ticket.seatNumber}
                    </span>
                  </div>
                  <div className="ticket-info-item">
                    <span className="info-label">Bus</span>
                    <span className="info-value">
                      🚌 {notification.ticket.bus?.busNumber || 'N/A'}
                    </span>
                  </div>
                  <div className="ticket-info-item">
                    <span className="info-label">Route</span>
                    <span className="info-value">
                      {notification.ticket.route?.routeNumber || 'N/A'}
                    </span>
                  </div>
                  <div className="ticket-info-item">
                    <span className="info-label">Fare</span>
                    <span className="info-value">
                      Rs. {notification.ticket.fare || calculateFare()}
                    </span>
                  </div>
                  <div className="ticket-info-item">
                    <span className="info-label">Status</span>
                    <span className="info-value">
                      {getStatusBadge(notification.ticket.status)}
                    </span>
                  </div>
                </div>
                {notification.ticket.qrCode && (
                  <div className="ticket-qr-container">
                    <img
                      src={notification.ticket.qrCode}
                      alt="QR Code"
                      className="ticket-qr-image"
                    />
                    <p className="qr-scan-hint">Scan to validate</p>
                  </div>
                )}
              </div>
              <div className="ticket-modal-footer">
                <button className="close-modal-btn" onClick={handleCloseTicket}>
                  Close Ticket
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Step 1: Select Route */}
        <div className="step-section">
          <h3>Step 1: Select Route</h3>
          <div className="route-grid">
            {routes.map((route) => (
              <div
                key={route._id}
                className={`route-card ${
                  selectedRoute?._id === route._id ? 'selected' : ''
                }`}
                onClick={() => handleRouteSelect(route)}
              >
                <div className="route-number">{route.routeNumber}</div>
                <div className="route-name">{route.name}</div>
                <div className="route-details">
                  <span>🚏 {route.stops?.length || 0} stops</span>
                  <span className="route-fare">Rs. {route.fare || '200'}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Stop & Bus Selector */}
        {selectedRoute && (
          <div className="step-section">
            <h3>Step 2: Select Stops & Bus</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
              <div>
                <label style={{ display: 'block', fontSize: 13, marginBottom: 6 }}>
                  From Stop
                </label>
                <select
                  value={fromStopId}
                  onChange={(e) => setFromStopId(e.target.value)}
                  className="form-select"
                  style={{ width: '100%', padding: 10, borderRadius: 8 }}
                >
                  {(selectedRoute.stops || []).map((s) => {
                    const id = s.stop?._id || s.stop;
                    const name = s.stop?.name || 'Stop';
                    return (
                      <option key={id} value={id}>
                        {name}
                      </option>
                    );
                  })}
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 13, marginBottom: 6 }}>
                  To Stop
                </label>
                <select
                  value={toStopId}
                  onChange={(e) => setToStopId(e.target.value)}
                  className="form-select"
                  style={{ width: '100%', padding: 10, borderRadius: 8 }}
                >
                  {(selectedRoute.stops || []).map((s) => {
                    const id = s.stop?._id || s.stop;
                    const name = s.stop?.name || 'Stop';
                    return (
                      <option key={id} value={id}>
                        {name}
                      </option>
                    );
                  })}
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 13, marginBottom: 6 }}>
                  Travel Date
                </label>
                <input
                  type="date"
                  value={travelDate}
                  min={new Date().toISOString().split('T')[0]}
                  onChange={(e) => setTravelDate(e.target.value)}
                  style={{ width: '100%', padding: 10, borderRadius: 8, border: '1px solid #cbd5e1' }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 13, marginBottom: 6 }}>
                  Bus
                </label>
                <select
                  value={selectedBus?._id || ''}
                  onChange={(e) => handleBusChange(e.target.value)}
                  className="form-select"
                  style={{ width: '100%', padding: 10, borderRadius: 8 }}
                >
                  {routeBuses.length === 0 && (
                    <option value="">No buses on this route</option>
                  )}
                  {routeBuses.map((bus) => (
                    <option key={bus._id} value={bus._id}>
                      {bus.busNumber} ({bus.status})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        )}

        {/* Price Summary */}
        {selectedRoute && (
          <div className="price-summary">
            <div className="price-header">
              <span className="price-title">💰 Fare Details</span>
            </div>
            <div className="price-details">
              <div className="price-row">
                <span className="price-label">Route</span>
                <span className="price-value">
                  {selectedRoute.routeNumber} - {selectedRoute.name}
                </span>
              </div>
              <div className="price-row">
                <span className="price-label">Calculated Fare</span>
                <span className="price-value">Rs. {calculateFare()}</span>
              </div>
              {selectedSeat && (
                <div className="price-row">
                  <span className="price-label">Seat</span>
                  <span className="price-value">{selectedSeat}</span>
                </div>
              )}
              <div className="price-row total">
                <span className="price-label">Total Amount</span>
                <span className="price-value">Rs. {calculateFare()}</span>
              </div>
            </div>
          </div>
        )}

        {/* Step 3: Select Seat */}
        {selectedRoute && selectedBus && (
          <div className="step-section">
            <h3>Step 3: Select Seat</h3>
            <div className="seat-legend">
              <span>
                <span className="legend-dot available"></span> Available
              </span>
              <span>
                <span className="legend-dot booked"></span> Booked
              </span>
              <span>
                <span className="legend-dot occupied"></span> Occupied
              </span>
              <span>
                <span className="legend-dot selected"></span> Selected
              </span>
            </div>
            <div className="seat-grid">
              {seats.length > 0 ? (
                seats.flat().map((seat, index) => {
                  let seatClass = 'seat ';
                  if (seat.status === 'available') seatClass += 'available';
                  else if (seat.status === 'booked') seatClass += 'booked';
                  else if (seat.status === 'occupied') seatClass += 'occupied';
                  if (selectedSeat === seat.seatNumber) seatClass += ' selected';

                  return (
                    <div
                      key={seat.seatNumber || index}
                      className={seatClass}
                      onClick={() => handleSeatSelect(seat)}
                    >
                      {seat.seatNumber}
                    </div>
                  );
                })
              ) : (
                <div className="no-seats">No seats available</div>
              )}
            </div>
            <div className="seat-info">
              {selectedSeat ? (
                <span className="seat-selected">
                  ✅ Selected: Seat {selectedSeat}
                </span>
              ) : (
                <span className="seat-hint">
                  👆 Click on an available seat to select
                </span>
              )}
            </div>
          </div>
        )}

        {/* Bus Info */}
        {selectedBus && selectedRoute && (
          <div className="bus-info">
            <span className="bus-label">🚌 Bus:</span>
            <span className="bus-number">{selectedBus.busNumber}</span>
            <span className="bus-status">({selectedBus.status})</span>
            <span className="bus-capacity">
              Capacity: {selectedBus.passengerCount || 0}/
              {selectedBus.capacity || 45}
            </span>
          </div>
        )}

        {/* Book Button */}
        {selectedSeat && !ticket && !bookingSuccess && (
          <button
            className="book-btn"
            onClick={handleBook}
            disabled={paymentProcessing}
          >
            {paymentProcessing
              ? '⏳ Processing...'
              : `🎫 Book Seat ${selectedSeat} - Rs. ${calculateFare()}`}
          </button>
        )}

        {/* Booking Complete */}
        {bookingSuccess && ticket && (
          <div className="booking-complete">
            <div className="complete-icon">✅</div>
            <h3>Booking Complete!</h3>
            <p>Your seat has been booked successfully.</p>
            <p>
              <strong>Ticket:</strong> {ticket.ticketNumber}
            </p>
            <p>
              <strong>Seat:</strong> {ticket.seatNumber}
            </p>
            <p>
              <strong>Bus:</strong> {ticket.bus?.busNumber || 'N/A'}
            </p>
            <button className="view-ticket-btn" onClick={handleViewTicket}>
              View Ticket Details
            </button>
          </div>
        )}

        {/* My Tickets List */}
        {myTickets.length > 0 && (
          <div className="step-section" style={{ marginTop: 32 }}>
            <h3>🎟️ My Tickets ({myTickets.length})</h3>
            <div style={{ display: 'grid', gap: 16 }}>
              {myTickets.slice(0, 10).map((t) => (
                <Ticket key={t._id} ticket={t} onCancel={handleCancelTicket} />
              ))}
            </div>
          </div>
        )}

        {/* Payment History */}
        {myPayments.length > 0 && (
          <div className="step-section" style={{ marginTop: 24 }}>
            <h3>💳 Payment History ({myPayments.length})</h3>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
                <thead>
                  <tr style={{ background: '#f8fafc', textAlign: 'left' }}>
                    <th style={{ padding: 8 }}>Ticket</th>
                    <th style={{ padding: 8 }}>Amount</th>
                    <th style={{ padding: 8 }}>Method</th>
                    <th style={{ padding: 8 }}>Status</th>
                    <th style={{ padding: 8 }}>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {myPayments.slice(0, 10).map((p) => (
                    <tr key={p._id} style={{ borderTop: '1px solid #e2e8f0' }}>
                      <td style={{ padding: 8 }}>{p.ticket?.ticketNumber || p._id.slice(-8)}</td>
                      <td style={{ padding: 8 }}>Rs. {p.amount}</td>
                      <td style={{ padding: 8, textTransform: 'capitalize' }}>{p.method}</td>
                      <td style={{ padding: 8, textTransform: 'capitalize' }}>{p.status}</td>
                      <td style={{ padding: 8 }}>{new Date(p.createdAt).toLocaleDateString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Payment Modal */}
      {showPayment && booking && (
        <Payment
          ticketId={booking.ticket._id}
          amount={booking.ticket.fare || calculateFare()}
          bookingDetails={{
            ticketNumber: booking.ticket.ticketNumber,
            passengerName: booking.ticket.passengerName || user?.name,
            busNumber: selectedBus?.busNumber || booking.ticket.bus?.busNumber,
            routeName: selectedRoute
              ? `${selectedRoute.routeNumber} - ${selectedRoute.name}`
              : booking.ticket.route?.name,
            fromStop:
              booking.ticket.fromStop?.name ||
              selectedRoute?.stops?.find(
                (s) => String(s.stop?._id || s.stop) === String(fromStopId)
              )?.stop?.name ||
              '',
            toStop:
              booking.ticket.toStop?.name ||
              selectedRoute?.stops?.find(
                (s) => String(s.stop?._id || s.stop) === String(toStopId)
              )?.stop?.name ||
              '',
            seatNumber: booking.ticket.seatNumber || selectedSeat,
            travelDate: booking.ticket.travelDate || travelDate,
            status: booking.ticket.status || 'pending',
          }}
          onSuccess={handlePaymentSuccess}
          onCancel={handlePaymentCancel}
        />
      )}
    </div>
  );
};

export default Booking;

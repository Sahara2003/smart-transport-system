import React, { useState, useEffect } from 'react';
import { Search, Eye, X } from 'lucide-react';
import API from '../../services/api';

const BookingManagement = () => {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedBooking, setSelectedBooking] = useState(null);

  useEffect(() => {
    fetchBookings();
  }, []);

  const fetchBookings = async () => {
    try {
      const res = await API.get('/tickets');
      setBookings(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error('Error loading bookings:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (id, status) => {
    try {
      await API.put(`/tickets/${id}/status`, { status });
      setBookings((prev) =>
        prev.map((b) => (b._id === id ? { ...b, status } : b))
      );
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update booking status');
    }
  };

  const filtered = bookings.filter((b) => {
    const q = searchTerm.toLowerCase();
    const matchesSearch =
      (b.ticketNumber || '').toLowerCase().includes(q) ||
      (b.passengerName || '').toLowerCase().includes(q) ||
      (b.bus?.busNumber || '').toLowerCase().includes(q);
    const matchesStatus = statusFilter === 'all' || b.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-800 dark:text-white">
          Booking Management
        </h1>
        <p className="text-sm text-gray-500">
          View, search, and manage passenger reservations
        </p>
      </div>

      <div className="flex flex-col sm:flex-row gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            placeholder="Search by ticket number, passenger, or bus..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-4 py-2 border border-gray-200 rounded-lg"
        >
          <option value="all">All Status</option>
          <option value="pending">Pending</option>
          <option value="confirmed">Confirmed</option>
          <option value="checked-in">Checked In</option>
          <option value="used">Used</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Ticket</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Passenger</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Bus / Seat</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Route</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Fare</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {loading ? (
              <tr><td colSpan="7" className="p-6 text-center text-gray-500">Loading bookings...</td></tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan="7" className="p-6 text-center text-gray-500">No bookings found</td></tr>
            ) : (
              filtered.map((b) => (
                <tr key={b._id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 text-sm font-semibold text-blue-600">{b.ticketNumber}</td>
                  <td className="px-4 py-3 text-sm text-gray-800">{b.passengerName || b.user?.name}</td>
                  <td className="px-4 py-3 text-sm text-gray-600">{b.bus?.busNumber || 'N/A'} • {b.seatNumber}</td>
                  <td className="px-4 py-3 text-sm text-gray-600">{b.route?.routeNumber || 'N/A'}</td>
                  <td className="px-4 py-3 text-sm font-medium">Rs. {b.fare}</td>
                  <td className="px-4 py-3">
                    <select
                      value={b.status}
                      onChange={(e) => handleStatusChange(b._id, e.target.value)}
                      className="px-2 py-1 border rounded text-xs"
                    >
                      <option value="pending">pending</option>
                      <option value="confirmed">confirmed</option>
                      <option value="checked-in">checked-in</option>
                      <option value="used">used</option>
                      <option value="cancelled">cancelled</option>
                    </select>
                  </td>
                  <td className="px-4 py-3">
                    <button onClick={() => setSelectedBooking(b)} className="p-1.5 text-blue-600 hover:bg-blue-50 rounded">
                      <Eye className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {selectedBooking && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-lg w-full max-w-md p-6 space-y-3">
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-bold">Booking {selectedBooking.ticketNumber}</h3>
              <button onClick={() => setSelectedBooking(null)}><X className="w-5 h-5" /></button>
            </div>
            <div className="text-sm space-y-1">
              <p><strong>Passenger:</strong> {selectedBooking.passengerName} ({selectedBooking.passengerEmail})</p>
              <p><strong>Phone:</strong> {selectedBooking.passengerPhone}</p>
              <p><strong>Bus / Seat:</strong> {selectedBooking.bus?.busNumber} • {selectedBooking.seatNumber}</p>
              <p><strong>Route:</strong> {selectedBooking.route?.routeNumber} ({selectedBooking.fromStop?.name} → {selectedBooking.toStop?.name})</p>
              <p><strong>Fare:</strong> Rs. {selectedBooking.fare}</p>
              <p><strong>Payment Status:</strong> {selectedBooking.paymentStatus || 'N/A'}</p>
              <p><strong>Travel Date:</strong> {new Date(selectedBooking.travelDate).toLocaleDateString()}</p>
            </div>
            {selectedBooking.qrCode && (
              <img src={selectedBooking.qrCode} alt="Ticket QR" className="w-32 h-32 mx-auto" />
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default BookingManagement;

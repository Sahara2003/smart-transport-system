// client/src/components/admin/RecentBookingsTable.js
import React from 'react';

const RecentBookingsTable = ({ bookings = [] }) => {
  const getStatusBadge = (status) => {
    const badges = {
      confirmed: 'bg-green-100 text-green-800',
      'checked-in': 'bg-blue-100 text-blue-800',
      used: 'bg-gray-100 text-gray-800',
      pending: 'bg-yellow-100 text-yellow-800',
      cancelled: 'bg-red-100 text-red-800',
    };
    return badges[status] || 'bg-gray-100 text-gray-800';
  };

  if (!bookings || bookings.length === 0) {
    return (
      <p className="text-sm text-gray-500 py-4 text-center">
        No bookings found yet.
      </p>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead className="bg-gray-50">
          <tr>
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
              Ticket
            </th>
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
              Passenger
            </th>
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
              Route
            </th>
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
              Bus
            </th>
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
              Fare
            </th>
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
              Status
            </th>
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
              Date
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-200">
          {bookings.map((booking) => (
            <tr key={booking._id} className="hover:bg-gray-50 transition-colors">
              <td className="px-4 py-3 text-sm font-medium text-blue-600">
                {booking.ticketNumber}
              </td>
              <td className="px-4 py-3 text-sm text-gray-800">
                {booking.passengerName || booking.user?.name || 'Passenger'}
              </td>
              <td className="px-4 py-3 text-sm text-gray-600">
                {booking.route?.routeNumber || 'N/A'}
              </td>
              <td className="px-4 py-3 text-sm text-gray-600">
                {booking.bus?.busNumber || 'N/A'}
              </td>
              <td className="px-4 py-3 text-sm font-medium text-gray-800">
                Rs. {booking.fare}
              </td>
              <td className="px-4 py-3">
                <span
                  className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusBadge(
                    booking.status
                  )}`}
                >
                  {booking.status}
                </span>
              </td>
              <td className="px-4 py-3 text-sm text-gray-500">
                {new Date(booking.createdAt).toLocaleDateString()}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default RecentBookingsTable;

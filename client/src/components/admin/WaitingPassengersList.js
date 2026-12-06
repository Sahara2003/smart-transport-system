import React from 'react';
import { Users, MapPin } from 'lucide-react';

const WaitingPassengersList = ({ passengers = [] }) => {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-semibold text-gray-800 dark:text-white">
          Waiting Passengers
        </h3>
        <span className="text-xs px-2 py-1 rounded-full bg-blue-100 text-blue-700 font-medium">
          {passengers.length}
        </span>
      </div>
      {passengers.length === 0 ? (
        <p className="text-sm text-gray-500">
          No passengers currently waiting for boarding.
        </p>
      ) : (
        <div className="space-y-2">
          {passengers.slice(0, 6).map((ticket) => (
            <div
              key={ticket._id}
              className="flex items-center justify-between p-3 rounded-lg bg-gray-50 dark:bg-gray-700/50 border border-gray-200 dark:border-gray-600"
            >
              <div className="flex items-center gap-3">
                <Users className="w-4 h-4 text-blue-600" />
                <div>
                  <p className="text-sm font-medium text-gray-800 dark:text-white">
                    {ticket.passengerName || ticket.user?.name || 'Passenger'}
                  </p>
                  <p className="text-xs text-gray-500 flex items-center gap-1">
                    <MapPin className="w-3 h-3" />
                    {ticket.fromStop?.name || 'Stop'} • Seat {ticket.seatNumber}
                  </p>
                </div>
              </div>
              <span className="text-xs font-medium text-gray-600 dark:text-gray-300">
                {ticket.bus?.busNumber || 'Bus'}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default WaitingPassengersList;

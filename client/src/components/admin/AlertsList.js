// components/admin/AlertsList.js
import React, { useState, useEffect } from 'react';
import { AlertCircle, CheckCircle, Clock } from 'lucide-react';
import API from '../../services/api';

const AlertsList = () => {
  const [alerts, setAlerts] = useState([]);

  useEffect(() => {
    const fetchAlerts = async () => {
      try {
        const res = await API.get('/notifications');
        const list = res.data?.notifications || [];
        setAlerts(list.slice(0, 5));
      } catch (err) {
        console.error('Error loading alerts:', err);
      }
    };
    fetchAlerts();
  }, []);

  const getAlertStyle = (type) => {
    if (type === 'DELAY' || type === 'CANCELLATION') {
      return 'bg-yellow-50 dark:bg-yellow-900/20 text-yellow-700 border-yellow-200';
    }
    if (type === 'PASSENGER_CHECKED_IN') {
      return 'bg-green-50 dark:bg-green-900/20 text-green-700 border-green-200';
    }
    return 'bg-blue-50 dark:bg-blue-900/20 text-blue-700 border-blue-200';
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-semibold text-gray-800 dark:text-white">
          Recent Alerts
        </h3>
      </div>
      {alerts.length === 0 ? (
        <p className="text-sm text-gray-500">No recent alerts.</p>
      ) : (
        <div className="space-y-2">
          {alerts.map((alert) => (
            <div
              key={alert._id}
              className={`flex items-center justify-between p-3 rounded-lg border ${getAlertStyle(
                alert.type
              )}`}
            >
              <div className="flex items-center gap-3">
                {alert.type === 'DELAY' || alert.type === 'CANCELLATION' ? (
                  <AlertCircle className="w-5 h-5" />
                ) : alert.type === 'PASSENGER_CHECKED_IN' ? (
                  <CheckCircle className="w-5 h-5" />
                ) : (
                  <Clock className="w-5 h-5" />
                )}
                <div>
                  <p className="text-sm font-medium">{alert.title || alert.message}</p>
                  <span className="text-xs opacity-75">
                    {new Date(alert.createdAt).toLocaleTimeString()}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default AlertsList;

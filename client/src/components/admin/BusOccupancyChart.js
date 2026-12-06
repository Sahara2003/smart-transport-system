// client/src/components/admin/BusOccupancyChart.js
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
  Legend,
  ReferenceLine,
} from 'recharts';
import {
  Bus,
  AlertTriangle,
  RefreshCw,
  Download,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { useSocket } from '../../context/SocketContext';
import API from '../../services/api';

const BusOccupancyChart = () => {
  const { socket } = useSocket();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState([]);
  const [expanded, setExpanded] = useState(false);

  const loadBusOccupancy = useCallback(async () => {
    try {
      const res = await API.get('/buses');
      const buses = Array.isArray(res.data) ? res.data : [];
      const mapped = buses.map((bus) => {
        const capacity = bus.capacity || 45;
        const passengers = bus.passengerCount || 0;
        const occupancy = Math.round((passengers / capacity) * 100);
        return {
          bus: bus.busNumber,
          busId: bus._id,
          occupancy,
          capacity,
          passengers,
          route: bus.route?.routeNumber || 'N/A',
          status: occupancy >= 85 ? 'overcrowded' : bus.status || 'available',
          location: bus.currentStop?.name || 'En route',
        };
      });
      setData(mapped);
    } catch (error) {
      console.error('Error loading bus occupancy chart:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBusOccupancy();
  }, [loadBusOccupancy]);

  useEffect(() => {
    if (!socket) return;

    const handleOccupancy = (update) => {
      setData((prevData) =>
        prevData.map((item) => {
          if (String(item.busId) !== String(update.busId)) return item;
          const passengers =
            update.passengers !== undefined
              ? update.passengers
              : update.totalPassengers ?? item.passengers;
          const capacity = update.capacity || item.capacity || 45;
          const occupancy =
            update.occupancy !== undefined
              ? update.occupancy
              : Math.round((passengers / capacity) * 100);
          return {
            ...item,
            occupancy,
            passengers,
            status: occupancy >= 85 ? 'overcrowded' : update.status || item.status,
          };
        })
      );
    };

    socket.on('bus-occupancy-update', handleOccupancy);
    socket.on('passenger_boarded', handleOccupancy);
    socket.on('passenger_exited', handleOccupancy);

    return () => {
      socket.off('bus-occupancy-update', handleOccupancy);
      socket.off('passenger_boarded', handleOccupancy);
      socket.off('passenger_exited', handleOccupancy);
    };
  }, [socket]);

  const processedData = useMemo(() => {
    return [...data].sort((a, b) => b.occupancy - a.occupancy);
  }, [data]);

  const getColor = (occupancy, status) => {
    if (status === 'overcrowded' || occupancy > 85) return '#ef4444';
    if (occupancy > 70) return '#f59e0b';
    if (occupancy > 50) return '#3b82f6';
    return '#22c55e';
  };

  const getAverageOccupancy = () => {
    if (data.length === 0) return 0;
    return Math.round(
      data.reduce((sum, item) => sum + item.occupancy, 0) / data.length
    );
  };

  const getOvercrowdedCount = () =>
    data.filter((item) => item.occupancy > 85).length;

  const getOnTimeCount = () =>
    data.filter((item) => item.status !== 'delayed' && item.status !== 'offline')
      .length;

  const handleExport = () => {
    const headers = ['Bus', 'Occupancy', 'Passengers', 'Capacity', 'Route', 'Status'];
    const csvData = data.map((item) => [
      item.bus,
      `${item.occupancy}%`,
      item.passengers,
      item.capacity,
      item.route,
      item.status,
    ]);
    const csv = [headers.join(','), ...csvData.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'bus-occupancy-data.csv';
    a.click();
    window.URL.revokeObjectURL(url);
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-4 md:p-6 transition-all">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-4">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
            <Bus className="w-5 h-5 text-blue-600 dark:text-blue-400" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-gray-800 dark:text-white">
              Bus Occupancy
            </h3>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Live fleet capacity monitoring
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-3 px-3 py-1 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
            <div className="text-center">
              <p className="text-xs text-gray-500 dark:text-gray-400">Average</p>
              <p className="text-sm font-bold text-gray-800 dark:text-white">
                {loading ? '--' : `${getAverageOccupancy()}%`}
              </p>
            </div>
            <div className="w-px h-8 bg-gray-200 dark:bg-gray-600" />
            <div className="text-center">
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Overcrowded
              </p>
              <p className="text-sm font-bold text-red-600 dark:text-red-400">
                {loading ? '--' : getOvercrowdedCount()}
              </p>
            </div>
            <div className="w-px h-8 bg-gray-200 dark:bg-gray-600" />
            <div className="text-center">
              <p className="text-xs text-gray-500 dark:text-gray-400">Active</p>
              <p className="text-sm font-bold text-green-600 dark:text-green-400">
                {loading ? '--' : getOnTimeCount()}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={loadBusOccupancy}
              className="p-2 rounded-lg text-blue-600 hover:bg-blue-50 transition-colors"
              title="Refresh"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
            <button
              onClick={handleExport}
              className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
              title="Export data"
            >
              <Download className="w-4 h-4 text-gray-500 dark:text-gray-400" />
            </button>
            <button
              onClick={() => setExpanded(!expanded)}
              className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
            >
              {expanded ? (
                <ChevronUp className="w-4 h-4 text-gray-500 dark:text-gray-400" />
              ) : (
                <ChevronDown className="w-4 h-4 text-gray-500 dark:text-gray-400" />
              )}
            </button>
          </div>
        </div>
      </div>

      <div className={`transition-all duration-300 ${expanded ? 'h-96' : 'h-64'}`}>
        {loading ? (
          <div className="flex items-center justify-center h-full text-sm text-gray-500">
            Loading occupancy data...
          </div>
        ) : processedData.length === 0 ? (
          <div className="flex items-center justify-center h-full text-sm text-gray-500">
            No buses registered yet.
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={processedData}
              margin={{ top: 20, right: 20, left: 0, bottom: 5 }}
              layout="vertical"
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" strokeOpacity={0.5} />
              <XAxis
                type="number"
                domain={[0, 100]}
                tickFormatter={(value) => `${value}%`}
                tick={{ fontSize: 11, fill: '#6b7280' }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                type="category"
                dataKey="bus"
                tick={{ fontSize: 11, fill: '#6b7280' }}
                axisLine={false}
                tickLine={false}
                width={80}
              />
              <Tooltip />
              <Legend verticalAlign="top" height={36} />
              <Bar dataKey="occupancy" name="Occupancy %" radius={[0, 4, 4, 0]} barSize={20}>
                {processedData.map((entry, index) => (
                  <Cell
                    key={`cell-${index}`}
                    fill={getColor(entry.occupancy, entry.status)}
                  />
                ))}
              </Bar>
              <ReferenceLine
                x={85}
                stroke="#ef4444"
                strokeDasharray="3 3"
                label={{ value: 'Warning', position: 'top', fill: '#ef4444', fontSize: 11 }}
              />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between mt-4 pt-3 border-t border-gray-100 dark:border-gray-700">
        <div className="flex items-center gap-4 text-xs text-gray-500 dark:text-gray-400">
          <span className="flex items-center gap-1">
            <AlertTriangle className="w-3 h-3 text-red-500" /> &gt;85% Overcrowded
          </span>
          <span>{data.length} buses monitored</span>
        </div>
      </div>
    </div>
  );
};

export default BusOccupancyChart;

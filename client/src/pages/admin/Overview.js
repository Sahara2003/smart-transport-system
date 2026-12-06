// pages/admin/Overview.js
import React, { useState, useEffect } from 'react';
import {
  Users,
  Bus,
  Clock,
  DollarSign,
} from 'lucide-react';
import API from '../../services/api';
import StatCard from '../../components/admin/StatCard';
import RecentBookingsTable from '../../components/admin/RecentBookingsTable';
import AlertsList from '../../components/admin/AlertsList';
import BusOccupancyChart from '../../components/admin/BusOccupancyChart';
import WaitingPassengersList from '../../components/admin/WaitingPassengersList';
import RevenueChart from '../../components/admin/RevenueChart';

const Overview = () => {
  const [stats, setStats] = useState({
    totalBuses: 0,
    activeDrivers: 0,
    totalPassengers: 0,
    totalRevenue: 0,
    onTimeRate: 100,
    activeTrips: 0,
    occupancyRate: 0,
    recentBookings: [],
    waitingPassengers: [],
    dailyRevenue: [],
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await API.get('/stats/dashboard');
        setStats((prev) => ({ ...prev, ...res.data }));
      } catch (err) {
        console.error('Error fetching overview stats:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, []);

  return (
    <div className="space-y-6">
      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Buses"
          value={loading ? '--' : stats.totalBuses}
          icon={Bus}
          change={`${stats.activeTrips} active trips`}
          changeType="increase"
          color="blue"
        />
        <StatCard
          title="Registered Passengers"
          value={loading ? '--' : stats.totalPassengers}
          icon={Users}
          change={`${stats.activeDrivers} conductors/drivers`}
          changeType="increase"
          color="green"
        />
        <StatCard
          title="Revenue"
          value={loading ? '--' : `Rs. ${Number(stats.totalRevenue || 0).toLocaleString()}`}
          icon={DollarSign}
          change={`${stats.occupancyRate}% avg occupancy`}
          changeType="increase"
          color="purple"
        />
        <StatCard
          title="On-Time Rate"
          value={loading ? '--' : `${stats.onTimeRate}%`}
          icon={Clock}
          change={`${stats.delayedBuses || 0} delayed`}
          changeType={stats.delayedBuses > 0 ? 'decrease' : 'increase'}
          color="orange"
        />
      </div>

      {/* Two-column layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <BusOccupancyChart />
          <RevenueChart data={stats.dailyRevenue} />
        </div>
        <div className="space-y-6">
          <WaitingPassengersList passengers={stats.waitingPassengers} />
          <AlertsList />
        </div>
      </div>

      {/* Recent Bookings */}
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
        <h2 className="text-lg font-semibold text-gray-800 dark:text-white mb-4">
          Recent Bookings
        </h2>
        <RecentBookingsTable bookings={stats.recentBookings} />
      </div>
    </div>
  );
};

export default Overview;

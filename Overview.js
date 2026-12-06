// pages/admin/Overview.js
import React, { useState } from 'react';
import { 
  Users, Bus, TrendingUp, AlertTriangle, 
  Clock, DollarSign 
} from 'lucide-react';
import StatCard from '../../components/admin/StatCard';
import RecentBookingsTable from '../../components/admin/RecentBookingsTable';
import AlertsList from '../../components/admin/AlertsList';
import BusOccupancyChart from '../../components/admin/BusOccupancyChart';
import WaitingPassengersList from '../../components/admin/WaitingPassengersList';
import RevenueChart from '../../components/admin/RevenueChart';

const Overview = () => {
  const [stats] = useState({
    totalBuses: 45,
    activeDrivers: 32,
    totalPassengers: 1247,
    totalRevenue: 28450,
    onTimeRate: 94,
    activeTrips: 18,
    pendingAlerts: 7,
    occupancyRate: 78
  });

  return (
    <div className="space-y-6">
      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Buses"
          value={stats.totalBuses}
          icon={Bus}
          change="+2 this month"
          changeType="increase"
          color="blue"
        />
        <StatCard
          title="Active Passengers"
          value={stats.totalPassengers}
          icon={Users}
          change="+12.5% this week"
          changeType="increase"
          color="green"
        />
        <StatCard
          title="Revenue"
          value={`$${stats.totalRevenue.toLocaleString()}`}
          icon={DollarSign}
          change="+8.2% this month"
          changeType="increase"
          color="purple"
        />
        <StatCard
          title="On-Time Rate"
          value={`${stats.onTimeRate}%`}
          icon={Clock}
          change="-2.1% this week"
          changeType="decrease"
          color="orange"
        />
      </div>

      {/* Two-column layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <BusOccupancyChart />
          <RevenueChart />
        </div>
        <div className="space-y-6">
          <WaitingPassengersList />
          <AlertsList />
        </div>
      </div>

      {/* Recent Bookings */}
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
        <h2 className="text-lg font-semibold text-gray-800 dark:text-white mb-4">
          Recent Bookings
        </h2>
        <RecentBookingsTable />
      </div>
    </div>
  );
};

export default Overview;
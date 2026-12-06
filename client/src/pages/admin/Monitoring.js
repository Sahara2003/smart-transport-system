// client/src/pages/admin/Monitoring.js
import React, { useState, useEffect } from 'react';
import { Clock, CheckCircle, AlertTriangle, Gauge, Zap } from 'lucide-react';
import API from '../../services/api';

const Monitoring = () => {
  const [metrics, setMetrics] = useState({
    avgETAAccuracy: 100,
    avgResponseTime: 0,
    systemHealth: 100,
    activeIssues: 0,
    performanceScore: 100,
  });
  const [recentIssues, setRecentIssues] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadMonitoring = async () => {
      try {
        const [perfRes, busesRes] = await Promise.all([
          API.get('/stats/performance'),
          API.get('/buses'),
        ]);
        const perf = perfRes.data || {};
        const buses = Array.isArray(busesRes.data) ? busesRes.data : [];

        const delayed = buses.filter((b) => b.status === 'delayed');
        const offline = buses.filter((b) => b.status === 'offline');
        const activeIssuesCount = delayed.length + offline.length;

        const health =
          buses.length > 0
            ? Math.max(
                0,
                Math.round(((buses.length - offline.length) / buses.length) * 100)
              )
            : 100;
        const etaAcc =
          buses.length > 0
            ? Math.max(
                0,
                Math.round(((buses.length - delayed.length) / buses.length) * 100)
              )
            : 100;

        setMetrics({
          avgETAAccuracy: etaAcc,
          avgResponseTime: Math.round(perf.averageResponseTime || 0),
          systemHealth: health,
          activeIssues: activeIssuesCount,
          performanceScore: Math.max(0, 100 - (perf.errors || 0) * 2),
        });

        const derivedIssues = [
          ...delayed.map((b) => ({
            id: `delay-${b._id}`,
            type: 'delay',
            bus: b.busNumber,
            description: 'Bus reported delayed status',
            timestamp: b.currentLocation?.lastUpdated
              ? new Date(b.currentLocation.lastUpdated).toLocaleTimeString()
              : 'Live',
            status: 'monitoring',
          })),
          ...offline.map((b) => ({
            id: `offline-${b._id}`,
            type: 'technical',
            bus: b.busNumber,
            description: 'Bus currently offline',
            timestamp: b.currentLocation?.lastUpdated
              ? new Date(b.currentLocation.lastUpdated).toLocaleTimeString()
              : 'Live',
            status: 'investigating',
          })),
        ];

        (perf.recentIncidents || []).forEach((trip) => {
          (trip.incidents || []).forEach((inc, idx) => {
            derivedIssues.push({
              id: `inc-${trip._id}-${idx}`,
              type: inc.type || 'route',
              bus: trip.bus?.busNumber || 'Bus',
              description: inc.description || 'Incident logged',
              timestamp: inc.timestamp
                ? new Date(inc.timestamp).toLocaleString()
                : 'Recent',
              status: trip.status === 'completed' ? 'resolved' : 'investigating',
            });
          });
        });

        setRecentIssues(derivedIssues);
      } catch (error) {
        console.error('Monitoring load error:', error);
      } finally {
        setLoading(false);
      }
    };
    loadMonitoring();
  }, []);

  const getStatusColor = (status) => {
    const colors = {
      investigating: 'bg-yellow-100 text-yellow-800',
      monitoring: 'bg-blue-100 text-blue-800',
      resolved: 'bg-green-100 text-green-800',
      critical: 'bg-red-100 text-red-800',
    };
    return colors[status] || 'bg-gray-100 text-gray-800';
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-800">
          Performance Monitoring
        </h1>
        <p className="text-sm text-gray-500">
          Real-time system performance and fleet health metrics
        </p>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-green-100 rounded-lg">
              <CheckCircle className="w-5 h-5 text-green-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">On-Time Rate</p>
              <p className="text-xl font-bold text-gray-800">
                {loading ? '--' : `${metrics.avgETAAccuracy}%`}
              </p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-100 rounded-lg">
              <Clock className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">Avg API Response</p>
              <p className="text-xl font-bold text-gray-800">
                {loading ? '--' : `${metrics.avgResponseTime} ms`}
              </p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-purple-100 rounded-lg">
              <Gauge className="w-5 h-5 text-purple-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">Fleet Health</p>
              <p className="text-xl font-bold text-gray-800">
                {loading ? '--' : `${metrics.systemHealth}%`}
              </p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-red-100 rounded-lg">
              <AlertTriangle className="w-5 h-5 text-red-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">Active Issues</p>
              <p className="text-xl font-bold text-red-600">
                {loading ? '--' : metrics.activeIssues}
              </p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-indigo-100 rounded-lg">
              <Zap className="w-5 h-5 text-indigo-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">API Score</p>
              <p className="text-xl font-bold text-gray-800">
                {loading ? '--' : metrics.performanceScore}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Issues List */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-800 mb-4">
          Recent Issues & Alerts
        </h3>
        {recentIssues.length === 0 ? (
          <p className="text-sm text-gray-500">
            All monitored buses and services are operating normally.
          </p>
        ) : (
          <div className="space-y-3">
            {recentIssues.map((issue) => (
              <div
                key={issue.id}
                className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
              >
                <div>
                  <p className="font-medium text-gray-800">
                    {issue.bus} - {issue.description}
                  </p>
                  <div className="flex items-center gap-3 mt-1 text-xs text-gray-500">
                    <span className="capitalize">{issue.type}</span>
                    <span>{issue.timestamp}</span>
                  </div>
                </div>
                <span
                  className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(
                    issue.status
                  )}`}
                >
                  {issue.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Monitoring;

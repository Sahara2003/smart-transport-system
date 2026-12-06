// client/src/pages/admin/Monitoring.js
import React, { useState, useEffect } from 'react';
import { 
  Activity, Clock, CheckCircle, AlertTriangle,
  TrendingUp, TrendingDown, Gauge, Zap
} from 'lucide-react';

const Monitoring = () => {
  const [metrics, setMetrics] = useState({
    avgETAAccuracy: 92,
    avgResponseTime: 1.8,
    systemHealth: 98,
    activeIssues: 3,
    performanceScore: 87
  });

  const [recentIssues, setRecentIssues] = useState([
    { id: 1, type: 'delay', bus: 'Bus #42', description: '15 min delay due to traffic', timestamp: '10 min ago', status: 'investigating' },
    { id: 2, type: 'technical', bus: 'Bus #28', description: 'GPS signal lost', timestamp: '25 min ago', status: 'resolved' },
    { id: 3, type: 'route', bus: 'Bus #15', description: 'Route deviation detected', timestamp: '1 hour ago', status: 'monitoring' },
  ]);

  const getStatusColor = (status) => {
    const colors = {
      investigating: 'bg-yellow-100 text-yellow-800',
      monitoring: 'bg-blue-100 text-blue-800',
      resolved: 'bg-green-100 text-green-800',
      critical: 'bg-red-100 text-red-800'
    };
    return colors[status] || 'bg-gray-100 text-gray-800';
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-800">Performance Monitoring</h1>
        <p className="text-sm text-gray-500">Real-time system performance and metrics</p>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-green-100 rounded-lg">
              <CheckCircle className="w-5 h-5 text-green-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">ETA Accuracy</p>
              <p className="text-xl font-bold text-gray-800">{metrics.avgETAAccuracy}%</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-100 rounded-lg">
              <Clock className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">Avg Response Time</p>
              <p className="text-xl font-bold text-gray-800">{metrics.avgResponseTime}s</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-purple-100 rounded-lg">
              <Gauge className="w-5 h-5 text-purple-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">System Health</p>
              <p className="text-xl font-bold text-gray-800">{metrics.systemHealth}%</p>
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
              <p className="text-xl font-bold text-red-600">{metrics.activeIssues}</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-indigo-100 rounded-lg">
              <Zap className="w-5 h-5 text-indigo-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">Performance Score</p>
              <p className="text-xl font-bold text-gray-800">{metrics.performanceScore}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Issues List */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-800 mb-4">Recent Issues</h3>
        <div className="space-y-3">
          {recentIssues.map((issue) => (
            <div key={issue.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <div>
                <p className="font-medium text-gray-800">{issue.bus} - {issue.description}</p>
                <div className="flex items-center gap-3 mt-1 text-xs text-gray-500">
                  <span className="capitalize">{issue.type}</span>
                  <span>{issue.timestamp}</span>
                </div>
              </div>
              <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(issue.status)}`}>
                {issue.status}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Monitoring;
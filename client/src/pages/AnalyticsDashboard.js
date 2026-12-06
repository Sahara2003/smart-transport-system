import React, { useState, useEffect } from 'react';
import API from '../services/api';
import ExportButton from '../components/ExportButton';
import './AnalyticsDashboard.css';

const AnalyticsDashboard = () => {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchAnalytics();
    const interval = setInterval(fetchAnalytics, 60000);
    return () => clearInterval(interval);
  }, []);

  const fetchAnalytics = async () => {
    try {
      const response = await API.get('/analytics');
      setAnalytics(response.data);
      setError('');
      setLoading(false);
    } catch (error) {
      console.error('Error fetching analytics:', error);
      setError('Failed to load analytics');
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="analytics-loading">
        <div className="loading-spinner"></div>
        <p>Loading Analytics...</p>
      </div>
    );
  }

  if (error || !analytics) {
    return (
      <div className="analytics-error">
        <p>❌ {error || 'No data available'}</p>
        <button onClick={fetchAnalytics}>Retry</button>
      </div>
    );
  }

  return (
    <div className="analytics-dashboard">
      <div className="analytics-header">
        <h1>📊 Live Analytics Dashboard</h1>
        <div className="analytics-actions">
          <ExportButton type="analytics" label="📊 Export Analytics" />
          <button className="refresh-analytics" onClick={fetchAnalytics}>🔄 Refresh</button>
        </div>
        <p className="last-updated">Last updated: {new Date(analytics.lastUpdated).toLocaleTimeString()}</p>
      </div>

      <div className="analytics-grid">
        <div className="analytics-card">
          <div className="analytics-icon">🚍</div>
          <div className="analytics-info">
            <span className="analytics-number">{analytics.totalBuses}</span>
            <span className="analytics-label">Total Buses</span>
          </div>
        </div>
        <div className="analytics-card">
          <div className="analytics-icon">🟢</div>
          <div className="analytics-info">
            <span className="analytics-number">{analytics.activeBuses}</span>
            <span className="analytics-label">Active Buses</span>
          </div>
        </div>
        <div className="analytics-card">
          <div className="analytics-icon">👥</div>
          <div className="analytics-info">
            <span className="analytics-number">{analytics.totalPassengers}</span>
            <span className="analytics-label">Total Passengers</span>
          </div>
        </div>
        <div className="analytics-card">
          <div className="analytics-icon">📈</div>
          <div className="analytics-info">
            <span className="analytics-number">{analytics.avgOccupancy}%</span>
            <span className="analytics-label">Avg Occupancy</span>
          </div>
        </div>
        <div className="analytics-card">
          <div className="analytics-icon">⏱️</div>
          <div className="analytics-info">
            <span className="analytics-number">{analytics.onTimeRate}%</span>
            <span className="analytics-label">On-Time Rate</span>
          </div>
        </div>
        <div className="analytics-card">
          <div className="analytics-icon">🛣️</div>
          <div className="analytics-info">
            <span className="analytics-number">{analytics.busiestRoute}</span>
            <span className="analytics-label">Busiest Route</span>
          </div>
        </div>
      </div>

      <div className="analytics-charts">
        <div className="chart-card">
          <h3>📊 Daily Passenger Flow</h3>
          <div className="chart-bars">
            {analytics.dailyStats?.map((day, index) => {
              const max = Math.max(1, ...analytics.dailyStats.map(d => d.count));
              const height = (day.count / max) * 100;
              return (
                <div key={index} className="chart-bar-container">
                  <div className="chart-bar" style={{ height: `${Math.max(10, height)}%` }}>
                    <span className="chart-value">{day.count}</span>
                  </div>
                  <span className="chart-label">{day.label}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="chart-card">
          <h3>📈 Route Performance</h3>
          {analytics.routePerformance?.map((route, index) => (
            <div key={index} className="route-performance-item">
              <span className="route-name">{route.name}</span>
              <div className="performance-bar">
                <div className="performance-fill" style={{ 
                  width: `${route.performance}%`,
                  background: route.performance > 80 ? '#22c55e' : route.performance > 60 ? '#f59e0b' : '#ef4444'
                }} />
              </div>
              <span className="performance-value">{route.performance}%</span>
            </div>
          ))}
        </div>
      </div>

      <div className="analytics-insights">
        <div className="insight-card">
          <h4>⏰ Peak Hours</h4>
          <p>{analytics.peakHour}</p>
          <span className="insight-sub">Busiest time of day</span>
        </div>
        <div className="insight-card">
          <h4>📈 Trend</h4>
          <p>{analytics.avgOccupancy > 70 ? '📊 High Demand' : '📉 Moderate Demand'}</p>
          <span className="insight-sub">Based on average occupancy</span>
        </div>
        <div className="insight-card">
          <h4>🎯 Recommendation</h4>
          <p>{analytics.busiestRoute !== 'N/A' ? `Add more buses on route ${analytics.busiestRoute}` : 'Monitor network performance'}</p>
          <span className="insight-sub">Optimization suggestion</span>
        </div>
      </div>
    </div>
  );
};

export default AnalyticsDashboard;
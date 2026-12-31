import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import API from '../services/api';
import './RoutePlanner.css';

const RoutePlanner = () => {
  const navigate = useNavigate();
  const [stops, setStops] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [fromStop, setFromStop] = useState('');
  const [toStop, setToStop] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [selectedRoute, setSelectedRoute] = useState(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [stopsRes, routesRes] = await Promise.all([
        API.get('/stops'),
        API.get('/routes')
      ]);
      
      setStops(Array.isArray(stopsRes.data) ? stopsRes.data : []);
      setRoutes(Array.isArray(routesRes.data) ? routesRes.data : []);
    } catch (error) {
      console.error('Error fetching data:', error);
      setError('Failed to load data. Please refresh.');
    }
  };

  // Swap From and To
  const swapStops = () => {
    if (fromStop && toStop) {
      setFromStop(toStop);
      setToStop(fromStop);
    }
  };

  const findRoute = () => {
    if (!fromStop || !toStop) {
      setError('Please select both starting point and destination');
      return;
    }

    if (fromStop === toStop) {
      setError('Starting point and destination cannot be the same');
      return;
    }

    setLoading(true);
    setError('');
    setSearchResults([]);
    setSelectedRoute(null);

    try {
      const results = routes.filter(route => {
        if (!route.stops || !Array.isArray(route.stops)) return false;
        
        const stopIds = route.stops.map(s => {
          if (s.stop && typeof s.stop === 'object' && s.stop._id) {
            return s.stop._id.toString();
          }
          if (s.stop && typeof s.stop === 'string') {
            return s.stop;
          }
          if (s._id) {
            return s._id.toString();
          }
          return String(s);
        });
        
        return stopIds.includes(fromStop) && stopIds.includes(toStop);
      });

      setSearchResults(results);
      
      if (results.length === 0) {
        setError('No direct routes found between these stops');
      } else if (results.length === 1) {
        setSelectedRoute(results[0]);
      }
    } catch (error) {
      console.error('Error finding route:', error);
      setError('Error finding routes. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const getStopName = (stopId) => {
    const stop = stops.find(s => s._id === stopId);
    return stop ? stop.name : 'Unknown Stop';
  };

  const getRouteStops = (route) => {
    if (!route || !route.stops) return [];
    return route.stops.map(s => {
      const stopId = s.stop?._id || s.stop || s._id || s;
      const stop = stops.find(st => st._id === stopId);
      return stop;
    }).filter(Boolean);
  };

  const getStopIndex = (route, stopId) => {
    if (!route || !route.stops) return -1;
    return route.stops.findIndex(s => {
      const id = s.stop?._id || s.stop || s._id || s;
      return id === stopId;
    });
  };

  const formatDuration = (minutes) => {
    if (!minutes) return 'N/A';
    if (minutes < 60) return `${minutes} min`;
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours}h ${mins}m`;
  };

  const fromStopName = getStopName(fromStop);
  const toStopName = getStopName(toStop);

  return (
    <div className="route-planner-page">
      <div className="route-planner-overlay"></div>
      <div className="route-planner-container">
        <div className="route-planner-header">
          <h1>Route Planner</h1>
          <p>Find the best bus routes between stops in Sri Lanka</p>
        </div>

        {error && (
          <div className="error-message">
            ⚠️ {error}
          </div>
        )}

        <div className="search-box">
          <div className="search-grid">
            {/* From */}
            <div className="form-group">
              <label>
                <span className="label-icon">🚏</span> From
                <span className="label-badge">Start</span>
              </label>
              <select 
                value={fromStop} 
                onChange={(e) => setFromStop(e.target.value)}
                className="form-select"
              >
                <option value="">Select Starting Point</option>
                {stops.map(stop => (
                  <option key={stop._id} value={stop._id}>
                    {stop.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Swap Icon */}
            <div className="swap-icon" onClick={swapStops} title="Swap destinations">
              ⇄
            </div>

            {/* To */}
            <div className="form-group">
              <label>
                <span className="label-icon">📍</span> To
                <span className="label-badge">Destination</span>
              </label>
              <select 
                value={toStop} 
                onChange={(e) => setToStop(e.target.value)}
                className="form-select"
              >
                <option value="">Select Destination</option>
                {stops.map(stop => (
                  <option key={stop._id} value={stop._id}>
                    {stop.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <button 
            onClick={findRoute}
            disabled={!fromStop || !toStop || loading}
            className="search-btn"
          >
            <span className="btn-icon">🔍</span>
            {loading ? 'Searching...' : 'Find Route'}
          </button>

          {fromStop && toStop && fromStop !== toStop && (
            <div className="selected-stops">
              <span className="stop-from">🚏 {fromStopName}</span>
              <span className="arrow">→</span>
              <span className="stop-to">📍 {toStopName}</span>
            </div>
          )}
        </div>

        {/* Results remain the same */}
        {searchResults.length > 0 && (
          <div className="results-container">
            <h2 className="results-title">
              ✅ Found {searchResults.length} route{searchResults.length > 1 ? 's' : ''}
            </h2>

            {searchResults.map(route => {
              const routeStops = getRouteStops(route);
              const fromIndex = getStopIndex(route, fromStop);
              const toIndex = getStopIndex(route, toStop);
              const startIndex = Math.min(fromIndex, toIndex);
              const endIndex = Math.max(fromIndex, toIndex);
              const stopsBetween = routeStops.slice(startIndex, endIndex + 1);
              const stopsCount = stopsBetween.length;

              return (
                <div 
                  key={route._id} 
                  className={`route-card ${selectedRoute?._id === route._id ? 'selected' : ''}`}
                  onClick={() => setSelectedRoute(route)}
                >
                  <div className="route-card-header">
                    <div className="route-info">
                      <h3 className="route-number">{route.routeNumber}</h3>
                      <h4 className="route-name">{route.name}</h4>
                    </div>
                    <div className="route-fare">
                      Rs. {route.fare || 'N/A'}
                    </div>
                  </div>

                  <div className="route-stats">
                    <div className="stat-item">
                      <span className="stat-label">⏱️ Duration</span>
                      <span className="stat-value">{formatDuration(route.estimatedDuration)}</span>
                    </div>
                    <div className="stat-item">
                      <span className="stat-label">📏 Distance</span>
                      <span className="stat-value">{route.distance || 'N/A'} km</span>
                    </div>
                    <div className="stat-item">
                      <span className="stat-label">🛑 Stops</span>
                      <span className="stat-value">{stopsCount} stops</span>
                    </div>
                  </div>

                  {selectedRoute?._id === route._id && stopsBetween.length > 0 && (
                    <div className="route-stops">
                      {route.schedule && route.schedule.length > 0 && (
                        <div style={{ marginBottom: 14, padding: 12, background: '#f8fafc', borderRadius: 8, fontSize: 13 }}>
                          <div style={{ fontWeight: 600, marginBottom: 6 }}>🕒 Bus Schedule & Departure Times:</div>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
                            {route.schedule.map((sch, i) => (
                              <span key={i} style={{ background: '#e2e8f0', padding: '4px 8px', borderRadius: 6, textTransform: 'capitalize' }}>
                                {sch.day}: {sch.firstDeparture} – {sch.lastDeparture} (Every {sch.frequency} min)
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                      <div className="stops-label">🛑 Stops along the way:</div>
                      <div className="stops-list">
                        {stopsBetween.map((stop, index) => {
                          const isFrom = stop?._id === fromStop;
                          const isTo = stop?._id === toStop;
                          return (
                            <div 
                              key={stop?._id || index} 
                              className={`stop-item ${isFrom ? 'from' : ''} ${isTo ? 'to' : ''}`}
                            >
                              <span className="stop-dot"></span>
                              <span className="stop-name">
                                {stop?.name || 'Unknown'}
                                {isFrom && ' 🚩'}
                                {isTo && ' 🏁'}
                              </span>
                            </div>
                          );
                        })}
                      </div>

                      <button 
                        className="select-route-btn"
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate('/booking', {
                            state: {
                              routeId: route._id,
                              fromStopId: fromStop,
                              toStopId: toStop,
                            },
                          });
                        }}
                      >
                        🎫 Book This Route
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {!loading && fromStop && toStop && searchResults.length === 0 && !error && (
          <div className="no-results">
            <div className="no-results-icon">🗺️</div>
            <h3>No Direct Routes Found</h3>
            <p>
              We couldn't find a direct route between <strong>{fromStopName}</strong> and <strong>{toStopName}</strong>.
            </p>
          </div>
        )}

        <div className="stats-footer">
          <div className="footer-stat">
            <span className="footer-icon">🚏</span>
            <span className="footer-label">Stops</span>
            <span className="footer-value">{stops.length}</span>
          </div>
          <div className="footer-stat">
            <span className="footer-icon">🛣️</span>
            <span className="footer-label">Routes</span>
            <span className="footer-value">{routes.length}</span>
          </div>
          <div className="footer-stat">
            <span className="footer-icon">🇱🇰</span>
            <span className="footer-label">Network</span>
            <span className="footer-value">Sri Lanka</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RoutePlanner;
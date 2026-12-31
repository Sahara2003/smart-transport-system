import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { useLanguage } from '../context/LanguageContext';
import MapView from '../components/MapView';
import BusCapacity from '../components/BusCapacity';
import BusETA from '../components/BusETA';
import ShareButton from '../components/ShareButton';
import NearbyStops from '../components/NearbyStops';
import ExportButton from '../components/ExportButton';
import SearchBar from '../components/SearchBar';
import API from '../services/api';
import './Dashboard.css';

const Dashboard = () => {
  const { user } = useAuth();
  const { buses, setBuses, isConnected, joinUser } = useSocket();
  const { t } = useLanguage();
  const [stops, setStops] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [userLocation, setUserLocation] = useState(null);
  const [nearbyBuses, setNearbyBuses] = useState([]);
  const [filteredNearbyBuses, setFilteredNearbyBuses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedBus, setSelectedBus] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(new Date());
  const [distanceFilter, setDistanceFilter] = useState(50);
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedEtaStopId, setSelectedEtaStopId] = useState('');
  const [stopEtas, setStopEtas] = useState([]);
  const [showNearbyList, setShowNearbyList] = useState(true);
  const [searchResults, setSearchResults] = useState([]);
  const [showSearchResults, setShowSearchResults] = useState(false);
  const [stats, setStats] = useState({
    totalBuses: 0,
    activeBuses: 0,
    totalStops: 0,
    totalRoutes: 0,
    averageSpeed: 0,
    onTimeBuses: 0,
    delayedBuses: 0,
    avgOccupancy: 0
  });
  const [showNearbyStops, setShowNearbyStops] = useState(false);
  const mapRef = useRef(null);

  useEffect(() => {
    if (!userLocation) {
      setUserLocation([6.9271, 79.8612]);
    }
  }, []);

  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.watchPosition(
        (position) => {
          setUserLocation([position.coords.latitude, position.coords.longitude]);
        },
        () => {
          if (!userLocation) setUserLocation([6.9271, 79.8612]);
        },
        { enableHighAccuracy: true, timeout: 10000 }
      );
    }
  }, []);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 30000);
    return () => clearInterval(interval);
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [busesRes, stopsRes, routesRes] = await Promise.all([
        API.get('/buses'),
        API.get('/stops'),
        API.get('/routes')
      ]);

      const busesData = Array.isArray(busesRes.data) ? busesRes.data : [];
      const stopsData = Array.isArray(stopsRes.data) ? stopsRes.data : [];
      const routesData = Array.isArray(routesRes.data) ? routesRes.data : [];

      setStops(stopsData);
      setRoutes(routesData);
      setBuses(busesData);
      setNearbyBuses(busesData);

      const activeBuses = busesData.filter(b => b.status === 'on-trip' || b.status === 'available').length;
      const avgSpeed = busesData.length > 0 
        ? busesData.reduce((sum, bus) => sum + (bus.speed || 0), 0) / busesData.length 
        : 0;
      const onTimeBuses = busesData.filter(b => b.status === 'on-trip').length;
      const delayedBuses = busesData.filter(b => b.status === 'delayed').length;
      
      const avgOccupancy = busesData.length > 0
        ? busesData.reduce((sum, bus) => {
            const capacity = bus.capacity || 45;
            const passengerCount = bus.passengerCount || 0;
            return sum + (passengerCount / capacity * 100);
          }, 0) / busesData.length
        : 0;

      setStats({
        totalBuses: busesData.length,
        activeBuses: activeBuses,
        totalStops: stopsData.length,
        totalRoutes: routesData.length,
        averageSpeed: Math.round(avgSpeed),
        onTimeBuses: onTimeBuses,
        delayedBuses: delayedBuses,
        avgOccupancy: Math.round(avgOccupancy)
      });

      setLastUpdated(new Date());
    } catch (error) {
      console.error('Fetch error:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user?.id && isConnected) {
      joinUser(user.id);
    }
  }, [user, isConnected, joinUser]);

  useEffect(() => {
    if (buses && buses.length > 0) {
      setNearbyBuses(buses);
      setSelectedBus((prev) =>
        prev ? buses.find((b) => b._id === prev._id) || prev : prev
      );
      const activeBuses = buses.filter(
        (b) => b.status === 'on-trip' || b.status === 'available'
      ).length;
      const avgSpeed =
        buses.reduce((sum, b) => sum + (b.speed || 0), 0) / buses.length;
      const avgOccupancy =
        buses.reduce((sum, b) => {
          const capacity = b.capacity || 45;
          return sum + ((b.passengerCount || 0) / capacity) * 100;
        }, 0) / buses.length;
      setStats((prev) => ({
        ...prev,
        totalBuses: buses.length,
        activeBuses,
        averageSpeed: Math.round(avgSpeed),
        onTimeBuses: buses.filter((b) => b.status === 'on-trip').length,
        delayedBuses: buses.filter((b) => b.status === 'delayed').length,
        avgOccupancy: Math.round(avgOccupancy),
      }));
    }
  }, [buses]);

  useEffect(() => {
    const filtered = nearbyBuses.filter((bus) => {
      if (statusFilter !== 'all' && bus.status !== statusFilter) return false;
      if (!userLocation) return true;
      const location = bus.currentLocation || bus.location;
      if (!location || !location.lat || !location.lng) return distanceFilter >= 50;
      const distance = calculateDistance(
        userLocation[0],
        userLocation[1],
        location.lat,
        location.lng
      );
      return distanceFilter >= 50 || distance <= distanceFilter;
    });

    setFilteredNearbyBuses(filtered);
  }, [userLocation, nearbyBuses, distanceFilter, statusFilter]);

  useEffect(() => {
    if (!selectedEtaStopId) {
      setStopEtas([]);
      return;
    }
    API.get(`/eta/stop/${selectedEtaStopId}`)
      .then((res) => setStopEtas(Array.isArray(res.data) ? res.data : []))
      .catch(() => setStopEtas([]));
  }, [selectedEtaStopId]);

  const handleSearchResults = (results) => {
    setSearchResults(results || []);
    setShowSearchResults(true);
  };

  const handleSelectBus = (bus) => {
    setSelectedBus(bus);
    if (mapRef.current && bus?.currentLocation) {
      mapRef.current.flyTo(
        [bus.currentLocation.lat, bus.currentLocation.lng],
        16
      );
    }
  };

  const calculateDistance = (lat1, lon1, lat2, lon2) => {
    const R = 6371;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLon/2) * Math.sin(dLon/2);
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  };

  const handleBusSelect = (bus) => {
    setSelectedBus(bus);
    if (mapRef.current && bus?.currentLocation) {
      mapRef.current.flyTo(
        [bus.currentLocation.lat, bus.currentLocation.lng],
        16
      );
    }
  };

  const goToMyLocation = () => {
    if (userLocation && mapRef.current) {
      mapRef.current.flyTo(userLocation, 15);
    }
  };

  const toggleNearbyStops = () => {
    setShowNearbyStops(!showNearbyStops);
  };

  const getStatusColor = (status) => {
    const colors = {
      'on-trip': '#22c55e',
      'available': '#3b82f6',
      'maintenance': '#f59e0b',
      'offline': '#ef4444',
      'delayed': '#f97316'
    };
    return colors[status] || '#64748b';
  };

  const getStatusIcon = (status) => {
    const icons = {
      'on-trip': '🟢',
      'available': '🔵',
      'maintenance': '🟡',
      'offline': '🔴',
      'delayed': '🟠'
    };
    return icons[status] || '⚪';
  };

  const getOccupancyLevel = (percentage) => {
    if (percentage < 30) return { label: 'Low', color: '#22c55e' };
    if (percentage < 60) return { label: 'Moderate', color: '#f59e0b' };
    if (percentage < 85) return { label: 'High', color: '#f97316' };
    return { label: 'Full', color: '#ef4444' };
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="loading-spinner"></div>
        <p>Loading Sri Lanka Bus Network...</p>
      </div>
    );
  }

  return (
    <div className="dashboard-container">
      {/* Stats Header */}
      <div className="stats-header">
        <div className="stat-card">
          <div className="stat-icon">🚍</div>
          <div className="stat-info">
            <span className="stat-number">{stats.totalBuses}</span>
            <span className="stat-label">{t('totalBuses')}</span>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">🟢</div>
          <div className="stat-info">
            <span className="stat-number">{stats.activeBuses}</span>
            <span className="stat-label">{t('activeBuses')}</span>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">🚏</div>
          <div className="stat-info">
            <span className="stat-number">{stats.totalStops}</span>
            <span className="stat-label">{t('busStops')}</span>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">🛣️</div>
          <div className="stat-info">
            <span className="stat-number">{stats.totalRoutes}</span>
            <span className="stat-label">{t('routes')}</span>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">📍</div>
          <div className="stat-info">
            <span className="stat-number">{filteredNearbyBuses.length}</span>
            <span className="stat-label">{t('nearbyBuses')}</span>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">⚡</div>
          <div className="stat-info">
            <span className="stat-number">{stats.averageSpeed}</span>
            <span className="stat-label">{t('avgSpeed')}</span>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">📊</div>
          <div className="stat-info">
            <span className="stat-number">{stats.avgOccupancy}%</span>
            <span className="stat-label">{t('avgOccupancy')}</span>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">⏱️</div>
          <div className="stat-info">
            <span className="stat-number">{stats.onTimeBuses}</span>
            <span className="stat-label">{t('onTime')}</span>
          </div>
        </div>
      </div>

      {/* Search Bar */}
      <div className="search-bar-container">
        <SearchBar 
          buses={buses || []}
          onSearchResults={handleSearchResults}
          onSelectBus={handleSelectBus}
        />
        <div className="header-actions">
          <button className="action-btn nearby-btn" onClick={toggleNearbyStops}>
            📍 {t('nearbyBuses')}
          </button>
          <div className="last-updated">
            {isConnected ? '🟢 ' + t('live') : '🔴 ' + t('offline')} • {new Date().toLocaleTimeString()}
          </div>
        </div>
      </div>

      {/* Export Buttons */}
      <div className="export-section">
        <div className="export-buttons">
          <ExportButton type="buses" label="🚌 Export Buses" />
          <ExportButton type="stops" label="🚏 Export Stops" />
          <ExportButton type="routes" label="🛣️ Export Routes" />
          <ExportButton type="analytics" label="📈 Export Analytics" />
        </div>
      </div>

      {/* Nearby Stops Panel */}
      {showNearbyStops && (
        <div className="nearby-stops-panel">
          <button className="panel-close" onClick={toggleNearbyStops}>✕</button>
          <NearbyStops />
        </div>
      )}

      {/* Map Container */}
      <div className="map-wrapper">
        <MapView 
          ref={mapRef}
          buses={buses || []} 
          userLocation={userLocation} 
          stops={stops || []}
          onBusSelect={handleBusSelect}
          selectedBus={selectedBus}
        />
        
        <div className="map-overlay-top">
          <div className="live-badge">
            <span className={`pulse-dot ${isConnected ? 'active' : ''}`}></span>
            {isConnected ? t('live') : t('offline')}
            <span className="bus-count-badge">{stats.activeBuses} buses</span>
          </div>
          <div className="map-controls">
            <button className="map-control-btn" onClick={goToMyLocation}>📍</button>
            <button className="map-control-btn" onClick={fetchData}>🔄</button>
          </div>
        </div>

        {/* Selected Bus Info */}
        {selectedBus && (
          <div className="selected-bus-info">
            <button className="close-btn" onClick={() => setSelectedBus(null)}>✕</button>
            <div className="selected-bus-header">
              <span className="selected-bus-icon">🚌</span>
              <div>
                <h4>{selectedBus.busNumber}</h4>
                <span className="selected-bus-route">
                  {selectedBus.route?.routeNumber || 'N/A'} • {selectedBus.route?.name || ''}
                </span>
              </div>
            </div>
            <div className="selected-bus-details">
              <div className="detail-item">
                <span className="detail-label">Status</span>
                <span className={`status-text ${selectedBus.status}`}>
                  {selectedBus.status || 'N/A'}
                </span>
              </div>
              <div className="detail-item">
                <span className="detail-label">Speed</span>
                <span className="detail-value">{Math.round(selectedBus.speed || 0)} km/h</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">Capacity</span>
                <span className="detail-value">{selectedBus.capacity || 'N/A'} seats</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">Plate</span>
                <span className="detail-value">{selectedBus.plateNumber || 'N/A'}</span>
              </div>
              {selectedBus.route?.fare && (
                <div className="detail-item">
                  <span className="detail-label">Fare</span>
                  <span className="detail-value">Rs. {selectedBus.route.fare}</span>
                </div>
              )}
              {selectedBus.route?.schedule?.[0] && (
                <div className="detail-item">
                  <span className="detail-label">Schedule</span>
                  <span className="detail-value">
                    {selectedBus.route.schedule[0].firstDeparture} – {selectedBus.route.schedule[0].lastDeparture}
                  </span>
                </div>
              )}
            </div>
            <div className="selected-bus-extra">
              <BusCapacity 
                current={selectedBus.passengerCount || 0}
                capacity={selectedBus.capacity || 45}
              />
              {(selectedBus.nextStop?._id || selectedBus.nextStop || stops[0]?._id) && (
                <BusETA
                  busId={selectedBus._id}
                  stopId={
                    selectedBus.nextStop?._id ||
                    selectedBus.nextStop ||
                    stops[0]?._id
                  }
                />
              )}
              <div className="selected-bus-actions">
                <ShareButton 
                  busNumber={selectedBus.busNumber}
                  location={selectedBus.currentLocation || selectedBus.location || { lat: 0, lng: 0 }}
                  route={selectedBus.route?.routeNumber || 'N/A'}
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Nearby Buses Bottom Sheet */}
      <div className="nearby-buses-sheet">
        <div className="sheet-header">
          <div className="sheet-header-left">
            <h3>🚍 {t('nearbyBuses')}</h3>
            <span className="sheet-count">{filteredNearbyBuses.length} nearby</span>
          </div>
          <div className="sheet-header-right">
            <button className="refresh-btn" onClick={fetchData}>🔄</button>
          </div>
        </div>

        <div className="filter-section">
          <span className="filter-label">📍 Distance Filter:</span>
          <div className="filter-buttons">
            <button className={`filter-btn ${distanceFilter === 5 ? 'active' : ''}`} onClick={() => setDistanceFilter(5)}>5 km</button>
            <button className={`filter-btn ${distanceFilter === 10 ? 'active' : ''}`} onClick={() => setDistanceFilter(10)}>10 km</button>
            <button className={`filter-btn ${distanceFilter === 20 ? 'active' : ''}`} onClick={() => setDistanceFilter(20)}>20 km</button>
            <button className={`filter-btn ${distanceFilter === 50 ? 'active' : ''}`} onClick={() => setDistanceFilter(50)}>All</button>
          </div>
          <span className="filter-label" style={{ marginLeft: 12 }}>🚦 Status:</span>
          <div className="filter-buttons">
            {['all', 'on-trip', 'available', 'delayed'].map((st) => (
              <button
                key={st}
                className={`filter-btn ${statusFilter === st ? 'active' : ''}`}
                onClick={() => setStatusFilter(st)}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        {/* Stop Arrival ETA Lookup */}
        <div className="filter-section" style={{ flexWrap: 'wrap', gap: 10 }}>
          <span className="filter-label">⏱️ Stop Arrival ETAs:</span>
          <select
            value={selectedEtaStopId}
            onChange={(e) => setSelectedEtaStopId(e.target.value)}
            style={{ padding: '6px 10px', borderRadius: 8, border: '1px solid #cbd5e1' }}
          >
            <option value="">Select a bus stop...</option>
            {stops.map((s) => (
              <option key={s._id} value={s._id}>
                {s.name}
              </option>
            ))}
          </select>
          {stopEtas.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {stopEtas.map((e, idx) => (
                <span key={idx} style={{ background: '#eff6ff', color: '#1d4ed8', padding: '4px 10px', borderRadius: 12, fontSize: 12, fontWeight: 600 }}>
                  🚌 {e.busNumber}: {e.etaMinutes} min ({e.etaTime})
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="sheet-content">
          {filteredNearbyBuses.length === 0 ? (
            <div className="empty-state">
              <span className="empty-icon">🚌</span>
              <p>No buses within {distanceFilter} km</p>
            </div>
          ) : (
            <div className="bus-list">
              {filteredNearbyBuses.map(bus => {
                const location = bus.currentLocation || bus.location;
                const distance = userLocation && location 
                  ? calculateDistance(userLocation[0], userLocation[1], location.lat, location.lng).toFixed(1)
                  : 'N/A';
                
                const passengerCount = bus.passengerCount || 0;
                const occupancyPercentage = Math.round((passengerCount / (bus.capacity || 45)) * 100);
                const occupancyLevel = getOccupancyLevel(occupancyPercentage);
                const statusColor = getStatusColor(bus.status);
                
                return (
                  <div 
                    key={bus._id} 
                    className={`bus-item ${selectedBus?._id === bus._id ? 'active' : ''}`}
                    onClick={() => handleBusSelect(bus)}
                    style={{ borderLeft: `4px solid ${statusColor}` }}
                  >
                    <div className="bus-item-icon">🚌</div>
                    <div className="bus-item-info">
                      <div className="bus-item-header">
                        <span className="bus-number">{bus.busNumber}</span>
                        <span className="bus-route">{bus.route?.routeNumber || 'N/A'}</span>
                        <span className={`bus-status status-${bus.status}`}>
                          {getStatusIcon(bus.status)} {bus.status}
                        </span>
                      </div>
                      <div className="bus-item-details">
                        <span className="bus-speed">⚡ {Math.round(bus.speed || 0)} km/h</span>
                        <span className="bus-distance">📍 {distance} km away</span>
                        <span className="bus-occupancy">
                          👥 {occupancyPercentage}% full
                          <span className="occupancy-dot" style={{ background: occupancyLevel.color }}></span>
                        </span>
                      </div>
                    </div>
                    <div className="bus-item-action">→</div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
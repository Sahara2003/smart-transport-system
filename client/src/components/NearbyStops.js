import React, { useState, useEffect } from 'react';
import API from '../services/api';
import './NearbyStops.css';

const NearbyStops = () => {
  const [stops, setStops] = useState([]);
  const [nearbyStops, setNearbyStops] = useState([]);
  const [userLocation, setUserLocation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [locationError, setLocationError] = useState(false);
  const [isGettingLocation, setIsGettingLocation] = useState(false);

  useEffect(() => {
    fetchStops();
    getLocationWithTimeout();
  }, []);

  const fetchStops = async () => {
    try {
      const response = await API.get('/stops');
      console.log('📊 All stops loaded:', response.data.length);
      setStops(response.data || []);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching stops:', error);
      setError('Failed to load stops');
      setLoading(false);
    }
  };

  const getLocationWithTimeout = () => {
    setIsGettingLocation(true);
    
    // If location takes more than 5 seconds, use default
    const timeoutId = setTimeout(() => {
      console.log('⏰ Location timeout, using default location');
      setUserLocation({ lat: 6.9271, lng: 79.8612 });
      setLocationError(true);
      setIsGettingLocation(false);
    }, 5000);

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          clearTimeout(timeoutId);
          const { latitude, longitude } = position.coords;
          console.log('📍 User location:', latitude, longitude);
          setUserLocation({ lat: latitude, lng: longitude });
          setLocationError(false);
          setIsGettingLocation(false);
        },
        (error) => {
          clearTimeout(timeoutId);
          console.error('Location error:', error.message);
          setLocationError(true);
          setUserLocation({ lat: 6.9271, lng: 79.8612 });
          setIsGettingLocation(false);
        }
      );
    } else {
      clearTimeout(timeoutId);
      setLocationError(true);
      setUserLocation({ lat: 6.9271, lng: 79.8612 });
      setIsGettingLocation(false);
    }
  };

  // Find nearby stops when user location or stops change
  useEffect(() => {
    if (userLocation && stops.length > 0) {
      findNearbyStops(userLocation.lat, userLocation.lng);
    }
  }, [userLocation, stops]);

  const findNearbyStops = (lat, lng) => {
    console.log('🔍 Finding nearby stops at:', lat, lng);
    console.log('📊 Total stops:', stops.length);
    
    const nearby = stops
      .filter(stop => {
        if (!stop.location || !stop.location.lat || !stop.location.lng) {
          return false;
        }
        const distance = calculateDistance(lat, lng, stop.location.lat, stop.location.lng);
        return distance < 5; // Within 5km
      })
      .map(stop => {
        const distance = calculateDistance(lat, lng, stop.location.lat, stop.location.lng);
        return { ...stop, distance };
      })
      .sort((a, b) => a.distance - b.distance);

    console.log('✅ Nearby stops found:', nearby.length);
    setNearbyStops(nearby);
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

  const refreshLocation = () => {
    setLocationError(false);
    setNearbyStops([]);
    getLocationWithTimeout();
  };

  // Show all stops if no nearby found
  useEffect(() => {
    if (!loading && stops.length > 0 && nearbyStops.length === 0 && userLocation) {
      // If no nearby stops, show all stops with distance
      const allStopsWithDistance = stops.map(stop => {
        if (stop.location && stop.location.lat && stop.location.lng) {
          const distance = calculateDistance(
            userLocation.lat, 
            userLocation.lng, 
            stop.location.lat, 
            stop.location.lng
          );
          return { ...stop, distance };
        }
        return { ...stop, distance: 999 };
      }).sort((a, b) => a.distance - b.distance);
      
      setNearbyStops(allStopsWithDistance);
    }
  }, [loading, stops, nearbyStops, userLocation]);

  if (loading) {
    return (
      <div className="nearby-loading">
        <div className="loading-spinner-small"></div>
        <p>Loading bus stops...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="nearby-error">
        <p>❌ {error}</p>
        <button onClick={fetchStops}>Retry</button>
      </div>
    );
  }

  // Show getting location state
  if (isGettingLocation) {
    return (
      <div className="nearby-loading">
        <div className="loading-spinner-small"></div>
        <p>Getting your location...</p>
        <p className="nearby-hint">Please wait or allow location access</p>
      </div>
    );
  }

  return (
    <div className="nearby-stops">
      <div className="nearby-header">
        <h3>📍 Nearby Bus Stops</h3>
        <button className="refresh-location-btn" onClick={refreshLocation} title="Refresh location">
          🔄
        </button>
      </div>
      
      <p className="nearby-subtitle">
        {locationError ? '📍 Using default location (Colombo)' : `📍 ${nearbyStops.length} stops within 5km`}
      </p>
      
      {nearbyStops.length === 0 ? (
        <div className="no-stops">
          <span className="no-stops-icon">🗺️</span>
          <p>No bus stops found</p>
          <p className="no-stops-hint">Try refreshing your location</p>
          <button className="retry-location-btn" onClick={refreshLocation}>
            📍 Refresh Location
          </button>
        </div>
      ) : (
        <div className="stops-list">
          {nearbyStops.map(stop => (
            <div key={stop._id} className="nearby-stop-item">
              <div className="stop-info">
                <span className="stop-icon">🚏</span>
                <div>
                  <div className="stop-name">{stop.name}</div>
                  <div className="stop-address">{stop.address || 'Sri Lanka'}</div>
                </div>
              </div>
              <div className="stop-distance">
                {stop.distance < 1 ? '< 1 km' : `${stop.distance.toFixed(1)} km`}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default NearbyStops;
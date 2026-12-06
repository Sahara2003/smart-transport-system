import React, { forwardRef, useImperativeHandle, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, CircleMarker } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import RoutePath from './RoutePath';

// Fix for default markers
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: require('leaflet/dist/images/marker-icon-2x.png'),
  iconUrl: require('leaflet/dist/images/marker-icon.png'),
  shadowUrl: require('leaflet/dist/images/marker-shadow.png'),
});

// Sri Lanka center coordinates
const SRI_LANKA_CENTER = [7.8731, 80.7718];

// Sri Lanka bounds
const SRI_LANKA_BOUNDS = [
  [5.5, 79.0],
  [10.0, 82.0]
];

// Major cities in Sri Lanka
const CITIES = {
  colombo: { coords: [6.9271, 79.8612], name: 'Colombo' },
  kandy: { coords: [7.2906, 80.6337], name: 'Kandy' },
  galle: { coords: [6.0535, 80.2210], name: 'Galle' },
  jaffna: { coords: [9.6615, 80.0255], name: 'Jaffna' },
  trincomalee: { coords: [8.5874, 81.2152], name: 'Trincomalee' },
  anuradhapura: { coords: [8.3350, 80.4108], name: 'Anuradhapura' },
  polonnaruwa: { coords: [7.9390, 81.0000], name: 'Polonnaruwa' },
  badulla: { coords: [6.9844, 81.0632], name: 'Badulla' },
  ratnapura: { coords: [6.6935, 80.3856], name: 'Ratnapura' },
  negombo: { coords: [7.2168, 79.8381], name: 'Negombo' }
};

const MapView = forwardRef(({ 
  buses = [], 
  userLocation = null, 
  stops = [], 
  onBusSelect = null,
  selectedBus = null,
}, ref) => {
  const mapRef = useRef(null);

  // Expose map methods to parent
  useImperativeHandle(ref, () => ({
    flyTo: (location, zoom) => {
      if (mapRef.current) {
        mapRef.current.flyTo(location, zoom);
      }
    },
    getMap: () => mapRef.current
  }));

  console.log('🗺️ MapView received:', {
    busesCount: buses?.length || 0,
    stopsCount: stops?.length || 0,
    hasUserLocation: !!userLocation
  });

  const center = userLocation || SRI_LANKA_CENTER;
  const zoom = userLocation ? 14 : 8;

  // Calculate distance between two points
  const calculateDistance = (lat1, lon1, lat2, lon2) => {
    const R = 6371;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLon/2) * Math.sin(dLon/2);
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  };

  // Create bus icon
  const createBusIcon = (bus) => {
    const statusColors = {
      'on-trip': '#22c55e',
      'available': '#3b82f6',
      'maintenance': '#f59e0b',
      'offline': '#ef4444',
      'delayed': '#f97316'
    };
    const color = statusColors[bus?.status] || '#64748b';
    
    return L.divIcon({
      className: 'bus-marker',
      html: `<div style="
        background: ${color}; 
        color: white; 
        padding: 6px 14px; 
        border-radius: 20px; 
        font-size: 13px; 
        font-weight: bold; 
        border: 2px solid white; 
        box-shadow: 0 2px 8px rgba(0,0,0,0.3);
        white-space: nowrap;
        cursor: pointer;
      ">
        🚌 ${bus?.busNumber || 'Bus'}
        <span style="font-size: 10px; opacity: 0.9; margin-left: 6px;">
          ${Math.round(bus?.speed || 0)}km/h
        </span>
      </div>`,
      iconSize: [90, 32],
      iconAnchor: [45, 16]
    });
  };

  // Handle bus click
  const handleBusClick = (bus) => {
    console.log('🖱️ Bus clicked:', bus?.busNumber);
    if (onBusSelect && bus) {
      onBusSelect(bus);
    }
  };

  // Check if a stop has nearby buses
  const getNearbyBusesCount = (stopLat, stopLng) => {
    if (!buses || buses.length === 0) return 0;
    return buses.filter(bus => {
      const loc = bus.currentLocation || bus.location;
      if (!loc || !loc.lat || !loc.lng) return false;
      const dist = calculateDistance(stopLat, stopLng, loc.lat, loc.lng);
      return dist < 0.5;
    }).length;
  };

  return (
    <MapContainer 
      ref={mapRef}
      center={center} 
      zoom={zoom} 
      style={{ height: '100%', width: '100%' }}
      minZoom={7}
      maxZoom={18}
      maxBounds={SRI_LANKA_BOUNDS}
      scrollWheelZoom={true}
      zoomControl={true}
    >
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
      />
      
      {/* City Markers */}
      {!userLocation && Object.entries(CITIES).map(([key, city]) => (
        <Marker
          key={key}
          position={city.coords}
          icon={L.divIcon({
            className: 'city-marker',
            html: `<div style="
              background: linear-gradient(135deg, #f59e0b, #d97706);
              color: white; 
              padding: 4px 10px; 
              border-radius: 16px; 
              font-size: 11px; 
              font-weight: bold;
              border: 2px solid white;
              box-shadow: 0 2px 8px rgba(0,0,0,0.2);
              cursor: pointer;
              white-space: nowrap;
            ">
              📍 ${city.name}
            </div>`,
            iconSize: [80, 28],
            iconAnchor: [40, 14]
          })}
        >
          <Popup>
            <div>
              <strong>📍 {city.name}</strong>
              <p style={{ margin: '4px 0 0 0', fontSize: '12px', color: '#64748b' }}>
                {city.coords[0].toFixed(4)}, {city.coords[1].toFixed(4)}
              </p>
            </div>
          </Popup>
        </Marker>
      ))}
      
      {/* User Location - Fixed */}
      {userLocation && Array.isArray(userLocation) && userLocation.length === 2 && (
        <>
          <CircleMarker
            center={userLocation}
            radius={20}
            color="#3b82f6"
            fillColor="#3b82f6"
            fillOpacity={0.1}
            weight={2}
          />
          <CircleMarker
            center={userLocation}
            radius={10}
            color="#3b82f6"
            fillColor="#3b82f6"
            fillOpacity={0.3}
            weight={2}
          />
          <CircleMarker
            center={userLocation}
            radius={6}
            color="#3b82f6"
            fillColor="#3b82f6"
            fillOpacity={0.9}
            weight={3}
          >
            <Popup>📍 Your Location</Popup>
          </CircleMarker>
        </>
      )}
      
      {/* Route polyline for selected bus */}
      {selectedBus?.route && (
        <RoutePath route={selectedBus.route} stops={stops} />
      )}

      {/* Bus Stops with Nearby Buses Count - Fixed */}
      {stops && stops.length > 0 && stops.map((stop) => {
        if (!stop) return null;
        const loc = stop.location || stop.currentLocation;
        if (!loc || !loc.lat || !loc.lng) return null;
        
        const nearbyCount = getNearbyBusesCount(loc.lat, loc.lng);
        
        return (
          <Marker
            key={stop._id || `stop-${Math.random()}`}
            position={[loc.lat, loc.lng]}
            icon={L.divIcon({
              className: 'stop-marker',
              html: `<div style="
                background: ${nearbyCount > 0 ? '#22c55e' : '#94a3b8'}; 
                color: white; 
                padding: 4px 10px; 
                border-radius: 16px; 
                font-size: 10px; 
                font-weight: bold;
                border: 2px solid white;
                box-shadow: 0 2px 8px rgba(0,0,0,0.2);
                white-space: nowrap;
                cursor: pointer;
              ">
                🚏 ${stop.name || 'Stop'}
                ${nearbyCount > 0 ? ` (${nearbyCount})` : ''}
              </div>`,
              iconSize: [70, 26],
              iconAnchor: [35, 13]
            })}
          >
            <Popup>
              <div>
                <h4>🚏 {stop.name}</h4>
                <p>{stop.address || 'Sri Lanka'}</p>
                {nearbyCount > 0 && (
                  <p style={{ color: '#22c55e' }}>🟢 {nearbyCount} bus(es) nearby</p>
                )}
              </div>
            </Popup>
          </Marker>
        );
      })}
      
      {/* Buses with Click Events - Fixed */}
      {buses && buses.length > 0 && buses.map((bus) => {
        const loc = bus.currentLocation || bus.location;
        if (!loc || !loc.lat || !loc.lng) {
          return null;
        }
        
        return (
          <Marker
            key={bus._id || `bus-${Math.random()}`}
            position={[loc.lat, loc.lng]}
            icon={createBusIcon(bus)}
            eventHandlers={{
              click: () => {
                console.log('🖱️ Bus clicked:', bus.busNumber);
                handleBusClick(bus);
              }
            }}
          >
            <Popup>
              <div>
                <h3>🚌 Bus {bus.busNumber}</h3>
                <p><strong>Route:</strong> {bus.route?.routeNumber || 'N/A'}</p>
                <p><strong>Status:</strong> {bus.status || 'N/A'}</p>
                <p><strong>Speed:</strong> {Math.round(bus.speed || 0)} km/h</p>
                <button 
                  onClick={() => handleBusClick(bus)}
                  style={{
                    marginTop: '8px',
                    padding: '6px 16px',
                    background: '#3b82f6',
                    color: 'white',
                    border: 'none',
                    borderRadius: '4px',
                    cursor: 'pointer'
                  }}
                >
                  Select This Bus
                </button>
              </div>
            </Popup>
          </Marker>
        );
      })}
    </MapContainer>
  );
});

MapView.displayName = 'MapView';

export default MapView;
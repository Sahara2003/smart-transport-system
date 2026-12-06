const BusStop = require('../models/BusStop');

const findNearbyStops = async (lat, lng, radius = 2) => {
  try {
    const stops = await BusStop.find({});
    
    const nearby = stops.filter(stop => {
      const distance = calculateDistance(
        lat, lng,
        stop.location.lat, stop.location.lng
      );
      return distance <= radius;
    });
    
    return nearby.sort((a, b) => {
      const distA = calculateDistance(lat, lng, a.location.lat, a.location.lng);
      const distB = calculateDistance(lat, lng, b.location.lat, b.location.lng);
      return distA - distB;
    });
  } catch (error) {
    console.error('Error finding nearby stops:', error);
    return [];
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

module.exports = findNearbyStops;
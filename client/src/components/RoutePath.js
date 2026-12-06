import { Polyline } from 'react-leaflet';

const RoutePath = ({ route, stops }) => {
  if (!route || !route.stops || !stops) return null;
  
  const positions = route.stops.map(s => {
    const stopId = s.stop?._id || s.stop;
    const stop = stops.find(st => st._id === stopId);
    if (stop && stop.location) {
      return [stop.location.lat, stop.location.lng];
    }
    return null;
  }).filter(Boolean);
  
  if (positions.length < 2) return null;
  
  return (
    <Polyline
      positions={positions}
      color="#2563eb"
      weight={3}
      opacity={0.7}
      dashArray="10, 10"
    />
  );
};

export default RoutePath;
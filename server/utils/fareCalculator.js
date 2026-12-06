const fareCalculator = (distance, baseFare = 30, perKm = 10) => {
  if (!distance || distance <= 0) return baseFare;
  
  const fare = baseFare + (distance * perKm);
  return Math.round(fare);
};

const calculateFareBetweenStops = (route, fromStopId, toStopId) => {
  try {
    if (!route || !route.stops) return null;
    
    const stops = route.stops;
    let fromIndex = -1;
    let toIndex = -1;
    
    for (let i = 0; i < stops.length; i++) {
      const stopId = stops[i].stop?._id || stops[i].stop;
      if (stopId.toString() === fromStopId) fromIndex = i;
      if (stopId.toString() === toStopId) toIndex = i;
    }
    
    if (fromIndex === -1 || toIndex === -1) return null;
    
    const stopsBetween = Math.abs(toIndex - fromIndex);
    const distancePerStop = route.distance / stops.length;
    const distance = stopsBetween * distancePerStop;
    
    return fareCalculator(distance);
  } catch (error) {
    console.error('Error calculating fare:', error);
    return null;
  }
};

module.exports = { fareCalculator, calculateFareBetweenStops };
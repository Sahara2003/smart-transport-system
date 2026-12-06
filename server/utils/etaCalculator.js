const Bus = require('../models/Bus');
const BusStop = require('../models/BusStop');

const calculateETA = async (busId, stopId) => {
  try {
    const bus = await Bus.findById(busId).populate('route');
    if (!bus) return null;

    const route = bus.route;
    const stops = route.stops;
    
    // Find current and target stop positions
    let currentStopIndex = -1;
    let targetStopIndex = -1;
    
    for (let i = 0; i < stops.length; i++) {
      const stopIdStr = stops[i].stop._id || stops[i].stop;
      if (stopIdStr.toString() === bus.currentStop?.toString()) {
        currentStopIndex = i;
      }
      if (stopIdStr.toString() === stopId) {
        targetStopIndex = i;
      }
    }

    if (currentStopIndex === -1 || targetStopIndex === -1) return null;
    if (targetStopIndex <= currentStopIndex) return null;

    // Calculate time based on distance and speed
    const stopsToGo = targetStopIndex - currentStopIndex;
    const avgSpeed = bus.speed || 30; // km/h
    const avgTimePerStop = 3; // minutes
    const etaMinutes = stopsToGo * avgTimePerStop + (stopsToGo * 0.5); // Add buffer

    return {
      eta: Math.round(etaMinutes),
      stopsRemaining: stopsToGo,
      estimatedArrival: new Date(Date.now() + etaMinutes * 60000),
      busNumber: bus.busNumber,
      currentSpeed: Math.round(bus.speed || 0)
    };
  } catch (error) {
    console.error('Error calculating ETA:', error);
    return null;
  }
};

module.exports = calculateETA;
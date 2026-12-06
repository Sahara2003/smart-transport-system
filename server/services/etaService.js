const Bus = require('../models/Bus');
const BusStop = require('../models/BusStop');

class ETAService {
  calculateDistance(lat1, lon1, lat2, lon2) {
    const R = 6371;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLon/2) * Math.sin(dLon/2);
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  }

  async calculateBusETA(busId, stopId) {
    try {
      const bus = await Bus.findById(busId).populate('route');
      if (!bus) return null;

      const stop = await BusStop.findById(stopId);
      if (!stop) return null;

      const busLocation = bus.currentLocation;
      if (!busLocation || !busLocation.lat || !busLocation.lng) {
        return null;
      }

      const distance = this.calculateDistance(
        busLocation.lat, busLocation.lng,
        stop.location.lat, stop.location.lng
      );

      const speed = bus.speed && bus.speed > 5 ? bus.speed : 30;
      const timeInHours = distance / speed;
      const timeInMinutes = timeInHours * 60;

      const trafficFactor = this.getTrafficFactor();
      const totalMinutes = (timeInMinutes * trafficFactor) + 2;

      return {
        busNumber: bus.busNumber,
        stopName: stop.name,
        distance: Math.round(distance * 100) / 100,
        speed: Math.round(speed),
        etaMinutes: Math.round(totalMinutes),
        etaTime: new Date(Date.now() + totalMinutes * 60000).toLocaleTimeString(),
        status: totalMinutes < 5 ? 'arriving' : totalMinutes < 15 ? 'soon' : 'on-time'
      };
    } catch (error) {
      console.error('ETA error:', error);
      return null;
    }
  }

  getTrafficFactor() {
    const hour = new Date().getHours();
    if (hour >= 7 && hour <= 9) return 1.4;
    if (hour >= 17 && hour <= 19) return 1.5;
    if (hour >= 22 || hour <= 5) return 0.8;
    return 1.0;
  }

  async calculateAllBusETAs(stopId) {
    try {
      const buses = await Bus.find({ status: 'on-trip' }).populate('route');
      const results = [];

      for (const bus of buses) {
        const eta = await this.calculateBusETA(bus._id, stopId);
        if (eta) results.push(eta);
      }

      return results.sort((a, b) => a.etaMinutes - b.etaMinutes);
    } catch (error) {
      console.error('Error calculating all ETAs:', error);
      return [];
    }
  }
}

module.exports = new ETAService();
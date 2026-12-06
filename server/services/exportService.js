const { Parser } = require('json2csv');

class ExportService {
  // Export buses data to CSV
  static exportBusesToCSV(buses) {
    const fields = [
      'busNumber',
      'plateNumber',
      'capacity',
      'status',
      'speed',
      'routeNumber',
      'routeName',
      'currentLocation.lat',
      'currentLocation.lng',
      'lastUpdated'
    ];

    const data = buses.map(bus => ({
      busNumber: bus.busNumber,
      plateNumber: bus.plateNumber,
      capacity: bus.capacity,
      status: bus.status,
      speed: bus.speed || 0,
      routeNumber: bus.route?.routeNumber || 'N/A',
      routeName: bus.route?.name || 'N/A',
      'currentLocation.lat': bus.currentLocation?.lat || 'N/A',
      'currentLocation.lng': bus.currentLocation?.lng || 'N/A',
      lastUpdated: bus.currentLocation?.lastUpdated ? new Date(bus.currentLocation.lastUpdated).toLocaleString() : 'N/A'
    }));

    const parser = new Parser({ fields });
    return parser.parse(data);
  }

  // Export stops data to CSV
  static exportStopsToCSV(stops) {
    const fields = [
      'name',
      'address',
      'latitude',
      'longitude',
      'facilities'
    ];

    const data = stops.map(stop => ({
      name: stop.name,
      address: stop.address || 'N/A',
      latitude: stop.location?.lat || 'N/A',
      longitude: stop.location?.lng || 'N/A',
      facilities: stop.facilities?.join(', ') || 'N/A'
    }));

    const parser = new Parser({ fields });
    return parser.parse(data);
  }

  // Export routes data to CSV
  static exportRoutesToCSV(routes) {
    const fields = [
      'routeNumber',
      'name',
      'distance',
      'estimatedDuration',
      'fare',
      'stopsCount'
    ];

    const data = routes.map(route => ({
      routeNumber: route.routeNumber,
      name: route.name,
      distance: route.distance || 'N/A',
      estimatedDuration: route.estimatedDuration || 'N/A',
      fare: route.fare || 'N/A',
      stopsCount: route.stops?.length || 0
    }));

    const parser = new Parser({ fields });
    return parser.parse(data);
  }

  // Export analytics data to CSV
  static exportAnalyticsToCSV(analytics) {
    const fields = [
      'date',
      'totalBuses',
      'activeBuses',
      'totalPassengers',
      'avgOccupancy',
      'onTimeRate'
    ];

    const data = analytics.map(item => ({
      date: new Date(item.date).toLocaleDateString(),
      totalBuses: item.totalBuses,
      activeBuses: item.activeBuses,
      totalPassengers: item.totalPassengers || 0,
      avgOccupancy: item.avgOccupancy || 0,
      onTimeRate: item.onTimeRate || 0
    }));

    const parser = new Parser({ fields });
    return parser.parse(data);
  }

  // Generate filename with timestamp
  static getFilename(prefix) {
    const date = new Date();
    const timestamp = date.toISOString().slice(0, 19).replace(/[:-]/g, '');
    return `${prefix}_${timestamp}.csv`;
  }
}

module.exports = ExportService;
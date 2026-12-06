const router = require('express').Router();
const Bus = require('../models/Bus');
const BusStop = require('../models/BusStop');
const Route = require('../models/Route');
const Trip = require('../models/Trip');
const Ticket = require('../models/Ticket');
const auth = require('../middleware/auth');

router.get('/', auth, async (req, res) => {
  try {
    const [buses, stops, routes, trips, tickets] = await Promise.all([
      Bus.find().populate('route', 'routeNumber name'),
      BusStop.find(),
      Route.find(),
      Trip.find(),
      Ticket.find().populate('route', 'routeNumber name'),
    ]);

    const totalBuses = buses.length;
    const activeBuses = buses.filter(
      (b) => b.status === 'on-trip' || b.status === 'available'
    ).length;
    const onTimeBuses = buses.filter((b) => b.status === 'on-trip').length;
    const delayedBuses = buses.filter((b) => b.status === 'delayed').length;

    const avgSpeed =
      buses.length > 0
        ? Math.round(
            buses.reduce((sum, b) => sum + (b.speed || 0), 0) / buses.length
          )
        : 0;

    const avgOccupancy =
      buses.length > 0
        ? Math.round(
            buses.reduce((sum, bus) => {
              const capacity = bus.capacity || 45;
              const passengerCount = bus.passengerCount || 0;
              return sum + (passengerCount / capacity) * 100;
            }, 0) / buses.length
          )
        : 0;

    // Determine busiest route from tickets first, falling back to assigned buses
    const routeCounts = {};
    if (tickets.length > 0) {
      tickets.forEach((ticket) => {
        if (ticket.route) {
          const id = ticket.route._id.toString();
          routeCounts[id] = (routeCounts[id] || 0) + 1;
        }
      });
    } else {
      buses.forEach((bus) => {
        if (bus.route) {
          const id = bus.route._id.toString();
          routeCounts[id] = (routeCounts[id] || 0) + 1;
        }
      });
    }

    let busiestRoute = 'N/A';
    let maxCount = 0;
    Object.entries(routeCounts).forEach(([id, count]) => {
      if (count > maxCount) {
        maxCount = count;
        const route = routes.find((r) => r._id.toString() === id);
        busiestRoute = route ? route.routeNumber : 'N/A';
      }
    });

    // Real 7-day booking/passenger counts from Ticket collection
    const dailyStats = [];
    for (let i = 6; i >= 0; i--) {
      const start = new Date();
      start.setHours(0, 0, 0, 0);
      start.setDate(start.getDate() - i);
      const end = new Date(start);
      end.setDate(end.getDate() + 1);

      const count = tickets.filter((t) => {
        const created = new Date(t.createdAt);
        return created >= start && created < end;
      }).length;

      dailyStats.push({
        label: start.toLocaleDateString('en-US', { weekday: 'short' }),
        count,
      });
    }

    // Real route performance (% of non-cancelled/non-delayed buses & tickets)
    const routePerformance = routes.map((route) => {
      const routeBuses = buses.filter(
        (b) => b.route && b.route._id.toString() === route._id.toString()
      );
      const routeTickets = tickets.filter(
        (t) => t.route && t.route._id.toString() === route._id.toString()
      );
      let performance = 100;
      if (routeBuses.length > 0) {
        const healthy = routeBuses.filter(
          (b) => b.status !== 'delayed' && b.status !== 'offline'
        ).length;
        performance = Math.round((healthy / routeBuses.length) * 100);
      } else if (routeTickets.length === 0) {
        performance = 0;
      }
      return {
        name: route.routeNumber,
        performance,
        bookings: routeTickets.length,
      };
    });

    // Compute peak hour from tickets
    let peakHour = 'No bookings yet';
    if (tickets.length > 0) {
      const hourCounts = {};
      tickets.forEach((t) => {
        const h = new Date(t.createdAt).getHours();
        hourCounts[h] = (hourCounts[h] || 0) + 1;
      });
      const topHour = Number(
        Object.entries(hourCounts).sort((a, b) => b[1] - a[1])[0][0]
      );
      const formatHr = (hr) => {
        const suffix = hr >= 12 ? 'PM' : 'AM';
        const h12 = hr % 12 === 0 ? 12 : hr % 12;
        return `${h12}:00 ${suffix}`;
      };
      peakHour = `${formatHr(topHour)} - ${formatHr((topHour + 1) % 24)}`;
    }

    const totalPassengersOnBoard = buses.reduce(
      (sum, b) => sum + (b.passengerCount || 0),
      0
    );

    res.json({
      totalBuses,
      activeBuses,
      totalStops: stops.length,
      totalRoutes: routes.length,
      totalPassengers: tickets.length > 0 ? tickets.length : totalPassengersOnBoard,
      avgOccupancy,
      onTimeRate:
        onTimeBuses + delayedBuses > 0
          ? Math.round((onTimeBuses / (onTimeBuses + delayedBuses)) * 100)
          : 100,
      avgSpeed,
      totalTrips: trips.length,
      busiestRoute,
      peakHour,
      dailyStats,
      routePerformance,
      lastUpdated: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Analytics error:', error);
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;

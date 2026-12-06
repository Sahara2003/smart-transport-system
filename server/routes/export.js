const router = require('express').Router();
const Bus = require('../models/Bus');
const BusStop = require('../models/BusStop');
const Route = require('../models/Route');
const Ticket = require('../models/Ticket');
const ExportService = require('../services/exportService');
const auth = require('../middleware/auth');

// Export Buses (Admin / Conductor)
router.get(
  '/buses',
  auth,
  auth.authorize('admin', 'conductor'),
  async (req, res) => {
    try {
      const buses = await Bus.find().populate('route', 'routeNumber name');
      const csv = ExportService.exportBusesToCSV(buses);

      res.setHeader('Content-Type', 'text/csv');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename=${ExportService.getFilename('buses')}`
      );
      res.send(csv);
    } catch (error) {
      console.error('Export buses error:', error);
      res.status(500).json({ message: error.message });
    }
  }
);

// Export Stops (Admin / Conductor)
router.get(
  '/stops',
  auth,
  auth.authorize('admin', 'conductor'),
  async (req, res) => {
    try {
      const stops = await BusStop.find();
      const csv = ExportService.exportStopsToCSV(stops);

      res.setHeader('Content-Type', 'text/csv');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename=${ExportService.getFilename('stops')}`
      );
      res.send(csv);
    } catch (error) {
      console.error('Export stops error:', error);
      res.status(500).json({ message: error.message });
    }
  }
);

// Export Routes (Admin / Conductor)
router.get(
  '/routes',
  auth,
  auth.authorize('admin', 'conductor'),
  async (req, res) => {
    try {
      const routes = await Route.find();
      const csv = ExportService.exportRoutesToCSV(routes);

      res.setHeader('Content-Type', 'text/csv');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename=${ExportService.getFilename('routes')}`
      );
      res.send(csv);
    } catch (error) {
      console.error('Export routes error:', error);
      res.status(500).json({ message: error.message });
    }
  }
);

// Export Analytics (Admin / Conductor)
router.get(
  '/analytics',
  auth,
  auth.authorize('admin', 'conductor'),
  async (req, res) => {
    try {
      const [buses, tickets] = await Promise.all([Bus.find(), Ticket.find()]);
      const activeBuses = buses.filter(
        (b) => b.status === 'on-trip' || b.status === 'available'
      ).length;
      const totalPassengers = buses.reduce(
        (sum, b) => sum + (b.passengerCount || 0),
        0
      );
      const totalCapacity = buses.reduce(
        (sum, b) => sum + (b.capacity || 45),
        0
      );
      const avgOccupancy =
        totalCapacity > 0
          ? Math.round((totalPassengers / totalCapacity) * 100)
          : 0;
      const onTime = buses.filter((b) => b.status === 'on-trip').length;
      const delayed = buses.filter((b) => b.status === 'delayed').length;
      const onTimeRate =
        onTime + delayed > 0
          ? Math.round((onTime / (onTime + delayed)) * 100)
          : 100;

      const csv = ExportService.exportAnalyticsToCSV([
        {
          date: new Date(),
          totalBuses: buses.length,
          activeBuses,
          totalPassengers: tickets.length || totalPassengers,
          avgOccupancy,
          onTimeRate,
        },
      ]);

      res.setHeader('Content-Type', 'text/csv');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename=${ExportService.getFilename('analytics')}`
      );
      res.send(csv);
    } catch (error) {
      console.error('Export analytics error:', error);
      res.status(500).json({ message: error.message });
    }
  }
);

module.exports = router;

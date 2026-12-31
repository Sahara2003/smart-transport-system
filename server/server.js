const express = require('express');
const http = require('http');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
const { Server } = require('socket.io');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const initSentry = require('./config/sentry');
const performanceMiddleware = require('./middleware/performance');
const rateLimiter = require('./middleware/rateLimiter');
const { setIO } = require('./sockets/io');
const passengerSocket = require('./sockets/passengerSocket');

initSentry();

const app = express();
const server = http.createServer(app);

const allowedOrigins = [
  'http://localhost:3000',
  'http://127.0.0.1:3000',
  'http://localhost:3001',
  'http://127.0.0.1:3001',
  'http://localhost:3003',
  'http://127.0.0.1:3003',
  'http://localhost:3005',
  'http://127.0.0.1:3005',
  'http://localhost:3006',
'http://127.0.0.1:3006',
  process.env.CLIENT_ORIGIN,
  process.env.CLIENT_URL,
].filter(Boolean);

const io = new Server(server, {
  cors: {
    origin: allowedOrigins,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
    credentials: true,
  },
});

setIO(io);
app.set('io', io);

// CORS — MUST be before routes
app.use(
  cors({
    origin: allowedOrigins,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
  })
);

// Stripe webhook requires raw body before express.json()
app.use('/api/payments/webhook', express.raw({ type: 'application/json' }));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(performanceMiddleware);
app.use('/api', rateLimiter);

// Initialize Socket.IO handlers
passengerSocket(io);

// Health check
app.get('/api/health', (req, res) =>
  res.json({
    status: 'ok',
    dbState: mongoose.connection.readyState,
    timestamp: new Date().toISOString(),
  })
);

// Mount all routes
const mountRoutes = () => {
  const routes = [
    ['/api/auth', './routes/auth'],
    ['/api/buses', './routes/buses'],
    ['/api/routes', './routes/routes'],
    ['/api/trips', './routes/trips'],
    ['/api/stops', './routes/stops'],
    ['/api/users', './routes/users'],
    ['/api/bookings', './routes/bookings'],
    ['/api/payments', './routes/payments'],
    ['/api/tickets', './routes/tickets'],
    ['/api/boarding', './routes/boarding'],
    ['/api/eta', './routes/eta'],
    ['/api/notifications', './routes/notifications'],
    ['/api/analytics', './routes/analytics'],
    ['/api/export', './routes/export'],
    ['/api/contact', './routes/contact'],
    ['/api/feedback', './routes/feedbacks'],
    ['/api/stats', './routes/stats'],
  ];
  for (const [path, file] of routes) {
    try {
      app.use(path, require(file));
      console.log(`✅ ${path} loaded`);
    } catch (err) {
      console.error(`❌ Failed to load ${path}:`, err.message);
    }
  }
};
mountRoutes();

// 404 + error handlers
app.use((req, res) => res.status(404).json({ message: 'Route not found' }));
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ message: 'Internal server error' });
});

// Mongo + listen
const PORT = process.env.PORT || 5050;
const MONGO_URI =
  process.env.MONGO_URI ||
  process.env.MONGODB_URI ||
  'mongodb://localhost:27017/transport';

if (require.main === module) {
  mongoose
    .connect(MONGO_URI)
    .then(() => {
      console.log('✅ MongoDB connected:', mongoose.connection.name);
      server.listen(PORT, () =>
        console.log(`🚀 Server & Socket.IO running on port ${PORT}`)
      );
    })
    .catch((err) => {
      console.error('❌ MongoDB connection error:', err.message);
      process.exit(1);
    });
}

module.exports = { app, server, io };

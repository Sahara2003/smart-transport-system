const performanceService = require('../services/performanceService');

const performanceMiddleware = (req, res, next) => {
  const start = Date.now();
  
  // Track when response finishes
  res.on('finish', () => {
    const duration = Date.now() - start;
    const success = res.statusCode < 400;
    performanceService.trackRequest(duration, success);
    
    // Log slow requests (> 1 second)
    if (duration > 1000) {
      console.warn(`⚠️ Slow request: ${req.method} ${req.url} took ${duration}ms`);
    }
  });

  next();
};

module.exports = performanceMiddleware;
class PerformanceService {
  constructor() {
    this.metrics = {
      requestCount: 0,
      averageResponseTime: 0,
      errors: 0,
      startTime: Date.now(),
      memoryUsage: 0
    };
  }

  trackRequest(duration, success = true) {
    this.metrics.requestCount++;
    this.metrics.averageResponseTime = 
      (this.metrics.averageResponseTime * (this.metrics.requestCount - 1) + duration) / this.metrics.requestCount;
    if (!success) this.metrics.errors++;
  }

  getMetrics() {
    const memory = process.memoryUsage();
    return {
      ...this.metrics,
      uptime: Math.floor((Date.now() - this.metrics.startTime) / 1000),
      memoryUsage: {
        heapUsed: Math.round(memory.heapUsed / 1024 / 1024),
        heapTotal: Math.round(memory.heapTotal / 1024 / 1024),
        rss: Math.round(memory.rss / 1024 / 1024)
      },
      timestamp: new Date().toISOString()
    };
  }
}

module.exports = new PerformanceService();
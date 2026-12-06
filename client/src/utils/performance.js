// Performance monitoring for frontend
class FrontendPerformance {
  constructor() {
    this.metrics = {
      pageLoad: [],
      apiCalls: [],
      renderTimes: [],
      errors: []
    };
  }

  // Track page load time
  trackPageLoad() {
    if (window.performance) {
      const timing = window.performance.timing;
      const loadTime = timing.loadEventEnd - timing.navigationStart;
      this.metrics.pageLoad.push({
        time: loadTime,
        timestamp: new Date().toISOString()
      });
      return loadTime;
    }
    return 0;
  }

  // Track API call
  trackApiCall(url, duration, success = true) {
    this.metrics.apiCalls.push({
      url,
      duration,
      success,
      timestamp: new Date().toISOString()
    });
    
    // Log slow API calls (> 1 second)
    if (duration > 1000) {
      console.warn(`⚠️ Slow API call: ${url} took ${duration}ms`);
    }
  }

  // Track render time
  trackRender(componentName, duration) {
    this.metrics.renderTimes.push({
      component: componentName,
      duration,
      timestamp: new Date().toISOString()
    });
  }

  // Track errors
  trackError(error, context = {}) {
    this.metrics.errors.push({
      error: error.message,
      stack: error.stack,
      context,
      timestamp: new Date().toISOString()
    });
    console.error('❌ Error tracked:', error);
  }

  // Get metrics
  getMetrics() {
    return this.metrics;
  }
}

export default new FrontendPerformance();
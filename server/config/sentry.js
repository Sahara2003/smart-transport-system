const Sentry = require('@sentry/node');

const initSentry = () => {
  // Only initialize if DSN is provided
  if (!process.env.SENTRY_DSN) {
    console.log('⚠️ Sentry DSN not provided. Error monitoring disabled.');
    return;
  }

  Sentry.init({
    dsn: process.env.SENTRY_DSN,
    environment: process.env.NODE_ENV || 'development',
    tracesSampleRate: 0.1,
  });

  console.log('✅ Sentry error monitoring initialized');
};

module.exports = initSentry;
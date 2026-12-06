// Request permission for notifications
export const requestNotificationPermission = async () => {
  if (!('Notification' in window)) {
    console.log('This browser does not support notifications');
    return false;
  }

  const permission = await Notification.requestPermission();
  return permission === 'granted';
};

// Send a notification
export const sendNotification = (title, body, icon = '/logo192.png') => {
  if (!('Notification' in window) || Notification.permission !== 'granted') {
    return;
  }

  try {
    const notification = new Notification(title, {
      body: body,
      icon: icon,
      badge: '/logo192.png',
      vibrate: [200, 100, 200],
      requireInteraction: true,
      silent: false
    });

    notification.onclick = () => {
      window.focus();
      notification.close();
    };

    return notification;
  } catch (error) {
    console.error('Error sending notification:', error);
  }
};

// Schedule bus arrival notification
export const scheduleBusArrivalNotification = (busNumber, stopName, eta) => {
  const title = '🚌 Bus Arrival Alert';
  const body = `Bus ${busNumber} will arrive at ${stopName} in ${eta} minutes`;
  sendNotification(title, body);
};

// Schedule delay notification
export const scheduleDelayNotification = (busNumber, delayMinutes) => {
  const title = '⏰ Bus Delay Alert';
  const body = `Bus ${busNumber} is delayed by ${delayMinutes} minutes`;
  sendNotification(title, body);
};
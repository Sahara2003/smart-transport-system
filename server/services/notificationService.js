const nodemailer = require('nodemailer');
const twilio = require('twilio');

class NotificationService {
  constructor() {
    // Email transporter (configured only when credentials exist)
    this.emailTransporter =
      process.env.EMAIL_USER && process.env.EMAIL_PASS
        ? nodemailer.createTransport({
            service: 'gmail',
            auth: {
              user: process.env.EMAIL_USER,
              pass: process.env.EMAIL_PASS,
            },
          })
        : null;

    // Twilio client for SMS (configured only when credentials exist)
    this.twilioClient =
      process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN
        ? twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN)
        : null;
  }

  // ===== SEND NOTIFICATION VIA SOCKET =====
  sendSocketNotification(io, room, event, data) {
    try {
      io.to(room).emit(event, {
        ...data,
        deliveredAt: new Date(),
        method: 'socket'
      });
      console.log(`📡 Socket notification sent to ${room}`);
      return true;
    } catch (error) {
      console.error('Socket notification error:', error);
      return false;
    }
  }

  // ===== SEND EMAIL NOTIFICATION =====
  async sendEmailNotification(to, subject, html, data = {}) {
    if (!this.emailTransporter) return false;
    try {
      const mailOptions = {
        from: process.env.EMAIL_USER,
        to: to,
        subject: subject,
        html: this.getEmailTemplate(subject, html, data)
      };

      await this.emailTransporter.sendMail(mailOptions);
      console.log(`📧 Email sent to ${to}`);
      return true;
    } catch (error) {
      console.error('Email error:', error);
      return false;
    }
  }

  // ===== SEND SMS NOTIFICATION =====
  async sendSMSNotification(to, message) {
    if (!this.twilioClient || !process.env.TWILIO_PHONE_NUMBER) return false;
    try {
      // Format phone number if needed
      const phoneNumber = to.startsWith('+') ? to : `+94${to}`;
      
      await this.twilioClient.messages.create({
        body: message,
        from: process.env.TWILIO_PHONE_NUMBER,
        to: phoneNumber
      });
      console.log(`📱 SMS sent to ${phoneNumber}`);
      return true;
    } catch (error) {
      console.error('SMS error:', error);
      return false;
    }
  }

  // ===== CREATE IN-APP NOTIFICATION =====
  async createInAppNotification(recipientId, type, data) {
    try {
      const Notification = require('../models/Notification');
      
      const notification = await Notification.create({
        recipient: recipientId,
        type: type,
        title: this.getNotificationTitle(type, data),
        message: this.getNotificationMessage(type, data),
        data: data,
        read: false
      });
      
      console.log(`📋 In-app notification created for ${recipientId}`);
      return notification;
    } catch (error) {
      console.error('In-app notification error:', error);
      return null;
    }
  }

  // ===== SEND CONDUCTOR NOTIFICATION (COMPLETE) =====
  async sendConductorNotification(io, conductor, bookingData) {
    const results = {
      socket: false,
      email: false,
      sms: false,
      inApp: false
    };

    try {
      // 1. Socket Notification (targeted to this specific conductor to avoid N^2 deliveries via shared rooms)
      if (io) {
        const payload = {
          type: 'NEW_BOOKING',
          ...bookingData,
          conductorId: conductor._id,
          deliveredAt: new Date(),
          method: 'socket',
        };
        let emitter = io.to(`conductor_${conductor._id}`);
        if (conductor.socketId) {
          emitter = emitter.to(conductor.socketId);
        }
        emitter.emit('conductor_notification', payload);
        console.log(`📡 Socket notification sent to conductor_${conductor._id}`);
        results.socket = true;
      }

      // 2. Create persistent In-App Notification first so DB history is immediate
      results.inApp = await this.createInAppNotification(
        conductor._id,
        'NEW_BOOKING',
        bookingData
      );

      // 3. Email Notification (non-blocking if SMTP unconfigured)
      if (conductor.email) {
        results.email = await this.sendEmailNotification(
          conductor.email,
          `🚌 New Booking Alert - ${bookingData.ticketNumber}`,
          this.getConductorEmailTemplate(bookingData),
          bookingData
        );
      }

      // 4. SMS Notification (if phone number exists)
      if (conductor.phone) {
        results.sms = await this.sendSMSNotification(
          conductor.phone,
          `🚌 New booking! ${bookingData.passengerName} booked seat ${bookingData.seatNumber} on bus ${bookingData.busNumber} (${bookingData.routeName || 'N/A'}). Status: ${bookingData.bookingStatus || 'confirmed'} / ${bookingData.paymentStatus || 'paid'}. Ticket: ${bookingData.ticketNumber}`
        );
      }

      return results;
    } catch (error) {
      console.error('Conductor notification error:', error);
      return results;
    }
  }

  // ===== EMAIL TEMPLATES =====
  getEmailTemplate(title, content, data) {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; background: #f4f4f4; padding: 20px; }
          .container { max-width: 600px; margin: 0 auto; background: white; border-radius: 10px; padding: 30px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
          .header { background: #1e293b; color: white; padding: 20px; border-radius: 10px 10px 0 0; text-align: center; margin: -30px -30px 20px -30px; }
          .header h1 { margin: 0; font-size: 24px; }
          .header p { margin: 5px 0 0; opacity: 0.8; }
          .content { padding: 20px 0; }
          .detail-row { display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #eee; }
          .label { color: #666; font-weight: 500; }
          .value { color: #1e293b; font-weight: 600; }
          .footer { text-align: center; padding-top: 20px; color: #999; font-size: 12px; border-top: 1px solid #eee; margin-top: 20px; }
          .badge { display: inline-block; background: #22c55e; color: white; padding: 4px 12px; border-radius: 20px; font-size: 12px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>🚌 ${title}</h1>
            <p>Real-time bus booking notification</p>
          </div>
          <div class="content">
            ${content}
            ${data ? `
              <div class="detail-row">
                <span class="label">Ticket Number</span>
                <span class="value">${data.ticketNumber || 'N/A'}</span>
              </div>
              <div class="detail-row">
                <span class="label">Seat Number</span>
                <span class="value">${data.seatNumber || 'N/A'}</span>
              </div>
              <div class="detail-row">
                <span class="label">Passenger</span>
                <span class="value">${data.passengerName || 'N/A'}</span>
              </div>
              <div class="detail-row">
                <span class="label">Bus</span>
                <span class="value">${data.busNumber || 'N/A'}</span>
              </div>
              <div class="detail-row">
                <span class="label">Route</span>
                <span class="value">${data.routeName || 'N/A'}</span>
              </div>
              <div class="detail-row">
                <span class="label">Status</span>
                <span class="value"><span class="badge">${data.status || 'Confirmed'}</span></span>
              </div>
              <div class="detail-row">
                <span class="label">Time</span>
                <span class="value">${new Date(data.timestamp).toLocaleString()}</span>
              </div>
            ` : ''}
          </div>
          <div class="footer">
            <p>This is an automated notification from Bus Tracker System</p>
            <p>© ${new Date().getFullYear()} Bus Tracker - Sri Lanka</p>
          </div>
        </div>
      </body>
      </html>
    `;
  }

  getConductorEmailTemplate(data) {
    return `
      <div class="detail-row">
        <span class="label">Ticket Number</span>
        <span class="value">${data.ticketNumber}</span>
      </div>
      <div class="detail-row">
        <span class="label">Seat Number</span>
        <span class="value">💺 ${data.seatNumber}</span>
      </div>
      <div class="detail-row">
        <span class="label">Passenger Name</span>
        <span class="value">👤 ${data.passengerName}</span>
      </div>
      <div class="detail-row">
        <span class="label">Bus Number</span>
        <span class="value">🚌 ${data.busNumber}</span>
      </div>
      <div class="detail-row">
        <span class="label">Route</span>
        <span class="value">🛣️ ${data.routeName || 'N/A'}</span>
      </div>
      <div class="detail-row">
        <span class="label">Booking Time</span>
        <span class="value">${new Date(data.timestamp).toLocaleString()}</span>
      </div>
    `;
  }

  // ===== NOTIFICATION TITLES =====
  getNotificationTitle(type, data) {
    const titles = {
      'NEW_BOOKING': '🎫 New Bus Booking',
      'PASSENGER_CHECKED_IN': '✅ Passenger Checked In',
      'PASSENGER_LEFT': '🚪 Passenger Left',
      'DELAY': '⏰ Bus Delay Alert',
      'CANCELLATION': '❌ Booking Cancelled'
    };
    return titles[type] || '📢 New Notification';
  }

  // ===== NOTIFICATION MESSAGES =====
  getNotificationMessage(type, data) {
    const messages = {
      'NEW_BOOKING': `${data.passengerName} booked seat ${data.seatNumber} on bus ${data.busNumber}`,
      'PASSENGER_CHECKED_IN': `${data.passengerName} has checked in`,
      'PASSENGER_LEFT': `${data.passengerName} has left the bus`,
      'DELAY': `Bus ${data.busNumber} is delayed by ${data.delayMinutes} minutes`,
      'CANCELLATION': `Booking ${data.ticketNumber} has been cancelled`
    };
    return messages[type] || 'New notification received';
  }
}

module.exports = new NotificationService();
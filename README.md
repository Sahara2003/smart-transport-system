# Smart Public Transport Tracking System

A full-stack **Smart Public Transport Tracking System** built with **React.js**, **Node.js**, **Express.js**, **MongoDB**, **Socket.IO**, **Stripe**, and **Leaflet Maps**.

---

## Features

### 1. Passenger Module
- **Account & Profile:** Register, login, guest passenger quick-join by name, profile & contact updates, password management, booking history, and payment history.
- **Bus & Route Search:** View/search/filter live buses (`on-trip`, `available`, `delayed`), search routes between stops, view schedules, departure/arrival times, fares, and stop sequences.
- **Live GPS Tracking:** Interactive Sri Lanka Leaflet map, real-time bus movement via Socket.IO (`receive-location`), route polylines, nearby stops finder, and stop ETA calculations.
- **Seat Booking & QR Tickets:** Select route, boarding/destination stops, travel date, and bus; atomic seat locking to prevent duplicate bookings; fare calculation; QR code ticket generation; booking cancellation.
- **Online Payments:** Stripe Elements card checkout (`PaymentIntent`), LKR currency, payment confirmation/failure handling, and persisted transaction history.
- **Notifications:** Real-time Socket.IO & in-app notifications for bookings, payments, trip status/delays, and boarding updates.

### 2. Conductor Module
- Separate conductor login (`/conductor-login`) and role-protected dashboard (`/conductor`).
- View assigned bus, route, stops, and trips; start/delay/complete trips and log incidents.
- Broadcast live GPS coordinates from the conductor browser to passengers in real time.
- View passenger reservations, verify tickets, board/exit passengers, and monitor live seat availability & occupancy.
- View **My Bus Report** (assigned bus/plate, route details, total/completed trips, booked seats, daily & monthly reports) and manage **Settings** (profile, contact info, password changes) alongside real-time booking notifications.

### 3. Admin Module
- Separate admin login (`/admin-login`) and role-protected Admin Suite (`/admin`).
- **Overview & Analytics:** Real-time fleet stats, bus occupancy chart, 7-day revenue chart, recent bookings, waiting passengers, alerts, and CSV report exports.
- **Management:** Full CRUD for Buses (with Driver & Conductor assignment), Routes & Stops, Trips & Schedules, Drivers & Conductors, Passengers, Bookings, Payments (including Stripe refunds), Feedback replies, and System Performance Monitoring.

---

## Tech Stack
- **Frontend:** React 18, React Router v6, Tailwind CSS, Leaflet / React-Leaflet, Socket.IO Client, Stripe React (`@stripe/react-stripe-js`), Recharts, React Hot Toast
- **Backend:** Node.js, Express.js, Mongoose (MongoDB), Socket.IO, Stripe SDK, JSONWebToken, bcryptjs, QRCode, json2csv

---

## Project Structure

```text
smart-transport-system/
├── client/                  # React frontend (Create React App)
│   └── src/
│       ├── components/      # MapView, RoutePath, BusETA, StripePayment, Ticket, admin & common widgets
│       ├── context/         # AuthContext, SocketContext, LanguageContext, ThemeContext
│       ├── pages/           # Passenger, Conductor, and Admin pages (pages/admin/*)
│       └── services/        # Axios API client & browser notification helpers
├── server/                  # Node.js / Express / Socket.IO backend
│   ├── config/              # Sentry error monitoring config
│   ├── middleware/          # JWT auth & role authorization, rate limiter, performance tracking
│   ├── models/              # Mongoose schemas (User, Bus, Route, BusStop, Seat, Ticket, Trip, Payment, Feedback, Notification, Contact, Verification)
│   ├── routes/              # REST API endpoints
│   ├── services/            # Boarding, ETA, Export, Notification, Performance, Push, Stripe services
│   ├── sockets/             # Socket.IO room & live GPS handlers
│   └── utils/               # Fare calculator, nearby stops, ETA helpers
└── README.md
```

---

## Installation & Setup

### Prerequisites
- **Node.js** (v18+ recommended) and **npm**
- **MongoDB** running locally (`mongodb://localhost:27017/transport`) or MongoDB Atlas URI
- **Stripe** test account keys (`sk_test_...` and `pk_test_...`) for card payments

### 1. Install Dependencies
```bash
# Backend
cd server
npm install

# Frontend
cd ../client
npm install
```

### 2. Configure Environment Variables
Create `server/.env` (never commit `.env` files to Git):
```env
PORT=5050
MONGO_URI=mongodb://localhost:27017/transport
JWT_SECRET=your_strong_jwt_secret
NODE_ENV=development
CLIENT_ORIGIN=http://localhost:3000
STRIPE_SECRET_KEY=sk_test_your_stripe_secret_key
# Optional:
# STRIPE_WEBHOOK_SECRET=whsec_...
# EMAIL_USER=...
# EMAIL_PASS=...
# TWILIO_ACCOUNT_SID=...
# TWILIO_AUTH_TOKEN=...
# TWILIO_PHONE_NUMBER=...
```

Create `client/.env`:
```env
REACT_APP_API_URL=http://localhost:5050/api
REACT_APP_SOCKET_URL=http://localhost:5050
REACT_APP_STRIPE_PUBLISHABLE_KEY=pk_test_your_stripe_publishable_key
```

### 3. Seed Initial Sri Lanka Data (Optional)
```bash
cd server
node seed-srilanka.js
```

### 4. Run the Application
Start Backend (port `5050`):
```bash
cd server
npm run dev
```

Start Frontend (port `3000` or `3001`):
```bash
cd client
PORT=3001 npm start
# or: npm start
```

(Optional) Run Live Bus GPS Simulator:
```bash
cd server
node simulate-buses.js
```

---

## Testing
```bash
# Frontend unit tests & production build
cd client
CI=true npm test -- --watchAll=false
npm run build
```

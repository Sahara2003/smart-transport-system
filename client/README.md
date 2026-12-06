# Smart Public Transport Tracking System

A web-based Smart Public Transport Tracking System designed to improve public transportation through real-time bus tracking, route management, estimated arrival times, online ticket booking, and passenger notifications.

## 🚀 Features

- User Registration and Login
- Role-Based Access Control
- Real-Time Bus Tracking
- Interactive Map Integration
- Live Bus Location Updates
- Estimated Time of Arrival (ETA)
- Bus and Route Management
- Trip Management
- Online Ticket Booking
- Payment Integration
- Passenger Notifications
- Admin Dashboard
- Analytics and Reports

## 🛠️ Technologies Used

### Frontend
- React.js
- JavaScript
- HTML5
- CSS3
- React Router
- Leaflet

### Backend
- Node.js
- Express.js
- REST APIs
- Socket.IO
- JWT Authentication

### Database
- MongoDB
- Mongoose

### Other Tools
- Git and GitHub
- Stripe (payment integration)

## 📁 Project Structure

```text
smart-transport-system/
│
├── client/                 # React frontend
│   ├── public/
│   └── src/
│       ├── components/
│       ├── context/
│       ├── pages/
│       ├── services/
│       └── utils/
│
├── server/                 # Node.js backend
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── services/
│   ├── sockets/
│   └── server.js
│
├── .gitignore
└── README.md
```

## ⚙️ Installation and Setup

### 1. Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd smart-transport-system
```

### 2. Install Backend Dependencies

```bash
cd server
npm install
```

### 3. Configure Backend Environment

Create a `.env` file inside the `server` folder.

```env
PORT=5001
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
```

Add other environment variables required by your existing backend configuration.

### 4. Start the Backend

```bash
npm start
```

### 5. Install Frontend Dependencies

Open another terminal:

```bash
cd smart-transport-system/client
npm install
```

### 6. Start the Frontend

```bash
npm start
```

The React application will normally run at:

```text
http://localhost:3000
```

## 🔐 Security

- Environment variables are used for sensitive configuration.
- Authentication uses JWT.
- Passwords should be securely hashed.
- Role-based authorization protects restricted operations.

Never upload `.env` files, API keys, database credentials, or private secrets to GitHub.

## 🗺️ Main Objective

The main objective of this project is to provide a smarter and more convenient public transportation experience by connecting passengers, drivers, and administrators through a centralized digital platform.

## 👩‍💻 Developer

**MNF Sahara**

GitHub: https://github.com/Sahara2003

## 📌 Project Status

Under Development
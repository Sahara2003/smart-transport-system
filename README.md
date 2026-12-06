# 🚌 Smart Public Transport Tracking System

A full-stack web-based Smart Public Transport Tracking System designed to improve public transportation through real-time bus tracking, route management, estimated arrival times, and passenger services.

The system connects passengers, drivers, and administrators through a centralized platform, providing a smarter, more convenient, and efficient public transportation experience.

## 🚀 Key Features

- **User Authentication** – User registration and login.
- **Role-Based Access Control** – Different access levels for passengers, drivers, and administrators.
- **Real-Time Bus Tracking** – Track bus locations through live updates.
- **Interactive Maps** – Visualize bus locations and routes.
- **Estimated Time of Arrival (ETA)** – Provide estimated bus arrival information.
- **Bus Management** – Manage bus information and availability.
- **Route Management** – Organize and manage public transportation routes.
- **Trip Management** – Manage and monitor bus trips.
- **Ticket Booking** – Passenger ticket booking functionality.
- **Payment Workflow** – Support payment-related functionality.
- **Notifications** – Keep passengers informed with updates.
- **Admin Dashboard** – Centralized system administration and management.
- **Analytics and Reports** – Support transportation monitoring and reporting.

*Note: Feature availability and completion depend on the current implementation.*

## 🛠️ Technologies Used

### Frontend
- React.js
- JavaScript
- HTML5
- CSS3
- React Router
- Leaflet
- Axios

### Backend
- Node.js
- Express.js
- RESTful APIs
- Socket.IO
- JWT Authentication

### Database
- MongoDB
- Mongoose

### Development Tools
- Visual Studio Code
- Git
- GitHub
- npm

## 🏗️ System Architecture

The application follows a client-server architecture.

- **Frontend:** Provides the user interface and communicates with backend APIs.
- **Backend:** Handles application logic, authentication, and real-time communication.
- **Database:** Stores user, bus, route, trip, and other application data.
- **Real-Time Communication:** Socket.IO supports live updates between connected clients and the server.

## 📁 Project Structure

```text
smart-transport-system/
│
├── client/
│   ├── public/
│   └── src/
│       ├── components/
│       ├── context/
│       ├── pages/
│       ├── services/
│       └── utils/
│
├── server/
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

*The structure above represents the main project organization. Individual files and folders may vary.*

## ⚙️ Installation and Setup

Follow these steps to run the project locally.

### 1. Clone the Repository

```bash
git clone https://github.com/Sahara2003/smart-transport-system.git
```

Navigate to the project directory:

```bash
cd smart-transport-system
```

### 2. Install Backend Dependencies

```bash
cd server
npm install
```

### 3. Configure Backend Environment Variables

Create a `.env` file inside the `server` directory.

Example:

```env
PORT=5001
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
```

Add any other environment variables required by your backend configuration.

### 4. Start the Backend Server

```bash
npm start
```

### 5. Install Frontend Dependencies

Open a new terminal and navigate to the client directory:

```bash
cd smart-transport-system/client
npm install
```

### 6. Start the Frontend Application

```bash
npm start
```

The React application will normally be available at:

```text
http://localhost:3000
```

*Make sure MongoDB and all required environment variables are configured before starting the application.*

## 🔐 Security

Security is an important part of the application.

- JWT-based authentication.
- Role-based authorization.
- Secure password handling.
- Environment variables for sensitive configuration.
- Protected backend routes.

**Important:** Never upload `.env` files, database credentials, API keys, or private secrets to GitHub.

## 🔮 Future Improvements

- Mobile application for passengers.
- Improved bus arrival predictions.
- Advanced transportation analytics.
- Enhanced notification system.
- Additional payment gateway support.
- Improved user experience and accessibility.

## 🎯 Project Objective

The main objective of this project is to modernize public transportation by providing real-time tracking, efficient route management, and convenient passenger services.

The system aims to improve communication between passengers, drivers, and administrators while making public transportation more accessible and efficient.

## 👩‍💻 Developer

**MNF Sahara**

Full Stack Developer | IT Undergraduate

GitHub: [@Sahara2003](https://github.com/Sahara2003)

Project Repository: [Smart Public Transport Tracking System](https://github.com/Sahara2003/smart-transport-system)

## 📌 Project Status

**Under Development**

This project is continuously being developed and improved with additional features and functionality.

## 📄 License

This project is developed for educational and development purposes.

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import io from 'socket.io-client';

const SocketContext = createContext();

export const useSocket = () => useContext(SocketContext);

export const SocketProvider = ({ children }) => {
  const [socket, setSocket] = useState(null);
  const [buses, setBuses] = useState([]);
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    const SOCKET_URL =
      process.env.REACT_APP_SOCKET_URL || 'http://localhost:5050';

    const newSocket = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
    });

    newSocket.on('connect', () => {
      console.log('🟢 Socket connected:', newSocket.id);
      setIsConnected(true);
    });

    newSocket.on('disconnect', () => {
      console.log('🔴 Socket disconnected');
      setIsConnected(false);
    });

    newSocket.on('connect_error', (error) => {
      console.log('❌ Socket connection error:', error.message);
      setIsConnected(false);
    });

    newSocket.on('receive-location', (data) => {
      if (!data || !data.busId) return;
      setBuses((prevBuses) => {
        const index = prevBuses.findIndex((b) => b._id === data.busId);
        if (index !== -1) {
          const updated = [...prevBuses];
          updated[index] = {
            ...updated[index],
            currentLocation: data.location || updated[index].currentLocation,
            speed: data.speed !== undefined ? data.speed : updated[index].speed,
            heading:
              data.heading !== undefined
                ? data.heading
                : updated[index].heading,
            status: data.status || updated[index].status,
            passengerCount:
              data.passengerCount !== undefined
                ? data.passengerCount
                : updated[index].passengerCount,
            availableSeats:
              data.availableSeats !== undefined
                ? data.availableSeats
                : updated[index].availableSeats,
          };
          return updated;
        }
        return prevBuses;
      });
    });

    const handleOccupancyUpdate = (data) => {
      if (!data || !data.busId) return;
      setBuses((prevBuses) =>
        prevBuses.map((bus) =>
          bus._id === String(data.busId)
            ? {
                ...bus,
                passengerCount:
                  data.totalPassengers !== undefined
                    ? data.totalPassengers
                    : bus.passengerCount,
                availableSeats:
                  data.availableSeats !== undefined
                    ? data.availableSeats
                    : bus.availableSeats,
              }
            : bus
        )
      );
    };

    newSocket.on('passenger_boarded', handleOccupancyUpdate);
    newSocket.on('passenger_exited', handleOccupancyUpdate);
    newSocket.on('seat_availability_updated', handleOccupancyUpdate);

    setSocket(newSocket);

    return () => {
      newSocket.close();
    };
  }, []);

  const sendLocation = useCallback(
    (busId, location, speed, status) => {
      if (socket && isConnected) {
        socket.emit('send-location', { busId, location, speed, status });
      }
    },
    [socket, isConnected]
  );

  const joinConductor = useCallback(
    (userId) => {
      if (socket && isConnected) {
        socket.emit('join-conductor', userId);
      }
    },
    [socket, isConnected]
  );

  const joinBus = useCallback(
    (busId) => {
      if (socket && isConnected && busId) {
        socket.emit('join-bus', busId);
      }
    },
    [socket, isConnected]
  );

  const joinUser = useCallback(
    (userId) => {
      if (socket && isConnected && userId) {
        socket.emit('join-user', userId);
      }
    },
    [socket, isConnected]
  );

  const joinAdmin = useCallback(() => {
    if (socket && isConnected) {
      socket.emit('join-admin');
    }
  }, [socket, isConnected]);

  return (
    <SocketContext.Provider
      value={{
        socket,
        buses,
        setBuses,
        sendLocation,
        isConnected,
        joinConductor,
        joinBus,
        joinUser,
        joinAdmin,
      }}
    >
      {children}
    </SocketContext.Provider>
  );
};

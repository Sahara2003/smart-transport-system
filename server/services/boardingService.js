const Bus = require('../models/Bus');
const Ticket = require('../models/Ticket');
const Seat = require('../models/Seat');
const User = require('../models/User');
const BusStop = require('../models/BusStop');
const Notification = require('../models/Notification');
const { getIO } = require('../sockets/io');

class BoardingService {
  
  // ===== PASSENGER BOARDS THE BUS =====
  async passengerBoards(ticketNumber, busId, stopId) {
    try {
      console.log(`🚍 Passenger boarding: ${ticketNumber} at stop ${stopId}`);
      
      // Find ticket
      const ticket = await Ticket.findOne({ ticketNumber })
        .populate('user')
        .populate('bus')
        .populate('route');
      
      if (!ticket) {
        return { success: false, message: 'Ticket not found' };
      }
      
      if (ticket.status === 'used') {
        return { success: false, message: 'Ticket already used' };
      }
      
      // Find bus
      const bus = await Bus.findById(busId);
      if (!bus) {
        return { success: false, message: 'Bus not found' };
      }
      
      // Check if bus has available seats
      if (bus.availableSeats <= 0) {
        return { success: false, message: 'Bus is full. No seats available.' };
      }
      
      // Check if passenger is already on board
      const alreadyOnBoard = bus.passengers.some(p => 
        p.passenger.toString() === ticket.user._id.toString() && p.status === 'on-board'
      );
      
      if (alreadyOnBoard) {
        return { success: false, message: 'Passenger already on board' };
      }
      
      // Use ticket's booked seat if available, otherwise find first available seat
      let seatNumber = ticket.seatNumber;
      const onBoardSeats = bus.passengers
        .filter((p) => p.status === 'on-board')
        .map((p) => p.seatNumber);
      if (!seatNumber || onBoardSeats.includes(seatNumber)) {
        seatNumber = await this.findAvailableSeat(busId);
      }
      if (!seatNumber) {
        return { success: false, message: 'No seats available' };
      }
      
      // Update ticket
      ticket.status = 'checked-in';
      ticket.checkedInAt = new Date();
      await ticket.save();
      
      // Update seat
      await Seat.findOneAndUpdate(
        { bus: busId, seatNumber: seatNumber },
        {
          status: 'occupied',
          passenger: ticket.user._id,
          ticket: ticket._id,
          occupiedAt: new Date()
        },
        { upsert: true, new: true }
      );
      
      // Add passenger to bus
      bus.passengers.push({
        passenger: ticket.user._id,
        seatNumber: seatNumber,
        ticket: ticket._id,
        boardedAt: new Date(),
        boardingStop: stopId,
        exitStop: ticket.toStop,
        status: 'on-board'
      });
      
      // Update bus passenger count
      bus.passengerCount = bus.passengers.filter(p => p.status === 'on-board').length;
      bus.availableSeats = bus.capacity - bus.passengerCount;
      bus.occupiedSeats = bus.passengerCount;
      
      await bus.save();
      
      // Send notifications
      await this.sendBoardingNotifications(ticket, bus, seatNumber, stopId);
      
      // Emit socket event
      const io = getIO();
      if (io) {
        const occupancyPayload = {
          busId: bus._id,
          busNumber: bus.busNumber,
          passengerName: ticket.user.name,
          seatNumber: seatNumber,
          availableSeats: bus.availableSeats,
          totalPassengers: bus.passengerCount,
          capacity: bus.capacity,
          stopId: stopId,
        };
        io.emit('passenger_boarded', occupancyPayload);
        io.emit('seat_availability_updated', occupancyPayload);
        io.to('admin').emit('bus-occupancy-update', {
          busId: String(bus._id),
          occupancy: Math.round((bus.passengerCount / (bus.capacity || 45)) * 100),
          passengers: bus.passengerCount,
          status: bus.status,
        });
      }
      
      return {
        success: true,
        message: 'Passenger boarded successfully',
        bus: {
          busNumber: bus.busNumber,
          passengerCount: bus.passengerCount,
          availableSeats: bus.availableSeats,
          capacity: bus.capacity,
          seatNumber: seatNumber
        }
      };
      
    } catch (error) {
      console.error('❌ Boarding error:', error);
      return { success: false, message: error.message };
    }
  }
  
  // ===== PASSENGER EXITS THE BUS =====
  async passengerExits(ticketNumber, busId, stopId) {
    try {
      console.log(`🚪 Passenger exiting: ${ticketNumber} at stop ${stopId}`);
      
      // Find ticket
      const ticket = await Ticket.findOne({ ticketNumber })
        .populate('user')
        .populate('bus');
      
      if (!ticket) {
        return { success: false, message: 'Ticket not found' };
      }
      
      if (ticket.status !== 'checked-in') {
        return { success: false, message: 'Passenger is not checked in' };
      }
      
      // Find bus
      const bus = await Bus.findById(busId);
      if (!bus) {
        return { success: false, message: 'Bus not found' };
      }
      
      // Find passenger in bus
      const passengerIndex = bus.passengers.findIndex(p => 
        p.passenger.toString() === ticket.user._id.toString() && 
        p.status === 'on-board'
      );
      
      if (passengerIndex === -1) {
        return { success: false, message: 'Passenger not found on bus' };
      }
      
      const passenger = bus.passengers[passengerIndex];
      const seatNumber = passenger.seatNumber;
      
      // Update passenger status
      bus.passengers[passengerIndex].status = 'exited';
      bus.passengers[passengerIndex].exitStop = stopId;
      
      // Update ticket
      ticket.status = 'used';
      ticket.checkedOutAt = new Date();
      await ticket.save();
      
      // Update seat
      await Seat.findOneAndUpdate(
        { bus: busId, seatNumber: seatNumber },
        {
          status: 'available',
          passenger: null,
          ticket: null,
          occupiedAt: null
        },
        { new: true }
      );
      
      // Update bus passenger count
      bus.passengerCount = bus.passengers.filter(p => p.status === 'on-board').length;
      bus.availableSeats = bus.capacity - bus.passengerCount;
      bus.occupiedSeats = bus.passengerCount;
      
      await bus.save();
      
      // Send notifications
      await this.sendExitNotifications(ticket, bus, seatNumber, stopId);
      
      // Emit socket event
      const io = getIO();
      if (io) {
        io.emit('passenger_exited', {
          busId: bus._id,
          busNumber: bus.busNumber,
          passengerName: ticket.user.name,
          seatNumber: seatNumber,
          availableSeats: bus.availableSeats,
          totalPassengers: bus.passengerCount,
          capacity: bus.capacity,
          stopId: stopId
        });
        
        // Also emit seat availability update
        io.emit('seat_availability_updated', {
          busId: bus._id,
          busNumber: bus.busNumber,
          availableSeats: bus.availableSeats,
          totalPassengers: bus.passengerCount,
          capacity: bus.capacity,
          stopId: stopId
        });
      }
      
      return {
        success: true,
        message: 'Passenger exited successfully',
        bus: {
          busNumber: bus.busNumber,
          passengerCount: bus.passengerCount,
          availableSeats: bus.availableSeats,
          capacity: bus.capacity,
          seatNumber: seatNumber
        }
      };
      
    } catch (error) {
      console.error('❌ Exit error:', error);
      return { success: false, message: error.message };
    }
  }
  
  // ===== FIND AVAILABLE SEAT =====
  async findAvailableSeat(busId) {
    const bus = await Bus.findById(busId);
    if (!bus) return null;
    
    // Get all occupied seats
    const occupiedSeats = bus.passengers
      .filter(p => p.status === 'on-board')
      .map(p => p.seatNumber);
    
    // Find first available seat (A1 to I5)
    const rows = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I'];
    for (const row of rows) {
      for (let col = 1; col <= 5; col++) {
        const seatNumber = `${row}${col}`;
        if (!occupiedSeats.includes(seatNumber)) {
          return seatNumber;
        }
      }
    }
    
    return null;
  }
  
  // ===== GET BUS OCCUPANCY STATUS =====
  async getBusOccupancy(busId) {
    try {
      const bus = await Bus.findById(busId)
        .populate('passengers.passenger', 'name email phone')
        .populate('passengers.ticket', 'ticketNumber')
        .populate('currentStop', 'name location');
      
      if (!bus) {
        return null;
      }
      
      const onBoardPassengers = bus.passengers.filter(p => p.status === 'on-board');
      
      return {
        busNumber: bus.busNumber,
        capacity: bus.capacity,
        passengerCount: bus.passengerCount,
        availableSeats: bus.availableSeats,
        occupiedSeats: bus.occupiedSeats,
        occupancyPercentage: Math.round((bus.passengerCount / bus.capacity) * 100),
        currentStop: bus.currentStop,
        onBoardPassengers: onBoardPassengers.map(p => ({
          _id: p.passenger?._id,
          name: p.passenger?.name || 'Passenger',
          seatNumber: p.seatNumber,
          ticketNumber: p.ticket?.ticketNumber,
          boardedAt: p.boardedAt
        }))
      };
      
    } catch (error) {
      console.error('❌ Occupancy error:', error);
      return null;
    }
  }
  
  // ===== GET WAITING PASSENGERS AT STOP =====
  async getWaitingPassengers(stopId) {
    try {
      // Find all tickets where passenger is waiting at this stop
      // This is a simplified version - in real system, you'd have a waiting list
      const tickets = await Ticket.find({
        fromStop: stopId,
        status: { $in: ['confirmed', 'pending'] }
      }).populate('user', 'name email phone');
      
      return tickets.map(t => ({
        name: t.user.name,
        ticketNumber: t.ticketNumber,
        seatNumber: t.seatNumber,
        bookedAt: t.createdAt
      }));
      
    } catch (error) {
      console.error('❌ Waiting passengers error:', error);
      return [];
    }
  }
  
  // ===== SEND NOTIFICATIONS =====
  async sendBoardingNotifications(ticket, bus, seatNumber, stopId) {
    try {
      // Get stop name
      const stop = await BusStop.findById(stopId);
      const stopName = stop ? stop.name : 'Unknown Stop';
      
      // Notification for passenger
      await Notification.create({
        recipient: ticket.user._id,
        type: 'PASSENGER_CHECKED_IN',
        title: '✅ Boarded Successfully',
        message: `You have boarded bus ${bus.busNumber}. Seat: ${seatNumber}`,
        data: {
          busNumber: bus.busNumber,
          seatNumber: seatNumber,
          stopName: stopName,
          timestamp: new Date()
        }
      });
      
      // Notification for conductor
      const conductor = await User.findOne({ role: 'conductor' });
      if (conductor) {
        await Notification.create({
          recipient: conductor._id,
          type: 'PASSENGER_CHECKED_IN',
          title: '🚍 Passenger Boarded',
          message: `${ticket.user.name} boarded bus ${bus.busNumber} at ${stopName}`,
          data: {
            passengerName: ticket.user.name,
            busNumber: bus.busNumber,
            seatNumber: seatNumber,
            stopName: stopName,
            availableSeats: bus.availableSeats,
            totalPassengers: bus.passengerCount,
            timestamp: new Date()
          }
        });
      }
      
    } catch (error) {
      console.error('Notification error:', error);
    }
  }
  
  async sendExitNotifications(ticket, bus, seatNumber, stopId) {
    try {
      const stop = await BusStop.findById(stopId);
      const stopName = stop ? stop.name : 'Unknown Stop';
      
      // Notification for passenger
      await Notification.create({
        recipient: ticket.user._id,
        type: 'PASSENGER_LEFT',
        title: '🚪 Exited Successfully',
        message: `You have exited bus ${bus.busNumber}`,
        data: {
          busNumber: bus.busNumber,
          stopName: stopName,
          timestamp: new Date()
        }
      });
      
      // Notification for conductor
      const conductor = await User.findOne({ role: 'conductor' });
      if (conductor) {
        await Notification.create({
          recipient: conductor._id,
          type: 'PASSENGER_LEFT',
          title: '🚍 Passenger Exited',
          message: `${ticket.user.name} exited bus ${bus.busNumber} at ${stopName}`,
          data: {
            passengerName: ticket.user.name,
            busNumber: bus.busNumber,
            seatNumber: seatNumber,
            stopName: stopName,
            availableSeats: bus.availableSeats,
            totalPassengers: bus.passengerCount,
            timestamp: new Date()
          }
        });
      }
      
    } catch (error) {
      console.error('Notification error:', error);
    }
  }
}

module.exports = new BoardingService();
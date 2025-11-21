/**
 * WebSocket Service for Real-time Booking Updates
 * 
 * This service manages Socket.io connections and emits real-time events
 * when bookings are created, updated, or cancelled.
 * 
 * Features:
 * - Room-based updates (by Qari ID and date)
 * - Authentication via JWT tokens
 * - Automatic reconnection handling
 * - Production-ready error handling
 */

import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';

let io = null;

/**
 * Initialize Socket.io server
 * @param {http.Server} httpServer - HTTP server instance
 * @returns {Server} Socket.io server instance
 */
export function initializeSocketIO(httpServer) {
  if (io) {
    console.log('⚠️ Socket.io already initialized');
    return io;
  }

  const corsOrigins = process.env.CORS_ORIGIN 
    ? process.env.CORS_ORIGIN.split(',').map(origin => origin.trim())
    : ['http://localhost:5173', 'http://localhost:3000'];

  io = new Server(httpServer, {
    cors: {
      origin: corsOrigins,
      methods: ['GET', 'POST'],
      credentials: true,
      allowedHeaders: ['Authorization']
    },
    transports: ['websocket', 'polling'], // Fallback to polling if websocket fails
    pingTimeout: 60000,
    pingInterval: 25000
  });

  // Authentication middleware
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token || socket.handshake.headers?.authorization?.split(' ')[1];
    
    if (!token) {
      // Allow unauthenticated connections for public availability viewing
      // But they won't receive user-specific updates
      socket.userId = null;
      socket.role = null;
      return next();
    }

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.userId = decoded.userId;
      socket.role = decoded.role;
      next();
    } catch (error) {
      // Allow connection but mark as unauthenticated
      socket.userId = null;
      socket.role = null;
      next();
    }
  });

  io.on('connection', (socket) => {
    console.log(`🔌 Socket connected: ${socket.id} (User: ${socket.userId || 'anonymous'}, Role: ${socket.role || 'none'})`);

    // Join room for specific Qari's availability
    socket.on('join:qari-availability', ({ qariId, date }) => {
      if (!qariId || !date) {
        socket.emit('error', { message: 'qariId and date are required' });
        return;
      }

      const room = `qari:${qariId}:date:${date}`;
      socket.join(room);
      console.log(`   📍 Socket ${socket.id} joined room: ${room}`);
      socket.emit('joined', { room, qariId, date });
    });

    // Join room for all Qari's availability (for Qari dashboard)
    socket.on('join:qari-all', ({ qariId }) => {
      if (!qariId) {
        socket.emit('error', { message: 'qariId is required' });
        return;
      }

      const room = `qari:${qariId}:all`;
      socket.join(room);
      console.log(`   📍 Socket ${socket.id} joined room: ${room}`);
      socket.emit('joined', { room, qariId });
    });

    // Leave room
    socket.on('leave:qari-availability', ({ qariId, date }) => {
      const room = `qari:${qariId}:date:${date}`;
      socket.leave(room);
      console.log(`   📍 Socket ${socket.id} left room: ${room}`);
    });

    // Handle disconnection
    socket.on('disconnect', (reason) => {
      console.log(`🔌 Socket disconnected: ${socket.id} (Reason: ${reason})`);
    });

    // Error handling
    socket.on('error', (error) => {
      console.error(`❌ Socket error for ${socket.id}:`, error);
    });
  });

  console.log('✅ Socket.io server initialized');
  return io;
}

/**
 * Get Socket.io server instance
 * @returns {Server|null} Socket.io server instance
 */
export function getIO() {
  return io;
}

/**
 * Emit booking created event to relevant rooms
 * @param {Object} bookingData - Booking information
 * @param {number} bookingData.qariId - Qari ID
 * @param {string} bookingData.slotDate - Slot date (YYYY-MM-DD)
 * @param {string} bookingData.startTime - Start time
 * @param {string} bookingData.endTime - End time
 * @param {number} bookingData.bookingId - Booking ID
 * @param {number} bookingData.studentId - Student ID (optional, for privacy)
 */
export function emitBookingCreated(bookingData) {
  if (!io) {
    console.warn('⚠️ Socket.io not initialized, cannot emit booking created event');
    return;
  }

  const { qariId, slotDate, startTime, endTime, bookingId, studentId } = bookingData;

  if (!qariId || !slotDate) {
    console.warn('⚠️ Cannot emit booking created: missing qariId or slotDate', { qariId, slotDate });
    return;
  }

  // Ensure qariId is a number for consistent room naming
  const qariIdNum = Number(qariId);
  const normalizedSlotDate = String(slotDate).slice(0, 10); // Ensure YYYY-MM-DD format

  // Emit to specific date room
  const dateRoom = `qari:${qariIdNum}:date:${normalizedSlotDate}`;
  
  // Emit to all Qari's rooms (for Qari dashboard)
  const qariRoom = `qari:${qariIdNum}:all`;

  const eventData = {
    type: 'booking:created',
    qariId: qariIdNum, // Ensure it's a number
    slotDate: normalizedSlotDate,
    startTime,
    endTime,
    bookingId,
    timestamp: new Date().toISOString(),
    // Don't expose studentId for privacy, but include it for the Qari
    ...(studentId && { studentId })
  };

  console.log('📢 ========== EMITTING BOOKING CREATED EVENT ==========');
  console.log('📢 Event data:', JSON.stringify(eventData, null, 2));
  console.log('📢 Target rooms:', { dateRoom, qariRoom });
  
  // Get room sizes for debugging
  const dateRoomSockets = io.sockets.adapter.rooms.get(dateRoom);
  const qariRoomSockets = io.sockets.adapter.rooms.get(qariRoom);
  console.log('📢 Room sizes:', {
    dateRoom: dateRoomSockets ? dateRoomSockets.size : 0,
    qariRoom: qariRoomSockets ? qariRoomSockets.size : 0
  });

  // Emit to date-specific room
  io.to(dateRoom).emit('booking:updated', eventData);
  console.log(`📢 ✅ Emitted booking:created to room: ${dateRoom} (${dateRoomSockets ? dateRoomSockets.size : 0} clients)`);

  // Emit to Qari's all-availability room
  io.to(qariRoom).emit('booking:updated', eventData);
  console.log(`📢 ✅ Emitted booking:created to room: ${qariRoom} (${qariRoomSockets ? qariRoomSockets.size : 0} clients)`);

  // Also emit a general availability update
  io.to(dateRoom).emit('availability:updated', {
    type: 'availability:updated',
    qariId,
    slotDate,
    message: 'Slot availability has changed',
    timestamp: new Date().toISOString()
  });
}

/**
 * Emit booking cancelled event
 * @param {Object} bookingData - Booking information
 */
export function emitBookingCancelled(bookingData) {
  if (!io) {
    console.warn('⚠️ Socket.io not initialized, cannot emit booking cancelled event');
    return;
  }

  const { qariId, slotDate, startTime, endTime, bookingId } = bookingData;

  if (!qariId || !slotDate) {
    console.warn('⚠️ Cannot emit booking cancelled: missing qariId or slotDate');
    return;
  }

  const dateRoom = `qari:${qariId}:date:${slotDate}`;
  const qariRoom = `qari:${qariId}:all`;

  const eventData = {
    type: 'booking:cancelled',
    qariId,
    slotDate,
    startTime,
    endTime,
    bookingId,
    timestamp: new Date().toISOString()
  };

  io.to(dateRoom).emit('booking:updated', eventData);
  io.to(qariRoom).emit('booking:updated', eventData);
  
  io.to(dateRoom).emit('availability:updated', {
    type: 'availability:updated',
    qariId,
    slotDate,
    message: 'Slot availability has changed',
    timestamp: new Date().toISOString()
  });

  console.log(`📢 Emitted booking:cancelled to rooms: ${dateRoom}, ${qariRoom}`);
}

/**
 * Emit slot availability created event (when Qari creates new slots)
 * @param {Object} slotData - Slot information
 */
export function emitSlotCreated(slotData) {
  if (!io) {
    console.warn('⚠️ Socket.io not initialized, cannot emit slot created event');
    return;
  }

  const { qariId, slotDate } = slotData;

  if (!qariId || !slotDate) {
    console.warn('⚠️ Cannot emit slot created: missing qariId or slotDate');
    return;
  }

  const dateRoom = `qari:${qariId}:date:${slotDate}`;
  const qariRoom = `qari:${qariId}:all`;

  const eventData = {
    type: 'slot:created',
    ...slotData,
    timestamp: new Date().toISOString()
  };

  io.to(dateRoom).emit('availability:updated', eventData);
  io.to(qariRoom).emit('availability:updated', eventData);

  console.log(`📢 Emitted slot:created to rooms: ${dateRoom}, ${qariRoom}`);
}

/**
 * Emit slot availability deleted event
 * @param {Object} slotData - Slot information
 */
export function emitSlotDeleted(slotData) {
  if (!io) {
    console.warn('⚠️ Socket.io not initialized, cannot emit slot deleted event');
    return;
  }

  const { qariId, slotDate } = slotData;

  if (!qariId || !slotDate) {
    console.warn('⚠️ Cannot emit slot deleted: missing qariId or slotDate');
    return;
  }

  const dateRoom = `qari:${qariId}:date:${slotDate}`;
  const qariRoom = `qari:${qariId}:all`;

  const eventData = {
    type: 'slot:deleted',
    ...slotData,
    timestamp: new Date().toISOString()
  };

  io.to(dateRoom).emit('availability:updated', eventData);
  io.to(qariRoom).emit('availability:updated', eventData);

  console.log(`📢 Emitted slot:deleted to rooms: ${dateRoom}, ${qariRoom}`);
}


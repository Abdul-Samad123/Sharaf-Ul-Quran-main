/**
 * WebSocket Client Service for Real-time Booking Updates
 * 
 * This service manages Socket.io client connections and provides
 * real-time updates for booking and availability changes.
 * 
 * Features:
 * - Automatic reconnection
 * - Room-based subscriptions
 * - Authentication via JWT tokens
 * - Production-ready error handling
 */

import { io } from 'socket.io-client';

let socket = null;
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

/**
 * Initialize Socket.io client connection
 * @param {string} token - JWT authentication token (optional)
 * @returns {Socket} Socket.io client instance
 */
export function initializeSocket(token = null) {
  // If socket already exists and is connected, return it
  if (socket && socket.connected) {
    return socket;
  }

  // Disconnect existing socket if any
  if (socket) {
    socket.disconnect();
  }

  // Create new socket connection
  socket = io(API_URL, {
    auth: token ? { token } : {},
    transports: ['websocket', 'polling'], // Fallback to polling if websocket fails
    reconnection: true,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
    reconnectionAttempts: Infinity,
    timeout: 20000,
    forceNew: false
  });

  // Connection event handlers
  socket.on('connect', () => {
    console.log('🔌 WebSocket connected:', socket.id);
  });

  socket.on('disconnect', (reason) => {
    console.log('🔌 WebSocket disconnected:', reason);
    if (reason === 'io server disconnect') {
      // Server disconnected, reconnect manually
      socket.connect();
    }
  });

  socket.on('connect_error', (error) => {
    console.error('❌ WebSocket connection error:', error.message);
  });

  socket.on('reconnect', (attemptNumber) => {
    console.log(`🔌 WebSocket reconnected after ${attemptNumber} attempts`);
  });

  socket.on('reconnect_attempt', (attemptNumber) => {
    console.log(`🔄 WebSocket reconnection attempt ${attemptNumber}`);
  });

  socket.on('reconnect_failed', () => {
    console.error('❌ WebSocket reconnection failed');
  });

  socket.on('error', (error) => {
    console.error('❌ WebSocket error:', error);
  });

  return socket;
}

/**
 * Get current socket instance
 * @returns {Socket|null} Socket.io client instance
 */
export function getSocket() {
  return socket;
}

/**
 * Disconnect socket connection
 */
export function disconnectSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
    console.log('🔌 WebSocket disconnected and cleaned up');
  }
}

/**
 * Join room for Qari's availability on a specific date
 * @param {number} qariId - Qari ID
 * @param {string} date - Date in YYYY-MM-DD format
 * @param {Function} callback - Optional callback when joined
 */
export function joinQariAvailabilityRoom(qariId, date, callback = null) {
  if (!socket || !socket.connected) {
    console.warn('⚠️ Socket not connected, cannot join room', { socket: !!socket, connected: socket?.connected });
    return;
  }

  const qariIdNum = Number(qariId);
  const normalizedDate = String(date).slice(0, 10);
  
  console.log('📤 Emitting join:qari-availability', { qariId: qariIdNum, date: normalizedDate });
  
  socket.emit('join:qari-availability', { qariId: qariIdNum, date: normalizedDate }, (response) => {
    console.log('✅ Received join confirmation:', response);
    if (callback) callback(response);
  });
  
  // Also listen for the 'joined' event
  socket.once('joined', (data) => {
    console.log('✅ Socket confirmed joined room:', data);
  });
}

/**
 * Join room for all Qari's availability (for Qari dashboard)
 * @param {number} qariId - Qari ID
 * @param {Function} callback - Optional callback when joined
 */
export function joinQariAllRoom(qariId, callback = null) {
  if (!socket || !socket.connected) {
    console.warn('⚠️ Socket not connected, cannot join room');
    return;
  }

  socket.emit('join:qari-all', { qariId }, (response) => {
    if (callback) callback(response);
  });
}

/**
 * Leave room for Qari's availability
 * @param {number} qariId - Qari ID
 * @param {string} date - Date in YYYY-MM-DD format
 */
export function leaveQariAvailabilityRoom(qariId, date) {
  if (!socket || !socket.connected) {
    return;
  }

  socket.emit('leave:qari-availability', { qariId, date });
}

/**
 * Listen for booking updates
 * @param {Function} callback - Callback function to handle booking updates
 * @returns {Function} Unsubscribe function
 */
export function onBookingUpdate(callback) {
  if (!socket) {
    console.warn('⚠️ Socket not initialized');
    return () => {};
  }

  socket.on('booking:updated', callback);

  // Return unsubscribe function
  return () => {
    socket.off('booking:updated', callback);
  };
}

/**
 * Listen for availability updates
 * @param {Function} callback - Callback function to handle availability updates
 * @returns {Function} Unsubscribe function
 */
export function onAvailabilityUpdate(callback) {
  if (!socket) {
    console.warn('⚠️ Socket not initialized');
    return () => {};
  }

  socket.on('availability:updated', callback);

  // Return unsubscribe function
  return () => {
    socket.off('availability:updated', callback);
  };
}

/**
 * Update socket authentication token
 * @param {string} token - New JWT token
 */
export function updateAuthToken(token) {
  if (socket) {
    socket.auth = { token };
    // Reconnect with new token
    if (socket.connected) {
      socket.disconnect();
      socket.connect();
    }
  }
}


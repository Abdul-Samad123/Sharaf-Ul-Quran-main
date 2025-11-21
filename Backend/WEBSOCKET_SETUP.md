# 🔌 WebSocket Real-time Booking Updates - Implementation Guide

## Overview

This implementation provides **real-time booking updates** using WebSockets (Socket.io) to prevent booking conflicts when multiple students view the same availability slot simultaneously.

## 🎯 Problem Solved

**Before:** When two students viewed the same slot and one booked it, the second student would still see it as available until they manually refreshed the page, leading to:
- Double booking attempts
- Payment processing for already-booked slots
- Poor user experience

**After:** When a slot is booked, all connected students viewing that Qari's availability receive an instant update, and the slot is immediately marked as unavailable.

---

## 🏗️ Architecture

### Backend (Socket.io Server)
- **File:** `Backend/src/services/socketService.js`
- **Features:**
  - Room-based messaging (by Qari ID and date)
  - JWT authentication
  - Automatic reconnection handling
  - Production-ready error handling

### Frontend (Socket.io Client)
- **File:** `Frontend/src/services/socketService.js`
- **Features:**
  - Automatic connection management
  - Room subscription/unsubscription
  - Event listeners for booking/availability updates
  - UI refresh on real-time events

---

## 📦 Dependencies

### Backend
```bash
npm install socket.io
```

### Frontend
```bash
npm install socket.io-client --legacy-peer-deps
```

---

## 🔧 Backend Implementation

### 1. Server Setup (`Backend/src/server.js`)

The server now creates an HTTP server and initializes Socket.io:

```javascript
import { createServer } from 'http';
import { initializeSocketIO } from './services/socketService.js';

const httpServer = createServer(app);
initializeSocketIO(httpServer);
httpServer.listen(PORT, ...);
```

### 2. Socket Service (`Backend/src/services/socketService.js`)

**Key Functions:**
- `initializeSocketIO(httpServer)` - Sets up Socket.io server
- `emitBookingCreated(bookingData)` - Emits booking events
- `emitSlotCreated(slotData)` - Emits slot creation events
- `emitSlotDeleted(slotData)` - Emits slot deletion events

**Room Structure:**
- `qari:{qariId}:date:{date}` - Specific Qari and date
- `qari:{qariId}:all` - All availability for a Qari

### 3. Event Emission

**Booking Created** (`Backend/src/routes/paymentRoutes.js`):
```javascript
emitBookingCreated({
  qariId: paymentRecord.qari_id,
  slotDate: bookingDate,
  startTime: normalizedStartTime,
  endTime: normalizedEndTime,
  bookingId: bookingId,
  studentId: paymentRecord.student_id
});
```

**Slot Created** (`Backend/src/routes/calendarRoutes.js`):
```javascript
emitSlotCreated({
  qariId: req.user.userId,
  slotDate: slot_date,
  startTime: start_time,
  endTime: end_time,
  capacity: capacity
});
```

---

## 🎨 Frontend Implementation

### 1. Socket Client Service (`Frontend/src/services/socketService.js`)

**Key Functions:**
- `initializeSocket(token)` - Initialize connection
- `joinQariAvailabilityRoom(qariId, date)` - Join room for updates
- `onBookingUpdate(callback)` - Listen for booking events
- `onAvailabilityUpdate(callback)` - Listen for availability events

### 2. Component Integration

**EnhancedCalendar Component:**
- Initializes socket on mount
- Joins rooms based on selected Qari and current month
- Listens for booking/availability updates
- Refreshes availability data automatically
- Shows user notifications

**CalendlyCalendarContainer Component:**
- Same integration pattern
- Handles multiple Qaris simultaneously

---

## 🔄 How It Works

### Flow Diagram

```
1. Student A & Student B both view Qari's slot for Nov 15, 8:00 AM
   ↓
2. Both join WebSocket room: "qari:51:date:2025-11-15"
   ↓
3. Student A books the slot and pays
   ↓
4. Backend creates booking → emits "booking:created" event
   ↓
5. WebSocket broadcasts to room "qari:51:date:2025-11-15"
   ↓
6. Student B receives update → UI refreshes automatically
   ↓
7. Slot shows as "Booked" for Student B (no refresh needed!)
```

### Event Types

**`booking:updated`** - Emitted when:
- Booking is created
- Booking is cancelled
- Booking status changes

**`availability:updated`** - Emitted when:
- New slots are created
- Slots are deleted
- Slot capacity changes

---

## 🚀 Usage

### For Students

1. **Open Calendar Page** - WebSocket connects automatically
2. **Select a Qari** - Joins rooms for that Qari's availability
3. **View Slots** - Real-time updates when slots are booked
4. **See Notifications** - "🔔 A slot was just booked" appears when relevant

### For Qaris

1. **Open Calendar Page** - WebSocket connects automatically
2. **View Your Availability** - Joins rooms for your slots
3. **Real-time Updates** - See when students book your slots instantly

---

## 🔒 Security Features

1. **JWT Authentication** - Socket connections authenticated via JWT tokens
2. **Room-based Access** - Users only receive updates for Qaris they're viewing
3. **Unauthenticated Support** - Public viewing allowed (no user-specific updates)

---

## 🐛 Troubleshooting

### Issue: WebSocket not connecting

**Symptoms:**
- No "🔌 WebSocket connected" in console
- Real-time updates not working

**Solutions:**
1. Check backend logs for Socket.io initialization
2. Verify CORS settings in `socketService.js`
3. Check browser console for connection errors
4. Ensure `VITE_API_URL` is set correctly in frontend

### Issue: Updates not received

**Symptoms:**
- WebSocket connected but no updates

**Solutions:**
1. Verify rooms are joined (check console logs)
2. Check if Qari ID matches between frontend and backend
3. Verify date format is YYYY-MM-DD
4. Check backend logs for event emission

### Issue: Too many connections

**Symptoms:**
- Performance issues
- Server overload

**Solutions:**
1. Ensure cleanup functions are called on component unmount
2. Check for memory leaks in useEffect dependencies
3. Monitor Socket.io connection count

---

## 📊 Monitoring

### Backend Logs

Look for these log messages:
```
✅ Socket.io server initialized
🔌 Socket connected: {socketId} (User: {userId}, Role: {role})
📍 Socket {socketId} joined room: qari:{qariId}:date:{date}
📢 Emitted booking:created to room: qari:{qariId}:date:{date}
```

### Frontend Console

Look for these messages:
```
🔌 WebSocket connected: {socketId}
📍 Socket joined room: {room}
📢 Real-time booking update received: {data}
🔄 Refreshing availability due to real-time booking update
✅ Availability refreshed from real-time update
```

---

## 🎛️ Configuration

### Environment Variables

**Backend:**
```env
CORS_ORIGIN=http://localhost:5173,http://localhost:3000
PORT=3000
```

**Frontend:**
```env
VITE_API_URL=http://localhost:3000
```

### Socket.io Options

**Backend** (`Backend/src/services/socketService.js`):
- `pingTimeout: 60000` - 60 seconds
- `pingInterval: 25000` - 25 seconds
- `transports: ['websocket', 'polling']` - Fallback support

**Frontend** (`Frontend/src/services/socketService.js`):
- `reconnection: true` - Auto-reconnect
- `reconnectionAttempts: Infinity` - Keep trying
- `reconnectionDelay: 1000` - 1 second initial delay

---

## 🧪 Testing

### Manual Test

1. **Open two browser windows/tabs** (or two different browsers)
2. **Both log in as students**
3. **Both select the same Qari and view the same date**
4. **In Window 1:** Book a slot and complete payment
5. **In Window 2:** Should see the slot update to "Booked" immediately (no refresh needed)

### Expected Behavior

- ✅ Window 2 shows notification: "🔔 A slot was just booked..."
- ✅ Slot changes from available to booked
- ✅ No page refresh required
- ✅ Console shows WebSocket events

---

## 📈 Performance Considerations

1. **Room Management** - Only join rooms for current month (not all months)
2. **Event Filtering** - Frontend filters events by relevance
3. **Automatic Cleanup** - Rooms left when component unmounts
4. **Reconnection** - Automatic reconnection with exponential backoff

---

## 🔮 Future Enhancements

Potential improvements:
- [ ] WebSocket for booking cancellations
- [ ] Real-time slot capacity updates
- [ ] Presence indicators (who's viewing)
- [ ] Typing indicators for chat (if added)
- [ ] Notification system integration
- [ ] Analytics for booking patterns

---

## 📝 Files Modified

### Backend
- ✅ `Backend/src/server.js` - HTTP server + Socket.io initialization
- ✅ `Backend/src/services/socketService.js` - NEW: Socket.io service
- ✅ `Backend/src/routes/paymentRoutes.js` - Emit booking events
- ✅ `Backend/src/routes/calendarRoutes.js` - Emit slot events
- ✅ `Backend/package.json` - Added socket.io dependency

### Frontend
- ✅ `Frontend/src/services/socketService.js` - NEW: Socket.io client
- ✅ `Frontend/src/components/EnhancedCalendar.jsx` - WebSocket integration
- ✅ `Frontend/src/components/calendar/CalendlyCalendarContainer.jsx` - WebSocket integration
- ✅ `Frontend/package.json` - Added socket.io-client dependency

---

## ✅ Production Checklist

- [x] Socket.io server initialized
- [x] JWT authentication on connections
- [x] Room-based event broadcasting
- [x] Frontend client service created
- [x] Component integration complete
- [x] Automatic reconnection handling
- [x] Error handling and logging
- [x] Cleanup on component unmount
- [x] CORS configuration
- [x] Documentation complete

---

## 🎉 Success!

Your application now has **production-grade real-time booking updates**! Students will see slot availability changes instantly, preventing booking conflicts.

**Last Updated:** 2025-01-XX


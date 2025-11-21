# 🔍 WebSocket Real-time Update Debugging Guide

## Issue
Qari portal not updating in real-time when students book slots.

## Debugging Steps

### 1. Check WebSocket Connection

**Frontend Console (Qari Portal):**
Look for these logs when the page loads:
```
🔌 Initializing WebSocket connection... { role: 'qari', hasToken: true }
🔌 WebSocket connected: {socketId}
✅ WebSocket connected successfully for qari
```

**If you don't see these:**
- Check if token exists in localStorage
- Check CORS settings
- Check API_URL environment variable

### 2. Check Qari ID Extraction

**Frontend Console:**
Look for:
```
🔍 Qari user data lookup: {
  'localStorage.user': {...},
  'localStorage.userInfo': {...},
  'allUserData': {...},
  'allKeys': [...]
}
✅ Qari user ID found: {userId} Type: {type}
```

**If Qari ID is not found:**
- Check localStorage for 'user' or 'userInfo' keys
- Verify the user object structure
- The ID should match the Qari's actual user_id in the database

### 3. Check Room Joining

**Frontend Console:**
Look for:
```
🔌 Qari joining WebSocket rooms for user ID: {userId}
   📍 Joining room: qari:{qariId}:date:{date}
📤 Emitting join:qari-availability { qariId: {id}, date: {date} }
✅ Received join confirmation: {...}
✅ Socket confirmed joined room: {...}
✅ Qari joined {count} rooms for month {year}-{month}
```

**If rooms are not joined:**
- Check if socket is connected
- Verify Qari ID is correct
- Check date format (should be YYYY-MM-DD)

### 4. Check Backend Event Emission

**Backend Console (when student books):**
Look for:
```
📢 ========== EMITTING BOOKING CREATED EVENT ==========
📢 Event data: {
  "type": "booking:created",
  "qariId": {number},
  "slotDate": "YYYY-MM-DD",
  ...
}
📢 Target rooms: {
  dateRoom: "qari:{qariId}:date:{date}",
  qariRoom: "qari:{qariId}:all"
}
📢 Room sizes: {
  dateRoom: {count},
  qariRoom: {count}
}
📢 ✅ Emitted booking:created to room: qari:{qariId}:date:{date} ({count} clients)
```

**If room size is 0:**
- No Qari is connected to that room
- Qari might not have joined the room
- Qari ID mismatch between frontend and backend

### 5. Check Frontend Event Reception

**Frontend Console (Qari Portal):**
Look for:
```
📢 ========== REAL-TIME BOOKING UPDATE RECEIVED ==========
📢 Event data: {...}
📢 Current role: qari
📢 Current month: {...}
🔍 getQariUserId() called: { userId: {id}, allUserData: {...} }
🔍 Qari booking update check: {
  dataQariId: {id},
  dataQariIdNum: {number},
  qariUserId: {id},
  qariUserIdNum: {number},
  isRelevant: true/false,
  comparison: "{num} === {num} = {bool}"
}
```

**If isRelevant is false:**
- Qari ID mismatch between event and local user
- Check the comparison log to see the exact values

**If isRelevant is true:**
- Should see: `✅ Update IS relevant! Proceeding with refresh...`
- Then: `🔄 Refreshing availability for real-time update...`
- Then: `📦 Received slots from API: {count} slots`
- Then: `🔄 Updating monthAvailability state...`
- Then: `✅ Availability state updated from real-time update`

### 6. Common Issues and Solutions

#### Issue: Qari ID Not Found
**Symptom:** `❌ Qari user ID not found!`
**Solution:**
- Check localStorage for user data
- Verify login is working correctly
- Check if user object is stored with different key names

#### Issue: Room Size is 0
**Symptom:** Backend shows `Room sizes: { dateRoom: 0, qariRoom: 0 }`
**Solution:**
- Qari is not connected or not joined to rooms
- Check frontend logs for room joining
- Verify Qari ID matches between frontend and backend

#### Issue: isRelevant is false
**Symptom:** `isRelevant: false` in Qari booking update check
**Solution:**
- Qari ID mismatch - check the comparison log
- Backend might be using different Qari ID format
- Frontend might be extracting wrong ID from localStorage

#### Issue: State Not Updating
**Symptom:** Event received, refresh called, but UI doesn't update
**Solution:**
- Check if `setMonthAvailability` is being called
- Verify the new state has updated `booked_count` values
- Check React DevTools to see if state actually changed
- The force re-render mechanism should help

### 7. Manual Testing

1. **Open Qari Portal** - Check console for connection and room joining
2. **Open Student Portal** - Book a slot
3. **Check Backend Console** - Verify event emission and room sizes
4. **Check Qari Portal Console** - Verify event reception and state update
5. **Check Qari Portal UI** - Verify calendar cell updates

### 8. Quick Fixes

If WebSocket still doesn't work:
1. Use the "🔄 Refresh Data" button as fallback
2. Check browser console for any errors
3. Verify WebSocket is not blocked by firewall/proxy
4. Try refreshing the Qari portal page

## Expected Flow

```
1. Qari opens portal
   → WebSocket connects
   → Qari ID extracted
   → Rooms joined for current month

2. Student books slot
   → Backend creates booking
   → Backend emits event to rooms
   → Backend logs room sizes

3. Qari receives event
   → Checks relevance (Qari ID match)
   → Refreshes availability from API
   → Updates state
   → UI re-renders with new data
```

## Debugging Commands

**Check localStorage:**
```javascript
console.log('User data:', localStorage.getItem('user'))
console.log('UserInfo data:', localStorage.getItem('userInfo'))
```

**Check WebSocket connection:**
```javascript
import { getSocket } from './services/socketService.js'
const socket = getSocket()
console.log('Socket:', socket)
console.log('Connected:', socket?.connected)
```

**Manually join a room (for testing):**
```javascript
import { joinQariAvailabilityRoom } from './services/socketService.js'
joinQariAvailabilityRoom(51, '2025-11-25')
```


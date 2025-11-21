# QariEarnings Withdraw Button Debugging Guide

## Issue Summary
The "Withdraw Money" button in the QariEarnings component may not be working for one of the following reasons:

## Possible Causes

### 1. Button is Disabled
The button is disabled when either:
- **No payment method is added** (`!cardLast4`)
- **Available balance is $0 or less** (`parseFloat(stats.availableBalance) <= 0`)

**Solution**: 
- First, add a payment method by clicking "Add payment method"
- Ensure you have earnings (completed appointments) to have an available balance

### 2. Database Tables Missing
The earnings functionality requires these tables:
- `qari_payment_methods`
- `qari_withdrawals`

**Solution**: Run the migration
```bash
cd Backend
node scripts/run-migration.js database/migrations/011_add_qari_earnings.sql
```

### 3. Backend Server Not Running
The backend must be running on port 3000.

**Solution**:
```bash
cd Backend
npm run dev
```

### 4. CORS Issues
The frontend may not be able to communicate with the backend.

**Solution**: Check that the backend CORS configuration allows the frontend origin.

## Debugging Steps

### Step 1: Check Browser Console
Open the browser console (F12) and look for these logs when clicking the button:

```
💰 Withdraw button clicked
Card Last 4: [value or null]
Available Balance: [value]
Is Disabled: [true or false]
```

If you see "Is Disabled: true", the button is disabled. Check why:
- If "Card Last 4: null" → Add a payment method first
- If "Available Balance: 0.00" → You need to have completed appointments with earnings

### Step 2: Check API Responses
When you successfully click the withdraw button and submit, check for these logs:

```
🔵 Withdraw button clicked
Amount: [entered amount]
✅ Amount valid, proceeding with withdrawal...
🔑 Token: Present
🌐 API URL: http://localhost:3000/api/earnings/withdraw
📤 Request body: { amount: [amount] }
📥 Response status: [200/400/500]
📥 Response data: [response object]
```

### Step 3: Common Error Messages

| Error Message | Cause | Solution |
|--------------|-------|----------|
| "No payment method found. Please add a payment method first." | No active payment method in database | Click "Add payment method" button |
| "Insufficient balance" | Withdrawal amount exceeds available balance | Enter a smaller amount |
| "Invalid withdrawal amount" | Amount is 0 or negative | Enter a positive amount |
| "Network error. Please try again." | Backend server not running or CORS issue | Check backend server is running |

### Step 4: Verify Backend Endpoint
Test the endpoint directly:

```bash
cd Backend
node scripts/test-withdraw-endpoint.js
```

Update the script with valid Qari credentials first.

## Quick Fix Checklist

- [ ] Backend server is running (`npm run dev` in Backend folder)
- [ ] Migration 011 has been run
- [ ] You're logged in as a Qari user
- [ ] You have added a payment method
- [ ] You have available balance (completed appointments)
- [ ] The withdraw amount is valid and less than available balance

## Testing the Feature

1. **Login as a Qari**
2. **Add a payment method** (any 4-digit number for testing)
3. **Ensure you have earnings** (need completed appointments)
4. **Click "Withdraw Money"**
5. **Enter an amount** less than or equal to available balance
6. **Click "Withdraw"**
7. **Check the withdrawal history table** for the new entry

## Files Modified for Debugging

- `Frontend/src/components/QariEarnings.jsx` - Added console.log statements
- `Backend/scripts/test-withdraw-endpoint.js` - Created test script

## Next Steps

After identifying the issue using the console logs:
1. Remove the debug console.log statements if desired
2. Implement proper user feedback for disabled button states
3. Add tooltips explaining why the button is disabled

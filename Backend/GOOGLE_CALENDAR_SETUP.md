# Google Calendar API Setup Guide

This guide explains how to set up Google Calendar API integration to create real Google Meet meetings for bookings.

## Overview

The system uses Google Calendar API to create actual calendar events with Google Meet links when students complete payment. This creates real, working Google Meet rooms that both Qari and Student can join.

## Prerequisites

1. A Google Cloud Project
2. Google Calendar API enabled
3. OAuth 2.0 credentials configured

## Step-by-Step Setup

### 1. Create Google Cloud Project

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select an existing one
3. Note your Project ID

### 2. Enable Google Calendar API

1. In Google Cloud Console, go to **APIs & Services** > **Library**
2. Search for "Google Calendar API"
3. Click on it and press **Enable**

### 3. Create OAuth 2.0 Credentials

1. Go to **APIs & Services** > **Credentials**
2. Click **Create Credentials** > **OAuth client ID**
3. If prompted, configure the OAuth consent screen:
   - Choose **External** (unless you have a Google Workspace)
   - Fill in required fields (App name, User support email, Developer contact)
   - Add scopes: `https://www.googleapis.com/auth/calendar` and `https://www.googleapis.com/auth/calendar.events`
   - Add test users (your email addresses)
   - Save and continue
4. For Application type, choose **Web application**
5. Add Authorized redirect URIs:
   - `http://localhost:3000/auth/google/callback` (for development)
   - Your production callback URL (for production)
6. Click **Create**
7. Copy the **Client ID** and **Client Secret**

### 4. Get Refresh Token

You need to obtain a refresh token for the OAuth2 client. Here's how:

#### Option A: Using OAuth2 Playground (Recommended for Testing)

1. Go to [OAuth 2.0 Playground](https://developers.google.com/oauthplayground/)
2. Click the gear icon (⚙️) in the top right
3. Check "Use your own OAuth credentials"
4. Enter your Client ID and Client Secret
5. In the left panel, find "Calendar API v3"
6. Select these scopes:
   - `https://www.googleapis.com/auth/calendar`
   - `https://www.googleapis.com/auth/calendar.events`
7. Click "Authorize APIs"
8. Sign in with the Google account that will create the calendar events
9. Click "Exchange authorization code for tokens"
10. Copy the **Refresh token** (not the access token)

#### Option B: Using Node.js Script

Create a script to get the refresh token:

```javascript
import { google } from 'googleapis';
import readline from 'readline';

const oauth2Client = new google.auth.OAuth2(
  'YOUR_CLIENT_ID',
  'YOUR_CLIENT_SECRET',
  'http://localhost:3000/auth/google/callback'
);

const scopes = [
  'https://www.googleapis.com/auth/calendar',
  'https://www.googleapis.com/auth/calendar.events'
];

const authUrl = oauth2Client.generateAuthUrl({
  access_type: 'offline',
  scope: scopes
});

console.log('Authorize this app by visiting this url:', authUrl);

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

rl.question('Enter the code from that page here: ', (code) => {
  oauth2Client.getToken(code, (err, token) => {
    if (err) return console.error('Error retrieving access token', err);
    console.log('Refresh Token:', token.refresh_token);
    rl.close();
  });
});
```

### 5. Configure Environment Variables

Add these variables to your `.env` file:

```env
# Google Calendar API Configuration
GOOGLE_CLIENT_ID=your_client_id_here
GOOGLE_CLIENT_SECRET=your_client_secret_here
GOOGLE_REFRESH_TOKEN=your_refresh_token_here
GOOGLE_REDIRECT_URI=http://localhost:3000/auth/google/callback

# Optional: Default timezone (defaults to Asia/Karachi)
TIMEZONE=Asia/Karachi

# Optional: Default Qari email (used if qariEmail is not provided)
DEFAULT_QARI_EMAIL=qari@example.com
```

### 6. Test the Integration

1. Start your backend server
2. Create a test booking through payment
3. Check the console logs for:
   - `✅ Created Google Calendar event with Meet link for booking X`
   - The meeting link should be a real Google Meet URL
4. Check the email sent to the student - it should contain a working Google Meet link
5. Verify the calendar event was created in the Google account used for authentication

## How It Works

1. **When Payment Succeeds**: The Stripe webhook handler receives the payment success event
2. **Booking Creation**: A booking record is created in the database
3. **Google Calendar Event**: The system calls `createGoogleCalendarEventWithMeet()` which:
   - Authenticates with Google using OAuth2
   - Creates a calendar event with Google Meet enabled
   - Adds both Qari and Student as attendees
   - Sets up reminders (1 day before and 10 minutes before)
   - Sends calendar invites to both parties
4. **Meeting Link Storage**: The Google Meet link is stored in the `meeting_link` column
5. **Email Notifications**: Both parties receive emails with the meeting link

## Fallback Behavior

If Google Calendar API is not configured or fails:
- The system falls back to generating a simple Google Meet link format
- Booking is still confirmed
- Emails are sent without meeting links
- You'll see warnings in the console logs

## Troubleshooting

### Error: "Invalid Credentials"
- Check that `GOOGLE_REFRESH_TOKEN` is correct
- Ensure the refresh token hasn't expired
- Re-generate the refresh token if needed

### Error: "Calendar API not enabled"
- Go to Google Cloud Console and enable Google Calendar API

### Error: "Insufficient permissions"
- Check that the OAuth scopes include calendar permissions
- Re-authorize the application with the correct scopes

### No Meeting Link Generated
- Check console logs for specific error messages
- Verify environment variables are set correctly
- Ensure the Google account has calendar access

## Security Notes

- **Never commit** `.env` file to version control
- Store credentials securely in production (use environment variables or secret management)
- The refresh token provides long-term access - keep it secure
- Consider using a service account for production if you don't need user-specific calendars

## Production Considerations

1. **Service Account**: For production, consider using a Google Service Account instead of OAuth2
2. **Domain-wide Delegation**: If using Google Workspace, set up domain-wide delegation
3. **Error Handling**: The system gracefully handles API failures and continues booking confirmation
4. **Rate Limiting**: Google Calendar API has rate limits - monitor usage
5. **Calendar Permissions**: Ensure the Google account has permission to create events

## Support

For issues or questions:
- Check Google Calendar API documentation: https://developers.google.com/calendar
- Review console logs for detailed error messages
- Verify all environment variables are set correctly



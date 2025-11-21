# 📧 Email Setup Guide - Fix Gmail Authentication Issues

This guide will help you configure Gmail SMTP to send booking confirmation emails, payment confirmations, and other notifications.

## 🔴 Current Issue

You're seeing this error:
```
Invalid login: 535-5.7.8 Username and Password not accepted
Error code: EAUTH
```

This happens because Gmail no longer allows regular passwords for SMTP. You need to use an **App Password**.

---

## ✅ Solution: Use Gmail App Password

### Step 1: Enable 2-Step Verification (Required)

1. Go to your [Google Account](https://myaccount.google.com/)
2. Click **Security** in the left sidebar
3. Under "Signing in to Google", find **2-Step Verification**
4. Click **Get Started** and follow the prompts
5. Complete the setup (you'll need your phone)

**Note:** App Passwords only work if 2-Step Verification is enabled.

---

### Step 2: Generate Gmail App Password

1. Go back to [Google Account Security](https://myaccount.google.com/security)
2. Under "Signing in to Google", find **App passwords**
   - If you don't see it, make sure 2-Step Verification is enabled
3. Click **App passwords**
4. You may need to sign in again
5. Select app: **Mail**
6. Select device: **Other (Custom name)**
7. Enter a name like: **Quranic Platform Backend**
8. Click **Generate**
9. **Copy the 16-character password** (it looks like: `abcd efgh ijkl mnop`)
   - ⚠️ **Important:** You can only see this password once! Copy it immediately.

---

### Step 3: Configure Environment Variables

1. Navigate to your `Backend` folder
2. Create or edit the `.env` file (if it doesn't exist)

```bash
cd Backend
# Create .env file if it doesn't exist
touch .env  # On Windows: type nul > .env
```

3. Add these lines to your `.env` file:

```env
# Gmail SMTP Configuration
SMTP_USER=your-email@gmail.com
SMTP_PASS=abcdefghijklmnop
SMTP_FROM=your-email@gmail.com
```

**Replace:**
- `your-email@gmail.com` with your actual Gmail address
- `abcdefghijklmnop` with the 16-character App Password you generated (remove spaces)

**Example:**
```env
SMTP_USER=teamtestsphere@gmail.com
SMTP_PASS=abcd efgh ijkl mnop
SMTP_FROM=teamtestsphere@gmail.com
```

**Note:** The App Password can have spaces, but it's better to remove them:
```env
SMTP_PASS=abcdefghijklmnop  # Remove spaces
```

---

### Step 4: Restart Your Backend Server

After updating the `.env` file:

1. **Stop** your current backend server (Ctrl+C)
2. **Restart** it:

```bash
cd Backend
npm run dev
```

3. Check the console - you should see:
```
📧 Initializing email transporter with: your-email@gmail.com
```

---

## 🧪 Testing Email Configuration

### Test 1: Check Environment Variables

The server will log an error if credentials are missing:
```
❌ Email credentials not configured!
   SMTP_USER/EMAIL_USER: Missing
   SMTP_PASS/EMAIL_PASS: Missing
```

If you see this, your `.env` file isn't being loaded. Check:
- File is named exactly `.env` (not `.env.txt` or `.env.example`)
- File is in the `Backend` folder (same folder as `package.json`)
- You've restarted the server after creating/editing `.env`

### Test 2: Test Email Sending

1. Make a booking through the payment flow
2. Check the backend logs - you should see:
```
✅ Booking Confirmation email sent
✅ Payment Confirmation email sent
✅ Qari Notification email sent
```

3. Check the student's email inbox (and spam folder)

---

## 🔧 Alternative: Using Other Email Services

If you prefer not to use Gmail, you can use other SMTP services:

### Option 1: SendGrid (Recommended for Production)

1. Sign up at [SendGrid](https://sendgrid.com/)
2. Create an API key
3. Update your `.env`:

```env
SMTP_HOST=smtp.sendgrid.net
SMTP_PORT=587
SMTP_USER=apikey
SMTP_PASS=your_sendgrid_api_key
SMTP_FROM=noreply@yourdomain.com
```

4. Update `Backend/src/utils/emailService.js`:

```javascript
transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.sendgrid.net',
  port: process.env.SMTP_PORT || 587,
  secure: false,
  auth: {
    user: process.env.SMTP_USER || 'apikey',
    pass: process.env.SMTP_PASS
  }
})
```

### Option 2: Mailgun

1. Sign up at [Mailgun](https://www.mailgun.com/)
2. Get your SMTP credentials
3. Update `.env`:

```env
SMTP_HOST=smtp.mailgun.org
SMTP_PORT=587
SMTP_USER=postmaster@your-domain.mailgun.org
SMTP_PASS=your_mailgun_password
SMTP_FROM=noreply@yourdomain.com
```

### Option 3: Outlook/Hotmail

```env
SMTP_HOST=smtp-mail.outlook.com
SMTP_PORT=587
SMTP_USER=your-email@outlook.com
SMTP_PASS=your_outlook_app_password
SMTP_FROM=your-email@outlook.com
```

**Note:** Outlook also requires App Passwords (similar to Gmail).

---

## 🐛 Troubleshooting

### Issue 1: "Username and Password not accepted"

**Causes:**
- Using regular Gmail password instead of App Password
- 2-Step Verification not enabled
- App Password copied incorrectly (with spaces or missing characters)

**Solution:**
1. Verify 2-Step Verification is enabled
2. Generate a new App Password
3. Copy it exactly (remove spaces)
4. Restart server

### Issue 2: "Email credentials not configured"

**Causes:**
- `.env` file doesn't exist
- `.env` file in wrong location
- Environment variables not loaded

**Solution:**
1. Check `.env` file exists in `Backend` folder
2. Verify file name is exactly `.env` (not `.env.txt`)
3. Check file has correct format (no extra spaces, proper line breaks)
4. Restart server

### Issue 3: Emails go to Spam

**Causes:**
- Using free email service (Gmail/Outlook)
- No SPF/DKIM records (for custom domains)

**Solutions:**
- Ask users to check spam folder
- Use professional email service (SendGrid, Mailgun)
- Set up SPF/DKIM records for custom domain

### Issue 4: "Connection timeout"

**Causes:**
- Firewall blocking SMTP port
- Wrong SMTP host/port

**Solution:**
1. Check firewall allows port 587 (TLS) or 465 (SSL)
2. Verify SMTP host and port are correct
3. Try port 465 with `secure: true`:

```javascript
transporter = nodemailer.createTransport({
  service: 'gmail',
  secure: true, // Use SSL
  port: 465,
  auth: {
    user: emailUser,
    pass: emailPass
  }
})
```

---

## 📋 Quick Checklist

- [ ] 2-Step Verification enabled on Google Account
- [ ] App Password generated and copied
- [ ] `.env` file created in `Backend` folder
- [ ] `SMTP_USER` set to your Gmail address
- [ ] `SMTP_PASS` set to 16-character App Password (no spaces)
- [ ] `SMTP_FROM` set to your Gmail address
- [ ] Backend server restarted
- [ ] Test booking made to verify emails send

---

## 🔒 Security Best Practices

1. **Never commit `.env` to Git**
   - Add `.env` to `.gitignore`
   - Use `.env.example` as a template

2. **Use App Passwords, not regular passwords**
   - Regular passwords won't work
   - App Passwords are more secure

3. **Rotate App Passwords regularly**
   - Generate new ones every 3-6 months
   - Revoke old ones in Google Account settings

4. **Use environment-specific configurations**
   - Different credentials for development/production
   - Use secret management services in production (AWS Secrets Manager, etc.)

---

## 📞 Need Help?

If you're still having issues:

1. Check backend logs for specific error messages
2. Verify `.env` file format (no extra spaces, proper quotes if needed)
3. Test with a simple email script:

```javascript
// test-email.js
import nodemailer from 'nodemailer'
import dotenv from 'dotenv'

dotenv.config()

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS
  }
})

transporter.sendMail({
  from: process.env.SMTP_FROM,
  to: 'your-test-email@gmail.com',
  subject: 'Test Email',
  text: 'This is a test email'
}, (err, info) => {
  if (err) {
    console.error('Error:', err)
  } else {
    console.log('Email sent:', info.messageId)
  }
})
```

Run it:
```bash
node test-email.js
```

---

## ✅ Success Indicators

When everything is configured correctly, you'll see:

1. **Backend logs:**
```
📧 Initializing email transporter with: your-email@gmail.com
✅ Booking Confirmation email sent
✅ Payment Confirmation email sent
✅ Qari Notification email sent
```

2. **No authentication errors** in logs

3. **Emails received** in inbox (check spam folder too)

---

**Last Updated:** 2025-01-XX
**Maintained by:** Development Team


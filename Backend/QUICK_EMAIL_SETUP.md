# ⚡ Quick Email Setup (5 Minutes)

## Step-by-Step Instructions

### 1️⃣ Enable 2-Step Verification (2 minutes)
1. Go to: https://myaccount.google.com/security
2. Click **2-Step Verification** → **Get Started**
3. Follow the prompts (you'll need your phone)

### 2️⃣ Generate App Password (1 minute)
1. Go to: https://myaccount.google.com/apppasswords
2. Select: **Mail** → **Other (Custom name)**
3. Enter name: `Quranic Platform`
4. Click **Generate**
5. **Copy the 16-character password** (you'll only see it once!)

### 3️⃣ Create `.env` File (1 minute)
1. Open `Backend` folder
2. Create a file named `.env` (exactly this name)
3. Add these lines:

```env
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-16-char-app-password
SMTP_FROM=your-email@gmail.com
```

**Example:**
```env
SMTP_USER=teamtestsphere@gmail.com
SMTP_PASS=abcdefghijklmnop
SMTP_FROM=teamtestsphere@gmail.com
```

### 4️⃣ Restart Server (1 minute)
```bash
# Stop server (Ctrl+C)
# Then restart:
cd Backend
npm run dev
```

### ✅ Done!

Test by making a booking. Check backend logs for:
```
✅ Booking Confirmation email sent
```

---

## 🔴 Common Issues

**"Username and Password not accepted"**
→ You're using regular password. Use App Password instead.

**"Email credentials not configured"**
→ `.env` file missing or in wrong location. Must be in `Backend` folder.

**Emails not received**
→ Check spam folder. Gmail sometimes filters automated emails.

---

📖 **Full Guide:** See `EMAIL_SETUP_GUIDE.md` for detailed instructions and troubleshooting.


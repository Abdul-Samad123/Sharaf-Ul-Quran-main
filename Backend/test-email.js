/**
 * Email Configuration Test Script
 * 
 * This script tests your Gmail SMTP configuration.
 * Run it to verify your email setup is working correctly.
 * 
 * Usage:
 *   node test-email.js your-test-email@gmail.com
 */

import nodemailer from 'nodemailer'
import dotenv from 'dotenv'

// Load environment variables
dotenv.config()

// Get test email from command line argument
const testEmail = process.argv[2]

if (!testEmail) {
  console.error('❌ Please provide a test email address')
  console.log('Usage: node test-email.js your-email@gmail.com')
  process.exit(1)
}

// Get email credentials
const emailUser = process.env.SMTP_USER || process.env.EMAIL_USER
const emailPass = process.env.SMTP_PASS || process.env.EMAIL_PASS
const emailFrom = process.env.SMTP_FROM || process.env.EMAIL_USER || emailUser

console.log('🧪 Testing Email Configuration...\n')
console.log('Configuration:')
console.log('  SMTP_USER:', emailUser ? '✅ Set' : '❌ Missing')
console.log('  SMTP_PASS:', emailPass ? '✅ Set' : '❌ Missing')
console.log('  SMTP_FROM:', emailFrom || '❌ Missing')
console.log('  Test Email:', testEmail)
console.log('')

if (!emailUser || !emailPass) {
  console.error('❌ Email credentials not configured!')
  console.error('')
  console.error('Please set SMTP_USER and SMTP_PASS in your .env file.')
  console.error('See EMAIL_SETUP_GUIDE.md for instructions.')
  process.exit(1)
}

// Create transporter
console.log('📧 Creating email transporter...')
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: emailUser,
    pass: emailPass
  }
})

// Verify connection
console.log('🔍 Verifying SMTP connection...')
transporter.verify((error, success) => {
  if (error) {
    console.error('❌ SMTP Verification Failed!')
    console.error('')
    console.error('Error:', error.message)
    console.error('')
    
    if (error.code === 'EAUTH') {
      console.error('🔴 Authentication Error!')
      console.error('')
      console.error('This usually means:')
      console.error('  1. You\'re using a regular Gmail password (not App Password)')
      console.error('  2. 2-Step Verification is not enabled')
      console.error('  3. App Password is incorrect')
      console.error('')
      console.error('See EMAIL_SETUP_GUIDE.md for how to create an App Password.')
    } else if (error.code === 'ECONNECTION') {
      console.error('🔴 Connection Error!')
      console.error('')
      console.error('This usually means:')
      console.error('  1. Internet connection issue')
      console.error('  2. Firewall blocking SMTP port 587')
      console.error('  3. Gmail service is down')
    }
    
    process.exit(1)
  } else {
    console.log('✅ SMTP Connection Verified!')
    console.log('')
    
    // Send test email
    console.log('📨 Sending test email...')
    const mailOptions = {
      from: emailFrom,
      to: testEmail,
      subject: '✅ Email Configuration Test - Quranic Platform',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <h2 style="color: #059669;">✅ Email Configuration Successful!</h2>
          <p>Congratulations! Your email configuration is working correctly.</p>
          <p>This is a test email from your Quranic Platform backend.</p>
          <div style="background-color: #f0fdf4; padding: 15px; border-radius: 8px; margin: 20px 0;">
            <p><strong>Configuration Details:</strong></p>
            <p>SMTP User: ${emailUser}</p>
            <p>From Address: ${emailFrom}</p>
            <p>Test Time: ${new Date().toLocaleString()}</p>
          </div>
          <p style="color: #666; font-size: 12px;">
            If you received this email, your booking confirmation emails will work correctly!
          </p>
        </div>
      `,
      text: `
Email Configuration Successful!

Congratulations! Your email configuration is working correctly.

This is a test email from your Quranic Platform backend.

Configuration Details:
- SMTP User: ${emailUser}
- From Address: ${emailFrom}
- Test Time: ${new Date().toLocaleString()}

If you received this email, your booking confirmation emails will work correctly!
      `
    }
    
    transporter.sendMail(mailOptions, (error, info) => {
      if (error) {
        console.error('❌ Failed to send test email!')
        console.error('')
        console.error('Error:', error.message)
        process.exit(1)
      } else {
        console.log('✅ Test email sent successfully!')
        console.log('')
        console.log('Email Details:')
        console.log('  Message ID:', info.messageId)
        console.log('  Response:', info.response)
        console.log('')
        console.log('📬 Please check your inbox:', testEmail)
        console.log('   (Also check spam folder if not received)')
        console.log('')
        console.log('✅ Your email configuration is working correctly!')
        console.log('   Booking confirmation emails will now be sent successfully.')
      }
    })
  }
})


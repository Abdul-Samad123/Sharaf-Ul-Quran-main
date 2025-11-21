import nodemailer from 'nodemailer'
import { generateReceiptPDF } from './pdfReceiptGenerator.js'

// Initialize email transporter (reusing existing SMTP configuration)
let transporter = null

function getTransporter() {
  if (!transporter) {
    const emailUser = process.env.SMTP_USER || process.env.EMAIL_USER;
    const emailPass = process.env.SMTP_PASS || process.env.EMAIL_PASS;
    
    if (!emailUser || !emailPass) {
      console.error('❌ Email credentials not configured!');
      console.error('   SMTP_USER/EMAIL_USER:', emailUser ? 'Set' : 'Missing');
      console.error('   SMTP_PASS/EMAIL_PASS:', emailPass ? 'Set' : 'Missing');
      throw new Error('Email service not configured. Please set SMTP_USER and SMTP_PASS environment variables.');
    }
    
    console.log('📧 Initializing email transporter with:', emailUser);
    transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: emailUser,
        pass: emailPass
      }
    })
  }
  return transporter
}

/**
 * Send booking confirmation email to student with meeting link
 * @param {string} studentEmail - Student's email address
 * @param {Object} bookingDetails - Booking information
 * @param {string} meetingLink - Google Meet meeting link
 */
export async function sendBookingConfirmation(studentEmail, bookingDetails, meetingLink) {
  console.log('📧 sendBookingConfirmation called');
  console.log('   To:', studentEmail);
  console.log('   Meeting Link:', meetingLink || 'None');
  
  try {
    const { qariName, slotDate, startTime, endTime, bookingId } = bookingDetails
    
    if (!studentEmail) {
      console.error('❌ No student email provided');
      return false;
    }
    
    // Format date properly - handle both Date objects and YYYY-MM-DD strings
    let formattedDate
    if (slotDate instanceof Date) {
      formattedDate = slotDate.toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      })
    } else if (typeof slotDate === 'string') {
      // Parse YYYY-MM-DD format string
      const dateMatch = slotDate.match(/^(\d{4})-(\d{2})-(\d{2})$/)
      if (dateMatch) {
        const year = parseInt(dateMatch[1])
        const month = parseInt(dateMatch[2]) - 1 // JavaScript months are 0-indexed
        const day = parseInt(dateMatch[3])
        const dateObj = new Date(year, month, day)
        formattedDate = dateObj.toLocaleDateString('en-US', {
          weekday: 'long',
          year: 'numeric',
          month: 'long',
          day: 'numeric'
        })
      } else {
        // Try parsing as-is
        const dateObj = new Date(slotDate + 'T12:00:00')
        if (!isNaN(dateObj.getTime())) {
          formattedDate = dateObj.toLocaleDateString('en-US', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric'
          })
        } else {
          formattedDate = slotDate // Fallback to original string
        }
      }
    } else {
      formattedDate = String(slotDate)
    }
    
    const htmlContent = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <h2 style="color: #059669;">✅ Booking Confirmed!</h2>
        <p>Dear Student,</p>
        <p>Your booking has been confirmed successfully. Here are your booking details:</p>
        
        <div style="background-color: #f0fdf4; padding: 15px; border-radius: 8px; margin: 20px 0;">
          <p><strong>Qari:</strong> ${qariName}</p>
          <p><strong>Date:</strong> ${formattedDate}</p>
          <p><strong>Time:</strong> ${startTime} - ${endTime}</p>
          <p><strong>Booking ID:</strong> ${bookingId || 'N/A'}</p>
        </div>
        
        ${meetingLink ? `
          <div style="margin: 20px 0; background-color: #e0f2fe; padding: 15px; border-radius: 8px; border-left: 4px solid #0288d1;">
            <p><strong>🎥 Google Meet Link:</strong></p>
            <p><a href="${meetingLink}" style="color: #0288d1; text-decoration: none; font-weight: bold;">${meetingLink}</a></p>
            <p style="font-size: 12px; color: #666; margin-top: 8px;">Click this link to join your session at the scheduled time.</p>
          </div>
        ` : ''}
        
        <p>Please join the Google Meet session at the scheduled time using the link above.</p>
        <p>If you have any questions, please contact your Qari.</p>
        
        <p style="margin-top: 30px; color: #666; font-size: 12px;">
          This is an automated message. Please do not reply to this email.
        </p>
      </div>
    `
    
    const textContent = `
Booking Confirmed!

Dear Student,

Your booking has been confirmed successfully.

Qari: ${qariName}
Date: ${formattedDate}
Time: ${startTime} - ${endTime}
Booking ID: ${bookingId || 'N/A'}

${meetingLink ? `Google Meet Link: ${meetingLink}` : ''}

Please join the Google Meet session at the scheduled time using the link above.

If you have any questions, please contact your Qari.
    `
    
    const mailOptions = {
      from: process.env.SMTP_FROM || process.env.EMAIL_USER || 'teamtestsphere@gmail.com',
      to: studentEmail,
      subject: 'Booking Confirmation - Your Session is Confirmed',
      text: textContent,
      html: htmlContent
    }
    
    console.log('   Attempting to send email...');
    const info = await getTransporter().sendMail(mailOptions)
    console.log('   ✅ Booking confirmation email sent successfully');
    console.log('   Message ID:', info?.messageId || 'N/A');
    return true
  } catch (err) {
    console.error('   ❌ Failed to send booking confirmation email:', err.message);
    console.error('   Error code:', err.code);
    console.error('   Error response:', err.response);
    return false
  }
}

/**
 * Send payment confirmation email to student with PDF receipt attachment
 * @param {string} studentEmail - Student's email address
 * @param {Object} paymentDetails - Payment information
 * @param {number} paymentDetails.amount - Payment amount (in dollars, not cents)
 * @param {string} paymentDetails.currency - Currency code (e.g., 'USD')
 * @param {string} paymentDetails.paymentIntentId - Stripe payment intent ID
 * @param {Date|string} paymentDetails.transactionDate - Transaction date
 * @param {string} [paymentDetails.studentName] - Student's full name (for receipt)
 * @param {string} [paymentDetails.qariName] - Qari's full name (for receipt)
 * @param {string|number} [paymentDetails.bookingId] - Booking ID (for receipt)
 * @param {string} [paymentDetails.slotDate] - Booking date (for receipt)
 * @param {string} [paymentDetails.startTime] - Session start time (for receipt)
 * @param {string} [paymentDetails.endTime] - Session end time (for receipt)
 */
export async function sendPaymentConfirmation(studentEmail, paymentDetails) {
  console.log('📧 sendPaymentConfirmation called');
  console.log('   To:', studentEmail);
  
  try {
    if (!studentEmail) {
      console.error('❌ No student email provided');
      return false;
    }
    
    const { 
      amount, 
      currency = 'USD', 
      paymentIntentId, 
      transactionDate,
      studentName,
      qariName,
      bookingId,
      slotDate,
      startTime,
      endTime
    } = paymentDetails
    
    // Handle amount - if it's in cents (>= 1000), convert to dollars
    // Otherwise assume it's already in dollars
    const amountInDollars = amount >= 1000 ? amount / 100 : amount
    const formattedAmount = amountInDollars.toFixed(2)
    const formattedDate = transactionDate 
      ? new Date(transactionDate).toLocaleString('en-US')
      : new Date().toLocaleString('en-US')
    
    // Generate PDF receipt if we have enough information
    let pdfBuffer = null
    if (studentName && qariName && paymentIntentId) {
      try {
        console.log('   📄 Generating PDF receipt...');
        pdfBuffer = await generateReceiptPDF({
          studentName,
          studentEmail,
          qariName: qariName || 'N/A',
          amount: amountInDollars,
          currency,
          paymentIntentId,
          bookingId: bookingId || null,
          slotDate: slotDate || null,
          startTime: startTime || null,
          endTime: endTime || null,
          transactionDate: transactionDate || new Date()
        })
        console.log('   ✅ PDF receipt generated successfully');
      } catch (pdfError) {
        console.error('   ⚠️ Failed to generate PDF receipt:', pdfError.message);
        // Continue without PDF attachment
      }
    } else {
      console.log('   ⚠️ Insufficient data for PDF receipt generation (missing studentName, qariName, or paymentIntentId)');
    }
    
    const htmlContent = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <h2 style="color: #059669;">💳 Payment Successful!</h2>
        <p>Dear ${studentName || 'Student'},</p>
        <p>Your payment has been processed successfully. Here are your payment details:</p>
        
        <div style="background-color: #f0fdf4; padding: 15px; border-radius: 8px; margin: 20px 0;">
          <p><strong>Amount:</strong> ${currency} ${formattedAmount}</p>
          <p><strong>Transaction ID:</strong> ${paymentIntentId}</p>
          <p><strong>Date:</strong> ${formattedDate}</p>
        </div>
        
        ${pdfBuffer ? `
          <div style="background-color: #e0f2fe; padding: 15px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #0288d1;">
            <p><strong>📄 Payment Receipt:</strong></p>
            <p style="font-size: 14px; color: #666;">A detailed payment receipt has been attached to this email for your records.</p>
          </div>
        ` : ''}
        
        <p>Your booking will be confirmed shortly. You will receive a separate email with your booking details and meeting link.</p>
        
        <p style="margin-top: 30px; color: #666; font-size: 12px;">
          This is an automated message. Please do not reply to this email.
        </p>
      </div>
    `
    
    const textContent = `
Payment Successful!

Dear ${studentName || 'Student'},

Your payment has been processed successfully.

Amount: ${currency} ${formattedAmount}
Transaction ID: ${paymentIntentId}
Date: ${formattedDate}

${pdfBuffer ? 'A detailed payment receipt has been attached to this email for your records.\n' : ''}

Your booking will be confirmed shortly. You will receive a separate email with your booking details and meeting link.
    `
    
    const mailOptions = {
      from: process.env.SMTP_FROM || process.env.EMAIL_USER || 'teamtestsphere@gmail.com',
      to: studentEmail,
      subject: 'Payment Confirmation - Receipt Attached',
      text: textContent,
      html: htmlContent,
      attachments: pdfBuffer ? [
        {
          filename: `Payment_Receipt_${paymentIntentId.slice(-12)}.pdf`,
          content: pdfBuffer,
          contentType: 'application/pdf'
        }
      ] : []
    }
    
    console.log('   Attempting to send email...');
    const info = await getTransporter().sendMail(mailOptions)
    console.log('   ✅ Payment confirmation email sent successfully');
    console.log('   Message ID:', info?.messageId || 'N/A');
    if (pdfBuffer) {
      console.log('   📎 PDF receipt attached');
    }
    return true
  } catch (err) {
    console.error('   ❌ Failed to send payment confirmation email:', err.message);
    console.error('   Error code:', err.code);
    console.error('   Error response:', err.response);
    return false
  }
}

/**
 * Notify Qari of new booking with meeting details
 * @param {string} qariEmail - Qari's email address
 * @param {Object} bookingDetails - Booking information
 * @param {string} meetingLink - Google Meet meeting link
 */
export async function notifyQariNewBooking(qariEmail, bookingDetails, meetingLink) {
  console.log('📧 notifyQariNewBooking called');
  console.log('   To:', qariEmail);
  console.log('   Meeting Link:', meetingLink || 'None');
  
  try {
    if (!qariEmail) {
      console.error('❌ No Qari email provided');
      return false;
    }
    
    const { studentName, studentEmail, slotDate, startTime, endTime, bookingId } = bookingDetails
    
    const formattedDate = new Date(slotDate).toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    })
    
    const htmlContent = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <h2 style="color: #059669;">📅 New Booking Received!</h2>
        <p>Dear Qari,</p>
        <p>You have received a new booking. Here are the booking details:</p>
        
        <div style="background-color: #f0fdf4; padding: 15px; border-radius: 8px; margin: 20px 0;">
          <p><strong>Student:</strong> ${studentName}</p>
          <p><strong>Student Email:</strong> ${studentEmail || 'N/A'}</p>
          <p><strong>Date:</strong> ${formattedDate}</p>
          <p><strong>Time:</strong> ${startTime} - ${endTime}</p>
          <p><strong>Booking ID:</strong> ${bookingId || 'N/A'}</p>
        </div>
        
        ${meetingLink ? `
          <div style="margin: 20px 0; background-color: #e0f2fe; padding: 15px; border-radius: 8px; border-left: 4px solid #0288d1;">
            <p><strong>🎥 Google Meet Link:</strong></p>
            <p><a href="${meetingLink}" style="color: #0288d1; text-decoration: none; font-weight: bold;">${meetingLink}</a></p>
            <p style="font-size: 12px; color: #666; margin-top: 8px;">Use this link to host the session at the scheduled time.</p>
          </div>
        ` : ''}
        
        <p>Please prepare for this session accordingly and join the Google Meet at the scheduled time.</p>
        
        <p style="margin-top: 30px; color: #666; font-size: 12px;">
          This is an automated message. Please do not reply to this email.
        </p>
      </div>
    `
    
    const textContent = `
New Booking Received!

Dear Qari,

You have received a new booking.

Student: ${studentName}
Student Email: ${studentEmail || 'N/A'}
Date: ${formattedDate}
Time: ${startTime} - ${endTime}
Booking ID: ${bookingId || 'N/A'}

${meetingLink ? `Google Meet Link: ${meetingLink}` : ''}

Please prepare for this session accordingly and join the Google Meet at the scheduled time.
    `
    
    const mailOptions = {
      from: process.env.SMTP_FROM || process.env.EMAIL_USER || 'teamtestsphere@gmail.com',
      to: qariEmail,
      subject: 'New Booking Received',
      text: textContent,
      html: htmlContent
    }
    
    console.log('   Attempting to send email...');
    const info = await getTransporter().sendMail(mailOptions)
    console.log('   ✅ Qari notification email sent successfully');
    console.log('   Message ID:', info?.messageId || 'N/A');
    return true
  } catch (err) {
    console.error('   ❌ Failed to send Qari notification email:', err.message);
    console.error('   Error code:', err.code);
    console.error('   Error response:', err.response);
    return false
  }
}



import PDFDocument from 'pdfkit'

/**
 * Generate a professional payment receipt PDF
 * @param {Object} receiptData - Receipt information
 * @param {string} receiptData.studentName - Student's full name
 * @param {string} receiptData.studentEmail - Student's email
 * @param {string} receiptData.qariName - Qari's full name
 * @param {number} receiptData.amount - Payment amount (in dollars, not cents)
 * @param {string} receiptData.currency - Currency code (e.g., 'USD')
 * @param {string} receiptData.paymentIntentId - Stripe payment intent ID
 * @param {string} receiptData.bookingId - Booking ID
 * @param {string} receiptData.slotDate - Booking date (YYYY-MM-DD format)
 * @param {string} receiptData.startTime - Session start time
 * @param {string} receiptData.endTime - Session end time
 * @param {Date|string} receiptData.transactionDate - Transaction date
 * @returns {Promise<Buffer>} PDF buffer
 */
export async function generateReceiptPDF(receiptData) {
  return new Promise((resolve, reject) => {
    try {
      const {
        studentName,
        studentEmail,
        qariName,
        amount,
        currency = 'USD',
        paymentIntentId,
        bookingId,
        slotDate,
        startTime,
        endTime,
        transactionDate
      } = receiptData

      // Create PDF document
      const doc = new PDFDocument({
        size: 'A4',
        margins: { top: 50, bottom: 50, left: 50, right: 50 }
      })

      // Collect PDF data
      const chunks = []
      doc.on('data', chunk => chunks.push(chunk))
      doc.on('end', () => resolve(Buffer.concat(chunks)))
      doc.on('error', reject)

      // Colors
      const primaryColor = '#059669' // Green
      const darkGray = '#1f2937'
      const lightGray = '#6b7280'
      const borderGray = '#e5e7eb'
      const bgGray = '#f9fafb'

      // Starting Y position
      let currentY = 50

      // Header Section
      doc
        .fillColor(primaryColor)
        .fontSize(28)
        .font('Helvetica-Bold')
        .text('PAYMENT RECEIPT', 50, currentY, { align: 'center', width: 495 })
      
      currentY += 35

      doc
        .fillColor(lightGray)
        .fontSize(10)
        .font('Helvetica')
        .text('Official Receipt for Payment Transaction', 50, currentY, { align: 'center', width: 495 })
      
      currentY += 30

      // Receipt Number and Date Section
      const receiptNumber = `REC-${paymentIntentId.slice(-12).toUpperCase()}`
      const transactionDateObj = transactionDate ? new Date(transactionDate) : new Date()
      const formattedDate = transactionDateObj.toLocaleString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
      })

      // Receipt Info Box
      const receiptInfoY = currentY
      const receiptInfoHeight = 60
      doc
        .rect(50, receiptInfoY, 495, receiptInfoHeight)
        .fillColor(bgGray)
        .fill()
        .strokeColor(borderGray)
        .lineWidth(1)
        .stroke()

      // Receipt Info Content
      doc
        .fillColor(darkGray)
        .fontSize(10)
        .font('Helvetica-Bold')
        .text('Receipt Number:', 60, receiptInfoY + 15)
        .font('Helvetica')
        .text(receiptNumber, 60, receiptInfoY + 30)

      doc
        .font('Helvetica-Bold')
        .text('Date:', 300, receiptInfoY + 15)
        .font('Helvetica')
        .text(formattedDate, 300, receiptInfoY + 30)

      currentY = receiptInfoY + receiptInfoHeight + 20

      // Payment Details Section
      doc
        .fillColor(darkGray)
        .fontSize(14)
        .font('Helvetica-Bold')
        .text('Payment Details', 50, currentY, { underline: true })
      
      currentY += 25

      // Payment Details Box
      const paymentDetailsY = currentY
      const paymentDetailsHeight = 120
      doc
        .rect(50, paymentDetailsY, 495, paymentDetailsHeight)
        .fillColor(bgGray)
        .fill()
        .strokeColor(borderGray)
        .lineWidth(1)
        .stroke()

      // Payment Details Content
      let paymentContentY = paymentDetailsY + 15
      const lineSpacing = 20

      doc
        .fillColor(darkGray)
        .fontSize(10)
        .font('Helvetica-Bold')
        .text('Amount Paid:', 60, paymentContentY)
        .font('Helvetica')
        .text(`${currency.toUpperCase()} ${amount.toFixed(2)}`, 180, paymentContentY)

      paymentContentY += lineSpacing

      doc
        .font('Helvetica-Bold')
        .text('Payment Method:', 60, paymentContentY)
        .font('Helvetica')
        .text('Credit/Debit Card (Stripe)', 180, paymentContentY)

      paymentContentY += lineSpacing

      doc
        .font('Helvetica-Bold')
        .text('Transaction ID:', 60, paymentContentY)
        .font('Helvetica')
        .text(paymentIntentId, 180, paymentContentY)

      paymentContentY += lineSpacing

      doc
        .font('Helvetica-Bold')
        .text('Status:', 60, paymentContentY)
        .fillColor(primaryColor)
        .font('Helvetica-Bold')
        .text('PAID', 180, paymentContentY)

      currentY = paymentDetailsY + paymentDetailsHeight + 20

      // Booking Information Section
      doc
        .fillColor(darkGray)
        .fontSize(14)
        .font('Helvetica-Bold')
        .text('Booking Information', 50, currentY, { underline: true })
      
      currentY += 25

      // Format booking date
      let formattedBookingDate = slotDate
      if (slotDate) {
        try {
          const dateMatch = slotDate.match(/^(\d{4})-(\d{2})-(\d{2})$/)
          if (dateMatch) {
            const year = parseInt(dateMatch[1])
            const month = parseInt(dateMatch[2]) - 1
            const day = parseInt(dateMatch[3])
            const dateObj = new Date(year, month, day)
            formattedBookingDate = dateObj.toLocaleDateString('en-US', {
              weekday: 'long',
              year: 'numeric',
              month: 'long',
              day: 'numeric'
            })
          }
        } catch (e) {
          // Keep original if parsing fails
        }
      }

      // Booking Details Box
      const bookingDetailsY = currentY
      const bookingDetailsHeight = 100
      doc
        .rect(50, bookingDetailsY, 495, bookingDetailsHeight)
        .fillColor(bgGray)
        .fill()
        .strokeColor(borderGray)
        .lineWidth(1)
        .stroke()

      // Booking Details Content
      let bookingContentY = bookingDetailsY + 15

      doc
        .fillColor(darkGray)
        .fontSize(10)
        .font('Helvetica-Bold')
        .text('Booking ID:', 60, bookingContentY)
        .font('Helvetica')
        .text(String(bookingId || 'N/A'), 180, bookingContentY)

      bookingContentY += lineSpacing

      doc
        .font('Helvetica-Bold')
        .text('Qari:', 60, bookingContentY)
        .font('Helvetica')
        .text(qariName || 'N/A', 180, bookingContentY)

      bookingContentY += lineSpacing

      doc
        .font('Helvetica-Bold')
        .text('Session Date:', 60, bookingContentY)
        .font('Helvetica')
        .text(formattedBookingDate || 'N/A', 180, bookingContentY)

      bookingContentY += lineSpacing

      const sessionTime = startTime && endTime
        ? `${startTime} - ${endTime}`
        : startTime || 'N/A'

      doc
        .font('Helvetica-Bold')
        .text('Session Time:', 60, bookingContentY)
        .font('Helvetica')
        .text(sessionTime, 180, bookingContentY)

      currentY = bookingDetailsY + bookingDetailsHeight + 20

      // Customer Information Section
      doc
        .fillColor(darkGray)
        .fontSize(14)
        .font('Helvetica-Bold')
        .text('Customer Information', 50, currentY, { underline: true })
      
      currentY += 25

      // Customer Details Box
      const customerDetailsY = currentY
      const customerDetailsHeight = 80
      doc
        .rect(50, customerDetailsY, 495, customerDetailsHeight)
        .fillColor(bgGray)
        .fill()
        .strokeColor(borderGray)
        .lineWidth(1)
        .stroke()

      // Customer Details Content
      let customerContentY = customerDetailsY + 15

      doc
        .fillColor(darkGray)
        .fontSize(10)
        .font('Helvetica-Bold')
        .text('Name:', 60, customerContentY)
        .font('Helvetica')
        .text(studentName || 'N/A', 180, customerContentY)

      customerContentY += lineSpacing

      doc
        .font('Helvetica-Bold')
        .text('Email:', 60, customerContentY)
        .font('Helvetica')
        .text(studentEmail || 'N/A', 180, customerContentY)

      // Calculate footer position based on content end
      currentY = customerDetailsY + customerDetailsHeight + 30

      // Footer Section - positioned right after customer section
      const footerY = currentY
      doc
        .moveTo(50, footerY)
        .lineTo(545, footerY)
        .strokeColor(borderGray)
        .lineWidth(1)
        .stroke()

      let footerTextY = footerY + 15

      doc
        .fillColor(lightGray)
        .fontSize(9)
        .font('Helvetica')
        .text(
          'This is an official receipt for your payment. Please keep this receipt for your records.',
          50,
          footerTextY,
          { align: 'center', width: 495 }
        )

      footerTextY += 15

      doc
        .fontSize(8)
        .text(
          'If you have any questions about this receipt, please contact our support team.',
          50,
          footerTextY,
          { align: 'center', width: 495 }
        )

      footerTextY += 15

      doc
        .text(
          `Generated on ${new Date().toLocaleString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            hour12: true
          })}`,
          50,
          footerTextY,
          { align: 'center', width: 495 }
        )

      // Finalize PDF
      doc.end()
    } catch (error) {
      reject(error)
    }
  })
}

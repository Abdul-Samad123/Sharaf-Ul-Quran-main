import { useRef, useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X } from 'lucide-react'

const EmailVerificationModal = ({ isOpen, onClose, email, onVerificationSuccess, sentFrom }) => {
  const overlayRef = useRef(null)
  const closeButtonRef = useRef(null)
  const [otp, setOtp] = useState(['', '', '', '', '', ''])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [timeLeft, setTimeLeft] = useState(45)
  const [canResend, setCanResend] = useState(false)
  const [devCodeVisible, setDevCodeVisible] = useState('')
  const [verifiedOtp, setVerifiedOtp] = useState('') // Store the verified OTP

  // Timer countdown
  useEffect(() => {
    if (timeLeft > 0) {
      const timer = setTimeout(() => setTimeLeft(timeLeft - 1), 1000)
      return () => clearTimeout(timer)
    } else {
      setCanResend(true)
    }
  }, [timeLeft])

  // Reset when modal opens
  useEffect(() => {
    if (isOpen) {
      setTimeLeft(45)
      setCanResend(false)
      setOtp(['', '', '', '', '', ''])
      setError('')
      setSuccess('')
      setVerifiedOtp('')
      setDevCodeVisible('')
      
      setTimeout(() => {
        const first = document.getElementById('otp-0')
        if (first) first.focus()
      }, 50)
    }
  }, [isOpen])

  const handleOtpChange = (index, value) => {
    const sanitized = String(value).replace(/\D/g, '').slice(0, 1)
    const newOtp = [...otp]
    newOtp[index] = sanitized
    setOtp(newOtp)
    setError('')

    if (sanitized && index < 5) {
      const nextInput = document.getElementById(`otp-${index + 1}`)
      if (nextInput) nextInput.focus()
    }
  }

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace') {
      if (!otp[index] && index > 0) {
        const prevInput = document.getElementById(`otp-${index - 1}`)
        if (prevInput) prevInput.focus()
      } else {
        const newOtp = [...otp]
        newOtp[index] = ''
        setOtp(newOtp)
      }
    }

    if (e.key === 'ArrowLeft' && index > 0) {
      const prevInput = document.getElementById(`otp-${index - 1}`)
      if (prevInput) prevInput.focus()
    }
    if (e.key === 'ArrowRight' && index < 5) {
      const nextInput = document.getElementById(`otp-${index + 1}`)
      if (nextInput) nextInput.focus()
    }
  }

  const handlePaste = (e) => {
    e.preventDefault()
    const paste = (e.clipboardData || window.clipboardData).getData('text') || ''
    const digits = paste.replace(/\D/g, '').slice(0, 6).split('')
    if (digits.length === 0) return
    const newOtp = [...otp]
    for (let i = 0; i < 6; i++) {
      newOtp[i] = digits[i] || ''
    }
    setOtp(newOtp)
    
    const firstEmpty = newOtp.findIndex((d) => !d)
    const focusIndex = firstEmpty === -1 ? 5 : firstEmpty
    const el = document.getElementById(`otp-${focusIndex}`)
    if (el) el.focus()
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const otpCode = otp.join('')
    
    if (otpCode.length !== 6) {
      setError('Please enter the complete verification code')
      return
    }

    setIsLoading(true)
    setError('')
    setSuccess('')

    try {
      const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000'
      const res = await fetch(`${API_URL}/api/auth/verify-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, code: otpCode })
      })

      if (res.ok) {
        const body = await res.json()
        
        if (body?.devCode) {
          setDevCodeVisible(body.devCode)
        }

        setSuccess('OTP verified successfully!')
        setVerifiedOtp(otpCode) // Store the verified OTP
        
        // Wait a moment to show success, then proceed
        setTimeout(() => {
          // Pass both email and the verified OTP code to the parent
          onVerificationSuccess(email, otpCode)
        }, 1500)
      } else {
        const body = await res.json().catch(() => ({}))
        setError(body?.message || 'Invalid verification code. Please try again.')
      }
    } catch (err) {
      console.error('Verification error:', err)
      if (err.name === 'TypeError' && err.message.includes('Failed to fetch')) {
        setError('Cannot connect to server. Please make sure the backend is running.')
      } else {
        setError('Network error. Please try again.')
      }
    } finally {
      setIsLoading(false)
    }
  }

  const handleResendCode = async () => {
    setIsLoading(true)
    setError('')
    setSuccess('')

    try {
      const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000'
      const res = await fetch(`${API_URL}/api/auth/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      })

      if (res.ok) {
        setTimeLeft(45)
        setCanResend(false)
        setOtp(['', '', '', '', '', ''])
        setSuccess('Verification code resent successfully!')
      } else {
        const body = await res.json().catch(() => ({}))
        setError(body?.message || 'Failed to resend code')
      }
    } catch (err) {
      console.error('Resend error:', err)
      setError('Failed to resend code. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          ref={overlayRef}
          className="fixed inset-0 z-[1000] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          aria-modal="true"
          role="dialog"
        >
          <motion.div
            className="relative w-[690px] max-w-[50vw]"
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 20, opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            <button
              ref={closeButtonRef}
              onClick={onClose}
              className="absolute top-3 right-3 z-20 bg-white text-[#073229] rounded-full p-2 shadow hover:bg-gray-100"
              aria-label="Close email verification modal"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 md:p-6 border border-white/20 shadow-2xl overflow-hidden">
              
              {/* Header */}
              <div className="text-center mb-4">
                <h2 className="text-2xl font-bold text-white mb-2">Email Verification</h2>
                <p className="text-green-100 text-sm">
                  Enter the verification code sent to {email}
                </p>
                {sentFrom && (
                  <p className="text-white/70 text-xs mt-1">Code sent from: <span className="text-islamic-gold">{sentFrom}</span></p>
                )}
              </div>

              {/* Success Message */}
              {success && (
                <div className="mb-4 p-3 bg-green-500/20 border border-green-500/30 rounded-lg text-green-200 text-sm">
                  {success}
                </div>
              )}

              {/* Error Message */}
              {error && (
                <div className="mb-4 p-3 bg-red-500/20 border border-red-500/30 rounded-lg text-red-200 text-sm">
                  {error}
                </div>
              )}

              {/* OTP Form */}
              <form onSubmit={handleSubmit} className="space-y-4">
                {/* OTP Input Fields */}
                <div className="flex justify-center space-x-3">
                  {otp.map((digit, index) => (
                    <input
                      key={index}
                      id={`otp-${index}`}
                      type="tel"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      maxLength="1"
                      value={digit}
                      onChange={(e) => handleOtpChange(index, e.target.value)}
                      onKeyDown={(e) => handleKeyDown(index, e)}
                      onPaste={handlePaste}
                      className="w-12 h-12 text-center text-xl font-bold bg-white/20 border border-white/30 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-islamic-gold focus:border-transparent transition-all duration-300"
                      placeholder="0"
                      disabled={isLoading}
                    />
                  ))}
                </div>

                {/* Timer and Resend */}
                <div className="text-center">
                  {devCodeVisible && (
                    <div className="mb-2 text-sm text-white/80">DEV CODE: <span className="font-semibold text-islamic-gold">{devCodeVisible}</span></div>
                  )}
                  {canResend ? (
                    <button
                      type="button"
                      onClick={handleResendCode}
                      disabled={isLoading}
                      className="text-islamic-gold hover:text-yellow-300 font-medium transition-colors disabled:opacity-50"
                    >
                      Resend Code
                    </button>
                  ) : (
                    <p className="text-green-100 text-sm">
                      Resend code in {formatTime(timeLeft)}
                    </p>
                  )}
                </div>

                {/* Verify Button */}
                <button 
                  type="submit" 
                  disabled={isLoading || otp.join('').length !== 6}
                  className={`w-full font-semibold py-2 px-6 rounded-lg transition-all duration-300 ${
                    otp.join('').length === 6 && !isLoading
                      ? 'bg-gradient-to-r from-islamic-gold to-yellow-500 hover:from-yellow-500 hover:to-yellow-600 text-white'
                      : 'bg-gray-400 text-gray-200 cursor-not-allowed'
                  }`}
                >
                  {isLoading ? 'Verifying...' : 'Verify Code'}
                </button>
              </form>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export default EmailVerificationModal
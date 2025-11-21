import { useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Mail, ArrowLeft } from 'lucide-react'
import EmailVerificationModal from './EmailVerificationModal'

const ForgotPasswordModal = ({ isOpen, onClose, onOpenRegister }) => {
  const overlayRef = useRef(null)
  const closeButtonRef = useRef(null)
  const [email, setEmail] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [isSubmitted, setIsSubmitted] = useState(false)
  const [isVerificationOpen, setIsVerificationOpen] = useState(false)
  const [sentFrom, setSentFrom] = useState('')
  const [devCode, setDevCode] = useState('')
  const [error, setError] = useState('')
  const [showResetForm, setShowResetForm] = useState(false)
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [resetToken, setResetToken] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setIsLoading(true)
    setError('')

    try {
      // Call backend endpoint to send OTP
      const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000'
      const res = await fetch(`${API_URL}/api/auth/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      })

      if (res.ok) {
        const body = await res.json()
        setSentFrom(body?.from || '')
        setDevCode(body?.devCode || '')
        setIsVerificationOpen(true)
      } else {
        const body = await res.json().catch(() => ({}))
        setError(body?.message || 'Failed to send verification code')
      }
    } catch (err) {
      console.error('Forgot password error:', err)
      if (err.name === 'TypeError' && err.message.includes('Failed to fetch')) {
        setError('Cannot connect to server. Please make sure the backend is running.')
      } else {
        setError('Network error. Please try again.')
      }
    } finally {
      setIsLoading(false)
    }
  }

  const handleClose = () => {
    setEmail('')
    setIsSubmitted(false)
    setIsVerificationOpen(false)
    setShowResetForm(false)
    setError('')
    setNewPassword('')
    setConfirmPassword('')
    setResetToken('')
    onClose()
  }
// In the handleVerificationSuccess function, update it to:
const handleVerificationSuccess = (verifiedEmail, otpCode) => {
  setIsVerificationOpen(false)
  setShowResetForm(true)
  // Store the OTP code for the reset password request
  setResetToken(otpCode)
}

// Update the handlePasswordReset function to include the OTP code:
const handlePasswordReset = async (e) => {
  e.preventDefault()
  setIsLoading(true)
  setError('')

  if (newPassword !== confirmPassword) {
    setError('Passwords do not match')
    setIsLoading(false)
    return
  }

  if (newPassword.length < 6) {
    setError('Password must be at least 6 characters long')
    setIsLoading(false)
    return
  }

  try {
    const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000'
    const res = await fetch(`${API_URL}/api/auth/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        email,
        newPassword,
        code: resetToken // Use the OTP code as verification
      })
    })

    if (res.ok) {
      setIsSubmitted(true)
      setShowResetForm(false)
      setTimeout(() => {
        handleClose()
      }, 3000)
    } else {
      const data = await res.json()
      setError(data.message || 'Failed to reset password')
    }
  } catch (err) {
    console.error('Password reset error:', err)
    if (err.name === 'TypeError' && err.message.includes('Failed to fetch')) {
      setError('Cannot connect to server. Please make sure the backend is running.')
    } else {
      setError('Network error. Please try again.')
    }
  } finally {
    setIsLoading(false)
  }
}

  return (
    <>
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
                onClick={handleClose}
                className="absolute top-3 right-3 z-20 bg-white text-[#073229] rounded-full p-2 shadow hover:bg-gray-100"
                aria-label="Close forgot password modal"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 md:p-6 border border-white/20 shadow-2xl overflow-hidden">
                
                {showResetForm ? (
                  <>
                    {/* Reset Password Form */}
                    <div className="text-center mb-4">
                      <h2 className="text-2xl font-bold text-white mb-2">Reset Password</h2>
                      <p className="text-green-100 text-sm">Enter your new password</p>
                    </div>

                    {error && (
                      <div className="mb-4 p-3 bg-red-500/20 border border-red-500/30 rounded-lg text-red-200 text-sm">
                        {error}
                      </div>
                    )}

                    <form onSubmit={handlePasswordReset} className="space-y-3">
                      <div>
                        <label htmlFor="newPassword" className="block text-sm font-medium text-white mb-2">New Password</label>
                        <input
                          id="newPassword"
                          type="password"
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          className="w-full px-4 py-2 bg-white/20 border border-white/30 rounded-lg text-white placeholder-green-200 focus:outline-none focus:ring-2 focus:ring-islamic-gold focus:border-transparent transition-all duration-300"
                          placeholder="Enter new password"
                          required
                          minLength={6}
                        />
                      </div>

                      <div>
                        <label htmlFor="confirmPassword" className="block text-sm font-medium text-white mb-2">Confirm Password</label>
                        <input
                          id="confirmPassword"
                          type="password"
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          className="w-full px-4 py-2 bg-white/20 border border-white/30 rounded-lg text-white placeholder-green-200 focus:outline-none focus:ring-2 focus:ring-islamic-gold focus:border-transparent transition-all duration-300"
                          placeholder="Confirm new password"
                          required
                          minLength={6}
                        />
                      </div>

                      <button 
                        type="submit" 
                        disabled={isLoading || !newPassword || !confirmPassword}
                        className={`w-full font-semibold py-2 px-6 rounded-lg transition-all duration-300 ${
                          newPassword && confirmPassword && !isLoading
                            ? 'bg-gradient-to-r from-islamic-gold to-yellow-500 hover:from-yellow-500 hover:to-yellow-600 text-white'
                            : 'bg-gray-400 text-gray-200 cursor-not-allowed'
                        }`}
                      >
                        {isLoading ? 'Resetting...' : 'Reset Password'}
                      </button>
                    </form>
                  </>
                ) : !isSubmitted ? (
                  <>
                    {/* Header */}
                    <div className="text-center mb-4">
                      <h2 className="text-2xl font-bold text-white mb-2">Forgot Password</h2>
                      <p className="text-green-100 text-sm">Enter your email to reset your password</p>
                    </div>

                    {/* Error Message */}
                    {error && (
                      <div className="mb-4 p-3 bg-red-500/20 border border-red-500/30 rounded-lg text-red-200 text-sm">
                        {error}
                      </div>
                    )}

                    {/* Form */}
                    <form onSubmit={handleSubmit} className="space-y-3">
                      <div>
                        <label htmlFor="email" className="block text-sm font-medium text-white mb-2">Email</label>
                        <div className="relative">
                          <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-green-200" />
                          <input
                            id="email"
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className="w-full pl-10 pr-4 py-2 bg-white/20 border border-white/30 rounded-lg text-white placeholder-green-200 focus:outline-none focus:ring-2 focus:ring-islamic-gold focus:border-transparent transition-all duration-300"
                            placeholder="example@gmail.com"
                            required
                          />
                        </div>
                      </div>

                      <button 
                        type="submit" 
                        disabled={isLoading || !email}
                        className={`w-full font-semibold py-2 px-6 rounded-lg transition-all duration-300 ${
                          email && !isLoading
                            ? 'bg-gradient-to-r from-islamic-gold to-yellow-500 hover:from-yellow-500 hover:to-yellow-600 text-white'
                            : 'bg-gray-400 text-gray-200 cursor-not-allowed'
                        }`}
                      >
                        {isLoading ? 'Sending...' : 'Send Verification Code'}
                      </button>
                    </form>

                    {/* Register Link */}
                    <div className="text-center mt-4">
                      <p className="text-green-100 text-sm">
                        Don't have an account yet?{' '}
                        <button 
                          onClick={() => {
                            handleClose()
                            onOpenRegister()
                          }}
                          className="text-islamic-gold hover:text-yellow-300 font-medium transition-colors"
                        >
                          Register Here
                        </button>
                      </p>
                    </div>
                  </>
                ) : (
                  <>
                    {/* Success Message */}
                    <div className="text-center">
                      <div className="w-16 h-16 bg-gradient-to-br from-green-500 to-green-600 rounded-full flex items-center justify-center mx-auto mb-4">
                        <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                      </div>
                      <h2 className="text-2xl font-bold text-white mb-2">Password Reset Successfully!</h2>
                      <p className="text-green-100 text-sm mb-6">
                        Your password has been updated successfully. You can now log in with your new password.
                      </p>
                      <button
                        onClick={handleClose}
                        className="bg-gradient-to-r from-islamic-gold to-yellow-500 hover:from-yellow-500 hover:to-yellow-600 text-white font-semibold py-2 px-6 rounded-lg transition-all duration-300"
                      >
                        Close
                      </button>
                    </div>
                  </>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      
      <EmailVerificationModal 
        isOpen={isVerificationOpen} 
        onClose={() => setIsVerificationOpen(false)} 
        email={email}
        sentFrom={sentFrom}
        onVerificationSuccess={handleVerificationSuccess}
      />
    </>
  )
}

export default ForgotPasswordModal
import { useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Eye, EyeOff, Mail, Lock, BookOpen, X } from 'lucide-react'
import ForgotPasswordModal from './ForgotPasswordModal'

const LoginModal = ({ isOpen, onClose, onOpenRegister }) => {
  const overlayRef = useRef(null)
  const closeButtonRef = useRef(null)
  const [showPassword, setShowPassword] = useState(false)
  const [isForgotPasswordOpen, setIsForgotPasswordOpen] = useState(false)
  const [formData, setFormData] = useState({ email: '', password: '', rememberMe: false })
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')

  // Backdrop click and ESC are intentionally disabled; only the close button dismisses

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (!formData.email || !formData.password) {
      setError('Please fill in all fields')
      return
    }

    setIsLoading(true)
    setError('')

    try {
      const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000'
      const res = await fetch(`${API_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: formData.email.trim(),
          password: formData.password
        })
      })

      const data = await res.json().catch(() => ({}))

      if (res.ok && data?.success) {
        const { user, token } = data.data || {}
        if (token) localStorage.setItem('token', token)
        if (user) localStorage.setItem('user', JSON.stringify(user))

        // Clear form after successful login
        setFormData({ email: '', password: '', rememberMe: false })

        // Redirect to dashboard/overview page
        window.location.hash = '#/overview'
        onClose()
      } else {
        setError(data?.message || 'Invalid email or password. Please try again.')
      }
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error('Login error:', err)
      if (err.name === 'TypeError' && err.message.includes('Failed to fetch')) {
        setError('Cannot connect to server. Please make sure the backend is running on http://localhost:3000')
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
              onClick={onClose}
              className="absolute top-3 right-3 z-20 bg-white text-[#073229] rounded-full p-2 shadow hover:bg-gray-100"
              aria-label="Close login modal"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 md:p-6 border border-white/20 shadow-2xl overflow-hidden">
              <div className="text-center mb-4">
                <div className="w-12 h-12 bg-gradient-to-br from-islamic-gold to-yellow-500 rounded-full flex items-center justify-center mx-auto mb-3">
                  <BookOpen className="w-6 h-6 text-white" />
                </div>
                <h2 className="text-2xl font-bold text-white mb-1">Login</h2>
                <p className="text-green-100 text-sm">Welcome back</p>
              </div>

              {error && (
                <div className="mb-3 p-3 bg-red-500/20 border border-red-500/30 rounded-lg text-red-200 text-sm">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-3">
                <div>
                  <label htmlFor="email" className="block text-sm font-medium text-white mb-2">Email</label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-green-200" />
                    <input
                      id="email"
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      className="w-full pl-10 pr-4 py-2 bg-white/20 border border-white/30 rounded-lg text-white placeholder-green-200 focus:outline-none focus:ring-2 focus:ring-islamic-gold focus:border-transparent transition-all duration-300"
                      placeholder="Enter your email"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="password" className="block text-sm font-medium text-white mb-2">Password</label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-green-200" />
                    <input
                      id="password"
                      type={showPassword ? 'text' : 'password'}
                      value={formData.password}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                      className="w-full pl-10 pr-12 py-2 bg-white/20 border border-white/30 rounded-lg text-white placeholder-green-200 focus:outline-none focus:ring-2 focus:ring-islamic-gold focus:border-transparent transition-all duration-300"
                      placeholder="Enter your password"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-green-200 hover:text-white"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, rememberMe: !formData.rememberMe })}
                    className={`flex items-center gap-3 px-3 py-2 rounded-full border transition-all ${formData.rememberMe ? 'border-islamic-gold bg-white/20' : 'border-white/20 bg-white/10'} text-white`}
                    aria-pressed={formData.rememberMe}
                  >
                    <span className={`inline-block w-10 h-5 rounded-full transition-colors ${formData.rememberMe ? 'bg-islamic-gold' : 'bg-white/30'}`}>
                      <span className={`block w-4 h-4 bg-white rounded-full transform transition-transform translate-y-[2px] ${formData.rememberMe ? 'translate-x-[22px]' : 'translate-x-[2px]'}`}></span>
                    </span>
                    <span className="text-sm font-semibold">Remember me</span>
                  </button>
                  <button 
                    onClick={() => setIsForgotPasswordOpen(true)}
                    className="text-sm text-islamic-gold hover:text-yellow-300 transition-colors"
                  >
                    Forgot password?
                  </button>
                </div>

                <button 
                  type="submit" 
                  disabled={isLoading || !formData.email || !formData.password}
                  className={`w-full font-semibold py-2 px-6 rounded-lg transition-all duration-300 ${
                    formData.email && formData.password && !isLoading
                      ? 'bg-gradient-to-r from-islamic-gold to-yellow-500 hover:from-yellow-500 hover:to-yellow-600 text-white'
                      : 'bg-gray-400 text-gray-200 cursor-not-allowed'
                  }`}
                >
                  {isLoading ? 'Verifying...' : 'Login'}
                </button>
              </form>

              <div className="my-3 flex items-center">
                <div className="flex-1 border-t border-white/20"></div>
                <span className="px-3 text-green-100 text-sm">or</span>
                <div className="flex-1 border-t border-white/20"></div>
              </div>

              <div className="space-y-2">
                <button type="button" onClick={() => {
                  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';
                  window.location.href = `${API_URL}/api/auth/google`;
                }} className="w-full bg-white/20 hover:bg-white/30 text-white font-medium py-2 px-6 rounded-lg transition-all duration-300 border border-white/30 flex items-center justify-center gap-3">
                  {/* Google G */}
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" className="w-5 h-5">
                    <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 31.7 29.3 35 24 35c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.6 5.1 29.6 3 24 3 12.9 3 4 11.9 4 23s8.9 20 20 20c10 0 19-7.3 19-20 0-1.2-.1-2.3-.4-3.5z"/>
                    <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.6 16 18.9 12.9 24 12.9c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.6 5.1 29.6 3 24 3 15.6 3 8.4 7.9 6.3 14.7z"/>
                    <path fill="#4CAF50" d="M24 43c5.2 0 10-2 13.5-5.2l-6.2-5.1C29.2 34.5 26.8 35.1 24 35c-5.2 0-9.6-3.3-11.2-7.9l-6.6 5.1C8.3 38.1 15.6 43 24 43z"/>
                    <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-1.1 3.2-3.5 5.6-6.5 7.2l6.2 5.1C37.4 37.7 40 31.7 40 24c0-1.2-.1-2.3-.4-3.5z"/>
                  </svg>
                  Continue with Google
                </button>
                <button type="button" onClick={() => {
                  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';
                  window.location.href = `${API_URL}/api/auth/facebook`;
                }} className="w-full bg-white/20 hover:bg-white/30 text-white font-medium py-2 px-6 rounded-lg transition-all duration-300 border border-white/30 flex items-center justify-center gap-3">
                  {/* Facebook f */}
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" className="w-5 h-5 fill-white"><path d="M22.675 0h-21.35C.595 0 0 .593 0 1.326v21.348C0 23.406.595 24 1.325 24h11.497v-9.294H9.691v-3.622h3.131V8.413c0-3.1 1.893-4.788 4.66-4.788 1.325 0 2.463.099 2.795.143v3.24l-1.918.001c-1.504 0-1.796.716-1.796 1.765v2.314h3.588l-.467 3.622h-3.121V24h6.116C23.406 24 24 23.406 24 22.674V1.326C24 .593 23.406 0 22.675 0z"/></svg>
                  Continue with Facebook
                </button>
              </div>

              <div className="text-center mt-4">
                <p className="text-green-100">
                  Don't have an account?{' '}
                  <button 
                    onClick={() => {
                      onClose()
                      onOpenRegister()
                    }}
                    className="text-islamic-gold hover:text-yellow-300 font-medium transition-colors"
                  >
                    Sign up here
                  </button>
                </p>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
    
    <ForgotPasswordModal 
      isOpen={isForgotPasswordOpen} 
      onClose={() => setIsForgotPasswordOpen(false)} 
      onOpenRegister={onOpenRegister}
    />
  </>
  )
}

export default LoginModal



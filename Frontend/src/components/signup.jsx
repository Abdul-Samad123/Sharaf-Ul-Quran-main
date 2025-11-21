'use client'

import { useState } from 'react'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { Eye, EyeOff, Mail, Lock, User, BookOpen, ArrowLeft, CheckCircle } from 'lucide-react'

const SignUpPage = () => {
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: 'Student',
    agreeToTerms: false,
    subscribeNewsletter: true,
    // Common details
    country: '',
    city: '',
    address: '',
    phoneNumber: '',
    dateOfBirth: '',
    gender: '',
    // Qari-specific details
    bio: '',
    specialization: '',
    experience: '',
    languages: '',
    teachingStyle: '',
    availability: '',
    hourlyRate: ''
  })

  const [passwordStrength, setPasswordStrength] = useState({
    length: false,
    uppercase: false,
    lowercase: false,
    number: false,
    special: false
  })
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const handlePasswordChange = (password) => {
    setPasswordStrength({
      length: password.length >= 8,
      uppercase: /[A-Z]/.test(password),
      lowercase: /[a-z]/.test(password),
      number: /\d/.test(password),
      special: /[!@#$%^&*(),.?":{}|<>]/.test(password)
    })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000'
      const name = `${formData.firstName} ${formData.lastName}`.trim()

      const payload = {
        name,
        email: formData.email.trim(),
        password: formData.password,
        userType: formData.role,
      }

      if (formData.role === 'Student') {
        payload.studentDetails = {
          country: formData.country || '',
          city: formData.city || '',
          address: formData.address || '',
          phoneNumber: formData.phoneNumber || '',
          dateOfBirth: formData.dateOfBirth || '',
          guardianName: '',
          guardianPhone: '',
          learningGoal: ''
        }
      } else if (formData.role === 'Qari') {
        payload.qariDetails = {
          country: formData.country || '',
          city: formData.city || '',
          address: formData.address || '',
          phoneNumber: formData.phoneNumber || '',
          dateOfBirth: formData.dateOfBirth || '',
          bio: formData.bio || '',
          // Extra persisted fields will be written post-registration via qari-details endpoint
        }
      }

      const res = await fetch(`${API_URL}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || 'Failed to register')
      }

      const { user, token } = data.data || {}
      if (token) localStorage.setItem('token', token)
      if (user) localStorage.setItem('user', JSON.stringify(user))

      // If Qari, immediately persist extra fields now that user exists
      if (formData.role === 'Qari') {
        const tokenNow = token || localStorage.getItem('token')
        await fetch(`${API_URL}/api/auth/qari-details`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${tokenNow}`
          },
          body: JSON.stringify({
            country: formData.country || '',
            city: formData.city || '',
            address: formData.address || '',
            phoneNumber: formData.phoneNumber || '',
            dateOfBirth: formData.dateOfBirth || '',
            bio: formData.bio || '',
            monthlyFee: null,
            certificatePath: null,
            specialization: formData.specialization || null,
            experience: formData.experience ? Number(formData.experience) : null,
            languages: formData.languages || null,
            teachingStyle: formData.teachingStyle || null,
            availability: formData.availability || null,
            hourlyRate: formData.hourlyRate ? Number(formData.hourlyRate) : null,
            gender: formData.gender || null
          })
        }).catch(() => null)
      }

      window.location.hash = '#/overview'
    } catch (err) {
      setError(err.message || 'Network error')
    } finally {
      setSubmitting(false)
    }
  }

  const isPasswordValid = Object.values(passwordStrength).every(Boolean)
  const isFormValid = isPasswordValid && formData.agreeToTerms && formData.password === formData.confirmPassword

  return (
    <div className="min-h-screen bg-gradient-to-br from-islamic-green via-green-700 to-green-800 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="text-center mb-8"
        >
          <Link href="/" className="inline-flex items-center space-x-2 text-white hover:text-green-100 transition-colors">
            <ArrowLeft className="w-5 h-5" />
            <span>Back to Home</span>
          </Link>
        </motion.div>

        {/* Sign Up Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="bg-white/10 backdrop-blur-md rounded-3xl p-8 border border-white/20 shadow-2xl"
        >
          {/* Header */}
          <div className="text-center mb-8">
            <div className="w-16 h-16 bg-gradient-to-br from-islamic-gold to-yellow-500 rounded-full flex items-center justify-center mx-auto mb-4">
              <BookOpen className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-3xl font-bold text-white mb-2">Join Our Community</h1>
            <p className="text-green-100">
              Start your spiritual journey with the Holy Quran
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Role */}
            <div>
              <label className="block text-sm font-medium text-white mb-2">I am signing up as</label>
              <select
                value={formData.role}
                onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                className="w-full py-3 px-3 bg-white/20 border border-white/30 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-islamic-gold"
              >
                <option value="Student">Student</option>
                <option value="Qari">Qari</option>
              </select>
            </div>

            {/* Name Fields */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label htmlFor="firstName" className="block text-sm font-medium text-white mb-2">
                  First Name
                </label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-green-200" />
                  <input
                    id="firstName"
                    type="text"
                    value={formData.firstName}
                    onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                    className="w-full pl-9 pr-4 py-3 bg-white/20 border border-white/30 rounded-lg text-white placeholder-green-200 focus:outline-none focus:ring-2 focus:ring-islamic-gold focus:border-transparent transition-all duration-300"
                    placeholder="First name"
                    required
                  />
                </div>
              </div>
              <div>
                <label htmlFor="lastName" className="block text-sm font-medium text-white mb-2">
                  Last Name
                </label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-green-200" />
                  <input
                    id="lastName"
                    type="text"
                    value={formData.lastName}
                    onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                    className="w-full pl-9 pr-4 py-3 bg-white/20 border border-white/30 rounded-lg text-white placeholder-green-200 focus:outline-none focus:ring-2 focus:ring-islamic-gold focus:border-transparent transition-all duration-300"
                    placeholder="Last name"
                    required
                  />
                </div>
              </div>
            </div>

            {/* Email */}
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-white mb-2">
                Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-green-200" />
                <input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full pl-10 pr-4 py-3 bg-white/20 border border-white/30 rounded-lg text-white placeholder-green-200 focus:outline-none focus:ring-2 focus:ring-islamic-gold focus:border-transparent transition-all duration-300"
                  placeholder="Enter your email"
                  required
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label htmlFor="password" className="block text-sm font-medium text-white mb-2">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-green-200" />
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  value={formData.password}
                  onChange={(e) => {
                    setFormData({ ...formData, password: e.target.value })
                    handlePasswordChange(e.target.value)
                  }}
                  className="w-full pl-10 pr-12 py-3 bg-white/20 border border-white/30 rounded-lg text-white placeholder-green-200 focus:outline-none focus:ring-2 focus:ring-islamic-gold focus:border-transparent transition-all duration-300"
                  placeholder="Create a password"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-green-200 hover:text-white transition-colors"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>

              {/* Password Strength */}
              <div className="mt-3 space-y-2">
                <div className="text-xs text-green-100">Password must contain:</div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  {Object.entries(passwordStrength).map(([key, isValid]) => (
                    <div key={key} className="flex items-center space-x-2">
                      <CheckCircle className={`w-3 h-3 ${isValid ? 'text-green-400' : 'text-gray-400'}`} />
                      <span className={isValid ? 'text-green-100' : 'text-gray-400'}>
                        {key === 'length' && 'At least 8 characters'}
                        {key === 'uppercase' && 'One uppercase letter'}
                        {key === 'lowercase' && 'One lowercase letter'}
                        {key === 'number' && 'One number'}
                        {key === 'special' && 'One special character'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Confirm Password */}
            <div>
              <label htmlFor="confirmPassword" className="block text-sm font-medium text-white mb-2">
                Confirm Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-green-200" />
                <input
                  id="confirmPassword"
                  type={showConfirmPassword ? 'text' : 'password'}
                  value={formData.confirmPassword}
                  onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                  className={`w-full pl-10 pr-12 py-3 bg-white/20 border rounded-lg text-white placeholder-green-200 focus:outline-none focus:ring-2 focus:ring-islamic-gold focus:border-transparent transition-all duration-300 ${
                    formData.confirmPassword && formData.password !== formData.confirmPassword
                      ? 'border-red-400'
                      : 'border-white/30'
                  }`}
                  placeholder="Confirm your password"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-green-200 hover:text-white transition-colors"
                >
                  {showConfirmPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
              {formData.confirmPassword && formData.password !== formData.confirmPassword && (
                <p className="mt-1 text-xs text-red-400">Passwords do not match</p>
              )}
            </div>

            {/* Common details */}
            <div className="grid grid-cols-1 gap-4">
              <div className="grid grid-cols-2 gap-4">
                <input placeholder="Country" className="w-full py-3 px-3 bg-white/20 border border-white/30 rounded-lg text-white" value={formData.country} onChange={(e)=>setFormData({...formData,country:e.target.value})} />
                <input placeholder="City" className="w-full py-3 px-3 bg-white/20 border border-white/30 rounded-lg text-white" value={formData.city} onChange={(e)=>setFormData({...formData,city:e.target.value})} />
              </div>
              <input placeholder="Address" className="w-full py-3 px-3 bg-white/20 border border-white/30 rounded-lg text-white" value={formData.address} onChange={(e)=>setFormData({...formData,address:e.target.value})} />
              <div className="grid grid-cols-2 gap-4">
                <input placeholder="Phone Number" className="w-full py-3 px-3 bg-white/20 border border-white/30 rounded-lg text-white" value={formData.phoneNumber} onChange={(e)=>setFormData({...formData,phoneNumber:e.target.value})} />
                <input type="date" placeholder="Date of Birth" className="w-full py-3 px-3 bg-white/20 border border-white/30 rounded-lg text-white" value={formData.dateOfBirth} onChange={(e)=>setFormData({...formData,dateOfBirth:e.target.value})} />
              </div>
              <select className="w-full py-3 px-3 bg-white/20 border border-white/30 rounded-lg text-white" value={formData.gender} onChange={(e)=>setFormData({...formData,gender:e.target.value})}>
                <option value="">Select Gender (optional)</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </div>

            {/* Qari fields */}
            {formData.role === 'Qari' && (
              <div className="space-y-4">
                <textarea placeholder="Bio" className="w-full py-3 px-3 bg-white/20 border border-white/30 rounded-lg text-white" value={formData.bio} onChange={(e)=>setFormData({...formData,bio:e.target.value})} />
                <div className="grid grid-cols-2 gap-4">
                  <select className="w-full py-3 px-3 bg-white/20 border border-white/30 rounded-lg text-white" value={formData.specialization} onChange={(e)=>setFormData({...formData,specialization:e.target.value})}>
                    <option value="">Specialization</option>
                    <option value="tajweed">Tajweed</option>
                    <option value="memorization">Quran Memorization</option>
                    <option value="recitation">Quran Recitation</option>
                    <option value="arabic">Arabic Language</option>
                    <option value="islamic_studies">Islamic Studies</option>
                    <option value="general">General Quran Teaching</option>
                  </select>
                  <input placeholder="Years of Experience" type="number" min="0" className="w-full py-3 px-3 bg-white/20 border border-white/30 rounded-lg text-white" value={formData.experience} onChange={(e)=>setFormData({...formData,experience:e.target.value})} />
                </div>
                <input placeholder="Languages (comma separated)" className="w-full py-3 px-3 bg-white/20 border border-white/30 rounded-lg text-white" value={formData.languages} onChange={(e)=>setFormData({...formData,languages:e.target.value})} />
                <div className="grid grid-cols-2 gap-4">
                  <select className="w-full py-3 px-3 bg-white/20 border border-white/30 rounded-lg text-white" value={formData.teachingStyle} onChange={(e)=>setFormData({...formData,teachingStyle:e.target.value})}>
                    <option value="">Teaching Style</option>
                    <option value="traditional">Traditional</option>
                    <option value="interactive">Interactive</option>
                    <option value="structured">Structured</option>
                    <option value="flexible">Flexible</option>
                    <option value="one_on_one">One-on-One Focused</option>
                  </select>
                  <input placeholder="Availability (e.g., Weekdays 6-9 PM)" className="w-full py-3 px-3 bg-white/20 border border-white/30 rounded-lg text-white" value={formData.availability} onChange={(e)=>setFormData({...formData,availability:e.target.value})} />
                </div>
                <input placeholder="Hourly Rate (USD)" type="number" min="0" step="0.01" className="w-full py-3 px-3 bg-white/20 border border-white/30 rounded-lg text-white" value={formData.hourlyRate} onChange={(e)=>setFormData({...formData,hourlyRate:e.target.value})} />
              </div>
            )}

            {/* Checkboxes */}
            <div className="space-y-3">
              <label className="flex items-start">
                <input
                  type="checkbox"
                  checked={formData.agreeToTerms}
                  onChange={(e) => setFormData({ ...formData, agreeToTerms: e.target.checked })}
                  className="w-4 h-4 text-islamic-gold bg-white/20 border-white/30 rounded focus:ring-islamic-gold focus:ring-2 mt-1"
                  required
                />
                <span className="ml-2 text-sm text-green-100">
                  I agree to the{' '}
                  <Link href="/terms" className="text-islamic-gold hover:text-yellow-300 transition-colors">
                    Terms of Service
                  </Link>{' '}
                  and{' '}
                  <Link href="/privacy" className="text-islamic-gold hover:text-yellow-300 transition-colors">
                    Privacy Policy
                  </Link>
                </span>
              </label>
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={formData.subscribeNewsletter}
                  onChange={(e) => setFormData({ ...formData, subscribeNewsletter: e.target.checked })}
                  className="w-4 h-4 text-islamic-gold bg-white/20 border-white/30 rounded focus:ring-islamic-gold focus:ring-2"
                />
                <span className="ml-2 text-sm text-green-100">
                  Subscribe to our newsletter for updates and insights
                </span>
              </label>
            </div>

            <button
              type="submit"
              disabled={!isFormValid || submitting}
              className={`w-full font-semibold py-3 px-6 rounded-lg transition-all duration-300 transform hover:scale-105 ${
                isFormValid && !submitting
                  ? 'bg-gradient-to-r from-islamic-gold to-yellow-500 hover:from-yellow-500 hover:to-yellow-600 text-white'
                  : 'bg-gray-400 text-gray-200 cursor-not-allowed'
              }`}
            >
              {submitting ? 'Creating Account...' : 'Create Account'}
            </button>
          </form>

          {/* Divider */}
          <div className="my-6 flex items-center">
            <div className="flex-1 border-t border-white/20"></div>
            <span className="px-4 text-green-100 text-sm">or</span>
            <div className="flex-1 border-t border-white/20"></div>
          </div>

          {/* Social Sign Up */}
          <div className="space-y-3">
            <button className="w-full bg-white/20 hover:bg-white/30 text-white font-medium py-3 px-6 rounded-lg transition-all duration-300 border border-white/30">
              Continue with Google
            </button>
            <button className="w-full bg-white/20 hover:bg-white/30 text-white font-medium py-3 px-6 rounded-lg transition-all duration-300 border border-white/30">
              Continue with Facebook
            </button>
            {error && <div className="text-red-200 text-sm mt-2">{error}</div>}
          </div>

          {/* Sign In Link */}
          <div className="text-center mt-8">
            <p className="text-green-100">
              Already have an account?{' '}
              <Link href="/auth/signin" className="text-islamic-gold hover:text-yellow-300 font-medium transition-colors">
                Sign in here
              </Link>
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  )
}

export default SignUpPage

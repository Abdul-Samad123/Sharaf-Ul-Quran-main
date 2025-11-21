import { useRef, useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Eye, EyeOff, Mail, Lock, User, X, MapPin, Phone, Calendar, Upload, FileText, BookOpen, Users, Target } from 'lucide-react'

const RegisterModal = ({ isOpen, onClose, onOpenLogin }) => {
  const overlayRef = useRef(null)
  const closeButtonRef = useRef(null)
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [userType, setUserType] = useState('Student') // Default to Student
  const [currentStep, setCurrentStep] = useState('basic') // 'basic', 'student-details', or 'qari-details'
  
  // Basic form data for all users
  const [basicFormData, setBasicFormData] = useState({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: ''
  })

  // Student-specific form data
  const [studentFormData, setStudentFormData] = useState({
    country: '',
    city: '',
    address: '',
    phoneNumber: '',
    dateOfBirth: '',
    guardianName: '',
    guardianPhone: '',
    learningGoal: ''
  })

  // Qari-specific form data
  const [qariFormData, setQariFormData] = useState({
    country: '',
    city: '',
    address: '',
    phoneNumber: '',
    dateOfBirth: '',
    bio: '',
    certificateFile: null
  })

  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000'

  // Check for OAuth data and pre-fill form
  const [isOAuthUser, setIsOAuthUser] = useState(false)
  
  useEffect(() => {
    if (isOpen) {
      const oauthData = localStorage.getItem('oauthData')
      
      if (oauthData) {
        try {
          const { email, name, source } = JSON.parse(oauthData)
          
          setIsOAuthUser(true)
          setBasicFormData(prev => ({
            ...prev,
            fullName: name || '',
            email: email || ''
          }))
          
          // Clear OAuth data after using it
          localStorage.removeItem('oauthData')
        } catch (error) {
          console.error('Error parsing OAuth data:', error)
        }
      } else {
        setIsOAuthUser(false)
      }
    }
  }, [isOpen])

  // Function to validate date of birth
  const validateDateOfBirth = (dateString) => {
    if (!dateString) return true; // Empty date is valid (optional field)
    
    const selectedDate = new Date(dateString);
    const today = new Date();
    
    // Set both dates to midnight for accurate comparison
    selectedDate.setHours(0, 0, 0, 0);
    today.setHours(0, 0, 0, 0);
    
    return selectedDate <= today;
  }

  // Get maximum date for date input (today)
  const getMaxDate = () => {
    const today = new Date();
    return today.toISOString().split('T')[0];
  }

  const handleBasicSubmit = (e) => {
    e.preventDefault()
    if (userType === 'Student') {
      setCurrentStep('student-details')
    } else if (userType === 'Qari') {
      setCurrentStep('qari-details')
    } else {
      handleFinalSubmit()
    }
  }

  const handleFinalSubmit = async () => {
    setIsLoading(true)
    setError('')

    try {
      // Validate dates before submission
      if (userType === 'Student' && studentFormData.dateOfBirth && !validateDateOfBirth(studentFormData.dateOfBirth)) {
        setError('Date of birth cannot be in the future');
        setIsLoading(false);
        return;
      }

      if (userType === 'Qari' && qariFormData.dateOfBirth && !validateDateOfBirth(qariFormData.dateOfBirth)) {
        setError('Date of birth cannot be in the future');
        setIsLoading(false);
        return;
      }

      const formData = new FormData();
      
      // Add basic user data
      formData.append('name', basicFormData.fullName);
      formData.append('email', basicFormData.email);
      formData.append('password', basicFormData.password);
      formData.append('userType', userType);

      // Add Student-specific data if user is Student
      if (userType === 'Student') {
        formData.append('country', studentFormData.country);
        formData.append('city', studentFormData.city);
        formData.append('address', studentFormData.address);
        formData.append('phoneNumber', studentFormData.phoneNumber);
        formData.append('dateOfBirth', studentFormData.dateOfBirth);
        formData.append('guardianName', studentFormData.guardianName);
        formData.append('guardianPhone', studentFormData.guardianPhone);
        formData.append('learningGoal', studentFormData.learningGoal);
      }

      // Add Qari-specific data if user is Qari
      if (userType === 'Qari') {
        formData.append('country', qariFormData.country);
        formData.append('city', qariFormData.city);
        formData.append('address', qariFormData.address);
        formData.append('phoneNumber', qariFormData.phoneNumber);
        formData.append('dateOfBirth', qariFormData.dateOfBirth);
        formData.append('bio', qariFormData.bio);
        
        // Append certificate file if exists
        if (qariFormData.certificateFile) {
          formData.append('certificate', qariFormData.certificateFile);
        }
      }

      const response = await fetch(`${API_URL}/api/auth/register`, {
        method: 'POST',
        body: formData,
      })

      if (!response.ok) {
        const errBody = await response.json().catch(() => null)
        setError(errBody?.message || `Request failed with status ${response.status}`)
        return
      }

      const data = await response.json()

      if (data.success) {
        console.log('Registration successful:', data)
        console.log('Registration user data:', data.data?.user)
        console.log('Registration user role:', data.data?.user?.role)
        if (data.data?.token) {
          localStorage.setItem('token', data.data.token)
          localStorage.setItem('user', JSON.stringify(data.data.user))
        }
        
        // Close modal
        onClose()
        
        // Reset form
        setCurrentStep('basic')
        setBasicFormData({
          fullName: '',
          email: '',
          password: '',
          confirmPassword: ''
        })
        setStudentFormData({
          country: '',
          city: '',
          address: '',
          phoneNumber: '',
          dateOfBirth: '',
          guardianName: '',
          guardianPhone: '',
          learningGoal: ''
        })
        setQariFormData({
          country: '',
          city: '',
          address: '',
          phoneNumber: '',
          dateOfBirth: '',
          bio: '',
          certificateFile: null
        })
        
        // Store user data properly
        localStorage.setItem('user', JSON.stringify(data.data.user))
        
        // Redirect to dashboard/overview
        window.location.hash = '#/overview'
        
        // Trigger a custom event to notify other components about authentication change
        window.dispatchEvent(new CustomEvent('authStateChanged', { 
          detail: { authenticated: true, user: data.data.user } 
        }))
      } else {
        setError(data.message || 'Registration failed')
      }
    } catch (err) {
      console.error('Registration error:', err)
      setError('Network error. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  const handleBasicInputChange = (field, value) => {
    setBasicFormData(prev => ({ ...prev, [field]: value }))
  }

  const handleStudentInputChange = (field, value) => {
    setStudentFormData(prev => ({ ...prev, [field]: value }))
    
    // Clear date validation error when user changes the date
    if (field === 'dateOfBirth' && error === 'Date of birth cannot be in the future') {
      setError('')
    }
  }

  const handleQariInputChange = (field, value) => {
    setQariFormData(prev => ({ ...prev, [field]: value }))
    
    // Clear date validation error when user changes the date
    if (field === 'dateOfBirth' && error === 'Date of birth cannot be in the future') {
      setError('')
    }
  }

  const handleCertificateChange = (e) => {
    const file = e.target.files[0]
    if (file) {
      // Validate file type
      const validTypes = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png'];
      if (!validTypes.includes(file.type)) {
        setError('Please upload a PDF, JPG, or PNG file');
        return;
      }
      
      // Validate file size (5MB max)
      if (file.size > 5 * 1024 * 1024) {
        setError('File size must be less than 5MB');
        return;
      }
      
      setQariFormData(prev => ({ ...prev, certificateFile: file }))
      setError(''); // Clear any previous errors
    }
  }

  const goBackToBasic = () => {
    setCurrentStep('basic')
  }

  const isBasicFormValid = basicFormData.fullName && 
    basicFormData.email && 
    basicFormData.password && 
    basicFormData.confirmPassword && 
    basicFormData.password === basicFormData.confirmPassword

  const isStudentFormValid = studentFormData.country && 
    studentFormData.city && 
    studentFormData.phoneNumber &&
    studentFormData.guardianName &&
    studentFormData.guardianPhone &&
    validateDateOfBirth(studentFormData.dateOfBirth)

  const isQariFormValid = qariFormData.country && 
    qariFormData.city && 
    qariFormData.phoneNumber &&
    qariFormData.certificateFile &&
    validateDateOfBirth(qariFormData.dateOfBirth)

  // Get step title based on current step and user type
  const getStepTitle = () => {
    if (currentStep === 'basic') return 'Register'
    if (currentStep === 'student-details') return 'Student Details'
    if (currentStep === 'qari-details') return 'Qari Details'
    return 'Register'
  }

  // Get step description based on current step and user type
  const getStepDescription = () => {
    if (currentStep === 'student-details') return 'Complete your student profile'
    if (currentStep === 'qari-details') return 'Complete your Qari profile'
    return ''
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
            className="relative w-full max-w-md"
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 20, opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            <button
              ref={closeButtonRef}
              onClick={() => {
                onClose()
                setCurrentStep('basic')
              }}
              className="absolute top-3 right-3 z-20 bg-white text-[#073229] rounded-full p-2 shadow hover:bg-gray-100"
              aria-label="Close register modal"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6 border border-white/20 shadow-2xl overflow-hidden max-h-[90vh] overflow-y-auto">
              
              {/* Header */}
              <div className="text-left mb-6">
                <h2 className="text-2xl font-bold text-white">
                  {getStepTitle()}
                </h2>
                {getStepDescription() && (
                  <p className="text-white/60 text-sm mt-1">{getStepDescription()}</p>
                )}
              </div>

              {/* Progress Steps */}
              {(userType === 'Student' || userType === 'Qari') && (
                <div className="flex items-center justify-center mb-6">
                  <div className={`flex items-center justify-center w-8 h-8 rounded-full ${currentStep === 'basic' ? 'bg-[#CDA434] text-white' : 'bg-green-500 text-white'}`}>
                    1
                  </div>
                  <div className={`w-12 h-1 mx-2 ${currentStep !== 'basic' ? 'bg-green-500' : 'bg-white/30'}`}></div>
                  <div className={`flex items-center justify-center w-8 h-8 rounded-full ${currentStep !== 'basic' ? 'bg-[#CDA434] text-white' : 'bg-white/30 text-white'}`}>
                    2
                  </div>
                </div>
              )}

              {/* User Type Selection - Only show in basic step */}
              {currentStep === 'basic' && (
                <div className="mb-6">
                  <div className="flex space-x-3">
                    <button
                      type="button"
                      onClick={() => setUserType('Student')}
                      className={`flex-1 py-3 px-4 rounded-lg font-medium transition-all duration-300 ${
                        userType === 'Student'
                        ? 'bg-gradient-to-r from-[#CDA434] to-yellow-500 text-white'
                        : 'bg-white/20 text-white hover:bg-white/30'
                      }`}
                    >
                      Student
                    </button>
                    <button
                      type="button"
                      onClick={() => setUserType('Qari')}
                      className={`flex-1 py-3 px-4 rounded-lg font-medium transition-all duration-300 ${
                        userType === 'Qari'
                          ? 'bg-gradient-to-r from-[#CDA434] to-yellow-500 text-white'
                          : 'bg-white/20 text-white hover:bg-white/30'
                      }`}
                    >
                      Qari
                    </button>
                  </div>
                </div>
              )}

              {/* Error Message */}
              {error && (
                <div className="mb-4 p-3 bg-red-500/20 border border-red-500/30 rounded-lg text-red-200 text-sm">
                  {error}
                </div>
              )}

              {/* Basic Registration Form */}
              {currentStep === 'basic' && (
                <form onSubmit={handleBasicSubmit} className="space-y-4">
                  
                  {/* Full Name */}
                  <div>
                    <label className="block text-white text-sm font-medium mb-2">Full Name</label>
                    <div className="relative">
                      <User className="absolute left-3 top-1/2 transform -translate-y-1/2 text-white/60 w-5 h-5" />
                      <input
                        type="text"
                        value={basicFormData.fullName}
                        onChange={(e) => handleBasicInputChange('fullName', e.target.value)}
                        placeholder="Full Name"
                        disabled={isOAuthUser}
                        className={`w-full pl-10 pr-4 py-3 border rounded-lg text-white placeholder-white/60 transition-colors ${
                          isOAuthUser 
                            ? 'bg-white/10 border-white/20 text-white/70 cursor-not-allowed' 
                            : 'bg-white/20 border-white/30 focus:outline-none focus:border-[#CDA434]'
                        }`}
                        required
                      />
                    </div>
                  </div>

                  {/* Email */}
                  <div>
                    <label className="block text-white text-sm font-medium mb-2">Email</label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-white/60 w-5 h-5" />
                      <input
                        type="email"
                        value={basicFormData.email}
                        onChange={(e) => handleBasicInputChange('email', e.target.value)}
                        placeholder="username@gmail.com"
                        disabled={isOAuthUser}
                        className={`w-full pl-10 pr-4 py-3 border rounded-lg text-white placeholder-white/60 transition-colors ${
                          isOAuthUser 
                            ? 'bg-white/10 border-white/20 text-white/70 cursor-not-allowed' 
                            : 'bg-white/20 border-white/30 focus:outline-none focus:border-[#CDA434]'
                        }`}
                        required
                      />
                    </div>
                    {isOAuthUser && (
                      <p className="text-xs text-white/60 mt-1">
                        ✓ Email and name from your Google/Facebook account
                      </p>
                    )}
                  </div>

                  {/* Password */}
                  <div>
                    <label className="block text-white text-sm font-medium mb-2">Password</label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-white/60 w-5 h-5" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={basicFormData.password}
                        onChange={(e) => handleBasicInputChange('password', e.target.value)}
                        placeholder="Password"
                        className="w-full pl-10 pr-12 py-3 bg-white/20 border border-white/30 rounded-lg text-white placeholder-white/60 focus:outline-none focus:border-[#CDA434] transition-colors"
                        required
                        minLength="6"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 transform -translate-y-1/2 text-white/60 hover:text-white transition-colors"
                      >
                        {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                      </button>
                    </div>
                  </div>

                  {/* Confirm Password */}
                  <div>
                    <label className="block text-white text-sm font-medium mb-2">Confirm Password</label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-white/60 w-5 h-5" />
                      <input
                        type={showConfirmPassword ? 'text' : 'password'}
                        value={basicFormData.confirmPassword}
                        onChange={(e) => handleBasicInputChange('confirmPassword', e.target.value)}
                        placeholder="Confirm Password"
                        className="w-full pl-10 pr-12 py-3 bg-white/20 border border-white/30 rounded-lg text-white placeholder-white/60 focus:outline-none focus:border-[#CDA434] transition-colors"
                        required
                        minLength="6"
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        className="absolute right-3 top-1/2 transform -translate-y-1/2 text-white/60 hover:text-white transition-colors"
                      >
                        {showConfirmPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                      </button>
                    </div>
                    {basicFormData.password && basicFormData.confirmPassword && basicFormData.password !== basicFormData.confirmPassword && (
                      <p className="text-red-400 text-sm mt-1">Passwords do not match</p>
                    )}
                  </div>

                  {/* Continue Button */}
                  <button
                    type="submit"
                    disabled={!isBasicFormValid || isLoading}
                    className={`w-full font-semibold py-3 px-6 rounded-lg transition-all duration-300 transform hover:scale-105 ${
                      isBasicFormValid && !isLoading
                        ? 'bg-gradient-to-r from-[#CDA434] to-yellow-500 hover:from-yellow-500 hover:to-yellow-600 text-white'
                        : 'bg-gray-400 text-gray-200 cursor-not-allowed'
                    }`}
                  >
                    {isLoading ? 'Processing...' : 'Continue'}
                  </button>
                </form>
              )}

              {/* Student Details Form */}
              {currentStep === 'student-details' && (
                <form onSubmit={(e) => { e.preventDefault(); handleFinalSubmit(); }} className="space-y-4">
                  
                  {/* Country */}
                  <div>
                    <label className="block text-white text-sm font-medium mb-2">Country *</label>
                    <div className="relative">
                      <MapPin className="absolute left-3 top-1/2 transform -translate-y-1/2 text-white/60 w-5 h-5" />
                      <input
                        type="text"
                        value={studentFormData.country}
                        onChange={(e) => handleStudentInputChange('country', e.target.value)}
                        placeholder="Enter your country"
                        className="w-full pl-10 pr-4 py-3 bg-white/20 border border-white/30 rounded-lg text-white placeholder-white/60 focus:outline-none focus:border-[#CDA434] transition-colors"
                        required
                      />
                    </div>
                  </div>

                  {/* City */}
                  <div>
                    <label className="block text-white text-sm font-medium mb-2">City *</label>
                    <div className="relative">
                      <MapPin className="absolute left-3 top-1/2 transform -translate-y-1/2 text-white/60 w-5 h-5" />
                      <input
                        type="text"
                        value={studentFormData.city}
                        onChange={(e) => handleStudentInputChange('city', e.target.value)}
                        placeholder="Enter your city"
                        className="w-full pl-10 pr-4 py-3 bg-white/20 border border-white/30 rounded-lg text-white placeholder-white/60 focus:outline-none focus:border-[#CDA434] transition-colors"
                        required
                      />
                    </div>
                  </div>

                  {/* Address */}
                  <div>
                    <label className="block text-white text-sm font-medium mb-2">Address</label>
                    <div className="relative">
                      <MapPin className="absolute left-3 top-1/2 transform -translate-y-1/2 text-white/60 w-5 h-5" />
                      <input
                        type="text"
                        value={studentFormData.address}
                        onChange={(e) => handleStudentInputChange('address', e.target.value)}
                        placeholder="Full Address"
                        className="w-full pl-10 pr-4 py-3 bg-white/20 border border-white/30 rounded-lg text-white placeholder-white/60 focus:outline-none focus:border-[#CDA434] transition-colors"
                      />
                    </div>
                  </div>

                  {/* Phone Number */}
                  <div>
                    <label className="block text-white text-sm font-medium mb-2">Phone Number *</label>
                    <div className="relative">
                      <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 text-white/60 w-5 h-5" />
                      <input
                        type="tel"
                        value={studentFormData.phoneNumber}
                        onChange={(e) => handleStudentInputChange('phoneNumber', e.target.value)}
                        placeholder="Your phone number"
                        className="w-full pl-10 pr-4 py-3 bg-white/20 border border-white/30 rounded-lg text-white placeholder-white/60 focus:outline-none focus:border-[#CDA434] transition-colors"
                        required
                      />
                    </div>
                  </div>

                  {/* Date of Birth */}
                  <div>
                    <label className="block text-white text-sm font-medium mb-2">Date of Birth</label>
                    <div className="relative">
                      <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 text-white/60 w-5 h-5" />
                      <input
                        type="date"
                        value={studentFormData.dateOfBirth}
                        onChange={(e) => handleStudentInputChange('dateOfBirth', e.target.value)}
                        max={getMaxDate()}
                        className="w-full pl-10 pr-4 py-3 bg-white/20 border border-white/30 rounded-lg text-white placeholder-white/60 focus:outline-none focus:border-[#CDA434] transition-colors"
                      />
                    </div>
                    {studentFormData.dateOfBirth && !validateDateOfBirth(studentFormData.dateOfBirth) && (
                      <p className="text-red-400 text-sm mt-1">Date of birth cannot be in the future</p>
                    )}
                  </div>

                  {/* Guardian Name */}
                  <div>
                    <label className="block text-white text-sm font-medium mb-2">Guardian Name *</label>
                    <div className="relative">
                      <Users className="absolute left-3 top-1/2 transform -translate-y-1/2 text-white/60 w-5 h-5" />
                      <input
                        type="text"
                        value={studentFormData.guardianName}
                        onChange={(e) => handleStudentInputChange('guardianName', e.target.value)}
                        placeholder="Guardian's full name"
                        className="w-full pl-10 pr-4 py-3 bg-white/20 border border-white/30 rounded-lg text-white placeholder-white/60 focus:outline-none focus:border-[#CDA434] transition-colors"
                        required
                      />
                    </div>
                  </div>

                  {/* Guardian Phone */}
                  <div>
                    <label className="block text-white text-sm font-medium mb-2">Guardian Phone *</label>
                    <div className="relative">
                      <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 text-white/60 w-5 h-5" />
                      <input
                        type="tel"
                        value={studentFormData.guardianPhone}
                        onChange={(e) => handleStudentInputChange('guardianPhone', e.target.value)}
                        placeholder="Guardian's phone number"
                        className="w-full pl-10 pr-4 py-3 bg-white/20 border border-white/30 rounded-lg text-white placeholder-white/60 focus:outline-none focus:border-[#CDA434] transition-colors"
                        required
                      />
                    </div>
                  </div>

                  {/* Learning Goal */}
                  <div>
                    <label className="block text-white text-sm font-medium mb-2">Learning Goal</label>
                    <div className="relative">
                      <Target className="absolute left-3 top-4 transform -translate-y-1/2 text-white/60 w-5 h-5" />
                      <textarea
                        value={studentFormData.learningGoal}
                        onChange={(e) => handleStudentInputChange('learningGoal', e.target.value)}
                        placeholder="What are your learning goals? What do you want to achieve?"
                        rows="3"
                        className="w-full pl-10 pr-4 py-3 bg-white/20 border border-white/30 rounded-lg text-white placeholder-white/60 focus:outline-none focus:border-[#CDA434] transition-colors resize-none"
                      />
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex space-x-3">
                    <button
                      type="button"
                      onClick={goBackToBasic}
                      className="flex-1 py-3 px-6 bg-white/20 text-white font-semibold rounded-lg hover:bg-white/30 transition-all duration-300 border border-white/30"
                    >
                      Back
                    </button>
                    <button
                      type="submit"
                      disabled={!isStudentFormValid || isLoading}
                      className={`flex-1 font-semibold py-3 px-6 rounded-lg transition-all duration-300 transform hover:scale-105 ${
                        isStudentFormValid && !isLoading
                          ? 'bg-gradient-to-r from-[#CDA434] to-yellow-500 hover:from-yellow-500 hover:to-yellow-600 text-white'
                          : 'bg-gray-400 text-gray-200 cursor-not-allowed'
                      }`}
                    >
                      {isLoading ? 'Creating Account...' : 'Complete Registration'}
                    </button>
                  </div>
                </form>
              )}

              {/* Qari Details Form */}
              {currentStep === 'qari-details' && (
                <form onSubmit={(e) => { e.preventDefault(); handleFinalSubmit(); }} className="space-y-4">
                  
                  {/* Country */}
                  <div>
                    <label className="block text-white text-sm font-medium mb-2">Country *</label>
                    <div className="relative">
                      <MapPin className="absolute left-3 top-1/2 transform -translate-y-1/2 text-white/60 w-5 h-5" />
                      <input
                        type="text"
                        value={qariFormData.country}
                        onChange={(e) => handleQariInputChange('country', e.target.value)}
                        placeholder="Enter your country"
                        className="w-full pl-10 pr-4 py-3 bg-white/20 border border-white/30 rounded-lg text-white placeholder-white/60 focus:outline-none focus:border-[#CDA434] transition-colors"
                        required
                      />
                    </div>
                  </div>

                  {/* City */}
                  <div>
                    <label className="block text-white text-sm font-medium mb-2">City *</label>
                    <div className="relative">
                      <MapPin className="absolute left-3 top-1/2 transform -translate-y-1/2 text-white/60 w-5 h-5" />
                      <input
                        type="text"
                        value={qariFormData.city}
                        onChange={(e) => handleQariInputChange('city', e.target.value)}
                        placeholder="Enter your city"
                        className="w-full pl-10 pr-4 py-3 bg-white/20 border border-white/30 rounded-lg text-white placeholder-white/60 focus:outline-none focus:border-[#CDA434] transition-colors"
                        required
                      />
                    </div>
                  </div>

                  {/* Address */}
                  <div>
                    <label className="block text-white text-sm font-medium mb-2">Address</label>
                    <div className="relative">
                      <MapPin className="absolute left-3 top-1/2 transform -translate-y-1/2 text-white/60 w-5 h-5" />
                      <input
                        type="text"
                        value={qariFormData.address}
                        onChange={(e) => handleQariInputChange('address', e.target.value)}
                        placeholder="Full Address"
                        className="w-full pl-10 pr-4 py-3 bg-white/20 border border-white/30 rounded-lg text-white placeholder-white/60 focus:outline-none focus:border-[#CDA434] transition-colors"
                      />
                    </div>
                  </div>

                  {/* Phone Number */}
                  <div>
                    <label className="block text-white text-sm font-medium mb-2">Phone Number *</label>
                    <div className="relative">
                      <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 text-white/60 w-5 h-5" />
                      <input
                        type="tel"
                        value={qariFormData.phoneNumber}
                        onChange={(e) => handleQariInputChange('phoneNumber', e.target.value)}
                        placeholder="Phone Number"
                        className="w-full pl-10 pr-4 py-3 bg-white/20 border border-white/30 rounded-lg text-white placeholder-white/60 focus:outline-none focus:border-[#CDA434] transition-colors"
                        required
                      />
                    </div>
                  </div>

                  {/* Date of Birth */}
                  <div>
                    <label className="block text-white text-sm font-medium mb-2">Date of Birth</label>
                    <div className="relative">
                      <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 text-white/60 w-5 h-5" />
                      <input
                        type="date"
                        value={qariFormData.dateOfBirth}
                        onChange={(e) => handleQariInputChange('dateOfBirth', e.target.value)}
                        max={getMaxDate()}
                        className="w-full pl-10 pr-4 py-3 bg-white/20 border border-white/30 rounded-lg text-white placeholder-white/60 focus:outline-none focus:border-[#CDA434] transition-colors"
                      />
                    </div>
                    {qariFormData.dateOfBirth && !validateDateOfBirth(qariFormData.dateOfBirth) && (
                      <p className="text-red-400 text-sm mt-1">Date of birth cannot be in the future</p>
                    )}
                  </div>

                  {/* Bio */}
                  <div>
                    <label className="block text-white text-sm font-medium mb-2">Bio/Introduction</label>
                    <textarea
                      value={qariFormData.bio}
                      onChange={(e) => handleQariInputChange('bio', e.target.value)}
                      placeholder="Tell us about yourself and your teaching experience..."
                      rows="3"
                      className="w-full px-4 py-3 bg-white/20 border border-white/30 rounded-lg text-white placeholder-white/60 focus:outline-none focus:border-[#CDA434] transition-colors resize-none"
                    />
                  </div>

                  {/* Certificate Upload - Compulsory */}
                  <div>
                    <label className="block text-white text-sm font-medium mb-2">
                      Upload Certificate *
                      {!qariFormData.certificateFile && (
                        <span className="text-red-400 ml-1">(Required)</span>
                      )}
                    </label>
                    <div className="relative">
                      <Upload className="absolute left-3 top-1/2 transform -translate-y-1/2 text-white/60 w-5 h-5" />
                      <input
                        type="file"
                        onChange={handleCertificateChange}
                        accept=".pdf,.jpg,.jpeg,.png"
                        className="w-full pl-10 pr-4 py-3 bg-white/20 border border-white/30 rounded-lg text-white file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-[#CDA434] file:text-white hover:file:bg-yellow-600"
                        required
                      />
                    </div>
                    {qariFormData.certificateFile && (
                      <p className="text-green-400 text-sm mt-1 flex items-center">
                        <FileText className="w-4 h-4 mr-1" />
                        Selected: {qariFormData.certificateFile.name}
                      </p>
                    )}
                    <p className="text-white/60 text-xs mt-1">
                      Accepted formats: PDF, JPG, PNG (Max 5MB)
                    </p>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex space-x-3">
                    <button
                      type="button"
                      onClick={goBackToBasic}
                      className="flex-1 py-3 px-6 bg-white/20 text-white font-semibold rounded-lg hover:bg-white/30 transition-all duration-300 border border-white/30"
                    >
                      Back
                    </button>
                    <button
                      type="submit"
                      disabled={!isQariFormValid || isLoading}
                      className={`flex-1 font-semibold py-3 px-6 rounded-lg transition-all duration-300 transform hover:scale-105 ${
                        isQariFormValid && !isLoading
                          ? 'bg-gradient-to-r from-[#CDA434] to-yellow-500 hover:from-yellow-500 hover:to-yellow-600 text-white'
                          : 'bg-gray-400 text-gray-200 cursor-not-allowed'
                      }`}
                    >
                      {isLoading ? 'Creating Account...' : 'Complete Registration'}
                    </button>
                  </div>
                </form>
              )}

              {/* Social Login and Login Link - Only show in basic step */}
              {currentStep === 'basic' && (
                <>
                  {/* Divider */}
                  <div className="my-6 flex items-center">
                    <div className="flex-1 border-t border-white/20"></div>
                    <span className="px-3 text-white/60 text-sm">or continue with</span>
                    <div className="flex-1 border-t border-white/20"></div>
                  </div>

                  {/* Social Login */}
                  <div className="space-y-3">
                    <button 
                      type="button"
                      onClick={() => {
                        const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000'
                        window.location.href = `${API_URL}/api/auth/google`
                      }}
                      className="w-full bg-white/20 hover:bg-white/30 text-white font-medium py-3 px-6 rounded-lg transition-all duration-300 border border-white/30 flex items-center justify-center gap-3"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" className="w-5 h-5">
                        <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 31.7 29.3 35 24 35c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.6 5.1 29.6 3 24 3 12.9 3 4 11.9 4 23s8.9 20 20 20c10 0 19-7.3 19-20 0-1.2-.1-2.3-.4-3.5z"/>
                        <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.6 16 18.9 12.9 24 12.9c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.6 5.1 29.6 3 24 3 15.6 3 8.4 7.9 6.3 14.7z"/>
                        <path fill="#4CAF50" d="M24 43c5.2 0 10-2 13.5-5.2l-6.2-5.1C29.2 34.5 26.8 35.1 24 35c-5.2 0-9.6-3.3-11.2-7.9l-6.6 5.1C8.3 38.1 15.6 43 24 43z"/>
                        <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-1.1 3.2-3.5 5.6-6.5 7.2l6.2 5.1C37.4 37.7 40 31.7 40 24c0-1.2-.1-2.3-.4-3.5z"/>
                      </svg>
                      Continue with Google
                    </button>
                    <button 
                      type="button"
                      onClick={() => {
                        const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000'
                        window.location.href = `${API_URL}/api/auth/facebook`
                      }}
                      className="w-full bg-white/20 hover:bg-white/30 text-white font-medium py-3 px-6 rounded-lg transition-all duration-300 border border-white/30 flex items-center justify-center gap-3"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" className="w-5 h-5 fill-white"><path d="M22.675 0h-21.35C.595 0 0 .593 0 1.326v21.348C0 23.406.595 24 1.325 24h11.497v-9.294H9.691v-3.622h3.131V8.413c0-3.1 1.893-4.788 4.66-4.788 1.325 0 2.463.099 2.795.143v3.24l-1.918.001c-1.504 0-1.796.716-1.796 1.765v2.314h3.588l-.467 3.622h-3.121V24h6.116C23.406 24 24 23.406 24 22.674V1.326C24 .593 23.406 0 22.675 0z"/></svg>
                      Continue with Facebook
                    </button>
                  </div>

                  {/* Login Link */}
                  <div className="text-center mt-6">
                    <p className="text-white/80">
                      Have an account?{' '}
                      <button 
                        type="button"
                        onClick={() => {
                          onClose()
                          onOpenLogin()
                        }}
                        className="text-[#CDA434] hover:text-yellow-300 font-medium transition-colors"
                      >
                        login here
                      </button>
                    </p>
                  </div>
                </>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export default RegisterModal
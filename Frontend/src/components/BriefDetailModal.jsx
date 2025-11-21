import { useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Calendar, Upload } from 'lucide-react'

const BriefDetailModal = ({ isOpen, onClose, userEmail }) => {
  const overlayRef = useRef(null)
  const closeButtonRef = useRef(null)
  const [formData, setFormData] = useState({
    country: '',
    city: '',
    address: '',
    phoneNo: '',
    dob: '',
    certificate: null
  })

  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setIsLoading(true)
    setError('')

    try {
      // TODO: Connect to backend API for brief details
      console.log('Brief details:', { ...formData, email: userEmail })
      
      // Clear form after successful submission
      setFormData({
        country: '',
        city: '',
        address: '',
        phoneNo: '',
        dob: '',
        certificate: null
      })
      
      // For now, just close the modal
      onClose()
      // TODO: Show success notification
    } catch (err) {
      console.error('Brief details error:', err)
      setError('Network error. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  const handleInputChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }))
  }

  const handleFileChange = (e) => {
    const file = e.target.files[0]
    setFormData(prev => ({ ...prev, certificate: file }))
  }

  const isFormValid = formData.country && formData.city && formData.address && formData.phoneNo && formData.dob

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
            className="relative w-[690px] max-w-sm"
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 20, opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            <button
              ref={closeButtonRef}
              onClick={onClose}
              className="absolute top-3 right-3 z-20 bg-white text-[#073229] rounded-full p-2 shadow hover:bg-gray-100"
              aria-label="Close brief detail modal"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 md:p-6 border border-white/20 shadow-2xl overflow-hidden">
              
              {/* Header */}
              <div className="text-left mb-4">
                <h2 className="text-2xl font-bold text-white">Brief Detail</h2>
                <p className="text-white/60 mt-1 text-sm">{userEmail}</p>
              </div>

              {/* Error Message */}
              {error && (
                <div className="mb-4 p-3 bg-red-500/20 border border-red-500/30 rounded-lg text-red-200 text-sm">
                  {error}
                </div>
              )}

              {/* Form */}
              <form onSubmit={handleSubmit} className="space-y-3">
                
                {/* Country */}
                <div>
                  <label className="block text-white text-sm font-medium mb-2">Country</label>
                  <input
                    type="text"
                    value={formData.country}
                    onChange={(e) => handleInputChange('country', e.target.value)}
                    placeholder="Type Here"
                    className="w-full py-2 px-4 bg-white/20 border border-white/30 rounded-lg text-white placeholder-white/60 focus:outline-none focus:border-[#CDA434] transition-colors"
                  />
                </div>

                {/* City */}
                <div>
                  <label className="block text-white text-sm font-medium mb-2">City</label>
                  <input
                    type="text"
                    value={formData.city}
                    onChange={(e) => handleInputChange('city', e.target.value)}
                    placeholder="Type Here"
                    className="w-full py-2 px-4 bg-white/20 border border-white/30 rounded-lg text-white placeholder-white/60 focus:outline-none focus:border-[#CDA434] transition-colors"
                  />
                </div>

                {/* Address */}
                <div>
                  <label className="block text-white text-sm font-medium mb-2">Address</label>
                  <input
                    type="text"
                    value={formData.address}
                    onChange={(e) => handleInputChange('address', e.target.value)}
                    placeholder="Type Here"
                    className="w-full py-2 px-4 bg-white/20 border border-white/30 rounded-lg text-white placeholder-white/60 focus:outline-none focus:border-[#CDA434] transition-colors"
                  />
                </div>

                {/* Phone No */}
                <div>
                  <label className="block text-white text-sm font-medium mb-2">Phone No</label>
                  <input
                    type="tel"
                    value={formData.phoneNo}
                    onChange={(e) => handleInputChange('phoneNo', e.target.value)}
                    placeholder="Type Here"
                    className="w-full py-2 px-4 bg-white/20 border border-white/30 rounded-lg text-white placeholder-white/60 focus:outline-none focus:border-[#CDA434] transition-colors"
                  />
                </div>

                {/* D.O.B */}
                <div>
                  <label className="block text-white text-sm font-medium mb-2">D.O.B</label>
                  <div className="relative">
                    <input
                      type="date"
                      value={formData.dob}
                      onChange={(e) => handleInputChange('dob', e.target.value)}
                      className="w-full py-2 px-4 pr-12 bg-white/20 border border-white/30 rounded-lg text-white placeholder-white/60 focus:outline-none focus:border-[#CDA434] transition-colors"
                    />
                    <Calendar className="absolute right-3 top-1/2 transform -translate-y-1/2 text-white/60 w-5 h-5 pointer-events-none" />
                  </div>
                </div>

                {/* Upload Certificate */}
                <div>
                  <label className="block text-white text-sm font-medium mb-2">Upload Certificate</label>
                  <div className="relative">
                    <input
                      type="file"
                      onChange={handleFileChange}
                      accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                      className="w-full py-2 px-4 pr-12 bg-white/20 border border-white/30 rounded-lg text-white placeholder-white/60 focus:outline-none focus:border-[#CDA434] transition-colors file:mr-4 file:py-1 file:px-3 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-[#CDA434] file:text-white hover:file:bg-yellow-500"
                    />
                    <Upload className="absolute right-3 top-1/2 transform -translate-y-1/2 text-white/60 w-5 h-5 pointer-events-none" />
                  </div>
                  {formData.certificate && (
                    <p className="text-white/60 text-sm mt-1">Selected: {formData.certificate.name}</p>
                  )}
                </div>

                {/* Register Button */}
                <button
                  type="submit"
                  disabled={!isFormValid || isLoading}
                  className={`w-full font-semibold py-2 px-6 rounded-lg transition-all duration-300 transform hover:scale-105 ${
                    isFormValid && !isLoading
                      ? 'bg-gradient-to-r from-[#CDA434] to-yellow-500 hover:from-yellow-500 hover:to-yellow-600 text-white'
                      : 'bg-gray-400 text-gray-200 cursor-not-allowed'
                  }`}
                >
                  {isLoading ? 'Registering...' : 'Register'}
                </button>
              </form>

              {/* Login Link */}
              <div className="text-center mt-4">
                <p className="text-white/80">
                  Have an account?{' '}
                  <button 
                    onClick={onClose}
                    className="text-[#CDA434] hover:text-yellow-300 font-medium transition-colors"
                  >
                    login here
                  </button>
                </p>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export default BriefDetailModal



'use client'

import { useState } from 'react'

const FreeTrialCTA = () => {
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    whatsapp: '',
    email: ''
  })

  // ✅ Fixed: removed TypeScript annotation
  const handleSubmit = (e) => {
    e.preventDefault()
    console.log('Form submitted:', formData)
    
    // Clear form after submission
    setFormData({
      firstName: '',
      lastName: '',
      whatsapp: '',
      email: ''
    })
  }

  return (
    <section className="py-20 bg-gradient-to-r from-islamic-gold to-green-500 relative overflow-hidden">
      {/* Background Pattern */}
      <div className="absolute inset-0 opacity-10">
        <div className="islamic-pattern w-full h-full"></div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 items-center">
          {/* Left Side - Content */}
          <div className="text-white text-center lg:text-left">
            <p className="text-base lg:text-lg mb-4 opacity-90">Why are you waiting for?</p>
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold mb-6 leading-tight">
              Book Your 3-Days Free Trial Class Now!
            </h2>
            <p className="text-lg lg:text-xl opacity-90">
              Book Now & Experience Personalized Quran Learning with Sharaful Quran.
            </p>
          </div>

          {/* Right Side - Form */}
          <div className="flex justify-center lg:justify-end mt-8 lg:mt-0">
            <div className="w-full max-w-md">
              <form
                onSubmit={handleSubmit}
                className="bg-white/95 backdrop-blur-sm rounded-2xl p-6 lg:p-8 shadow-2xl"
              >
                <h3 className="text-xl lg:text-2xl font-bold text-gray-900 mb-6 text-center">
                  Book Free Trial
                </h3>

                <div className="space-y-4">
                  <div>
                    <input
                      type="text"
                      placeholder="First Name*"
                      value={formData.firstName}
                      onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-islamic-gold focus:border-transparent transition-all duration-300"
                      required
                    />
                  </div>

                  <div>
                    <input
                      type="text"
                      placeholder="Last Name"
                      value={formData.lastName}
                      onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-islamic-gold focus:border-transparent transition-all duration-300"
                    />
                  </div>

                  <div>
                    <input
                      type="tel"
                      placeholder="WhatsApp Number*"
                      value={formData.whatsapp}
                      onChange={(e) => setFormData({ ...formData, whatsapp: e.target.value })}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-islamic-gold focus:border-transparent transition-all duration-300"
                      required
                    />
                  </div>

                  <div>
                    <input
                      type="email"
                      placeholder="Email Address"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-islamic-gold focus:border-transparent transition-all duration-300"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full bg-islamic-gold hover:bg-yellow-500 text-white font-semibold py-3 px-6 rounded-lg transition-all duration-300 transform hover:scale-105"
                  >
                    Send Message
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

export default FreeTrialCTA

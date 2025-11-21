'use client'

import { motion } from 'framer-motion'
import { Star, Quote, LogOut, User } from 'lucide-react'
import { isAuthenticated, getUserData } from '../utils/roleUtils'

const Testimonials = () => {
  const userAuthenticated = isAuthenticated()
  const userData = getUserData()

  const handleLogout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    window.location.hash = '#/'
  }

  const handlePortalClick = () => {
    window.location.hash = '#/overview'
  }

  const testimonials = [
    {
      text: "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Phasellus et gravida purus. Nulla hendrerit tincidunt erat eu venenatis.",
      name: "Aisha Khan",
      role: "Satisfied Parent"
    },
    {
      text: "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Phasellus et gravida purus. Nulla hendrerit tincidunt erat eu venenatis.",
      name: "Omar Malik",
      role: "Student"
    },
    {
      text: "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Phasellus et gravida purus. Nulla hendrerit tincidunt erat eu venenatis.",
      name: "Hamza Sheikh",
      role: "New Revert"
    }
  ]

  return (
    <section className="py-20 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-col lg:flex-row justify-between items-center mb-12 lg:mb-16">
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-gray-900 mb-4 lg:mb-0 text-center lg:text-left">
            People Love Us
          </h2>
          {userAuthenticated ? (
            <div className="flex gap-3">
              <button 
                onClick={handlePortalClick}
                className="bg-islamic-green hover:bg-islamic-green/90 text-white font-semibold py-3 px-6 rounded-lg transition-all duration-300"
              >
                Go to Portal
              </button>
              <button 
                onClick={handleLogout}
                className="bg-red-600 hover:bg-red-700 text-white font-semibold py-3 px-6 rounded-lg transition-all duration-300 flex items-center gap-2"
              >
                <LogOut className="w-4 h-4" />
                Logout
              </button>
            </div>
          ) : (
            <button className="bg-islamic-gold hover:bg-yellow-500 text-white font-semibold py-3 px-6 rounded-lg transition-all duration-300">
              Enroll Now
            </button>
          )}
        </div>

        {/* Testimonials Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
          {testimonials.map((testimonial, index) => (
            <div key={index} className="bg-white rounded-2xl shadow-lg p-6 lg:p-8 hover:shadow-xl transition-all duration-300 transform hover:-translate-y-2">
              {/* Quote Icon */}
              <div className="mb-4 lg:mb-6">
                <div className="text-4xl lg:text-6xl text-islamic-gold font-serif">"</div>
              </div>

              {/* Testimonial Text */}
              <p className="text-gray-600 leading-relaxed mb-4 lg:mb-6 text-sm lg:text-base">
                {testimonial.text}
              </p>

              {/* Author Info */}
              <div>
                <div className="font-semibold text-gray-900 text-sm lg:text-base">{testimonial.name}</div>
                <div className="text-xs lg:text-sm text-gray-500">{testimonial.role}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

export default Testimonials 
'use client'

import { Check } from 'lucide-react'
import SharifImage from '../assets/images/Sharif.png'

const Hero = () => {
  const features = [
    'Skilled & Qualified Teachers',
    '1-on-1 & Group Classes',
    '3-Days Free Trial Class'
  ]

  return (
    <section className="py-16 bg-white relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 items-center">
          {/* Left Side - Content */}
          <div className="text-center lg:text-left">
            <h1 className="font-montserrat text-2xl sm:text-3xl md:text-4xl lg:text-5.5xl font-extrabold text-gray-900 mb-6 leading-tight">
              <span className="block">Unlock the beauty of</span>
              <span className="block">learning The Holy </span>
              <span className="block">Quran from Home</span>
            </h1>
            
            <p className="text-base sm:text-lg text-gray-600 mb-6 leading-relaxed max-w-xl">
              Join our Global Quran learning program specially designed and affordable for ALL Ages
            </p>

            {/* Features List */}
            <div className="space-y-4 mb-8">
              {features.map((feature, index) => (
                <div key={index} className="flex items-center space-x-3 justify-center lg:justify-start">
                  <div className="w-6 h-6 bg-islamic-green rounded-full flex items-center justify-center flex-shrink-0">
                    <Check className="w-4 h-4 text-white" />
                  </div>
                  <span className="text-gray-700 font-medium">{feature}</span>
                </div>
              ))}
            </div>

            {/* CTA Buttons */}
            <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start">
              <button className="text-white font-semibold py-3 sm:py-4 px-6 sm:px-8 rounded-full transition-all duration-300" style={{ backgroundColor: '#CDA434' }}>
                Admission Form
              </button>
              <button className="text-white font-semibold py-3 sm:py-4 px-6 sm:px-8 rounded-full transition-all duration-300" style={{ backgroundColor: '#073229' }}>
                Fee & Packages
              </button>
            </div>
          </div>

          {/* Right Side - Hero Visuals */}
          <div className="relative flex justify-center lg:justify-end mt-8 lg:mt-0">
            {/* Fixed-size wrapper to match mockup exactly */}
            <div className="relative" style={{ width: '558px', height: '521px' }}>
              {/* Centered Green Circle behind image */}
              <div
                className="absolute rounded-full"
                style={{
                  width: '400px',
                  height: '400px',
                  left: '50%',
                  top: '50%',
                  transform: 'translate(-50%, -50%)',
                  backgroundColor: '#073229'
                }}
              />

              {/* Hero image on top, filling wrapper */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={SharifImage}
                alt="Sharaf ul Quran Hero"
                className="absolute z-10 object-contain"
                style={{
                  width: '558px',
                  height: '521px',
                  left: 0,
                  top: 0
                }}
              />

              {/* Gold base bar under image */}
              <div
                className="absolute rounded-full shadow-lg"
                style={{
                  width: '400px',
                  height: '24px',
                  left: '50%',
                  bottom: '-10px',
                  transform: 'translateX(-50%)',
                  backgroundColor: '#CDA434'
                }}
              />
            </div>
          </div>
        </div>

        {/* Subtle Background Pattern */}
        <div className="absolute inset-0 pointer-events-none opacity-10">
          <div className="islamic-pattern w-full h-full"></div>
        </div>
      </div>
    </section>
  )
}

export default Hero 
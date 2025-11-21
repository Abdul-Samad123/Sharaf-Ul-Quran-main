import { Check } from 'lucide-react'
import GirlImage from '../assets/images/girl.png'

const UniqueApproach = () => {
  const features = [
    'One-on-One Sessions',
    'Effective Memorization',
    'Flexible Scheduling',
    'Quranic Understanding'
  ]

  return (
    <section className="py-20 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 items-center">
          {/* Left Side - Content */}
          <div className="text-center lg:text-left">
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-gray-900 mb-6 leading-tight">
              Our Unique Approach to Teaching the Holy Quran
            </h2>
            
            <p className="text-base lg:text-lg text-gray-600 mb-8 leading-relaxed">
              Lorem ipsum dolor sit amet, consectetur adipiscing elit. Phasellus et gravida purus. Nulla hendrerit tincidunt erat eu venenatis. In mattis pulvinar porta. Vestibulum ante ipsum primis in faucibus orci luctus.
            </p>

            {/* Features List */}
            <div className="space-y-4">
              {features.map((feature, index) => (
                <div key={index} className="flex items-center space-x-3 justify-center lg:justify-start">
                  <div className="w-6 h-6 bg-islamic-green rounded-full flex items-center justify-center flex-shrink-0">
                    <Check className="w-4 h-4 text-white" />
                  </div>
                  <span className="text-gray-700 font-medium">{feature}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Right Side - Image */}
          <div className="relative flex justify-center lg:justify-end mt-8 lg:mt-0">
            <div className="relative">
              {/* Image without frame/borders */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={GirlImage}
                alt="Student learning Quran"
                className="w-64 h-64 sm:w-80 sm:h-80 object-contain rounded-3xl"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

export default UniqueApproach 
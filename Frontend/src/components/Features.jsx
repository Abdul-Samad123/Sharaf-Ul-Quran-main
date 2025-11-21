'use client'

import { motion } from 'framer-motion'
import { BookOpen, Headphones, Globe, Heart, Search, BookMarked, Users, Shield } from 'lucide-react'

const Features = () => {
  const features = [
    {
      icon: BookOpen,
      title: 'Complete Quran Text',
      description: 'Access the complete Holy Quran with beautiful Arabic typography and multiple translations.',
      color: 'from-blue-500 to-blue-600'
    },
    {
      icon: Headphones,
      title: 'Audio Recitations',
      description: 'Listen to beautiful recitations by renowned Qaris from around the world.',
      color: 'from-green-500 to-green-600'
    },
    {
      icon: Globe,
      title: 'Multiple Languages',
      description: 'Read Quran translations in over 50 languages including English, Urdu, and more.',
      color: 'from-purple-500 to-purple-600'
    },
    {
      icon: Search,
      title: 'Advanced Search',
      description: 'Find specific verses, topics, or keywords quickly with our powerful search feature.',
      color: 'from-orange-500 to-orange-600'
    },
    {
      icon: BookMarked,
      title: 'Bookmarks & Notes',
      description: 'Save your favorite verses and add personal notes for deeper study.',
      color: 'from-red-500 to-red-600'
    },
    {
      icon: Users,
      title: 'Community Features',
      description: 'Connect with other Muslims, share insights, and participate in discussions.',
      color: 'from-indigo-500 to-indigo-600'
    },
    {
      icon: Heart,
      title: 'Personalized Experience',
      description: 'Customize your reading experience with themes, fonts, and preferences.',
      color: 'from-pink-500 to-pink-600'
    },
    {
      icon: Shield,
      title: 'Authentic Content',
      description: 'All content is verified and sourced from authentic Islamic scholars and sources.',
      color: 'from-teal-500 to-teal-600'
    }
  ]

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1
      }
    }
  }

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.5
      }
    }
  }

  return (
    <section className="py-20 bg-gradient-to-br from-gray-50 to-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-6">
            Why Choose{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-islamic-green to-green-600">
              Sharaf-ul-Quran?
            </span>
          </h2>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto leading-relaxed">
            Our platform offers a comprehensive and authentic way to connect with the Holy Quran, 
            designed with modern technology and Islamic values in mind.
          </p>
        </motion.div>

        {/* Features Grid */}
        <motion.div
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8"
        >
          {features.map((feature, index) => (
            <motion.div
              key={feature.title}
              variants={itemVariants}
              className="group"
            >
              <div className="card h-full p-6 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-2">
                <div className={`w-16 h-16 bg-gradient-to-br ${feature.color} rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300`}>
                  <feature.icon className="w-8 h-8 text-white" />
                </div>
                
                <h3 className="text-xl font-semibold text-gray-900 mb-3 group-hover:text-islamic-green transition-colors duration-300">
                  {feature.title}
                </h3>
                
                <p className="text-gray-600 leading-relaxed">
                  {feature.description}
                </p>
              </div>
            </motion.div>
          ))}
        </motion.div>

        {/* Call to Action */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.3 }}
          viewport={{ once: true }}
          className="text-center mt-16"
        >
          <div className="bg-gradient-to-r from-islamic-green to-green-700 rounded-3xl p-8 md:p-12 text-white">
            <h3 className="text-3xl md:text-4xl font-bold mb-4">
              Ready to Begin Your Journey?
            </h3>
            <p className="text-xl text-green-100 mb-8 max-w-2xl mx-auto">
              Join thousands of Muslims worldwide who are already benefiting from our comprehensive Quran platform.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <button className="bg-white text-islamic-green hover:bg-gray-100 font-semibold py-3 px-8 rounded-lg transition-colors duration-300">
                Get Started Free
              </button>
              <button className="border-2 border-white/30 text-white hover:bg-white/10 font-semibold py-3 px-8 rounded-lg transition-colors duration-300">
                Learn More
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  )
}

export default Features 
import { motion } from 'framer-motion'
import { useState } from 'react'
import { Mail, CheckCircle, ArrowRight, BookOpen, Users, Globe, Heart } from 'lucide-react'

const CallToAction = () => {
  const [email, setEmail] = useState('')
  const [isSubscribed, setIsSubscribed] = useState(false)


  const handleSubscribe = (e) => {
    e.preventDefault()
    if (email) {
      setIsSubscribed(true)
      setEmail('')
      // TODO: send email to backend here
      setTimeout(() => setIsSubscribed(false), 3000)
    }
  }

  const benefits = [
    'Daily Quran verses with translations',
    'Weekly Islamic insights and articles',
    'Prayer time reminders',
    'Community updates and events',
    'Exclusive content and resources'
  ]

  const socialProof = [
    { icon: Users, number: '50K+', label: 'Active Users' },
    { icon: Globe, number: '100+', label: 'Countries' },
    { icon: Heart, number: '99%', label: 'Satisfaction' }
  ]

  return (
    <section className="py-20 bg-gradient-to-br from-green-600 via-green-700 to-green-800 text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          {/* Left Column */}
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8 }}
            viewport={{ once: true }}
          >
            <h2 className="text-4xl md:text-5xl font-bold mb-6 leading-tight">
              Stay Connected with{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 to-yellow-300">
                Divine Wisdom
              </span>
            </h2>

            <p className="text-xl text-green-100 mb-8 leading-relaxed">
              Subscribe to our newsletter and receive daily inspiration, weekly insights, and updates
              about new features and community events. Join thousands of Muslims on their spiritual journey.
            </p>

            {/* Benefits */}
            <div className="mb-8">
              {benefits.map((benefit, index) => (
                <motion.div
                  key={benefit}
                  initial={{ opacity: 0, x: -20 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.5, delay: 0.2 + index * 0.1 }}
                  viewport={{ once: true }}
                  className="flex items-center mb-3"
                >
                  <CheckCircle className="w-5 h-5 text-yellow-400 mr-3 flex-shrink-0" />
                  <span className="text-green-100">{benefit}</span>
                </motion.div>
              ))}
            </div>

            {/* Social Proof */}
            <div className="flex space-x-8">
              {socialProof.map((item, index) => (
                <motion.div
                  key={item.label}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: 0.4 + index * 0.1 }}
                  viewport={{ once: true }}
                  className="text-center"
                >
                  <item.icon className="w-8 h-8 text-yellow-400 mx-auto mb-2" />
                  <div className="text-2xl font-bold">{item.number}</div>
                  <div className="text-green-100 text-sm">{item.label}</div>
                </motion.div>
              ))}
            </div>
          </motion.div>

          {/* Right Column */}
          <motion.div
            initial={{ opacity: 0, x: 30 }}
            whileInView={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            viewport={{ once: true }}
            className="relative"
          >
            <div className="bg-white/10 backdrop-blur-sm rounded-3xl p-8 border border-white/20">
              <div className="text-center mb-6">
                <div className="w-16 h-16 bg-gradient-to-br from-yellow-400 to-yellow-500 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Mail className="w-8 h-8 text-white" />
                </div>
                <h3 className="text-2xl font-bold mb-2">Subscribe to Our Newsletter</h3>
                <p className="text-green-100">Get daily inspiration and weekly insights delivered to your inbox</p>
              </div>

              {isSubscribed ? (
                <motion.div
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="text-center py-8"
                >
                  <CheckCircle className="w-16 h-16 text-yellow-400 mx-auto mb-4" />
                  <h4 className="text-xl font-semibold mb-2">Thank You!</h4>
                  <p className="text-green-100">You've been successfully subscribed.</p>
                </motion.div>
              ) : (
                <form onSubmit={handleSubscribe} className="space-y-4">
                  <div>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Enter your email"
                      className="w-full px-4 py-3 bg-white/20 border border-white/30 rounded-lg text-white placeholder-green-200 focus:outline-none focus:ring-2 focus:ring-yellow-400"
                      required
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full bg-gradient-to-r from-yellow-400 to-yellow-500 hover:from-yellow-500 hover:to-yellow-600 text-white font-semibold py-3 px-6 rounded-lg transition-all duration-300 transform hover:scale-105 flex items-center justify-center"
                  >
                    Subscribe Now
                    <ArrowRight className="w-5 h-5 ml-2" />
                  </button>

                  <p className="text-green-100 text-sm text-center">
                    We respect your privacy. Unsubscribe anytime.
                  </p>
                </form>
              )}
            </div>
          </motion.div>
        </div>

        {/* Bottom CTA */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.6 }}
          viewport={{ once: true }}
          className="text-center mt-16"
        >
          <div className="bg-white/10 backdrop-blur-sm rounded-3xl p-8 border border-white/20">
            <h3 className="text-3xl font-bold mb-4">Ready to Begin Your Spiritual Journey?</h3>
            <p className="text-xl text-green-100 mb-8 max-w-2xl mx-auto">
              Join our community of believers and discover the transformative power of the Holy Quran.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <button className="bg-gradient-to-r from-yellow-400 to-yellow-500 hover:from-yellow-500 hover:to-yellow-600 text-white font-semibold py-3 px-8 rounded-lg transition-all duration-300 transform hover:scale-105 flex items-center">
                <BookOpen className="w-5 h-5 mr-2" />
                Start Reading Now
              </button>
              <button className="border-2 border-white/30 text-white hover:bg-white/10 font-semibold py-3 px-8 rounded-lg transition-all duration-300">
                Learn More
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  )
}

export default CallToAction

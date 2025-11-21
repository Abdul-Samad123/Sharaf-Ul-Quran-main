const AboutUs = () => {
  const features = [
    {
      icon: 'FREE TRIAL',
      title: 'Free Trial Classes',
      description: 'We offer a Free Trial Class for all Courses to evaluate our Tutors and Courses.'
    },
    {
      icon: '👨‍🏫',
      title: 'Male & Female Tutors',
      description: 'Dedicated male & female tutors are available for our students.'
    },
    {
      icon: '💰',
      title: 'Affordable Pricing',
      description: 'We\'re offering a very affordable pricing plans for our students.'
    }
  ]

  return (
    <section className="py-20 bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-6">
            Something About Us!
          </h2>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto leading-relaxed">
            At Al Noor Quran Academy, we're dedicated to making Quranic education accessible, engaging, and transformative for students of all ages, worldwide.
          </p>
        </div>

        {/* Feature Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
          {features.map((feature, index) => (
            <div key={index} className="bg-white rounded-2xl shadow-lg p-6 lg:p-8 text-center hover:shadow-xl transition-all duration-300 transform hover:-translate-y-2">
              <div className="w-16 h-16 lg:w-20 lg:h-20 bg-islamic-green rounded-2xl flex items-center justify-center mx-auto mb-4 lg:mb-6">
                <span className="text-white font-bold text-base lg:text-lg">{feature.icon}</span>
              </div>
              
              <h3 className="text-xl lg:text-2xl font-bold text-gray-900 mb-3 lg:mb-4">
                {feature.title}
              </h3>
              
              <p className="text-gray-600 leading-relaxed text-sm lg:text-base">
                {feature.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

export default AboutUs 
'use client'

import { motion } from 'framer-motion'
import { BookOpen, Play, Heart, Share2, BookMarked } from 'lucide-react'

const QuranPreview = () => {
  const sampleSurahs = [
    {
      id: 1,
      name: 'Al-Fatiha',
      nameArabic: 'الفاتحة',
      nameEnglish: 'The Opening',
      verses: 7,
      revelation: 'Meccan',
      description: 'The opening chapter of the Quran, consisting of seven verses that are recited in every prayer.',
      category: 'Prayer & Guidance'
    },
    {
      id: 2,
      name: 'Al-Baqarah',
      nameArabic: 'البقرة',
      nameEnglish: 'The Cow',
      verses: 286,
      revelation: 'Medinan',
      description: 'The longest chapter of the Quran, containing comprehensive guidance on various aspects of life.',
      category: 'Guidance & Law'
    },
    {
      id: 36,
      name: 'Ya-Sin',
      nameArabic: 'يس',
      nameEnglish: 'Ya-Sin',
      verses: 83,
      revelation: 'Meccan',
      description: 'Known as the heart of the Quran, this chapter emphasizes the truth of the message and resurrection.',
      category: 'Faith & Resurrection'
    },
    {
      id: 55,
      name: 'Ar-Rahman',
      nameArabic: 'الرحمن',
      nameEnglish: 'The Most Gracious',
      verses: 78,
      revelation: 'Meccan',
      description: 'A beautiful chapter describing Allah\'s mercy and the blessings He has bestowed upon creation.',
      category: 'Mercy & Blessings'
    },
    {
      id: 67,
      name: 'Al-Mulk',
      nameArabic: 'الملك',
      nameEnglish: 'The Sovereignty',
      verses: 30,
      revelation: 'Meccan',
      description: 'This chapter discusses the power and sovereignty of Allah over all creation.',
      category: 'Power & Sovereignty'
    },
    {
      id: 112,
      name: 'Al-Ikhlas',
      nameArabic: 'الإخلاص',
      nameEnglish: 'The Sincerity',
      verses: 4,
      revelation: 'Meccan',
      description: 'A concise chapter that defines the pure monotheistic belief in Allah.',
      category: 'Monotheism'
    }
  ]

  const categories = [
    { name: 'Prayer & Guidance', count: 15, color: 'from-blue-500 to-blue-600' },
    { name: 'Faith & Belief', count: 23, color: 'from-green-500 to-green-600' },
    { name: 'Social Justice', count: 18, color: 'from-purple-500 to-purple-600' },
    { name: 'Family & Society', count: 12, color: 'from-orange-500 to-orange-600' },
    { name: 'Nature & Science', count: 9, color: 'from-red-500 to-red-600' },
    { name: 'History & Stories', count: 21, color: 'from-indigo-500 to-indigo-600' }
  ]

  return (
    <section className="py-20 bg-gradient-to-br from-islamic-cream to-white">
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
            Explore the{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-islamic-green to-green-600">
              Holy Quran
            </span>
          </h2>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto leading-relaxed">
            Discover the divine wisdom through our carefully curated selection of surahs, 
            each offering unique insights and guidance for your spiritual journey.
          </p>
        </motion.div>

        {/* Categories */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          viewport={{ once: true }}
          className="mb-16"
        >
          <h3 className="text-2xl font-semibold text-gray-900 mb-8 text-center">Browse by Category</h3>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {categories.map((category, index) => (
              <motion.div
                key={category.name}
                initial={{ opacity: 0, scale: 0.8 }}
                whileInView={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                viewport={{ once: true }}
                className="text-center group cursor-pointer"
              >
                <div className={`w-20 h-20 bg-gradient-to-br ${category.color} rounded-2xl flex items-center justify-center mx-auto mb-3 group-hover:scale-110 transition-transform duration-300`}>
                  <BookOpen className="w-8 h-8 text-white" />
                </div>
                <h4 className="font-medium text-gray-900 text-sm mb-1">{category.name}</h4>
                <p className="text-gray-500 text-xs">{category.count} surahs</p>
              </motion.div>
            ))}
          </div>
        </motion.div>

        {/* Sample Surahs */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.4 }}
          viewport={{ once: true }}
        >
          <h3 className="text-2xl font-semibold text-gray-900 mb-8 text-center">Featured Surahs</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {sampleSurahs.map((surah, index) => (
              <motion.div
                key={surah.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                viewport={{ once: true }}
                className="group"
              >
                <div className="quran-card h-full">
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h4 className="text-2xl font-bold text-white mb-2">{surah.name}</h4>
                      <div className="arabic-text text-3xl text-islamic-gold mb-2">{surah.nameArabic}</div>
                      <p className="text-green-100 text-lg">{surah.nameEnglish}</p>
                    </div>
                    <div className="text-right">
                      <div className="text-3xl font-bold text-islamic-gold">{surah.id}</div>
                      <div className="text-green-100 text-sm">{surah.verses} verses</div>
                    </div>
                  </div>
                  
                  <div className="mb-4">
                    <span className="inline-block bg-white/20 text-white text-xs px-3 py-1 rounded-full mb-2">
                      {surah.revelation}
                    </span>
                    <p className="text-green-100 text-sm leading-relaxed">{surah.description}</p>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <div className="flex space-x-2">
                      <button className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center hover:bg-white/30 transition-colors">
                        <Play className="w-4 h-4 text-white" />
                      </button>
                      <button className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center hover:bg-white/30 transition-colors">
                        <Heart className="w-4 h-4 text-white" />
                      </button>
                      <button className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center hover:bg-white/30 transition-colors">
                        <Share2 className="w-4 h-4 text-white" />
                      </button>
                    </div>
                    <a 
                      href={`#/surah/${surah.id}`}
                      className="text-islamic-gold hover:text-yellow-300 font-medium text-sm transition-colors"
                    >
                      Read Full →
                    </a>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>

        {/* Call to Action */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.6 }}
          viewport={{ once: true }}
          className="text-center mt-16"
        >
          <div className="bg-white rounded-3xl p-8 md:p-12 shadow-2xl border border-gray-100">
            <h3 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
              Ready to Dive Deeper?
            </h3>
            <p className="text-xl text-gray-600 mb-8 max-w-2xl mx-auto">
              Explore all 114 surahs of the Holy Quran with our comprehensive reading experience.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <a href="#/surahs" className="btn-primary text-lg px-8 py-4">
                <BookOpen className="w-6 h-6 mr-2" />
                Browse All Surahs
              </a>
              <a href="#/quran" className="btn-secondary text-lg px-8 py-4">
                <BookMarked className="w-6 h-6 mr-2" />
                Start Reading
              </a>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  )
}

export default QuranPreview 
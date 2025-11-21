import { Video, Users, Check, LogOut, User } from 'lucide-react'
import { isAuthenticated, getUserData } from '../utils/roleUtils'

const PopularCourses = () => {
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

  const courses = [
    {
      arabicText: 'النوراني',
      title: 'NOORANI QAIDA',
      subtitle: 'COURSE',
      liveClasses: 53,
      fullName: 'Noorani Qaida Course',
      description: 'Learn the basics of Arabic pronunciation and Quran reading'
    },
    {
      arabicText: 'التلاوة',
      title: 'QURAN RECITATION',
      subtitle: 'METHOD',
      liveClasses: 33,
      fullName: 'Quran Recitation Course',
      description: 'Master the art of beautiful Quran recitation'
    },
    {
      arabicText: 'التجويد',
      title: 'TAJWEED & TARTEEL',
      subtitle: 'METHOD',
      liveClasses: 43,
      fullName: 'Tajweed & Tarteel Course',
      description: 'Learn proper pronunciation and recitation rules'
    },
    {
      arabicText: 'الحفظ',
      title: 'QURAN MEMORIZATION',
      subtitle: 'METHOD',
      liveClasses: 25,
      fullName: 'Quran Memorization Course',
      description: 'Memorize the Holy Quran with proper techniques'
    },
    {
      arabicText: 'الأنبياء',
      title: 'PROPHET STORIES',
      subtitle: 'COURSE',
      liveClasses: 19,
      fullName: 'Prophet Stories Course',
      description: 'Learn about the stories of the prophets'
    },
    {
      arabicText: 'الكلمات',
      title: 'KALMAS & NAMAZ',
      subtitle: 'COURSE',
      liveClasses: 58,
      fullName: 'Kalmas & Namaz Course',
      description: 'Learn the basic Islamic prayers and declarations'
    }
  ]

  return (
    <section className="py-20 bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-col lg:flex-row justify-between items-center mb-12 lg:mb-16">
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-gray-900 mb-4 lg:mb-0 text-center lg:text-left">
            Our Popular Course
          </h2>
          <button className="bg-islamic-gold hover:bg-yellow-500 text-white font-semibold py-3 px-6 rounded-lg transition-all duration-300">
            Admission Form
          </button>
        </div>

        {/* Course Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
          {courses.map((course, index) => (
            <div key={index} className="bg-white rounded-2xl shadow-lg overflow-hidden hover:shadow-xl transition-all duration-300 transform hover:-translate-y-2">
              {/* Top Part - Dark Background */}
              <div className="bg-gray-900 p-4 lg:p-6 text-center relative">
                <div className="arabic-text text-xl lg:text-2xl text-white mb-2">{course.arabicText}</div>
                <h3 className="text-lg lg:text-xl font-bold text-white mb-2">{course.title}</h3>
                <div className="bg-islamic-gold text-white text-xs lg:text-sm font-semibold py-1 px-2 lg:px-3 rounded-full inline-block">
                  {course.subtitle}
                </div>
              </div>

              {/* Bottom Part - Light Background */}
              <div className="p-4 lg:p-6">
                {/* Course Stats */}
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-4 text-xs lg:text-sm text-gray-600 space-y-2 sm:space-y-0">
                  <div className="flex items-center space-x-2">
                    <Video className="w-4 h-4" />
                    <span>{course.liveClasses}</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Users className="w-4 h-4" />
                    <span>Live Classes</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Check className="w-4 h-4 text-green-500" />
                    <span>Free Trial</span>
                  </div>
                </div>

                {/* Course Details */}
                <h4 className="text-base lg:text-lg font-bold text-gray-900 mb-2">{course.fullName}</h4>
                <p className="text-gray-600 text-xs lg:text-sm mb-4">{course.description}</p>

                {/* Action Button */}
                {userAuthenticated ? (
                  <div className="space-y-2">
                    <button 
                      onClick={handlePortalClick}
                      className="w-full bg-islamic-green text-white hover:bg-islamic-green/90 font-semibold py-2 lg:py-3 px-4 rounded-lg transition-all duration-300"
                    >
                      Go to Portal
                    </button>
                    <button 
                      onClick={handleLogout}
                      className="w-full bg-red-600 hover:bg-red-700 text-white font-semibold py-2 lg:py-3 px-4 rounded-lg transition-all duration-300 flex items-center justify-center gap-2"
                    >
                      <LogOut className="w-4 h-4" />
                      Logout
                    </button>
                  </div>
                ) : (
                  <button className="w-full bg-white border-2 border-gray-300 text-gray-700 hover:bg-gray-50 font-semibold py-2 lg:py-3 px-4 rounded-lg transition-all duration-300">
                    Enroll Now
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

export default PopularCourses 
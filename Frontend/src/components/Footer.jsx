import { Phone, Mail, Facebook, Instagram } from 'lucide-react'
import Logo from '../assets/images/Logo.png'

const Footer = () => {
  const currentYear = new Date().getFullYear()

  const quickLinks = [
    { label: 'About Us', href: '#about' },
    { label: 'Courses', href: '#courses' },
    { label: 'Packages', href: '#packages' },
    { label: 'Blog', href: '#' },
    { label: 'Web Portal', href: '#' },
    { label: 'Privacy Policy', href: '#' },
    { label: 'FAQ', href: '#faq' }
  ]

  const contactInfo = [
    { icon: Phone, text: 'UK: +44 123 456 7890' },
    { icon: Phone, text: 'US: +1 555 123 4567' },
    { icon: Mail, text: 'info@Example.com' }
  ]

  return (
    <footer className="relative">
      {/* WhatsApp Floating Button */}
      <div className="fixed bottom-8 right-8 z-50">
        <button className="w-16 h-16 bg-green-500 hover:bg-green-600 rounded-full flex items-center justify-center shadow-lg transition-all duration-300 transform hover:scale-110">
          <span className="text-white text-2xl">💬</span>
        </button>
      </div>

      {/* Main Footer */}
      <div className="bg-islamic-green relative overflow-hidden">
        {/* Curved top cap (SVG) */}
 {/* White angled divider at top */}
<svg
  className="absolute top-0 left-0 right-0 w-full h-[260px] md:h-[320px] pointer-events-none z-0"
  viewBox="0 0 1440 320"
  preserveAspectRatio="none"
  aria-hidden="true"
>
  {/* Top white background area */}
  <rect width="1440" height="320" fill="#FFFFFF" />
  
  {/* Left white stroke */}
  <path
    fill="#E7E7E7"
    d="M0,320 L280,120 C420,20 620,20 1440,200 L1440,320 Z"
  />
  
  {/* Right white stroke */}
  <path
    fill="#E7E7E7"
    d="M1440,320 L1160,180 C980,90 780,80 0,260 L0,320 Z"
  />
  
  {/* Green area below */}
  <path
    fill="#073229"
    d="M0,320 L360,90 C520,-10 780,-10 1440,220 L1440,320 Z"
  />
</svg>

        
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-28 md:pt-36 pb-12 relative z-10">
          {/* Logo + Intro */}
          <div className="mb-8">
            <div className="flex items-center gap-4 lg:gap-6">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={Logo} alt="Sharaf ul Quran" className="h-24 sm:h-28 lg:h-32 w-auto object-contain" />
              <div className="text-2xl sm:text-3xl lg:text-4xl font-bold text-islamic-gold tracking-wide">SHARAF UL QURAN</div>
            </div>
            <p className="text-white/80 leading-relaxed mt-6 max-w-3xl">
              Learn Quran Academy is Non-Partisan organization, we are not part of any group, Islamic organization or mosques. We welcome all students interested in learning Quran.
            </p>
          </div>

          {/* Blue divider */}
          <div className="w-full h-[2px] bg-[#1e6e8f]/80 mb-10"></div>

          {/* Footer Content Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8 mb-12">
            {/* Contact Info */}
            <div className="text-center sm:text-left">
              <h4 className="text-islamic-gold font-bold text-lg mb-6">FEEL FREE TO CONTACT US</h4>
              <div className="space-y-3">
                {contactInfo.map((contact, index) => (
                  <div key={index} className="flex items-center space-x-3 justify-center sm:justify-start">
                    <contact.icon className="w-5 h-5 text-islamic-gold" />
                    <span className="text-white/80 text-sm lg:text-base">{contact.text}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Quick Links */}
            <div className="text-center sm:text-left">
              <h4 className="text-islamic-gold font-bold text-lg mb-6">QUICK LINKS</h4>
              <div className="space-y-2">
                {quickLinks.map((link, index) => (
                  <a
                    key={index}
                    href={link.href}
                    className="block text-white/80 hover:text-white transition-colors duration-200 text-sm lg:text-base"
                  >
                    {link.label}
                  </a>
                ))}
              </div>
            </div>

            {/* Student Gallery */}
            <div className="text-center sm:text-left col-span-1 sm:col-span-2 lg:col-span-1">
              <h4 className="text-islamic-gold font-bold text-lg mb-6">STUDENTS GALLERY</h4>
              <div className="grid grid-cols-4 sm:grid-cols-3 gap-3 justify-center sm:justify-start">
                {[...Array(8)].map((_, index) => (
                  <div key={index} className="w-12 h-12 sm:w-16 sm:h-16 rounded-md flex items-center justify-center border border-islamic-gold/40 bg-transparent shadow-[0_2px_4px_rgba(0,0,0,0.25)]">
                    <span className="text-white text-xs">👤</span>
                  </div>
                ))}
                <div className="w-12 h-12 sm:w-16 sm:h-16 bg-islamic-gold rounded-md flex items-center justify-center">
                  <span className="text-white text-xs font-bold">VIEW MORE</span>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Section */}
          <div className="border-t border-islamic-gold/20 pt-8">
            <div className="flex flex-col md:flex-row justify-between items-center">
              {/* Social Media */}
              <div className="mb-4 md:mb-0">
                <h4 className="text-islamic-gold font-bold text-lg mb-4">SOCIALIZE WITH US</h4>
                <div className="flex space-x-4">
                  <a href="#" className="w-10 h-10 bg-islamic-gold/20 rounded-full flex items-center justify-center hover:bg-islamic-gold/30 transition-colors">
                    <Facebook className="w-5 h-5 text-white" />
                  </a>
                  <a href="#" className="w-10 h-10 bg-islamic-gold/20 rounded-full flex items-center justify-center hover:bg-islamic-gold/30 transition-colors">
                    <Instagram className="w-5 h-5 text-white" />
                  </a>
                </div>
              </div>

              {/* Copyright */}
              <div className="text-white/60 text-sm">
                © {currentYear} Sharaf ul Quran
              </div>
            </div>
          </div>
        </div>
      </div>
    </footer>
  )
}

export default Footer 
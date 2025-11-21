import { useState } from 'react';
import { Search, Bell, ChevronDown, BookOpen, Eye, Play, Download } from 'lucide-react';
import QariTopBar from './QariTopBar';

export default function Resources() {
  const lessons = [
    { num: '01', bg: 'bg-purple-200', iconBg: 'bg-purple-500', title: 'Understand Quran', pages: 24, views: 8 },
    { num: '02', bg: 'bg-orange-200', iconBg: 'bg-orange-500', title: 'Understand Quran', pages: 24, views: 8 },
    { num: '03', bg: 'bg-green-200', iconBg: 'bg-green-500', title: 'Understand Quran', pages: 24, views: 8 },
    { num: '03', bg: 'bg-green-200', iconBg: 'bg-green-500', title: 'Understand Quran', pages: 24, views: 8 },
  ];

  const pdfs = Array.from({ length: 4 }).map(() => ({
    title: 'Understand Quran Pdf',
    pages: 41
  }));

  const videos = [
    { title: 'Session 1', duration: '22 min', img: 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=400' },
    { title: 'Session 2', duration: '22 min', img: 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=400' },
    { title: 'Session 3', duration: '22 min', img: 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=400' },
  ];

  return (
    <div className="p-6 lg:p-8">
      {/* Header row */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Resources</h1>
          <p className="text-sm text-gray-500 mt-1">Let's learn something new today!</p>
        </div>
        <QariTopBar />
      </div>

      {/* Search Bar */}
      <div className="mt-6 flex items-center gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
          <input 
            type="text" 
            placeholder="Search" 
            className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-islamic-green/30 focus:border-islamic-green/50"
          />
        </div>
      </div>

      {/* Lessons Section */}
      <section className="mt-8 mb-12">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-semibold text-gray-900">Lessons</h2>
          <button className="inline-flex items-center px-4 py-2 rounded-lg bg-islamic-green text-white text-sm font-medium hover:bg-islamic-green/90 transition-colors">
            View More
            <ChevronDown className="ml-1 w-4 h-4" />
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {lessons.map((lesson, idx) => (
            <div key={idx} className={`${lesson.bg} rounded-xl p-5`}>
              <div className="flex items-center justify-between mb-4">
                <div className={`${lesson.iconBg} w-14 h-14 rounded-full flex items-center justify-center`}>
                  <BookOpen className="w-7 h-7 text-white" />
                </div>
              </div>
              <div className="text-xs text-gray-600 mb-1">Lesson {lesson.num}</div>
              <h3 className="font-semibold text-gray-900 mb-4">{lesson.title}</h3>
              <div className="flex items-center gap-4 text-gray-600">
                <div className="flex items-center gap-1.5">
                  <BookOpen className="w-4 h-4" />
                  <span className="text-xs">{lesson.pages}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Eye className="w-4 h-4" />
                  <span className="text-xs">{lesson.views}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* PDF Section */}
      <section className="mb-12">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-semibold text-gray-900">PDF</h2>
          <button className="inline-flex items-center px-4 py-2 rounded-lg bg-islamic-green text-white text-sm font-medium hover:bg-islamic-green/90 transition-colors">
            View More
            <ChevronDown className="ml-1 w-4 h-4" />
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {pdfs.map((pdf, idx) => (
            <div key={idx} className="bg-emerald-100 rounded-xl p-5">
              <div className="flex items-center justify-between mb-4">
                <div className="w-14 h-14 bg-islamic-green rounded flex items-center justify-center relative">
                  <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-islamic-green/80 rounded-bl-lg"></div>
                  <span className="text-white font-bold text-xs">PDF</span>
                </div>
              </div>
              <h3 className="font-semibold text-gray-900 mb-1">{pdf.title}</h3>
              <p className="text-sm text-gray-600">{pdf.pages} Pages</p>
            </div>
          ))}
        </div>
      </section>

      {/* Session Videos Section */}
      <section>
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-semibold text-gray-900">Session Videos</h2>
          <button className="inline-flex items-center px-4 py-2 rounded-lg bg-islamic-green text-white text-sm font-medium hover:bg-islamic-green/90 transition-colors">
            View More
            <ChevronDown className="ml-1 w-4 h-4" />
          </button>
        </div>

        {/* Channel Header */}
        <div className="bg-white rounded-xl border border-gray-200 p-5 mb-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-bold text-gray-900 text-sm tracking-wide">S H A R A F U L QURAN</h3>
              <p className="text-xs text-gray-600 mt-0.5">© Joaq Sharaful Quran</p>
            </div>
            <div className="text-xs font-medium text-gray-500">22 min</div>
          </div>
        </div>

        {/* Video Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {videos.map((video, idx) => (
            <div key={idx} className="bg-white rounded-xl overflow-hidden border border-gray-200">
              <div className="relative">
                <img src={video.img} alt={video.title} className="w-full h-48 object-cover" />
                <div className="absolute bottom-2 left-2 bg-black/70 backdrop-blur-sm px-2 py-1 rounded flex items-center gap-1.5">
                  <Play className="w-3 h-3 text-white fill-white" />
                  <span className="text-white text-xs font-medium">{video.duration}</span>
                </div>
              </div>
              <div className="p-4">
                <h3 className="font-semibold text-gray-900 text-center">{video.title}</h3>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

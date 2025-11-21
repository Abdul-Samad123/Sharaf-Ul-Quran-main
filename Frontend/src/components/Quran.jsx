import { useMemo, useState, useEffect, useRef } from 'react'
import { Search, ChevronUp, ChevronDown, ArrowLeft, Play, Pause, Volume2, VolumeX, SkipBack, SkipForward } from 'lucide-react'
import { UserProfileSection } from '../lib/userProfile'

// Complete list of all 114 surahs with their names and ayah counts
const SURAHS = [
  { number: 1, name: 'Al-Fatihah', nameArabic: 'الفاتحة', ayahs: 7, revelationPlace: 'Mecca' },
  { number: 2, name: 'Al-Baqarah', nameArabic: 'البقرة', ayahs: 286, revelationPlace: 'Medina' },
  { number: 3, name: 'Ali Imran', nameArabic: 'آل عمران', ayahs: 200, revelationPlace: 'Medina' },
  { number: 4, name: 'An-Nisa', nameArabic: 'النساء', ayahs: 176, revelationPlace: 'Medina' },
  { number: 5, name: 'Al-Ma\'idah', nameArabic: 'المائدة', ayahs: 120, revelationPlace: 'Medina' },
  { number: 6, name: 'Al-An\'am', nameArabic: 'الأنعام', ayahs: 165, revelationPlace: 'Mecca' },
  { number: 7, name: 'Al-A\'raf', nameArabic: 'الأعراف', ayahs: 206, revelationPlace: 'Mecca' },
  { number: 8, name: 'Al-Anfal', nameArabic: 'الأنفال', ayahs: 75, revelationPlace: 'Medina' },
  { number: 9, name: 'At-Tawbah', nameArabic: 'التوبة', ayahs: 129, revelationPlace: 'Medina' },
  { number: 10, name: 'Yunus', nameArabic: 'يونس', ayahs: 109, revelationPlace: 'Mecca' },
  { number: 11, name: 'Hud', nameArabic: 'هود', ayahs: 123, revelationPlace: 'Mecca' },
  { number: 12, name: 'Yusuf', nameArabic: 'يوسف', ayahs: 111, revelationPlace: 'Mecca' },
  { number: 13, name: 'Ar-Ra\'d', nameArabic: 'الرعد', ayahs: 43, revelationPlace: 'Medina' },
  { number: 14, name: 'Ibrahim', nameArabic: 'إبراهيم', ayahs: 52, revelationPlace: 'Mecca' },
  { number: 15, name: 'Al-Hijr', nameArabic: 'الحجر', ayahs: 99, revelationPlace: 'Mecca' },
  { number: 16, name: 'An-Nahl', nameArabic: 'النحل', ayahs: 128, revelationPlace: 'Mecca' },
  { number: 17, name: 'Al-Isra', nameArabic: 'الإسراء', ayahs: 111, revelationPlace: 'Mecca' },
  { number: 18, name: 'Al-Kahf', nameArabic: 'الكهف', ayahs: 110, revelationPlace: 'Mecca' },
  { number: 19, name: 'Maryam', nameArabic: 'مريم', ayahs: 98, revelationPlace: 'Mecca' },
  { number: 20, name: 'Taha', nameArabic: 'طه', ayahs: 135, revelationPlace: 'Mecca' },
  { number: 21, name: 'Al-Anbiya', nameArabic: 'الأنبياء', ayahs: 112, revelationPlace: 'Mecca' },
  { number: 22, name: 'Al-Hajj', nameArabic: 'الحج', ayahs: 78, revelationPlace: 'Medina' },
  { number: 23, name: 'Al-Mu\'minun', nameArabic: 'المؤمنون', ayahs: 118, revelationPlace: 'Mecca' },
  { number: 24, name: 'An-Nur', nameArabic: 'النور', ayahs: 64, revelationPlace: 'Medina' },
  { number: 25, name: 'Al-Furqan', nameArabic: 'الفرقان', ayahs: 77, revelationPlace: 'Mecca' },
  { number: 26, name: 'Ash-Shu\'ara', nameArabic: 'الشعراء', ayahs: 227, revelationPlace: 'Mecca' },
  { number: 27, name: 'An-Naml', nameArabic: 'النمل', ayahs: 93, revelationPlace: 'Mecca' },
  { number: 28, name: 'Al-Qasas', nameArabic: 'القصص', ayahs: 88, revelationPlace: 'Mecca' },
  { number: 29, name: 'Al-\'Ankabut', nameArabic: 'العنكبوت', ayahs: 69, revelationPlace: 'Mecca' },
  { number: 30, name: 'Ar-Rum', nameArabic: 'الروم', ayahs: 60, revelationPlace: 'Mecca' },
  { number: 31, name: 'Luqman', nameArabic: 'لقمان', ayahs: 34, revelationPlace: 'Mecca' },
  { number: 32, name: 'As-Sajdah', nameArabic: 'السجدة', ayahs: 30, revelationPlace: 'Mecca' },
  { number: 33, name: 'Al-Ahzab', nameArabic: 'الأحزاب', ayahs: 73, revelationPlace: 'Medina' },
  { number: 34, name: 'Saba', nameArabic: 'سبأ', ayahs: 54, revelationPlace: 'Mecca' },
  { number: 35, name: 'Fatir', nameArabic: 'فاطر', ayahs: 45, revelationPlace: 'Mecca' },
  { number: 36, name: 'Ya-Sin', nameArabic: 'يس', ayahs: 83, revelationPlace: 'Mecca' },
  { number: 37, name: 'As-Saffat', nameArabic: 'الصافات', ayahs: 182, revelationPlace: 'Mecca' },
  { number: 38, name: 'Sad', nameArabic: 'ص', ayahs: 88, revelationPlace: 'Mecca' },
  { number: 39, name: 'Az-Zumar', nameArabic: 'الزمر', ayahs: 75, revelationPlace: 'Mecca' },
  { number: 40, name: 'Ghafir', nameArabic: 'غافر', ayahs: 85, revelationPlace: 'Mecca' },
  { number: 41, name: 'Fussilat', nameArabic: 'فصلت', ayahs: 54, revelationPlace: 'Mecca' },
  { number: 42, name: 'Ash-Shura', nameArabic: 'الشورى', ayahs: 53, revelationPlace: 'Mecca' },
  { number: 43, name: 'Az-Zukhruf', nameArabic: 'الزخرف', ayahs: 89, revelationPlace: 'Mecca' },
  { number: 44, name: 'Ad-Dukhan', nameArabic: 'الدخان', ayahs: 59, revelationPlace: 'Mecca' },
  { number: 45, name: 'Al-Jathiyah', nameArabic: 'الجاثية', ayahs: 37, revelationPlace: 'Mecca' },
  { number: 46, name: 'Al-Ahqaf', nameArabic: 'الأحقاف', ayahs: 35, revelationPlace: 'Mecca' },
  { number: 47, name: 'Muhammad', nameArabic: 'محمد', ayahs: 38, revelationPlace: 'Medina' },
  { number: 48, name: 'Al-Fath', nameArabic: 'الفتح', ayahs: 29, revelationPlace: 'Medina' },
  { number: 49, name: 'Al-Hujurat', nameArabic: 'الحجرات', ayahs: 18, revelationPlace: 'Medina' },
  { number: 50, name: 'Qaf', nameArabic: 'ق', ayahs: 45, revelationPlace: 'Mecca' },
  { number: 51, name: 'Adh-Dhariyat', nameArabic: 'الذاريات', ayahs: 60, revelationPlace: 'Mecca' },
  { number: 52, name: 'At-Tur', nameArabic: 'الطور', ayahs: 49, revelationPlace: 'Mecca' },
  { number: 53, name: 'An-Najm', nameArabic: 'النجم', ayahs: 62, revelationPlace: 'Mecca' },
  { number: 54, name: 'Al-Qamar', nameArabic: 'القمر', ayahs: 55, revelationPlace: 'Mecca' },
  { number: 55, name: 'Ar-Rahman', nameArabic: 'الرحمن', ayahs: 78, revelationPlace: 'Medina' },
  { number: 56, name: 'Al-Waqi\'ah', nameArabic: 'الواقعة', ayahs: 96, revelationPlace: 'Mecca' },
  { number: 57, name: 'Al-Hadid', nameArabic: 'الحديد', ayahs: 29, revelationPlace: 'Medina' },
  { number: 58, name: 'Al-Mujadila', nameArabic: 'المجادلة', ayahs: 22, revelationPlace: 'Medina' },
  { number: 59, name: 'Al-Hashr', nameArabic: 'الحشر', ayahs: 24, revelationPlace: 'Medina' },
  { number: 60, name: 'Al-Mumtahanah', nameArabic: 'الممتحنة', ayahs: 13, revelationPlace: 'Medina' },
  { number: 61, name: 'As-Saff', nameArabic: 'الصف', ayahs: 14, revelationPlace: 'Medina' },
  { number: 62, name: 'Al-Jumu\'ah', nameArabic: 'الجمعة', ayahs: 11, revelationPlace: 'Medina' },
  { number: 63, name: 'Al-Munafiqun', nameArabic: 'المنافقون', ayahs: 11, revelationPlace: 'Medina' },
  { number: 64, name: 'At-Taghabun', nameArabic: 'التغابن', ayahs: 18, revelationPlace: 'Medina' },
  { number: 65, name: 'At-Talaq', nameArabic: 'الطلاق', ayahs: 12, revelationPlace: 'Medina' },
  { number: 66, name: 'At-Tahrim', nameArabic: 'التحريم', ayahs: 12, revelationPlace: 'Medina' },
  { number: 67, name: 'Al-Mulk', nameArabic: 'الملك', ayahs: 30, revelationPlace: 'Mecca' },
  { number: 68, name: 'Al-Qalam', nameArabic: 'القلم', ayahs: 52, revelationPlace: 'Mecca' },
  { number: 69, name: 'Al-Haqqah', nameArabic: 'الحاقة', ayahs: 52, revelationPlace: 'Mecca' },
  { number: 70, name: 'Al-Ma\'arij', nameArabic: 'المعارج', ayahs: 44, revelationPlace: 'Mecca' },
  { number: 71, name: 'Nuh', nameArabic: 'نوح', ayahs: 28, revelationPlace: 'Mecca' },
  { number: 72, name: 'Al-Jinn', nameArabic: 'الجن', ayahs: 28, revelationPlace: 'Mecca' },
  { number: 73, name: 'Al-Muzzammil', nameArabic: 'المزمل', ayahs: 20, revelationPlace: 'Mecca' },
  { number: 74, name: 'Al-Muddaththir', nameArabic: 'المدثر', ayahs: 56, revelationPlace: 'Mecca' },
  { number: 75, name: 'Al-Qiyamah', nameArabic: 'القيامة', ayahs: 40, revelationPlace: 'Mecca' },
  { number: 76, name: 'Al-Insan', nameArabic: 'الإنسان', ayahs: 31, revelationPlace: 'Medina' },
  { number: 77, name: 'Al-Mursalat', nameArabic: 'المرسلات', ayahs: 50, revelationPlace: 'Mecca' },
  { number: 78, name: 'An-Naba', nameArabic: 'النبأ', ayahs: 40, revelationPlace: 'Mecca' },
  { number: 79, name: 'An-Nazi\'at', nameArabic: 'النازعات', ayahs: 46, revelationPlace: 'Mecca' },
  { number: 80, name: 'Abasa', nameArabic: 'عبس', ayahs: 42, revelationPlace: 'Mecca' },
  { number: 81, name: 'At-Takwir', nameArabic: 'التكوير', ayahs: 29, revelationPlace: 'Mecca' },
  { number: 82, name: 'Al-Infitar', nameArabic: 'الانفطار', ayahs: 19, revelationPlace: 'Mecca' },
  { number: 83, name: 'Al-Mutaffifin', nameArabic: 'المطففين', ayahs: 36, revelationPlace: 'Mecca' },
  { number: 84, name: 'Al-Inshiqaq', nameArabic: 'الانشقاق', ayahs: 25, revelationPlace: 'Mecca' },
  { number: 85, name: 'Al-Buruj', nameArabic: 'البروج', ayahs: 22, revelationPlace: 'Mecca' },
  { number: 86, name: 'At-Tariq', nameArabic: 'الطارق', ayahs: 17, revelationPlace: 'Mecca' },
  { number: 87, name: 'Al-A\'la', nameArabic: 'الأعلى', ayahs: 19, revelationPlace: 'Mecca' },
  { number: 88, name: 'Al-Ghashiyah', nameArabic: 'الغاشية', ayahs: 26, revelationPlace: 'Mecca' },
  { number: 89, name: 'Al-Fajr', nameArabic: 'الفجر', ayahs: 30, revelationPlace: 'Mecca' },
  { number: 90, name: 'Al-Balad', nameArabic: 'البلد', ayahs: 20, revelationPlace: 'Mecca' },
  { number: 91, name: 'Ash-Shams', nameArabic: 'الشمس', ayahs: 15, revelationPlace: 'Mecca' },
  { number: 92, name: 'Al-Layl', nameArabic: 'الليل', ayahs: 21, revelationPlace: 'Mecca' },
  { number: 93, name: 'Ad-Duha', nameArabic: 'الضحى', ayahs: 11, revelationPlace: 'Mecca' },
  { number: 94, name: 'Ash-Sharh', nameArabic: 'الشرح', ayahs: 8, revelationPlace: 'Mecca' },
  { number: 95, name: 'At-Tin', nameArabic: 'التين', ayahs: 8, revelationPlace: 'Mecca' },
  { number: 96, name: 'Al-\'Alaq', nameArabic: 'العلق', ayahs: 19, revelationPlace: 'Mecca' },
  { number: 97, name: 'Al-Qadr', nameArabic: 'القدر', ayahs: 5, revelationPlace: 'Mecca' },
  { number: 98, name: 'Al-Bayyinah', nameArabic: 'البينة', ayahs: 8, revelationPlace: 'Medina' },
  { number: 99, name: 'Az-Zalzalah', nameArabic: 'الزلزلة', ayahs: 8, revelationPlace: 'Medina' },
  { number: 100, name: 'Al-\'Adiyat', nameArabic: 'العاديات', ayahs: 11, revelationPlace: 'Mecca' },
  { number: 101, name: 'Al-Qari\'ah', nameArabic: 'القارعة', ayahs: 11, revelationPlace: 'Mecca' },
  { number: 102, name: 'At-Takathur', nameArabic: 'التكاثر', ayahs: 8, revelationPlace: 'Mecca' },
  { number: 103, name: 'Al-\'Asr', nameArabic: 'العصر', ayahs: 3, revelationPlace: 'Mecca' },
  { number: 104, name: 'Al-Humazah', nameArabic: 'الهمزة', ayahs: 9, revelationPlace: 'Mecca' },
  { number: 105, name: 'Al-Fil', nameArabic: 'الفيل', ayahs: 5, revelationPlace: 'Mecca' },
  { number: 106, name: 'Quraysh', nameArabic: 'قريش', ayahs: 4, revelationPlace: 'Mecca' },
  { number: 107, name: 'Al-Ma\'un', nameArabic: 'الماعون', ayahs: 7, revelationPlace: 'Mecca' },
  { number: 108, name: 'Al-Kawthar', nameArabic: 'الكوثر', ayahs: 3, revelationPlace: 'Mecca' },
  { number: 109, name: 'Al-Kafirun', nameArabic: 'الكافرون', ayahs: 6, revelationPlace: 'Mecca' },
  { number: 110, name: 'An-Nasr', nameArabic: 'النصر', ayahs: 3, revelationPlace: 'Medina' },
  { number: 111, name: 'Al-Masad', nameArabic: 'المسد', ayahs: 5, revelationPlace: 'Mecca' },
  { number: 112, name: 'Al-Ikhlas', nameArabic: 'الإخلاص', ayahs: 4, revelationPlace: 'Mecca' },
  { number: 113, name: 'Al-Falaq', nameArabic: 'الفلق', ayahs: 5, revelationPlace: 'Mecca' },
  { number: 114, name: 'An-Nas', nameArabic: 'الناس', ayahs: 6, revelationPlace: 'Mecca' }
]

function SurahCard({ surah, onClick }) {
  return (
    <div 
      onClick={() => onClick(surah)}
      className="bg-white rounded-xl border border-gray-200 p-4 flex items-center justify-between cursor-pointer hover:shadow-md hover:border-islamic-gold/30 transition-all duration-200"
    >
      <div className="flex items-center gap-3">
        <div className="h-8 w-8 rounded-full bg-islamic-green text-white text-xs font-semibold flex items-center justify-center">
          {String(surah.number).padStart(2, '0')}
        </div>
        <div>
          <div className="text-sm font-semibold text-gray-800">{surah.name}</div>
          <div className="text-xs text-gray-500">{surah.nameArabic}</div>
          <div className="text-[10px] text-gray-400">{surah.ayahs} Ayahs • {surah.revelationPlace}</div>
        </div>
      </div>
      <div className="text-[10px] text-gray-400 pr-2">{String(surah.number).padStart(3, '0')}</div>
    </div>
  )
}

// Enhanced Audio Player Component
function AudioPlayer({ audioUrl, reciterName, onTimeUpdate, onEnded, isPlaying, onPlayPause, onSeek, currentTime, duration, onVolumeChange, volume, onMute, isMuted }) {
  const audioRef = useRef(null)
  const progressRef = useRef(null)

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = isMuted ? 0 : volume / 100
    }
  }, [volume, isMuted])

  const handleSeek = (e) => {
    if (audioRef.current && progressRef.current) {
      const rect = progressRef.current.getBoundingClientRect()
      const clickX = e.clientX - rect.left
      const percentage = clickX / rect.width
      const newTime = percentage * duration
      audioRef.current.currentTime = newTime
      onSeek(newTime)
    }
  }

  const formatTime = (time) => {
    if (isNaN(time)) return '0:00'
    const minutes = Math.floor(time / 60)
    const seconds = Math.floor(time % 60)
    return `${minutes}:${seconds.toString().padStart(2, '0')}`
  }

  return (
    <div className="bg-white rounded-lg p-4 border border-gray-200 shadow-sm">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-3">
          <button
            onClick={onPlayPause}
            className="p-2 bg-islamic-green text-white rounded-full hover:bg-green-700 transition-colors"
          >
            {isPlaying ? <Pause size={20} /> : <Play size={20} />}
          </button>
          <div>
            <p className="text-sm font-medium text-gray-800">{reciterName}</p>
            <p className="text-xs text-gray-500">Quran Recitation</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={onMute}
            className="p-1 text-gray-600 hover:text-gray-800 transition-colors"
          >
            {isMuted ? <VolumeX size={16} /> : <Volume2 size={16} />}
          </button>
          <input
            type="range"
            min="0"
            max="100"
            value={isMuted ? 0 : volume}
            onChange={(e) => onVolumeChange(parseInt(e.target.value))}
            className="w-16 h-1 bg-gray-200 rounded-lg appearance-none cursor-pointer"
          />
        </div>
      </div>
      
      {/* Progress Bar */}
      <div className="mb-3">
        <div
          ref={progressRef}
          className="w-full h-2 bg-gray-200 rounded-lg cursor-pointer relative"
          onClick={handleSeek}
        >
          <div
            className="h-full bg-islamic-green rounded-lg transition-all duration-100"
            style={{ width: `${duration > 0 ? (currentTime / duration) * 100 : 0}%` }}
          />
        </div>
        <div className="flex justify-between text-xs text-gray-500 mt-1">
          <span>{formatTime(currentTime)}</span>
          <span>{formatTime(duration)}</span>
        </div>
      </div>

      <audio
        ref={audioRef}
        src={audioUrl}
        onTimeUpdate={(e) => onTimeUpdate(e.target.currentTime)}
        onEnded={onEnded}
        onLoadedMetadata={(e) => onTimeUpdate(0)}
        preload="metadata"
      />
    </div>
  )
}

// Individual Surah Viewer Component
function SurahViewer({ surah, onBack }) {
  const [surahData, setSurahData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [audioPlaying, setAudioPlaying] = useState(false)
  const [currentAudio, setCurrentAudio] = useState(null)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [volume, setVolume] = useState(70)
  const [isMuted, setIsMuted] = useState(false)
  const [highlightedAyah, setHighlightedAyah] = useState(null)
  const [currentReciter, setCurrentReciter] = useState(null)
  const [currentAudioUrl, setCurrentAudioUrl] = useState(null)
  const audioRef = useRef(null)

  useEffect(() => {
    const fetchSurahData = async () => {
      try {
        setLoading(true)
        setError(null)
        const response = await fetch(`https://quranapi.pages.dev/api/${surah.number}.json`)
        if (!response.ok) {
          throw new Error('Failed to fetch surah data')
        }
        const data = await response.json()
        setSurahData(data)
      } catch (err) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }

    fetchSurahData()
  }, [surah.number])

  const playAudio = (audioUrl, reciterName) => {
    if (currentAudio) {
      currentAudio.pause()
      currentAudio.currentTime = 0
    }
    
    const audio = new Audio(audioUrl)
    setCurrentAudio(audio)
    setCurrentReciter(reciterName)
    setCurrentAudioUrl(audioUrl)
    
    audio.addEventListener('loadedmetadata', () => {
      setDuration(audio.duration)
    })
    
    audio.addEventListener('timeupdate', () => {
      setCurrentTime(audio.currentTime)
      // Highlight current ayah based on time (simplified logic)
      highlightCurrentAyah(audio.currentTime)
    })
    
    audio.addEventListener('ended', () => {
      setAudioPlaying(false)
      setCurrentTime(0)
      setHighlightedAyah(null)
    })
    
    audio.addEventListener('error', () => {
      setAudioPlaying(false)
      setCurrentAudio(null)
    })
    
    audio.play()
    setAudioPlaying(true)
  }

  const stopAudio = () => {
    if (currentAudio) {
      currentAudio.pause()
      currentAudio.currentTime = 0
      setCurrentAudio(null)
      setAudioPlaying(false)
      setCurrentTime(0)
      setHighlightedAyah(null)
    }
  }

  const handleTimeUpdate = (time) => {
    setCurrentTime(time)
    highlightCurrentAyah(time)
  }

  const handleSeek = (time) => {
    setCurrentTime(time)
    if (currentAudio) {
      currentAudio.currentTime = time
    }
  }

  const handleVolumeChange = (newVolume) => {
    setVolume(newVolume)
    if (currentAudio) {
      currentAudio.volume = newVolume / 100
    }
  }

  const handleMute = () => {
    setIsMuted(!isMuted)
    if (currentAudio) {
      currentAudio.volume = isMuted ? volume / 100 : 0
    }
  }

  // Simple ayah highlighting based on time (can be enhanced with more precise timing)
  const highlightCurrentAyah = (time) => {
    if (!surahData || !surahData.arabic1) return
    
    const totalAyahs = surahData.arabic1.length
    const ayahDuration = duration / totalAyahs
    const currentAyahIndex = Math.floor(time / ayahDuration)
    
    if (currentAyahIndex >= 0 && currentAyahIndex < totalAyahs) {
      setHighlightedAyah(currentAyahIndex)
    }
  }

  if (loading) {
    return (
      <div className="ml-[180px] min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-islamic-green mx-auto mb-4"></div>
          <p className="text-gray-600">Loading surah...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="ml-[180px] min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-600 mb-4">Error: {error}</p>
          <button 
            onClick={onBack}
            className="px-4 py-2 bg-islamic-green text-white rounded-lg hover:bg-green-700 transition-colors"
          >
            Go Back
          </button>
        </div>
      </div>
    )
  }

  if (!surahData) {
    return (
      <div className="ml-[180px] min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600 mb-4">No data available</p>
          <button 
            onClick={onBack}
            className="px-4 py-2 bg-islamic-green text-white rounded-lg hover:bg-green-700 transition-colors"
          >
            Go Back
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="ml-[180px] min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="flex items-center gap-4">
          <button 
            onClick={onBack}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <ArrowLeft size={20} className="text-gray-600" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{surahData.surahName}</h1>
            <p className="text-gray-600">{surahData.surahNameArabic} • {surahData.totalAyah} Ayahs • {surahData.revelationPlace}</p>
          </div>
        </div>
      </div>

      {/* Audio Player */}
      {currentReciter && currentAudioUrl && (
        <div className="bg-white border-b border-gray-200 px-6 py-4">
          <h3 className="text-lg font-semibold text-gray-900 mb-3">Now Playing</h3>
          <AudioPlayer
            audioUrl={currentAudioUrl}
            reciterName={currentReciter}
            onTimeUpdate={handleTimeUpdate}
            onEnded={() => {
              setAudioPlaying(false)
              setCurrentTime(0)
              setHighlightedAyah(null)
            }}
            isPlaying={audioPlaying}
            onPlayPause={() => audioPlaying ? stopAudio() : playAudio(currentAudioUrl, currentReciter)}
            onSeek={handleSeek}
            currentTime={currentTime}
            duration={duration}
            onVolumeChange={handleVolumeChange}
            volume={volume}
            onMute={handleMute}
            isMuted={isMuted}
          />
        </div>
      )}

      {/* Audio Reciters */}
      {surahData.audio && Object.keys(surahData.audio).length > 0 && (
        <div className="bg-white border-b border-gray-200 px-6 py-4">
          <h3 className="text-lg font-semibold text-gray-900 mb-3">Available Reciters</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {Object.entries(surahData.audio).map(([key, audioInfo]) => (
              <div key={key} className={`flex items-center justify-between p-3 rounded-lg transition-colors ${
                currentReciter === audioInfo.reciter ? 'bg-islamic-green/10 border border-islamic-green/30' : 'bg-gray-50'
              }`}>
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-800">{audioInfo.reciter}</p>
                </div>
                <button
                  onClick={() => playAudio(audioInfo.url, audioInfo.reciter)}
                  className="p-2 bg-islamic-green text-white rounded-full hover:bg-green-700 transition-colors"
                >
                  <Play size={16} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Surah Content */}
      <div className="px-6 py-6">
        <div className="max-w-4xl mx-auto">
          {/* Arabic Text */}
          {surahData.arabic1 && (
            <div className="mb-8">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Arabic Text</h3>
              <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200">
                <div className="text-right text-2xl leading-relaxed text-gray-800 font-arabic">
                  {surahData.arabic1.map((ayah, index) => (
                    <div 
                      key={index} 
                      className={`mb-4 p-3 rounded-lg transition-all duration-300 ${
                        highlightedAyah === index 
                          ? 'bg-islamic-green/10 border-2 border-islamic-green/30 shadow-md ayah-highlighted' 
                          : 'hover:bg-gray-50'
                      }`}
                    >
                      <span className="text-islamic-green font-bold ml-2">{index + 1}</span>
                      <span className={highlightedAyah === index ? 'text-islamic-green font-semibold' : ''}>
                        {ayah}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* English Translation */}
          {surahData.english && (
            <div className="mb-8">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">English Translation</h3>
              <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200">
                <div className="text-left leading-relaxed text-gray-700">
                  {surahData.english.map((ayah, index) => (
                    <div 
                      key={index} 
                      className={`mb-4 p-3 rounded-lg transition-all duration-300 ${
                        highlightedAyah === index 
                          ? 'bg-islamic-green/10 border-2 border-islamic-green/30 shadow-md ayah-highlighted' 
                          : 'hover:bg-gray-50'
                      }`}
                    >
                      <span className="text-islamic-green font-bold mr-2">{index + 1}.</span>
                      <span className={highlightedAyah === index ? 'text-islamic-green font-semibold' : ''}>
                        {ayah}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Urdu Translation */}
          {surahData.urdu && (
            <div className="mb-8">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Urdu Translation</h3>
              <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200">
                <div className="text-right leading-relaxed text-gray-700 font-urdu">
                  {surahData.urdu.map((ayah, index) => (
                    <div key={index} className="mb-4">
                      <span className="text-islamic-green font-bold ml-2">{index + 1}.</span>
                      {ayah}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Bengali Translation */}
          {surahData.bengali && (
            <div className="mb-8">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Bengali Translation</h3>
              <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200">
                <div className="text-left leading-relaxed text-gray-700 font-bengali">
                  {surahData.bengali.map((ayah, index) => (
                    <div key={index} className="mb-4">
                      <span className="text-islamic-green font-bold mr-2">{index + 1}.</span>
                      {ayah}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default function Quran() {
  const [query, setQuery] = useState('')
  const [ascending, setAscending] = useState(true)
  const [selectedSurah, setSelectedSurah] = useState(null)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    let arr = SURAHS
    if (q) arr = arr.filter(s => 
      s.name.toLowerCase().includes(q) || 
      s.nameArabic.includes(q) ||
      String(s.number).includes(q)
    )
    const sorted = [...arr].sort((a, b) => ascending ? a.number - b.number : b.number - a.number)
    return sorted
  }, [query, ascending])

  const handleSurahClick = (surah) => {
    setSelectedSurah(surah)
  }

  const handleBackToList = () => {
    setSelectedSurah(null)
  }

  // If a surah is selected, show the surah viewer
  if (selectedSurah) {
    return <SurahViewer surah={selectedSurah} onBack={handleBackToList} />
  }

  // Otherwise show the surah list
  return (
    <div className="ml-[80px] min-h-screen bg-gray-50">
      {/* Top bar */}
      <div className="flex items-center justify-between px-6 pt-4">
        <div>
          <h1 className="text-lg font-semibold text-gray-900">Quran</h1>
          <p className="text-[12px] text-gray-500">All 114 Surahs • Click to read</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Search surahs..."
              className="pl-9 pr-3 py-2 w-[320px] md:w-[380px] lg:w-[560px] text-sm bg-white border border-gray-200 rounded-md outline-none focus:ring-2 focus:ring-islamic-gold/40"
            />
          </div>
          <button
            onClick={() => setAscending(x => !x)}
            className="h-9 px-3 rounded-md bg-white border border-gray-200 text-sm text-gray-700 flex items-center gap-1 hover:bg-gray-50 transition-colors"
          >
            Sort: {ascending ? 'ASC' : 'DESC'} {ascending ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="px-6 py-4">
        <div className="bg-white rounded-lg p-4 border border-gray-200">
          <div className="flex items-center justify-between">
            <div className="text-sm text-gray-600">
              Showing {filtered.length} of 114 surahs
            </div>
            <div className="flex gap-4 text-sm text-gray-600">
              <span>Mecca: {filtered.filter(s => s.revelationPlace === 'Mecca').length}</span>
              <span>Medina: {filtered.filter(s => s.revelationPlace === 'Medina').length}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Grid */}
      <div className="px-6 pb-8">
        <div className="grid gap-4" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))' }}>
          {filtered.map((s) => (
            <SurahCard key={s.number} surah={s} onClick={handleSurahClick} />
          ))}
        </div>
      </div>
    </div>
  )
}

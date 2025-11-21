import { useState, useEffect, useRef } from 'react';
import { Bell, ChevronDown, LogOut, BookOpen, FileText, ArrowUp, ArrowDown, CheckCircle2, ChevronLeft, ChevronRight, Search, Calendar, Play, Square } from 'lucide-react';
import { getUserRole, getUserData, USER_ROLES } from '../utils/roleUtils';
import QariTopBar from './QariTopBar';

export default function RoleBasedOverview() {
  const [showUserDropdown, setShowUserDropdown] = useState(false);
  const [todos, setTodos] = useState([
    { id: 1, text: 'Call Scheduled with qari Saqib Quran Learning', time: '02:40 PM', done: false, canJoin: true },
    { id: 2, text: 'Call Scheduled with qari Saqib Quran Learning', time: '02:40 PM', done: false, canJoin: false },
    { id: 3, text: 'Call Scheduled with qari Saqib Quran Learning', time: '04:50 PM', done: true, canJoin: false },
    { id: 4, text: 'Call Scheduled with qari Saqib Quran Learning', time: '04:50 PM', done: true, canJoin: false },
  ]);
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [qariStats] = useState({
    totalStudents: 12,
    totalSessions: 45,
    upcomingSessions: 3,
    rating: 4.9
  });

  // Analytics data state
  const [hoursSpent, setHoursSpent] = useState([]);
  const [performanceData, setPerformanceData] = useState({ pointValue: 0 });
  const [leaderboard, setLeaderboard] = useState([]);
  const [loadingAnalytics, setLoadingAnalytics] = useState(true);

  // Session state
  const [currentSessionId, setCurrentSessionId] = useState(null);
  const [sessionStartTime, setSessionStartTime] = useState(null);
  const [elapsedTime, setElapsedTime] = useState(0);

  const dropdownRef = useRef(null);
  const userRole = getUserRole();
  const userData = getUserData();

  const greetingName = userData?.name?.split(' ')[0] || 'Umer';
  const fullName = userData?.name || 'Umer Khalid';
  const userInitial = userData?.name?.charAt(0)?.toUpperCase() || 'U';
  const userId = userData?.id;
  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowUserDropdown(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // Restore active session from localStorage
  useEffect(() => {
    const savedSessionId = localStorage.getItem('activeSessionId');
    const savedStartTime = localStorage.getItem('activeSessionStartTime');

    if (savedSessionId && savedStartTime) {
      setCurrentSessionId(savedSessionId);
      setSessionStartTime(new Date(savedStartTime));
    }
  }, []);

  // Timer for active session
  useEffect(() => {
    let interval;
    if (currentSessionId && sessionStartTime) {
      interval = setInterval(() => {
        const now = new Date();
        const start = new Date(sessionStartTime);
        const diff = Math.floor((now - start) / 1000); // in seconds
        setElapsedTime(diff);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [currentSessionId, sessionStartTime]);

  // Fetch analytics data for students
  useEffect(() => {
    if (userRole === USER_ROLES.STUDENT && userId) {
      fetchAnalyticsData();
    }
  }, [userRole, userId]);

  const fetchAnalyticsData = async () => {
    setLoadingAnalytics(true);
    const token = localStorage.getItem('token');

    try {
      const [hoursRes, performanceRes, leaderboardRes] = await Promise.all([
        fetch(`${API_URL}/api/analytics/hours-spent/${userId}`, {
          headers: { 'Authorization': `Bearer ${token}` }
        }),
        fetch(`${API_URL}/api/analytics/performance/${userId}`, {
          headers: { 'Authorization': `Bearer ${token}` }
        }),
        fetch(`${API_URL}/api/analytics/leaderboard`, {
          headers: { 'Authorization': `Bearer ${token}` }
        })
      ]);

      if (hoursRes.ok) {
        const hoursData = await hoursRes.json();
        if (hoursData.success && hoursData.data.length > 0) {
          setHoursSpent(hoursData.data);
        } else {
          // Use default empty data if no data available
          setHoursSpent([
            { month: 'Jan', learning: 0, lessons: 0 },
            { month: 'Feb', learning: 0, lessons: 0 },
            { month: 'Mar', learning: 0, lessons: 0 },
            { month: 'Apr', learning: 0, lessons: 0 },
            { month: 'May', learning: 0, lessons: 0 },
          ]);
        }
      }

      if (performanceRes.ok) {
        const perfData = await performanceRes.json();
        if (perfData.success) {
          setPerformanceData(perfData.data);
        }
      }

      if (leaderboardRes.ok) {
        const leaderData = await leaderboardRes.json();
        if (leaderData.success && leaderData.data.length > 0) {
          setLeaderboard(leaderData.data);
        }
      }
    } catch (error) {
      console.error('Error fetching analytics data:', error);
      // Set default values on error
      setHoursSpent([
        { month: 'Jan', learning: 0, lessons: 0 },
        { month: 'Feb', learning: 0, lessons: 0 },
        { month: 'Mar', learning: 0, lessons: 0 },
        { month: 'Apr', learning: 0, lessons: 0 },
        { month: 'May', learning: 0, lessons: 0 },
      ]);
      setPerformanceData({ pointValue: 0 });
      setLeaderboard([]);
    } finally {
      setLoadingAnalytics(false);
    }
  };

  const handleJoinClass = async (todoId) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_URL}/api/analytics/session`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          session_type: 'lesson'
        })
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          const sessionId = data.data.session_id;
          const startTime = new Date();

          setCurrentSessionId(sessionId);
          setSessionStartTime(startTime);

          localStorage.setItem('activeSessionId', sessionId);
          localStorage.setItem('activeSessionStartTime', startTime.toISOString());

          // Update todo status locally
          setTodos(prev => prev.map(t => t.id === todoId ? { ...t, isOngoing: true } : t));
        }
      }
    } catch (error) {
      console.error('Error starting session:', error);
    }
  };

  const handleEndClass = async () => {
    if (!currentSessionId) return;

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_URL}/api/analytics/session/${currentSessionId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          status: 'completed'
        })
      });

      if (response.ok) {
        // Clear session state
        setCurrentSessionId(null);
        setSessionStartTime(null);
        setElapsedTime(0);

        localStorage.removeItem('activeSessionId');
        localStorage.removeItem('activeSessionStartTime');

        // Refresh analytics data to show new points
        fetchAnalyticsData();

        // Update todo status locally
        setTodos(prev => prev.map(t => ({ ...t, isOngoing: false })));
      }
    } catch (error) {
      console.error('Error ending session:', error);
    }
  };

  const formatElapsedTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const lessons = [
    { num: '01', bg: 'bg-purple-200', iconBg: 'bg-purple-500', title: 'Understand Quran', pages: 24, views: 8 },
    { num: '02', bg: 'bg-orange-200', iconBg: 'bg-orange-500', title: 'Understand Quran', pages: 24, views: 8 },
    { num: '03', bg: 'bg-green-200', iconBg: 'bg-green-500', title: 'Understand Quran', pages: 24, views: 8 },
  ];

  const maxHours = 80;
  const pointValue = performanceData?.pointValue || 0;

  // Calendar functions
  const getDaysInMonth = (date) => {
    return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  };

  const getFirstDayOfMonth = (date) => {
    return new Date(date.getFullYear(), date.getMonth(), 1).getDay();
  };

  const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const currentDate = new Date().getDate();
  const currentMonthIndex = currentMonth.getMonth();
  const currentYear = currentMonth.getFullYear();
  const daysInMonth = getDaysInMonth(currentMonth);
  const firstDay = getFirstDayOfMonth(currentMonth);
  const monthLabel = `${monthNames[currentMonthIndex]} ${currentYear}`;

  const handlePrevMonth = () => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1));
  };

  const toggleTodo = (index) => {
    setTodos(prev => prev.map((todo, i) => i === index ? { ...todo, done: !todo.done } : todo));
  };

  // Qari Overview
  if (userRole === USER_ROLES.QARI) {
    const appointments = [
      { time: '01:00', name: 'Abdul Aziz', position: 1 }, // 01 pm
      { time: '03:00', name: 'Abdul Aziz', position: 3 }, // 03 pm
      { time: '05:00', name: 'Abdul Aziz', position: 5 }, // 05 pm
      { time: '07:00', name: 'Abdul Aziz', position: 7 }, // 07 pm
    ];

    // Current time indicator (e.g., 02:30 pm would be between 2 and 3)
    const currentTimePosition = 2.5; // Position between 02 pm and 03 pm

    return (
      <div className="p-6 lg:p-8">
        {/* Header */}
        <div className="flex items-start justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Hello {greetingName} 👋</h1>
            <p className="text-sm text-gray-500 mt-1">Let's learn something new today!</p>
          </div>
          <QariTopBar />
        </div>

        {/* Statistics Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          {/* Total Appointments - Purple */}
          <div className="bg-purple-200 rounded-xl p-5">
            <div className="text-sm text-gray-600 mb-2">Total Appointments</div>
            <div className="text-3xl font-bold text-gray-900">40</div>
          </div>

          {/* Today Appointments - Light orange/beige */}
          <div className="bg-orange-100 rounded-xl p-5">
            <div className="text-sm text-gray-600 mb-2">Today Appointments</div>
            <div className="text-3xl font-bold text-gray-900">10</div>
          </div>

          {/* Total Earn - Light green */}
          <div className="bg-green-200 rounded-xl p-5">
            <div className="text-sm text-gray-600 mb-2">Total Earn</div>
            <div className="text-3xl font-bold text-gray-900">150,000 pkr</div>
          </div>

          {/* Total Withdraw - Light green */}
          <div className="bg-green-200 rounded-xl p-5">
            <div className="text-sm text-gray-600 mb-2">Total Withdraw</div>
            <div className="text-3xl font-bold text-gray-900">100,000 pkr</div>
          </div>
        </div>

        {/* Appointments Section */}
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-xl font-bold text-gray-900">Appointments</h2>
              <p className="text-sm text-gray-500 mt-1">Today</p>
            </div>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="text"
                placeholder="Search"
                className="pl-10 pr-4 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-islamic-green/30 focus:border-islamic-green/50"
              />
            </div>
          </div>

          {/* Calendar Grid */}
          <div className="relative">
            {/* Time Labels - Horizontal */}
            <div className="grid grid-cols-7 gap-2 mb-4">
              {['01 pm', '02 pm', '03 pm', '04 pm', '05 pm', '06 pm', '07 pm'].map((time, idx) => (
                <div key={idx} className="text-center text-sm font-medium text-gray-700">
                  {time}
                </div>
              ))}
            </div>

            {/* Grid Container - Vertical Timeline */}
            <div className="relative border border-gray-200 rounded-lg p-4 min-h-[400px] bg-gray-50">
              {/* Vertical Grid Lines for each time slot */}
              <div className="absolute inset-0 grid grid-cols-7">
                {Array.from({ length: 7 }).map((_, idx) => (
                  <div key={idx} className="border-r border-gray-200 last:border-r-0"></div>
                ))}
              </div>

              {/* Current Time Indicator - Red Line (Horizontal across all columns) */}
              <div
                className="absolute left-0 right-0 z-20 flex items-center pointer-events-none"
                style={{ top: `${((currentTimePosition - 0.5) / 7) * 100}%` }}
              >
                <div className="w-3 h-3 rounded-full bg-red-500 -ml-1.5 border-2 border-white"></div>
                <div className="flex-1 h-0.5 bg-red-500"></div>
              </div>

              {/* Appointment Blocks - Positioned in their respective time columns */}
              {appointments.map((apt, idx) => {
                // Each time slot is 1/7 of the width
                const columnWidth = 100 / 7;
                const leftPosition = (apt.position - 1) * columnWidth;
                const blockWidth = columnWidth - 2; // Leave some margin

                // Position vertically in the middle of the column
                const slotHeight = 100 / 7;
                const topPosition = (apt.position - 1) * slotHeight + (slotHeight / 2) - 6;
                const isBelowRedLine = apt.position < currentTimePosition;

                return (
                  <div
                    key={idx}
                    className="absolute border-2 border-[#FDCB6E] bg-white rounded-lg p-3 shadow-md"
                    style={{
                      top: `${topPosition}%`,
                      left: `${leftPosition + 1}%`,
                      width: `${blockWidth}%`,
                      zIndex: isBelowRedLine ? 10 : 30
                    }}
                  >
                    <div className="text-sm font-semibold text-gray-900">{apt.time}</div>
                    <div className="text-xs text-gray-600 mt-1">Meeting with Qari</div>
                    <div className="text-sm font-medium text-gray-800 mt-1">{apt.name}</div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Admin Overview - simple placeholder
  if (userRole === USER_ROLES.ADMIN) {
    return (
      <div className="p-4 sm:p-6 lg:p-8">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-2xl font-bold text-gray-800 mb-2">Overview</h1>
          <p className="text-gray-600">Welcome to your dashboard!</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Main Content Area */}
      <div className="p-4 sm:p-6">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Hello {greetingName} 👋</h1>
          <p className="text-sm text-gray-600 mt-1">Let's learn something new today!</p>
        </div>

        {/* Main Grid Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Content - 9 columns */}
          <div className="lg:col-span-9 space-y-6">
            {/* Lesson Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {lessons.map((lesson, idx) => (
                <div key={idx} className={`${lesson.bg} rounded-xl p-5`}>
                  <div className="flex items-center justify-between mb-4">
                    <div className={`${lesson.iconBg} w-14 h-14 rounded-full flex items-center justify-center`}>
                      <span className="text-white text-2xl">✿</span>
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
                      <FileText className="w-4 h-4" />
                      <span className="text-xs">{lesson.views}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Hours Spent and Performance */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Hours Spent Chart */}
              <div className="lg:col-span-2 bg-white rounded-xl border border-gray-200 p-6">
                <div className="flex items-center gap-3 mb-6">
                  <h2 className="text-lg font-semibold text-gray-900">Hours Spent</h2>
                  <div className="flex items-center gap-2 text-xs text-gray-500">
                    <div className="flex items-center gap-1">
                      <div className="w-3 h-3 rounded bg-[#FDCB6E]"></div>
                      <span>Learning</span>
                    </div>
                    <span>•</span>
                    <div className="flex items-center gap-1">
                      <div className="w-3 h-3 rounded bg-[#E8D5B7]"></div>
                      <span>Lessons</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-end justify-between gap-2 h-64">
                  {hoursSpent.map((data, idx) => {
                    const learningHeight = (data.learning / maxHours) * 100;
                    const lessonsHeight = (data.lessons / maxHours) * 100;
                    return (
                      <div key={idx} className="flex-1 flex flex-col items-center gap-2">
                        <div className="w-full flex flex-col-reverse gap-0.5 h-56">
                          <div
                            className="w-full rounded-t bg-[#E8D5B7]"
                            style={{ height: `${lessonsHeight}%` }}
                          ></div>
                          <div
                            className="w-full bg-[#FDCB6E]"
                            style={{ height: `${learningHeight}%` }}
                          ></div>
                        </div>
                        <div className="text-xs text-gray-600 mt-2">{data.month}</div>
                      </div>
                    );
                  })}
                </div>
                <div className="flex items-center justify-between mt-2 text-xs text-gray-500">
                  <span>0 Hr</span>
                  <span>80 Hr</span>
                </div>
              </div>

              {/* Performance Gauge */}
              <div className="bg-white rounded-xl border border-gray-200 p-6">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-lg font-semibold text-gray-900">Performance</h2>
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-green-500"></div>
                    <span className="text-xs text-gray-600">Point Progress</span>
                    <select className="text-xs text-gray-600 border-none bg-transparent">
                      <option>Monthly</option>
                    </select>
                  </div>
                </div>
                <div className="flex flex-col items-center">
                  <div className="relative w-40 h-40">
                    <svg className="transform -rotate-90" width="160" height="160">
                      <circle
                        cx="80"
                        cy="80"
                        r="70"
                        fill="none"
                        stroke="#E5E7EB"
                        strokeWidth="12"
                      />
                      <circle
                        cx="80"
                        cy="80"
                        r="70"
                        fill="none"
                        stroke="#10B981"
                        strokeWidth="12"
                        strokeDasharray={`${2 * Math.PI * 70}`}
                        strokeDashoffset={`${2 * Math.PI * 70 * (1 - pointValue / 10)}`}
                        strokeLinecap="round"
                      />
                    </svg>
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="text-center">
                        <div className="text-2xl font-bold text-gray-900">{pointValue}</div>
                      </div>
                    </div>
                  </div>
                  <div className="mt-4 text-sm text-gray-700">
                    Your Point: <span className="font-semibold">{pointValue}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Leader Board */}
            <div className="bg-white rounded-xl border border-gray-200 p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Leader Board</h2>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="text-left text-xs font-semibold text-gray-600 border-b border-gray-200">
                      <th className="pb-3 pr-4">RANK</th>
                      <th className="pb-3 pr-4">NAME</th>
                      <th className="pb-3 pr-4">COURSE</th>
                      <th className="pb-3 pr-4">HOUR</th>
                      <th className="pb-3 pr-4">POINT</th>
                    </tr>
                  </thead>
                  <tbody>
                    {leaderboard.map((entry) => (
                      <tr key={entry.rank} className="border-b border-gray-100">
                        <td className="py-3 pr-4 text-sm text-gray-900">{entry.rank}</td>
                        <td className="py-3 pr-4">
                          <div className="flex items-center gap-2">
                            <div className="w-8 h-8 rounded-full bg-islamic-green flex items-center justify-center text-white text-xs font-semibold">
                              {entry.avatar}
                            </div>
                            <span className="text-sm text-gray-900">{entry.name}</span>
                            {entry.trend === 'up' ? (
                              <ArrowUp className="w-4 h-4 text-green-500" />
                            ) : (
                              <ArrowDown className="w-4 h-4 text-red-500" />
                            )}
                          </div>
                        </td>
                        <td className="py-3 pr-4 text-sm text-gray-600">{entry.course}</td>
                        <td className="py-3 pr-4 text-sm text-gray-600">{entry.hour}</td>
                        <td className="py-3 pr-4 text-sm font-semibold text-gray-900">{entry.point}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>


          {/* Right Sidebar - 3 columns */}
          <div className="lg:col-span-3 space-y-6">
            {/* Calendar Widget */}
            {/* Profile Section */}
            <div className="bg-white rounded-xl border border-gray-200 p-4">
              <div className="flex flex-col items-center">
                <div className="w-24 h-24 rounded-full bg-gradient-to-br from-islamic-green to-green-400 p-1">
                  <div className="w-full h-full rounded-full bg-white flex items-center justify-center">
                    <div className="w-20 h-20 rounded-full bg-islamic-green flex items-center justify-center text-white text-2xl font-bold">
                      {userInitial}
                    </div>
                  </div>
                </div>
                <div className="mt-3 text-center">
                  <div className="flex items-center justify-center gap-1">
                    <span className="text-sm font-semibold text-gray-900">{fullName}</span>
                    <div className="w-2 h-2 rounded-full bg-green-500"></div>
                  </div>
                  <p className="text-xs text-gray-500 mt-1">Student</p>
                </div>
              </div>
            </div>
            <div className="bg-white rounded-xl border border-gray-200 p-4">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-semibold text-gray-900">{monthLabel}</h3>
                <div className="flex items-center gap-2">
                  <button onClick={handlePrevMonth} className="p-1 hover:bg-gray-100 rounded">
                    <ChevronLeft className="w-4 h-4 text-gray-600" />
                  </button>
                  <button onClick={handleNextMonth} className="p-1 hover:bg-gray-100 rounded">
                    <ChevronRight className="w-4 h-4 text-gray-600" />
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-7 gap-1 text-center">
                {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((day, idx) => (
                  <div key={idx} className="text-xs text-gray-600 py-1">{day}</div>
                ))}
                {Array.from({ length: firstDay }).map((_, idx) => (
                  <div key={`empty-${idx}`} className="py-2"></div>
                ))}
                {Array.from({ length: daysInMonth }).map((_, idx) => {
                  const day = idx + 1;
                  const isToday = day === currentDate && currentMonth.getMonth() === new Date().getMonth() && currentMonth.getFullYear() === new Date().getFullYear();
                  return (
                    <div
                      key={day}
                      className={`py-2 rounded text-xs ${isToday
                        ? 'bg-islamic-green text-white'
                        : 'bg-gray-50 text-gray-700 hover:bg-gray-100'
                        }`}
                    >
                      {day}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* To Do List */}
            <div className="bg-white rounded-xl border border-gray-200 p-4">
              <h3 className="text-sm font-semibold text-gray-900 mb-4">To Do List</h3>

              {/* Active Session Indicator */}
              {currentSessionId && (
                <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-lg animate-pulse">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-bold text-green-800">Class in Progress</span>
                    <span className="text-xs font-mono bg-green-200 text-green-800 px-2 py-1 rounded">
                      {formatElapsedTime(elapsedTime)}
                    </span>
                  </div>
                  <button
                    onClick={handleEndClass}
                    className="w-full flex items-center justify-center gap-2 bg-red-500 text-white text-xs font-bold py-2 rounded hover:bg-red-600 transition-colors"
                  >
                    <Square className="w-3 h-3 fill-current" />
                    End Class
                  </button>
                </div>
              )}

              <div className="space-y-3">
                {todos.map((todo, idx) => (
                  <div key={idx} className="flex flex-col gap-2 p-2 rounded hover:bg-gray-50">
                    <label className="flex items-start gap-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={todo.done}
                        onChange={() => toggleTodo(idx)}
                        className="mt-1 h-4 w-4 rounded border-gray-300 text-islamic-green focus:ring-islamic-green"
                      />
                      <div className="flex-1">
                        <div className="flex items-center gap-2 text-sm text-gray-800">
                          {todo.done && <CheckCircle2 className="w-4 h-4 text-green-500" />}
                          <span className={todo.done ? 'line-through text-gray-500' : ''}>{todo.text}</span>
                        </div>
                        <div className="text-xs text-red-500 mt-1">{todo.time}</div>
                      </div>
                    </label>

                    {/* Join Button for eligible todos */}
                    {todo.canJoin && !todo.done && !currentSessionId && (
                      <button
                        onClick={() => handleJoinClass(todo.id)}
                        className="ml-7 flex items-center justify-center gap-1 bg-islamic-green text-white text-xs font-medium py-1.5 px-3 rounded hover:bg-green-600 transition-colors"
                      >
                        <Play className="w-3 h-3 fill-current" />
                        Join Class
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
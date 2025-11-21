import { useState, useEffect, useRef } from 'react';
import { Bell, ChevronDown, TrendingUp } from 'lucide-react';
import { getUserData } from '../../../Frontend/src/utils/roleUtils';

export default function AdminPanel() {
  const [stats, setStats] = useState({
    totalIncome: 256000,
    totalAppointments: 256000,
    totalQaris: 2568,
    totalStudents: 120000,
    monthlyIncome: 5987.37
  });
  const [loading, setLoading] = useState(false);
  const [qaris, setQaris] = useState([]);
  const [students, setStudents] = useState([]);
  const [timeFilter, setTimeFilter] = useState('Last 6 Month');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [showUserDropdown, setShowUserDropdown] = useState(false);
  const userData = getUserData();
  const dropdownRef = useRef(null);

  // Colors matching the design
  const adminGreen = '#1A4331';
  const adminGold = '#FDCB6E';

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

  useEffect(() => {
    fetchAdminData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [categoryFilter, timeFilter]);

  const fetchAdminData = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

      const fetchPromises = [];

      // Always fetch students and qaris for the lists, regardless of filter
      // The filter might apply to the stats, but the lists usually show recent items
      fetchPromises.push(
        fetch(`${API_URL}/api/auth/users/Student`, {
          headers: { 'Authorization': `Bearer ${token}` }
        }).catch(() => ({ ok: false }))
      );

      fetchPromises.push(
        fetch(`${API_URL}/api/auth/users/Qari`, {
          headers: { 'Authorization': `Bearer ${token}` }
        }).catch(() => ({ ok: false }))
      );

      const [studentsRes, qarisRes] = await Promise.all(fetchPromises);

      let totalStudents = 0;
      let totalQaris = 0;
      let studentsList = [];
      let qarisList = [];

      if (studentsRes.ok) {
        try {
          const studentsData = await studentsRes.json();
          studentsList = studentsData.data?.users || [];
          totalStudents = studentsList.length;
        } catch (e) {
          console.error('Error parsing students data:', e);
        }
      }

      if (qarisRes.ok) {
        try {
          const qarisData = await qarisRes.json();
          qarisList = qarisData.data?.users || [];
          totalQaris = qarisList.length;
        } catch (e) {
          console.error('Error parsing qaris data:', e);
        }
      }

      // Calculate derived stats or use mock values if real data is insufficient for the visual demo
      const totalAppointments = totalStudents * 2; // Mock derivation

      setStats({
        totalIncome: 256000, // Mock value as per design
        totalAppointments: totalAppointments > 0 ? totalAppointments : 256000,
        totalQaris: totalQaris > 0 ? totalQaris : 2568,
        totalStudents: totalStudents > 0 ? totalStudents : 120000,
        monthlyIncome: 5987.37 // Mock value as per design
      });

      setQaris(qarisList.slice(0, 5));
      setStudents(studentsList.slice(0, 5));

    } catch (error) {
      console.error('Error fetching admin data:', error);
      // Fallback to mock data on error
      setStats({
        totalIncome: 256000,
        totalAppointments: 256000,
        totalQaris: 2568,
        totalStudents: 120000,
        monthlyIncome: 5987.37
      });
    } finally {
      setLoading(false);
    }
  };

  // Chart data with two sets of values for combined bars
  const chartData = [
    { date: '7 Oct', value1: 120, value2: 200 },
    { date: '10 Oct', value1: 220, value2: 280 },
    { date: '14 Oct', value1: 160, value2: 290 },
    { date: '20 Oct', value1: 120, value2: 380 },
    { date: '23 Oct', value1: 200, value2: 300 },
    { date: '27 Oct', value1: 320, value2: 380 },
    { date: '7 Oct', value1: 250, value2: 300 },
    { date: '10 Oct', value1: 140, value2: 200 },
    { date: '14 Oct', value1: 160, value2: 300 },
    { date: '20 Oct', value1: 120, value2: 290 },
    { date: '23 Oct', value1: 200, value2: 220 },
    { date: '27 Oct', value1: 320, value2: 360 },
    { date: '23 Oct', value1: 200, value2: 340 },
    { date: '27 Oct', value1: 120, value2: 290 }
  ];

  const maxValue = 400; // Fixed max scale for visual consistency

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${days[date.getDay()]}, ${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear()}`;
  };

  // Mock data for display if API returns empty
  const mockQaris = [
    { name: 'Annette Black', date: 'Mon, 5 Aug 2025' },
    { name: 'Jane Cooper', date: 'Tue, 6 Aug 2025' },
    { name: 'Robert Fox', date: 'Wed, 7 Aug 2025' },
    { name: 'Esther Howard', date: 'Thu, 8 Aug 2025' },
    { name: 'Cameron Williamson', date: 'Fri, 9 Aug 2025' }
  ];

  const mockStudents = [
    { name: 'Annette Black', date: 'Mon, 5 Aug 2025' },
    { name: 'Jane Cooper', date: 'Tue, 6 Aug 2025' },
    { name: 'Robert Fox', date: 'Wed, 7 Aug 2025' },
    { name: 'Esther Howard', date: 'Thu, 8 Aug 2025' },
    { name: 'Cameron Williamson', date: 'Fri, 9 Aug 2025' }
  ];

  const displayQaris = qaris.length > 0 ? qaris.map(q => ({ name: q.full_name, date: formatDate(q.created_at) })) : mockQaris;
  const displayStudents = students.length > 0 ? students.map(s => ({ name: s.full_name, date: formatDate(s.created_at) })) : mockStudents;

  // Circular Donut Chart Component for Total Income
  const DonutChart = ({ percentage = 75, size = 80 }) => {
    const radius = (size - 16) / 2;
    const circumference = 2 * Math.PI * radius;
    const offset = circumference - (percentage / 100) * circumference;
    const innerRadius = radius - 8;

    return (
      <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="transform -rotate-90">
          {/* Background circle */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="#E5E7EB"
            strokeWidth="8"
          />
          {/* Progress circle */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={adminGreen}
            strokeWidth="8"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
          />
        </svg>
      </div>
    );
  };

  // Mini Bar Chart Component for Total Appointments
  const MiniBarChart = () => {
    const bars = [40, 60, 30, 80, 50, 70, 40, 60, 30, 80, 50];
    const maxBar = Math.max(...bars);
    const barHeight = 50;

    return (
      <div className="flex items-end gap-1" style={{ height: barHeight }}>
        {bars.map((height, index) => (
          <div
            key={index}
            className="w-1.5 sm:w-2 rounded-t-sm"
            style={{
              height: `${(height / maxBar) * 100}%`,
              backgroundColor: index === 4 ? adminGreen : adminGold
            }}
          />
        ))}
        {/* Tooltip for the highlighted bar */}
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 bg-admin-green text-white text-[10px] px-1.5 py-0.5 rounded opacity-0">
          25 lessons
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="p-4">
        {/* Header Section */}
        <div className="mb-8">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
                Hello {userData?.name?.split(' ')[0] || 'Umer'} <span className="text-2xl">👋</span>
              </h1>
              <p className="text-gray-500 mt-1">Let's learn something new today!</p>
            </div>

            <div className="flex items-center gap-3 self-end lg:self-auto">
              {/* Filters */}
              <div className="flex items-center gap-3">
                <div className="relative">
                  <select
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value)}
                    className="appearance-none bg-white border border-gray-200 text-gray-700 py-2 pl-4 pr-8 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-islamic-green cursor-pointer"
                  >
                    <option value="All">All</option>
                    <option value="Students">Students</option>
                    <option value="Qaris">Qaris</option>
                  </select>
                  <ChevronDown className="w-4 h-4 text-gray-500 absolute right-2 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                </div>

                <div className="relative">
                  <select
                    value={timeFilter}
                    onChange={(e) => setTimeFilter(e.target.value)}
                    className="appearance-none bg-white border border-gray-200 text-gray-700 py-2 pl-4 pr-8 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-islamic-green cursor-pointer"
                  >
                    <option value="Last 6 Month">Last 6 Month</option>
                    <option value="Last Month">Last Month</option>
                    <option value="Last Week">Last Week</option>
                  </select>
                  <ChevronDown className="w-4 h-4 text-gray-500 absolute right-2 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                </div>
              </div>

              {/* Notifications */}
              <button className="p-2 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 relative">
                <Bell className="w-5 h-5 text-gray-600" />
                <span className="absolute top-1.5 right-2 w-2 h-2 bg-red-500 rounded-full border-2 border-white"></span>
              </button>

              {/* Profile */}
              <div className="relative" ref={dropdownRef}>
                <button
                  onClick={() => setShowUserDropdown(!showUserDropdown)}
                  className="flex items-center gap-3 bg-white border border-gray-200 rounded-lg p-1.5 pr-3 hover:bg-gray-50"
                >
                  <div className="w-8 h-8 rounded-lg bg-gray-200 overflow-hidden">
                    {/* Placeholder Avatar */}
                    <div className="w-full h-full flex items-center justify-center bg-islamic-green text-white font-bold text-xs">
                      {userData?.name?.charAt(0) || 'A'}
                    </div>
                  </div>
                  <div className="text-left hidden sm:block">
                    <p className="text-xs font-bold text-gray-800">{userData?.name || 'Muhammad Aqib'}</p>
                    <p className="text-[10px] text-gray-500">Admin</p>
                  </div>
                  <ChevronDown className="w-4 h-4 text-gray-400" />
                </button>

                {showUserDropdown && (
                  <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-200 py-1 z-50">
                    <button className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50">Profile</button>
                    <button className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50">Settings</button>
                    <div className="h-px bg-gray-100 my-1"></div>
                    <button
                      onClick={() => {
                        localStorage.removeItem('token');
                        localStorage.removeItem('user');
                        window.location.hash = '#/';
                        window.location.reload();
                      }}
                      className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50"
                    >
                      Logout
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {/* Total Income */}
          <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex justify-between items-center">
            <div>
              <p className="text-sm font-semibold text-blue-900 mb-1">Total Income</p>
              <h3 className="text-2xl font-bold text-gray-900">${(stats.totalIncome / 1000).toFixed(0)}k</h3>
              <div className="flex items-center gap-1 mt-2">
                <span className="bg-green-100 text-green-700 text-xs font-bold px-1.5 py-0.5 rounded flex items-center gap-0.5">
                  <TrendingUp className="w-3 h-3" /> 58%
                </span>
              </div>
            </div>
            <DonutChart percentage={75} size={80} />
          </div>

          {/* Total Appointments */}
          <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex justify-between items-center relative overflow-hidden">
            <div>
              <p className="text-sm font-semibold text-blue-900 mb-1">Total Appointments</p>
              <h3 className="text-2xl font-bold text-gray-900">{(stats.totalAppointments / 1000).toFixed(0)}k</h3>
              <div className="flex items-center gap-1 mt-2">
                <span className="bg-green-100 text-green-700 text-xs font-bold px-1.5 py-0.5 rounded flex items-center gap-0.5">
                  <TrendingUp className="w-3 h-3" /> 58%
                </span>
              </div>
            </div>
            <div className="relative pt-4">
              <div className="absolute -top-2 left-1/2 transform -translate-x-1/2 bg-gray-900 text-white text-[10px] px-1.5 py-0.5 rounded z-10 whitespace-nowrap">
                25 lessons
              </div>
              <MiniBarChart />
            </div>
          </div>

          {/* Total Qaris */}
          <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex justify-between items-center">
            <div>
              <p className="text-sm font-semibold text-blue-900 mb-1">Total Qaris</p>
              <h3 className="text-2xl font-bold text-gray-900">{stats.totalQaris.toLocaleString()}</h3>
              <div className="flex items-center -space-x-2 mt-3">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="w-8 h-8 rounded-full border-2 border-white bg-gray-200 overflow-hidden">
                    <img src={`https://i.pravatar.cc/100?img=${i + 10}`} alt="Avatar" className="w-full h-full object-cover" />
                  </div>
                ))}
                <div className="w-8 h-8 rounded-full border-2 border-white bg-blue-100 flex items-center justify-center text-blue-600 text-xs font-bold">
                  +56
                </div>
              </div>
            </div>
            <div className="flex flex-col items-end">
              <span className="bg-green-100 text-green-700 text-xs font-bold px-1.5 py-0.5 rounded flex items-center gap-0.5 mb-2">
                <TrendingUp className="w-3 h-3" /> 58%
              </span>
            </div>
          </div>

          {/* Total Student */}
          <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex justify-between items-center">
            <div>
              <p className="text-sm font-semibold text-blue-900 mb-1">Total Student</p>
              <h3 className="text-2xl font-bold text-gray-900">{(stats.totalStudents / 1000).toFixed(0)}k</h3>
              <div className="flex items-center -space-x-2 mt-3">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="w-8 h-8 rounded-full border-2 border-white bg-gray-200 overflow-hidden">
                    <img src={`https://i.pravatar.cc/100?img=${i + 20}`} alt="Avatar" className="w-full h-full object-cover" />
                  </div>
                ))}
                <div className="w-8 h-8 rounded-full border-2 border-white bg-blue-100 flex items-center justify-center text-blue-600 text-xs font-bold">
                  +56
                </div>
              </div>
            </div>
            <div className="flex flex-col items-end">
              <span className="bg-green-100 text-green-700 text-xs font-bold px-1.5 py-0.5 rounded flex items-center gap-0.5 mb-2">
                <TrendingUp className="w-3 h-3" /> 58%
              </span>
            </div>
          </div>
        </div>

        {/* Main Chart Section */}
        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm mb-8">
          <div className="mb-6">
            <p className="text-sm font-semibold text-blue-900 mb-1">Total Income This Month</p>
            <h2 className="text-3xl font-bold text-gray-900">$5.987,37</h2>
          </div>

          <div className="h-64 w-full relative">
            {/* Y-Axis Labels */}
            <div className="absolute left-0 top-0 bottom-8 w-8 flex flex-col justify-between text-xs text-gray-400 text-right pr-2">
              <span>300</span>
              <span>200</span>
              <span>100</span>
              <span>0</span>
            </div>

            {/* Chart Area */}
            <div className="ml-10 h-full flex items-end justify-between gap-2 sm:gap-4 pb-6 relative">
              {/* Grid Lines */}
              <div className="absolute inset-0 w-full h-full pointer-events-none">
                <div className="border-b border-gray-100 h-1/4 w-full absolute top-0"></div>
                <div className="border-b border-gray-100 h-1/4 w-full absolute top-1/4"></div>
                <div className="border-b border-gray-100 h-1/4 w-full absolute top-2/4"></div>
                <div className="border-b border-gray-100 h-1/4 w-full absolute top-3/4"></div>
              </div>

              {chartData.map((data, index) => (
                <div key={index} className="flex-1 flex flex-col justify-end items-center h-full group relative">
                  {index === 4 && (
                    <div className="absolute -top-8 bg-admin-green text-white text-xs px-2 py-1 rounded mb-2 z-10">
                      25 lessons
                    </div>
                  )}
                  <div className="w-full max-w-[16px] sm:max-w-[24px] flex flex-col-reverse gap-1 h-full justify-end">
                    {/* Bottom Bar (Green) */}
                    <div
                      className="w-full rounded-full bg-islamic-green transition-all duration-300 group-hover:opacity-80"
                      style={{ height: `${(data.value1 / maxValue) * 100}%` }}
                    ></div>
                    {/* Top Bar (Gold) */}
                    <div
                      className="w-full rounded-full bg-islamic-gold transition-all duration-300 group-hover:opacity-80"
                      style={{ height: `${(data.value2 / maxValue) * 100}%` }}
                    ></div>
                  </div>
                  <span className="text-xs text-gray-500 mt-3 absolute -bottom-0 whitespace-nowrap">{data.date}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom Lists */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Qaris List */}
          <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-bold text-gray-900">Qaris</h3>
              <a href="#/admin/qari" className="text-sm font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1">
                View All <span className="text-lg">→</span>
              </a>
            </div>
            <div className="space-y-6">
              {displayQaris.map((qari, index) => (
                <div key={index} className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full overflow-hidden bg-gray-100">
                      <img src={`https://i.pravatar.cc/100?img=${index + 30}`} alt={qari.name} className="w-full h-full object-cover" />
                    </div>
                    <p className="text-sm font-bold text-gray-900">{qari.name}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-gray-500 mb-1">{qari.date}</p>
                  </div>
                  <button className="px-4 py-1.5 bg-blue-50 text-blue-600 text-xs font-semibold rounded-lg hover:bg-blue-100 transition-colors">
                    View Details
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Students List */}
          <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-bold text-gray-900">Students</h3>
              <a href="#/admin/students" className="text-sm font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1">
                View All <span className="text-lg">→</span>
              </a>
            </div>
            <div className="space-y-6">
              {displayStudents.map((student, index) => (
                <div key={index} className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full overflow-hidden bg-gray-100">
                      <img src={`https://i.pravatar.cc/100?img=${index + 40}`} alt={student.name} className="w-full h-full object-cover" />
                    </div>
                    <p className="text-sm font-bold text-gray-900">{student.name}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-gray-500 mb-1">{student.date}</p>
                  </div>
                  <button className="px-4 py-1.5 bg-blue-50 text-blue-600 text-xs font-semibold rounded-lg hover:bg-blue-100 transition-colors">
                    View Details
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
// In your App.js or any parent component:
import BarChart from './AdminPanel';

function App() {
  return (
    <div>
      <BarChart />
    </div>
  );
}
import { useState, useEffect, useRef } from 'react';
import { Bell, ChevronDown, Search, Calendar, Filter, Grid, CalendarDays, User, Users } from 'lucide-react';
import { getUserData } from '../utils/roleutils';
export default function AdminAppointments() {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState('Upcoming');
  const [searchTerm, setSearchTerm] = useState('');
  const [showUserDropdown, setShowUserDropdown] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [entriesPerPage, setEntriesPerPage] = useState(10);
  const [viewMode, setViewMode] = useState('grid'); // 'grid' or 'calendar'
  const userData = getUserData();
  const dropdownRef = useRef(null);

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
    fetchAppointments();
  }, [statusFilter]);

  const fetchAppointments = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

      console.log('Fetching appointments from:', `${API_URL}/api/calendar/bookings/admin/all`);

      const response = await fetch(`${API_URL}/api/calendar/bookings/admin/all`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      console.log('Response status:', response.status);

      if (response.ok) {
        const data = await response.json();
        console.log('Appointments data received:', data);
        const bookings = data.data?.bookings || [];

        // Format the bookings data
        const formattedAppointments = bookings.map((booking) => ({
          id: booking.booking_id,
          qariName: booking.qari_name || 'Unknown Qari',
          qariAvatar: booking.qari_name?.charAt(0)?.toUpperCase() || 'Q',
          type: 'One Time', // Default as backend doesn't seem to have type yet
          studentName: booking.student_name || 'Unknown Student',
          studentAvatar: booking.student_name?.charAt(0)?.toUpperCase() || 'S',
          date: formatDate(booking.booking_date),
          time: `${formatTime(booking.start_time)} - ${formatTime(booking.end_time)}`,
          status: capitalizeFirstLetter(booking.status || 'upcoming'),
          fullData: booking
        }));

        setAppointments(formattedAppointments);
      } else {
        console.error('Failed to fetch appointments:', response.statusText);
        const errorText = await response.text();
        console.error('Error details:', errorText);
        setAppointments([]);
      }
    } catch (error) {
      console.error('Error fetching appointments:', error);
      setAppointments([]);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear()}`;
  };

  const formatTime = (timeString) => {
    if (!timeString) return '';
    // Check if timeString is in HH:MM:SS format
    const [hours, minutes] = timeString.split(':');
    if (hours && minutes) {
      const h = parseInt(hours, 10);
      const ampm = h >= 12 ? 'PM' : 'AM';
      const displayHour = h % 12 || 12;
      return `${displayHour}.${minutes} ${ampm}`;
    }
    return timeString;
  };

  const capitalizeFirstLetter = (string) => {
    return string.charAt(0).toUpperCase() + string.slice(1);
  };

  const filteredAppointments = appointments.filter(apt => {
    const matchesSearch = apt.qariName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      apt.studentName.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = apt.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const totalPages = Math.ceil(filteredAppointments.length / entriesPerPage);
  const startIndex = (currentPage - 1) * entriesPerPage;
  const endIndex = startIndex + entriesPerPage;
  const currentAppointments = filteredAppointments.slice(startIndex, endIndex);

  const statusCounts = {
    Upcoming: appointments.filter(a => a.status === 'Upcoming').length,
    Completed: appointments.filter(a => a.status === 'Completed').length,
    Cancelled: appointments.filter(a => a.status === 'Cancelled').length
  };

  return (
    <div className="p-4 min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto">
        {/* Header Section */}
        <div className="mb-4 sm:mb-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 sm:gap-4">
          <div>
            <h1 className="text-xl font-bold text-gray-800 mb-1">Appointments</h1>
            <p className="text-sm text-gray-600">Let's learn something new today!</p>
          </div>

          <div className="flex items-center gap-2 sm:gap-4">
            {/* Notifications */}
            <button className="relative p-2 rounded-lg bg-white border border-gray-200 hover:bg-gray-50 transition-colors">
              <Bell className="w-5 h-5 text-gray-600" />
              <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full"></span>
            </button>

            {/* User Profile Dropdown */}
            <div className="relative" ref={dropdownRef}>
              <button
                onClick={() => setShowUserDropdown(!showUserDropdown)}
                className="flex items-center gap-3 bg-white rounded-lg px-4 py-2 border border-gray-200 hover:bg-gray-50 transition-colors"
              >
                <div className="w-10 h-10 rounded-full bg-islamic-green flex items-center justify-center text-white font-semibold">
                  {userData?.name?.charAt(0)?.toUpperCase() || 'A'}
                </div>
                <div className="text-left hidden sm:block">
                  <p className="text-sm font-semibold text-gray-800">{userData?.name || 'Muhammad Aqib'}</p>
                  <p className="text-xs text-gray-500">Admin</p>
                </div>
                <ChevronDown className="w-4 h-4 text-gray-600" />
              </button>

              {showUserDropdown && (
                <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-200 py-2 z-50">
                  <button className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50">
                    Profile
                  </button>
                  <button className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50">
                    Settings
                  </button>
                  <hr className="my-2" />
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

        {/* Status Filters */}
        <div className="mb-4 sm:mb-6 flex flex-wrap gap-2 sm:gap-3">
          <button
            onClick={() => setStatusFilter('Upcoming')}
            className={`px-4 py-1.5 rounded-full font-medium transition-colors text-sm ${statusFilter === 'Upcoming'
              ? 'bg-islamic-gold text-islamic-green'
              : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'
              }`}
          >
            Upcoming
            <span className={`ml-2 px-2 py-0.5 rounded-full text-xs ${statusFilter === 'Upcoming'
              ? 'bg-white/30 text-islamic-green'
              : 'bg-gray-200 text-gray-600'
              }`}>
              {statusCounts.Upcoming}
            </span>
          </button>
          <button
            onClick={() => setStatusFilter('Completed')}
            className={`px-4 py-1.5 rounded-full font-medium transition-colors text-sm ${statusFilter === 'Completed'
              ? 'bg-islamic-gold text-islamic-green'
              : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'
              }`}
          >
            Completed
            <span className={`ml-2 px-2 py-0.5 rounded-full text-xs ${statusFilter === 'Completed'
              ? 'bg-white/30 text-islamic-green'
              : 'bg-gray-200 text-gray-600'
              }`}>
              {statusCounts.Completed}
            </span>
          </button>
          <button
            onClick={() => setStatusFilter('Cancelled')}
            className={`px-4 py-1.5 rounded-full font-medium transition-colors text-sm ${statusFilter === 'Cancelled'
              ? 'bg-islamic-gold text-islamic-green'
              : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'
              }`}
          >
            Cancelled
            <span className={`ml-2 px-2 py-0.5 rounded-full text-xs ${statusFilter === 'Cancelled'
              ? 'bg-white/30 text-islamic-green'
              : 'bg-gray-200 text-gray-600'
              }`}>
              {statusCounts.Cancelled}
            </span>
          </button>
        </div>

        {/* Search and Filters Bar */}
        <div className="mb-4 sm:mb-6 flex flex-wrap items-center gap-2 sm:gap-3 bg-white p-3 sm:p-4 rounded-lg border border-gray-200">
          <div className="flex-1 min-w-[150px] sm:min-w-[200px] relative">
            <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 w-4 h-4 sm:w-5 sm:h-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full px-3 sm:px-4 py-2 pr-8 sm:pr-10 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-islamic-green text-sm"
            />
          </div>

          <button className="flex items-center gap-1 sm:gap-2 px-2 sm:px-4 py-2 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
            <div className="w-6 h-6 sm:w-8 sm:h-8 rounded-full bg-red-100 flex items-center justify-center flex-shrink-0">
              <span className="text-red-600 font-semibold text-xs sm:text-sm">D</span>
            </div>
            <span className="text-xs sm:text-sm text-gray-700 hidden sm:inline">9/10/2025 - 09/16/2025</span>
            <span className="text-xs text-gray-700 sm:hidden">Date</span>
          </button>

          <button className="flex items-center gap-1 sm:gap-2 px-2 sm:px-4 py-2 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
            <Filter className="w-4 h-4 text-gray-600 flex-shrink-0" />
            <span className="text-xs sm:text-sm text-gray-700 hidden sm:inline">Filter By</span>
            <ChevronDown className="w-3 h-3 sm:w-4 sm:h-4 text-gray-600 flex-shrink-0" />
          </button>

          <div className="flex items-center gap-1 sm:gap-2 border border-gray-200 rounded-lg p-0.5 sm:p-1">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-1.5 sm:p-2 rounded ${viewMode === 'grid' ? 'bg-islamic-gold text-islamic-green' : 'text-gray-600 hover:bg-gray-50'}`}
            >
              <Grid className="w-3 h-3 sm:w-4 sm:h-4" />
            </button>
            <button
              onClick={() => setViewMode('calendar')}
              className={`p-1.5 sm:p-2 rounded ${viewMode === 'calendar' ? 'bg-islamic-gold text-islamic-green' : 'text-gray-600 hover:bg-gray-50'}`}
            >
              <CalendarDays className="w-3 h-3 sm:w-4 sm:h-4" />
            </button>
          </div>

          <select className="px-2 sm:px-4 py-2 bg-white border border-gray-200 rounded-lg text-xs sm:text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-islamic-green">
            <option>By Qari</option>
          </select>

          <select className="px-2 sm:px-4 py-2 bg-white border border-gray-200 rounded-lg text-xs sm:text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-islamic-green">
            <option>By Student</option>
          </select>
        </div>

        {/* Appointments Table */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700">Qari Name</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700">Type</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700">Student Name</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700">Appointment Time</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {loading ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-12 text-center">
                      <div className="flex items-center justify-center">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-islamic-green"></div>
                      </div>
                    </td>
                  </tr>
                ) : currentAppointments.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-12 text-center text-gray-500">
                      No appointments found
                    </td>
                  </tr>
                ) : (
                  currentAppointments.map((appointment) => (
                    <tr key={appointment.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-4 py-2">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-full bg-islamic-green flex items-center justify-center text-white font-semibold text-xs flex-shrink-0">
                            {appointment.qariAvatar}
                          </div>
                          <span className="text-sm font-medium text-gray-800 truncate">{appointment.qariName}</span>
                        </div>
                      </td>
                      <td className="px-4 py-2">
                        <span className="text-sm text-gray-700">{appointment.type}</span>
                      </td>
                      <td className="px-4 py-2">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center text-white font-semibold text-xs flex-shrink-0">
                            {appointment.studentAvatar}
                          </div>
                          <span className="text-sm font-medium text-gray-800 truncate">{appointment.studentName}</span>
                        </div>
                      </td>
                      <td className="px-4 py-2">
                        <div className="flex flex-col">
                          <span className="text-sm font-medium text-gray-800">{appointment.date}</span>
                          <span className="text-xs text-gray-500">{appointment.time}</span>
                        </div>
                      </td>
                      <td className="px-4 py-2">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium whitespace-nowrap ${appointment.status === 'Upcoming'
                          ? 'bg-islamic-gold/20 text-islamic-green'
                          : appointment.status === 'Completed'
                            ? 'bg-green-100 text-green-700'
                            : 'bg-red-100 text-red-700'
                          }`}>
                          {appointment.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="px-6 py-4 border-t border-gray-200 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="text-sm text-gray-600">
              Showing {startIndex + 1} to {Math.min(endIndex, filteredAppointments.length)} of {filteredAppointments.length} entries
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <span className="text-sm text-gray-600">Show</span>
                <select
                  value={entriesPerPage}
                  onChange={(e) => {
                    setEntriesPerPage(Number(e.target.value));
                    setCurrentPage(1);
                  }}
                  className="px-3 py-1 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-islamic-green"
                >
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                </select>
                <span className="text-sm text-gray-600">entries per page</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                  disabled={currentPage === 1}
                  className="px-4 py-2 text-sm border border-gray-200 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  Previous
                </button>
                <div className="flex items-center gap-1">
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                    <button
                      key={page}
                      onClick={() => setCurrentPage(page)}
                      className={`px-3 py-1 text-sm rounded-lg transition-colors ${currentPage === page
                        ? 'bg-islamic-gold text-islamic-green font-semibold'
                        : 'border border-gray-200 hover:bg-gray-50'
                        }`}
                    >
                      {page}
                    </button>
                  ))}
                </div>
                <button
                  onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                  disabled={currentPage === totalPages}
                  className="px-4 py-2 text-sm border border-gray-200 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  Next
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}


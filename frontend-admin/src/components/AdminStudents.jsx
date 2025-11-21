import { useState, useEffect, useRef } from 'react';
import { Search, Bell, ChevronDown, Eye, Trash2, ChevronLeft, ChevronRight } from 'lucide-react';
import { getUserData } from '../utils/roleutils';
export default function AdminStudents() {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [entriesPerPage, setEntriesPerPage] = useState(10);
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
    fetchStudents();
  }, []);

  const fetchStudents = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';
      const response = await fetch(`${API_URL}/api/auth/users/Student`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        setStudents(data.data?.users || []);
      } else {
        console.error('Failed to fetch students:', response.statusText);
        setStudents([]);
      }
    } catch (error) {
      console.error('Error fetching students:', error);
      setStudents([]);
    } finally {
      setLoading(false);
    }
  };

  // Format date for display
  const formatDate = (dateString) => {
    if (!dateString) return { date: 'N/A', time: '' };
    const date = new Date(dateString);
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const day = date.getDate();
    const month = months[date.getMonth()];
    const year = date.getFullYear();
    const hours = date.getHours();
    const minutes = date.getMinutes();
    const ampm = hours >= 12 ? 'PM' : 'AM';
    const displayHours = hours % 12 || 12;
    const displayMinutes = minutes.toString().padStart(2, '0');

    return {
      date: `${day} ${month} ${year}`,
      time: `${displayHours}.${displayMinutes} ${ampm}`
    };
  };

  // Filter students based on search
  const filteredStudents = students.filter(student => {
    const name = student.full_name?.toLowerCase() || '';
    const email = student.email?.toLowerCase() || '';
    const search = searchTerm.toLowerCase();
    return name.includes(search) || email.includes(search);
  });

  // Pagination
  const totalPages = Math.ceil(filteredStudents.length / entriesPerPage);
  const startIndex = (currentPage - 1) * entriesPerPage;
  const endIndex = startIndex + entriesPerPage;
  const paginatedStudents = filteredStudents.slice(startIndex, endIndex);

  const handlePageChange = (page) => {
    setCurrentPage(page);
  };

  const handleDelete = (studentId) => {
    if (window.confirm('Are you sure you want to delete this student?')) {
      // TODO: Implement delete functionality
      console.log('Delete student:', studentId);
    }
  };

  const handleView = (student) => {
    // TODO: Implement view functionality
    console.log('View student:', student);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2" style={{ borderColor: adminGreen }}></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="p-4 sm:p-6">
        {/* Header Section */}
        <div className="mb-6">
          {/* Top Row: Title + Profile/Notifications */}
          <div className="flex items-start justify-between mb-4">
            <div className="flex-1">
              <h1 className="text-2xl sm:text-3xl font-bold text-gray-800 mb-1">Students</h1>
              <p className="text-sm sm:text-base text-gray-600">Let's learn something new today!</p>
            </div>

            {/* Right side: notification + profile */}
            <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0 ml-3">
              {/* Notifications */}
              <button className="relative p-2 rounded-lg bg-white border border-gray-200 hover:bg-gray-50 transition-colors">
                <Bell className="w-4 h-4 sm:w-5 sm:h-5 text-gray-600" />
                <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full"></span>
              </button>

              {/* User Profile Dropdown */}
              <div className="relative" ref={dropdownRef}>
                <button
                  onClick={() => setShowUserDropdown(!showUserDropdown)}
                  className="flex items-center gap-2 sm:gap-3 bg-white rounded-lg px-2 sm:px-3 py-2 border border-gray-200 hover:bg-gray-50 transition-colors"
                >
                  <div
                    className="w-8 h-8 sm:w-10 sm:h-10 rounded-full flex items-center justify-center text-white font-semibold text-xs sm:text-sm"
                    style={{ backgroundColor: adminGreen }}
                  >
                    {userData?.name?.charAt(0)?.toUpperCase() || 'M'}
                  </div>
                  <div className="text-left hidden md:block">
                    <p className="text-sm font-semibold text-gray-800">{userData?.name || 'Muhammad Aqib'}</p>
                    <p className="text-xs text-gray-500">Admin</p>
                  </div>
                  <ChevronDown className="w-3 h-3 sm:w-4 sm:h-4 text-gray-600 hidden md:block" />
                </button>

                {showUserDropdown && (
                  <>
                    <div
                      className="fixed inset-0 z-[90]"
                      onClick={() => setShowUserDropdown(false)}
                    />
                    <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-200 py-2 z-[100]">
                      <button
                        onClick={() => setShowUserDropdown(false)}
                        className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                      >
                        Profile
                      </button>
                      <button
                        onClick={() => setShowUserDropdown(false)}
                        className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                      >
                        Settings
                      </button>
                      <hr className="my-2" />
                      <button
                        onClick={() => {
                          setShowUserDropdown(false);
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
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Search Bar */}
          <div className="relative">
            <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Search"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1); // Reset to first page on search
              }}
              className="w-full px-4 py-2 pr-10 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-islamic-green"
            />
          </div>
        </div>

        {/* Students Table */}
        <div className="bg-white rounded-xl shadow-sm overflow-hidden" style={{ borderLeft: '4px solid #3B82F6' }}>
          <div className="overflow-x-auto">
            <div className="min-w-full inline-block align-middle">
              <div className="border-b border-gray-200 bg-gray-50 px-4 sm:px-6 py-3">
                <div className="grid grid-cols-12 gap-4">
                  <div className="col-span-5 sm:col-span-4">
                    <p className="text-sm font-semibold text-gray-800">Student Name</p>
                  </div>
                  <div className="col-span-4 sm:col-span-4 text-center">
                    <p className="text-sm font-semibold text-gray-800">Member Since</p>
                  </div>
                  <div className="col-span-3 sm:col-span-4 text-right">
                    <p className="text-sm font-semibold text-gray-800">Actions</p>
                  </div>
                </div>
              </div>

              {/* Table Body */}
              <div className="divide-y divide-gray-200">
                {paginatedStudents.length > 0 ? (
                  paginatedStudents.map((student, index) => {
                    const dateInfo = formatDate(student.created_at);
                    return (
                      <div key={student.user_id || index} className="px-4 sm:px-6 py-4 hover:bg-gray-50 transition-colors">
                        <div className="grid grid-cols-12 gap-4 items-center">
                          {/* Student Name */}
                          <div className="col-span-5 sm:col-span-4 flex items-center gap-3 overflow-hidden">
                            <div
                              className="w-10 h-10 rounded-full flex items-center justify-center text-white font-semibold flex-shrink-0"
                              style={{ backgroundColor: '#3B82F6' }}
                            >
                              {student.full_name?.charAt(0)?.toUpperCase() || 'S'}
                            </div>
                            <p className="text-sm font-medium text-gray-800 truncate block">
                              {student.full_name || 'Unknown Student'}
                            </p>
                          </div>

                          {/* Member Since */}
                          <div className="col-span-4 sm:col-span-4 text-center">
                            <p className="text-sm text-gray-800">{dateInfo.date}</p>
                            <p className="text-xs text-gray-500">{dateInfo.time}</p>
                          </div>

                          {/* Actions */}
                          <div className="col-span-3 sm:col-span-4 flex items-center justify-end gap-2">
                            <button
                              onClick={() => handleView(student)}
                              className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center hover:bg-blue-200 transition-colors"
                              title="View Details"
                              style={{ backgroundColor: '#DBEAFE', color: '#2563EB' }}
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDelete(student.user_id)}
                              className="w-8 h-8 rounded-full bg-red-100 text-red-600 flex items-center justify-center hover:bg-red-200 transition-colors"
                              title="Delete"
                              style={{ backgroundColor: '#FEE2E2', color: '#DC2626' }}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="px-4 sm:px-6 py-12 text-center">
                    <p className="text-gray-500">No students found</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>


        {/* Pagination Footer */}
        <div className="mt-4 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-gray-600">
          <div className="order-2 sm:order-1">
            Showing {startIndex + 1} to {Math.min(endIndex, filteredStudents.length)} of {filteredStudents.length} entries
          </div>

          <div className="order-1 sm:order-2 flex items-center gap-2">
            <span>Show</span>
            <select
              value={entriesPerPage}
              onChange={(e) => {
                setEntriesPerPage(Number(e.target.value));
                setCurrentPage(1);
              }}
              className="px-2 py-1 border border-gray-200 rounded focus:outline-none focus:ring-2 focus:ring-islamic-green"
            >
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
            </select>
            <span>entries per page</span>
          </div>

          <div className="order-3 flex items-center gap-2">
            <button
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={currentPage === 1}
              className="px-3 py-1 border border-gray-200 rounded hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
              let pageNum;
              if (totalPages <= 5) {
                pageNum = i + 1;
              } else if (currentPage <= 3) {
                pageNum = i + 1;
              } else if (currentPage >= totalPages - 2) {
                pageNum = totalPages - 4 + i;
              } else {
                pageNum = currentPage - 2 + i;
              }

              return (
                <button
                  key={pageNum}
                  onClick={() => handlePageChange(pageNum)}
                  className={`px-4 py-1 border rounded transition-colors ${currentPage === pageNum
                    ? 'border-transparent font-semibold'
                    : 'border-gray-200 hover:bg-gray-50'
                    }`}
                  style={{
                    backgroundColor: currentPage === pageNum ? adminGold : 'transparent',
                    color: currentPage === pageNum ? adminGreen : '#374151'
                  }}
                >
                  {pageNum}
                </button>
              );
            })}

            <button
              onClick={() => handlePageChange(currentPage + 1)}
              disabled={currentPage === totalPages}
              className="px-3 py-1 border border-gray-200 rounded hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

    </div>
  );
}

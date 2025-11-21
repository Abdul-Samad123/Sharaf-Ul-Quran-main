import { useState, useEffect, useRef } from 'react';
import { Bell, ChevronDown, Search, Eye, EyeOff, Trash2 } from 'lucide-react';
import { getUserData } from '../utils/roleutils';
export default function AdminQari() {
  const [qaris, setQaris] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [entriesPerPage, setEntriesPerPage] = useState(10);
  const [showUserDropdown, setShowUserDropdown] = useState(false);
  const [hiddenQaris, setHiddenQaris] = useState(new Set()); // Track hidden qaris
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
    fetchQaris();
  }, []);

  const fetchQaris = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

      const response = await fetch(`${API_URL}/api/auth/users/Qari`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        const data = await response.json();
        const qarisData = data.data?.users || [];

        // Format the qaris data
        const formattedQaris = qarisData.map((qari, index) => ({
          id: qari.user_id || qari.id || index + 1,
          name: qari.full_name || 'Unknown Name',
          avatar: qari.full_name?.charAt(0)?.toUpperCase() || 'Q',
          speciality: qari.speciality || qari.qari_specialization || 'N/A',
          memberSince: qari.created_at ? formatDate(qari.created_at) : 'N/A',
          earned: '0.00', // Placeholder as backend might not have this yet
          fullData: qari
        }));

        setQaris(formattedQaris);
      } else {
        console.error('Failed to fetch qaris:', response.statusText);
        setQaris([]);
      }
    } catch (error) {
      console.error('Error fetching qaris:', error);
      setQaris([]);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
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
    return `${day} ${month} ${year} ${displayHours}.${displayMinutes} ${ampm}`;
  };

  const filteredQaris = qaris.filter(qari =>
    qari.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    qari.speciality.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const totalPages = Math.ceil(filteredQaris.length / entriesPerPage);
  const startIndex = (currentPage - 1) * entriesPerPage;
  const endIndex = startIndex + entriesPerPage;
  const currentQaris = filteredQaris.slice(startIndex, endIndex);

  const handleView = (qari) => {
    // Navigate to qari profile page
    // Use the actual user_id from the fullData if available, otherwise use id
    const qariUserId = qari.fullData?.user_id || qari.id
    console.log('AdminQari: Navigating to qari profile with ID:', qariUserId, 'qari object:', qari)
    window.location.hash = `#/admin/qari/${qariUserId}`;
  };

  const handleToggleVisibility = (qariId) => {
    setHiddenQaris(prev => {
      const newSet = new Set(prev);
      if (newSet.has(qariId)) {
        newSet.delete(qariId);
      } else {
        newSet.add(qariId);
      }
      return newSet;
    });
  };

  const handleDelete = (qari) => {
    if (window.confirm(`Are you sure you want to delete ${qari.name}?`)) {
      console.log('Delete qari:', qari);
      // TODO: Implement delete functionality
      setQaris(qaris.filter(q => q.id !== qari.id));
    }
  };

  return (
    <div className="p-4 sm:p-6 min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto">
        {/* Header Section */}
        <div className="mb-4 sm:mb-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 sm:gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-800 mb-1">Qari</h1>
            <p className="text-sm sm:text-base lg:text-lg text-gray-600">Let's learn something new today!</p>
          </div>

          <div className="flex items-center gap-2 sm:gap-4">
            {/* Search Icon */}
            <button className="p-2 rounded-lg bg-white border border-gray-200 hover:bg-gray-50 transition-colors">
              <Search className="w-5 h-5 text-gray-600" />
            </button>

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

        {/* Search Bar */}
        <div className="mb-4 sm:mb-6">
          <div className="relative">
            <Search className="absolute right-3 sm:right-4 top-1/2 transform -translate-y-1/2 w-4 h-4 sm:w-5 sm:h-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full px-3 sm:px-4 py-2 sm:py-3 pr-10 sm:pr-12 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-islamic-green bg-white text-sm sm:text-base"
            />
          </div>
        </div>

        {/* Qari Table */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full table-fixed">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-3 sm:px-4 py-3 text-left text-xs sm:text-sm font-semibold text-gray-700 w-[35%]">Qari Name</th>
                  <th className="px-3 sm:px-4 py-3 text-left text-xs sm:text-sm font-semibold text-gray-700 w-[20%]">Speciality</th>
                  <th className="px-3 sm:px-4 py-3 text-left text-xs sm:text-sm font-semibold text-gray-700 hidden md:table-cell w-[20%]">Member Since</th>
                  <th className="px-3 sm:px-4 py-3 text-left text-xs sm:text-sm font-semibold text-gray-700 w-[15%]">Earned</th>
                  <th className="px-3 sm:px-4 py-3 text-left text-xs sm:text-sm font-semibold text-gray-700 w-[10%]">Action</th>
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
                ) : currentQaris.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-12 text-center text-gray-500">
                      No qaris found
                    </td>
                  </tr>
                ) : (
                  currentQaris.map((qari) => {
                    const isHidden = hiddenQaris.has(qari.id)
                    return (
                      <tr
                        key={qari.id}
                        className={`hover:bg-gray-50 transition-colors cursor-pointer ${isHidden ? 'opacity-50 bg-gray-100' : ''}`}
                        onClick={() => !isHidden && handleView(qari)}
                      >
                        <td className="px-3 sm:px-4 py-3">
                          <div className="flex items-center gap-2 sm:gap-3">
                            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-islamic-green flex items-center justify-center text-white font-semibold text-xs sm:text-sm flex-shrink-0">
                              {qari.avatar}
                            </div>
                            <span className="text-xs sm:text-sm font-medium text-gray-800 truncate block max-w-full">{qari.name}</span>
                          </div>
                        </td>
                        <td className="px-3 sm:px-4 py-3">
                          <span className="text-xs sm:text-sm text-gray-700 truncate block max-w-full">{qari.speciality}</span>
                        </td>
                        <td className="px-3 sm:px-4 py-3 hidden md:table-cell">
                          <span className="text-xs sm:text-sm text-gray-700 truncate block max-w-full">{qari.memberSince}</span>
                        </td>
                        <td className="px-3 sm:px-4 py-3">
                          <span className="text-xs sm:text-sm font-medium text-gray-800 truncate block max-w-full">${qari.earned}</span>
                        </td>
                        <td className="px-3 sm:px-4 py-3" onClick={(e) => e.stopPropagation()}>
                          <div className="flex items-center gap-2 sm:gap-3">
                            <button
                              onClick={(e) => {
                                e.stopPropagation()
                                handleToggleVisibility(qari.id)
                              }}
                              className={`p-1.5 sm:p-2 rounded-lg transition-colors ${hiddenQaris.has(qari.id)
                                ? 'text-gray-400 hover:bg-gray-50'
                                : 'text-blue-600 hover:bg-blue-50'
                                }`}
                              title={hiddenQaris.has(qari.id) ? "Show" : "Hide"}
                            >
                              {hiddenQaris.has(qari.id) ? (
                                <EyeOff className="w-3 h-3 sm:w-4 sm:h-4" />
                              ) : (
                                <Eye className="w-3 h-3 sm:w-4 sm:h-4" />
                              )}
                            </button>
                            <button
                              onClick={() => handleDelete(qari)}
                              className="p-1.5 sm:p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                              title="Delete"
                            >
                              <Trash2 className="w-3 h-3 sm:w-4 sm:h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="px-6 py-4 border-t border-gray-200 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="text-sm text-gray-600">
              Showing {startIndex + 1} to {Math.min(endIndex, filteredQaris.length)} of {filteredQaris.length} entries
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


import { useState, useEffect } from 'react';
import { Users, Search, Filter, Eye, Star } from 'lucide-react';
import RoleGuard from './RoleGuard';
import { USER_ROLES } from '../utils/roleUtils';


function StudentsManagement() {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [showStudentModal, setShowStudentModal] = useState(false);

  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

  useEffect(() => {
    fetchStudents();
  }, []);

  const fetchStudents = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_URL}/api/auth/users/Student`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        console.log('Students data from API:', data);
        setStudents(data.data?.users || []);
      } else {
        console.error('Failed to fetch students:', response.status, response.statusText);
        const errorData = await response.json().catch(() => ({}));
        console.error('Error details:', errorData);
      }
    } catch (error) {
      console.error('Error fetching students:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredStudents = students.filter(student => {
    const matchesSearch = student.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         student.email?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFilter = filterStatus === 'all' || student.status === filterStatus;
    return matchesSearch && matchesFilter;
  });

  const handleViewStudent = (student) => {
    setSelectedStudent(student);
    setShowStudentModal(true);
  };


  if (loading) {
    return (
      <main className="p-8">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-islamic-green"></div>
        </div>
      </main>
    );
  }

  return (
    <main className="p-8">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-gray-800 mb-2">Students Management</h1>
            <p className="text-gray-600">Manage and interact with your students</p>
          </div>
          <div className="flex items-center gap-4">
            <div className="bg-white rounded-lg px-4 py-2 border border-gray-200">
              <span className="text-sm text-gray-600">Total Students: </span>
              <span className="font-semibold text-islamic-green">{students.length}</span>
            </div>
          </div>
        </div>

        {/* Search and Filter */}
        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200 mb-6">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
              <input
                type="text"
                placeholder="Search students by name or email..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-islamic-green focus:border-transparent"
              />
            </div>
            <div className="flex items-center gap-2">
              <Filter className="text-gray-400" size={20} />
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-islamic-green focus:border-transparent"
              >
                <option value="all">All Students</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="pending">Pending</option>
              </select>
            </div>
          </div>
        </div>

        {/* Students Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredStudents.map((student) => (
            <div key={student.user_id} className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-islamic-green/10 flex items-center justify-center">
                    <Users className="text-islamic-green" size={24} />
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-800">{student.full_name}</h3>
                    <p className="text-sm text-gray-600">{student.email}</p>
                  </div>
                </div>
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                  student.status === 'active' ? 'bg-green-100 text-green-800' :
                  student.status === 'inactive' ? 'bg-gray-100 text-gray-800' :
                  'bg-yellow-100 text-yellow-800'
                }`}>
                  {student.status || 'Active'}
                </span>
              </div>

              <div className="space-y-2 mb-4">
                {student.country && (
                  <p className="text-sm text-gray-600">
                    <span className="font-medium">Location:</span> {student.country}
                    {student.city && `, ${student.city}`}
                  </p>
                )}
                {student.phone_no && (
                  <p className="text-sm text-gray-600">
                    <span className="font-medium">Phone:</span> {student.phone_no}
                  </p>
                )}
                {student.learning_goal && (
                  <p className="text-sm text-gray-600">
                    <span className="font-medium">Goal:</span> {student.learning_goal}
                  </p>
                )}
              </div>

              <div className="flex justify-center">
                <button
                  onClick={() => handleViewStudent(student)}
                  className="flex items-center justify-center gap-2 px-6 py-2 bg-islamic-green text-white rounded-lg hover:bg-islamic-green/90 transition-colors"
                >
                  <Eye size={16} />
                  View
                </button>
              </div>
            </div>
          ))}
        </div>

        {filteredStudents.length === 0 && (
          <div className="text-center py-12">
            <Users className="mx-auto text-gray-400 mb-4" size={48} />
            <h3 className="text-lg font-medium text-gray-600 mb-2">No students found</h3>
            <p className="text-gray-500">
              {searchTerm || filterStatus !== 'all' 
                ? 'Try adjusting your search or filter criteria'
                : 'You don\'t have any students assigned yet'
              }
            </p>
          </div>
        )}
      </div>

      {/* Student Detail Modal */}
      {showStudentModal && selectedStudent && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold text-gray-800">Student Details</h2>
                <button
                  onClick={() => setShowStudentModal(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  ✕
                </button>
              </div>

              <div className="space-y-6">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-full bg-islamic-green/10 flex items-center justify-center">
                    <Users className="text-islamic-green" size={32} />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-gray-800">{selectedStudent.full_name}</h3>
                    <p className="text-gray-600">{selectedStudent.email}</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {selectedStudent.country && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Location</label>
                      <p className="text-gray-900">{selectedStudent.country}{selectedStudent.city && `, ${selectedStudent.city}`}</p>
                    </div>
                  )}
                  {selectedStudent.phone_no && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
                      <p className="text-gray-900">{selectedStudent.phone_no}</p>
                    </div>
                  )}
                  {selectedStudent.guardian_name && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Guardian</label>
                      <p className="text-gray-900">{selectedStudent.guardian_name}</p>
                    </div>
                  )}
                  {selectedStudent.guardian_phone && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Guardian Phone</label>
                      <p className="text-gray-900">{selectedStudent.guardian_phone}</p>
                    </div>
                  )}
                </div>

                {selectedStudent.learning_goal && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Learning Goal</label>
                    <p className="text-gray-900">{selectedStudent.learning_goal}</p>
                  </div>
                )}

              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

// Export with role guard - only qaris and admins can access this component
export default function StudentsManagementWithGuard() {
  return (
    <RoleGuard 
      allowedRoles={[USER_ROLES.QARI, USER_ROLES.ADMIN]}
      fallback={<div className="p-8 text-center text-gray-500">This page is only available for Qaris and Admins.</div>}
    >
      <StudentsManagement />
    </RoleGuard>
  );
}

import { useState, useEffect } from 'react';
import RoleGuard from './RoleGuard';
import { USER_ROLES } from '../utils/roleUtils';
// Sidebar is provided by the portal layout; do not render it here

function SettingsPage() {
  const [activeSection, setActiveSection] = useState('Settings');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const storedUser = (() => {
    try { return JSON.parse(localStorage.getItem('user') || '{}') } catch { return {} }
  })()
  const [formData, setFormData] = useState({
    name: storedUser?.name || '',
    email: storedUser?.email || '',
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [profileImage, setProfileImage] = useState(null)
  const [profileImagePreview, setProfileImagePreview] = useState(null)

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleProfileImageChange = async (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setProfileImage(file);
      // Show preview immediately
      const reader = new FileReader();
      reader.onloadend = () => {
        setProfileImagePreview(reader.result);
      };
      reader.readAsDataURL(file);

      // Upload immediately
      try {
        setError('')
        setMessage('')
        const token = localStorage.getItem('token')
        if (!token) return
        
        const formData = new FormData()
        formData.append('profileImage', file)
        
        const res = await fetch(`${API_URL}/api/auth/profile-image`, {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${token}` },
          body: formData
        })
        
        const data = await res.json().catch(() => ({}))
        if (res.ok && data?.success) {
          setMessage('Profile image uploaded successfully')
          // Update stored user with new image URL
          const current = JSON.parse(localStorage.getItem('user') || '{}')
          const newUser = { 
            ...current, 
            avatarUrl: data.data.profileImageUrl,
            avatar: `${API_URL}${data.data.profileImageUrl}`
          }
          localStorage.setItem('user', JSON.stringify(newUser))
          // Update preview with the new URL
          setProfileImagePreview(`${API_URL}${data.data.profileImageUrl}`)
          // Notify topbar to refresh
          window.dispatchEvent(new Event('profileImageUpdated'))
        } else {
          setError(data?.message || 'Failed to upload profile image')
        }
      } catch (err) {
        setError('Network error uploading profile image')
      }
    }
  };

  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000'
  const [userId, setUserId] = useState(null)

  // Load profile image on mount
  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const token = localStorage.getItem('token')
        if (!token) return
        const res = await fetch(`${API_URL}/api/auth/profile`, {
          headers: { 'Authorization': `Bearer ${token}` }
        })
        const data = await res.json().catch(() => ({}))
        if (res.ok && data?.success && data?.data?.user) {
          const u = data.data.user
          setUserId(u.id)
          
          // Set profile image preview if available
          if (u.profileImageUrl) {
            setProfileImagePreview(`${API_URL}${u.profileImageUrl}`)
          } else if (u.profileImagePath) {
            setProfileImagePreview(`${API_URL}/api/auth/profile-image/${u.id}`)
          }
        }
      } catch (_) {}
    }
    fetchProfile()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleProfileUpdate = async (e) => {
    e.preventDefault();
    setMessage('')
    setError('')
    setLoading(true)
    try {
      const token = localStorage.getItem('token')
      const res = await fetch(`${API_URL}/api/auth/profile`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ name: formData.name, userType: storedUser?.role === 'student' ? 'Student' : 'Qari' })
      })
      const data = await res.json().catch(() => ({}))
      if (res.ok && data?.success) {
        const updated = data.data?.user
        if (updated) {
          const newUser = { ...storedUser, name: updated.full_name || formData.name }
          localStorage.setItem('user', JSON.stringify(newUser))
        }
        setMessage('Profile updated successfully')
      } else {
        setError(data?.message || 'Failed to update profile')
      }
    } catch (err) {
      setError('Network error updating profile')
    } finally {
      setLoading(false)
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setMessage('')
    setError('')

    if (!formData.newPassword || formData.newPassword.length < 6) {
      setError('New password must be at least 6 characters')
      return
    }
    if (formData.newPassword !== formData.confirmPassword) {
      setError('Passwords do not match')
      return
    }

    setLoading(true)
    try {
      const token = localStorage.getItem('token')
      const res = await fetch(`${API_URL}/api/auth/change-password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ currentPassword: formData.currentPassword, newPassword: formData.newPassword })
      })
      const data = await res.json().catch(() => ({}))
      if (res.ok && data?.success) {
        setMessage('Password updated successfully')
        setFormData(prev => ({ ...prev, currentPassword: '', newPassword: '', confirmPassword: '' }))
      } else {
        setError(data?.message || 'Failed to update password')
      }
    } catch (err) {
      setError('Network error updating password')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="pt-6 px-8">
      <div>
        <h1 className="text-2xl font-bold text-gray-800 mb-2">Student Settings</h1>
        <p className="text-gray-600 mb-8">List 5 Main Launching (save today)</p>
        
        {message && (
          <div className="mb-4 p-3 bg-green-500/20 border border-green-500/30 rounded-lg text-green-800 text-sm">
            {message}
          </div>
        )}
        {error && (
          <div className="mb-4 p-3 bg-red-500/20 border border-red-500/30 rounded-lg text-red-800 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleProfileUpdate} className="space-y-8">
          {/* Profile Information Section */}
          <section className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
              <h2 className="text-lg font-semibold text-gray-800 mb-4">Profile Information</h2>
              
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                  <div className="flex-1">
                    <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
                    <input
                      type="text"
                      name="name"
                      value={formData.name}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-islamic-green focus:border-transparent"
                    />
                  </div>
                  
                  <div className="flex-1">
                    <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                    <input
                      type="email"
                      name="email"
                      value={formData.email}
                      disabled
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-100 text-gray-600"
                    />
                  </div>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Image</label>
                  <div className="flex items-center gap-4">
                    <div className="w-16 h-16 rounded-full bg-gray-200 flex items-center justify-center text-gray-500 overflow-hidden">
                      {profileImagePreview || storedUser?.avatar || storedUser?.avatarUrl || (userId ? `${API_URL}/api/auth/profile-image/${userId}` : '') ? (
                        <img
                          src={profileImagePreview || storedUser?.avatar || storedUser?.avatarUrl || (userId ? `${API_URL}/api/auth/profile-image/${userId}` : '')}
                          alt="Profile"
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            e.target.style.display = 'none'
                            e.target.nextElementSibling.style.display = 'block'
                          }}
                        />
                      ) : null}
                      {!(profileImagePreview || storedUser?.avatar || storedUser?.avatarUrl || (userId ? `${API_URL}/api/auth/profile-image/${userId}` : '')) && (
                        <span className="text-sm">Image</span>
                      )}
                    </div>
                    <label 
                      htmlFor="student-profile-image-upload"
                      className="px-4 py-2 bg-islamic-green text-white rounded-lg hover:bg-islamic-green/90 transition-colors cursor-pointer"
                    >
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleProfileImageChange}
                        className="hidden"
                        id="student-profile-image-upload"
                      />
                      Change Image here
                    </label>
                  </div>
                </div>
                
                <div className="flex items-center gap-2">
                  <input 
                    type="checkbox" 
                    id="show-profile" 
                    className="w-4 h-4 text-islamic-green rounded focus:ring-islamic-green"
                  />
                  <label htmlFor="show-profile" className="text-sm text-gray-700">
                    Show
                  </label>
                </div>
              </div>
            </section>
            
            {/* Change Password Section */}
            <section className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
              <h2 className="text-lg font-semibold text-gray-800 mb-4">Change Your Password</h2>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Current password</label>
                  <input
                    type="password"
                    name="currentPassword"
                    value={formData.currentPassword}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-islamic-green focus:border-transparent"
                    placeholder="Enter current password"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">New password</label>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      name="newPassword"
                      value={formData.newPassword}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-islamic-green focus:border-transparent pr-10"
                      placeholder="Enter new password"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-gray-700"
                    >
                      {showPassword ? "Hide" : "Show"}
                    </button>
                  </div>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Confirm password</label>
                  <div className="relative">
                    <input
                      type={showConfirmPassword ? "text" : "password"}
                      name="confirmPassword"
                      value={formData.confirmPassword}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-islamic-green focus:border-transparent pr-10"
                      placeholder="Confirm new password"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-gray-700"
                    >
                      {showConfirmPassword ? "Hide" : "Show"}
                    </button>
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleChangePassword}
                    disabled={loading}
                    className={`px-6 py-2 rounded-lg font-medium text-white ${loading ? 'bg-gray-400' : 'bg-islamic-green hover:bg-islamic-green/90'}`}
                  >
                    {loading ? 'Updating...' : 'Update Password'}
                  </button>
                </div>
              </div>
            </section>
            
            {/* Payment Method Section */}
            <section className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
              <h2 className="text-lg font-semibold text-gray-800 mb-4">Payment Method</h2>
              
              <div className="flex items-center justify-between p-4 border border-gray-300 rounded-lg">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-6 bg-gray-200 rounded flex items-center justify-center">
                    <span className="text-xs font-medium">••••</span>
                  </div>
                  <span className="text-gray-700">...... 123</span>
                </div>
                <button 
                  type="button"
                  className="text-islamic-green hover:text-islamic-green/80 font-medium"
                >
                  Change
                </button>
              </div>
            </section>
            
            {/* Save Button */}
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={loading}
                className={`px-6 py-2 rounded-lg font-medium text-white ${loading ? 'bg-gray-400' : 'bg-islamic-green hover:bg-islamic-green/90'}`}
              >
                {loading ? 'Updating...' : 'Update Profile'}
              </button>
            </div>
          </form>
        </div>
    </main>
  );
}

// Export with role guard - only students can access this component
export default function StudentSettings() {
  return (
    <RoleGuard 
      allowedRoles={[USER_ROLES.STUDENT]}
      fallback={<div className="p-8 text-center text-gray-500">This page is only available for students.</div>}
    >
      <SettingsPage />
    </RoleGuard>
  );
}
import { useState, useEffect } from 'react';
import { getUserData, USER_ROLES } from '../utils/roleUtils';
import RoleGuard from './RoleGuard';
import QariTopBar from './QariTopBar';

function QariSettings() {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  
  const storedUser = getUserData() || {}
  const [formData, setFormData] = useState({
    name: storedUser?.name || '',
    email: storedUser?.email || '',
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
    // Qari core fields persisted by backend
    country: '',
    city: '',
    address: '',
    phoneNumber: '',
    dateOfBirth: '',
    bio: '',
    monthlyFee: '',
    certificatePath: '',
    // Extra persisted fields
    specialization: '',
    experience: '',
    languages: '',
    teachingStyle: '',
    availability: '',
    hourlyRate: '',
    gender: '',
    calendlyUrl: ''
  });

  const [certificateFile, setCertificateFile] = useState(null)
  const [profileImage, setProfileImage] = useState(null)
  const [profileImagePreview, setProfileImagePreview] = useState(null)
  const [userId, setUserId] = useState(null)
  const [certificateImageError, setCertificateImageError] = useState(false)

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

  const formatDateForDisplay = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    const day = date.getDate();
    const month = date.toLocaleString('default', { month: 'short' });
    const year = date.getFullYear();
    return `${day} ${month} ${year}`;
  };

  const formatDateForInput = (dateString) => {
    if (!dateString) return '';
    // If it's already in YYYY-MM-DD format, return as is
    if (dateString.match(/^\d{4}-\d{2}-\d{2}$/)) return dateString;
    // Otherwise try to parse and format
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return '';
    return date.toISOString().split('T')[0];
  };

  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000'

  // Prefill from profile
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
          const q = u.qariDetails || {}
          setUserId(u.id)
          
          // Set profile image preview if available
          if (u.profileImageUrl) {
            setProfileImagePreview(`${API_URL}${u.profileImageUrl}`)
          } else if (u.profileImagePath) {
            setProfileImagePreview(`${API_URL}/api/auth/profile-image/${u.id}`)
          }
          
          setFormData(prev => ({
            ...prev,
            name: u.name || prev.name,
            email: u.email || prev.email,
            country: q.country || '',
            city: q.city || '',
            address: q.address || '',
            phoneNumber: q.phoneNumber || '',
            dateOfBirth: q.dateOfBirth || '',
            bio: q.bio || '',
            monthlyFee: q.monthlyFee ?? '',
            certificatePath: q.certificatePath || '',
            specialization: q.specialization || '',
            experience: q.experience ?? '',
            languages: q.languages || '',
            teachingStyle: q.teachingStyle || '',
            availability: q.availability || '',
            hourlyRate: q.hourlyRate ?? '',
            gender: q.gender || '',
            calendlyUrl: q.calendlyUrl || ''
          }))
        }
      } catch (_) {}
    }
    fetchProfile()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleCertificateUpload = async () => {
    try {
      setError('')
      setMessage('')
      const token = localStorage.getItem('token')
      if (!token || !certificateFile) return
      const fd = new FormData()
      fd.append('certificate', certificateFile)
      const res = await fetch(`${API_URL}/api/auth/qari-certificate`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
        body: fd
      })
      const data = await res.json().catch(() => ({}))
      if (res.ok && data?.success) {
        const p = data?.data?.qariDetails?.certificate_path || ''
        setFormData(prev => ({ ...prev, certificatePath: p }))
        setCertificateImageError(false)
        setMessage('Certificate uploaded')
      } else {
        setError(data?.message || 'Certificate upload failed')
      }
    } catch {
      setError('Network error uploading certificate')
    }
  }

  const handleProfileUpdate = async (e) => {
    e.preventDefault();
    setMessage('')
    setError('')
    setLoading(true)
    try {
      const token = localStorage.getItem('token')

      // 1) Ensure role/name updated
      await fetch(`${API_URL}/api/auth/profile`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ name: formData.name, userType: 'Qari' })
      }).catch(() => null)

      // 2) Update qari details (including extra fields)
      const res2 = await fetch(`${API_URL}/api/auth/qari-details`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          country: formData.country,
          city: formData.city,
          address: formData.address,
          phoneNumber: formData.phoneNumber,
          dateOfBirth: formData.dateOfBirth,
          bio: formData.bio,
          monthlyFee: formData.monthlyFee === '' ? null : Number(formData.monthlyFee),
          certificatePath: formData.certificatePath || null,
          specialization: formData.specialization || null,
          experience: formData.experience === '' ? null : Number(formData.experience),
          languages: formData.languages || null,
          teachingStyle: formData.teachingStyle || null,
          availability: formData.availability || null,
          hourlyRate: formData.hourlyRate === '' ? null : Number(formData.hourlyRate),
          gender: formData.gender || null,
          calendlyUrl: formData.calendlyUrl || null
        })
      })
      const data2 = await res2.json().catch(() => ({}))
      if (res2.ok && data2?.success) {
        // Update local user store
        const current = JSON.parse(localStorage.getItem('user') || '{}')
        const newUser = { ...current, name: formData.name, role: 'qari' }
        localStorage.setItem('user', JSON.stringify(newUser))
        setMessage('Profile updated successfully')
      } else {
        setError(data2?.message || 'Failed to update qari details')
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
      // Note: Backend may require currentPassword, but UI design shows only new/confirm
      // Using empty string as fallback - backend should handle this appropriately
      const res = await fetch(`${API_URL}/api/auth/change-password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ 
          currentPassword: formData.currentPassword || '', 
          newPassword: formData.newPassword 
        })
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
        <div className="flex items-start justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-gray-800 mb-2">Settings</h1>
            <p className="text-gray-600">Let's learn something new today!</p>
          </div>
          <QariTopBar />
        </div>
        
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

        <div className="space-y-6">
          {/* Basic Information Section */}
          <section className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
            <h2 className="text-lg font-semibold text-gray-800 mb-6">Basic Information</h2>
            
            <form onSubmit={handleProfileUpdate} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#CDA434] focus:border-[#CDA434]"
                  />
                </div>
                
                <div>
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

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Phone No</label>
                  <input
                    type="text"
                    name="phoneNumber"
                    value={formData.phoneNumber}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#CDA434] focus:border-[#CDA434]"
                    placeholder="+92 123 456 7899"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">D.O.B (Date of Birth)</label>
                  <input
                    type="date"
                    name="dateOfBirth"
                    value={formatDateForInput(formData.dateOfBirth)}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#CDA434] focus:border-[#CDA434]"
                  />
                </div>
              </div>

              <div className="flex items-center gap-4">
                <div className="flex-1">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Image</label>
                  <label 
                    htmlFor="profile-image-upload"
                    className="block border-2 border-dashed border-gray-300 rounded-lg p-4 text-center cursor-pointer hover:border-[#CDA434] transition-colors"
                  >
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleProfileImageChange}
                      className="hidden"
                      id="profile-image-upload"
                    />
                    <span className="text-gray-600">Change image Here</span>
                  </label>
                </div>
                <div className="mt-6">
                  <img
                    src={profileImagePreview || storedUser?.avatar || storedUser?.avatarUrl || (userId ? `${API_URL}/api/auth/profile-image/${userId}` : '') || 'https://i.pravatar.cc/150'}
                    alt="Profile"
                    className="w-20 h-20 rounded-full object-cover border-2 border-gray-200"
                    onError={(e) => {
                      e.target.src = 'https://i.pravatar.cc/150'
                    }}
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={loading}
                  className={`px-6 py-2 rounded-lg font-medium text-white ${loading ? 'bg-gray-400' : 'bg-islamic-green hover:bg-islamic-green/90'}`}
                >
                  {loading ? 'Saving...' : 'Save'}
                </button>
              </div>
            </form>
          </section>

          {/* Additional Information Section */}
          <section className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
            <h2 className="text-lg font-semibold text-gray-800 mb-6">Additional Information</h2>
            
            <form onSubmit={handleProfileUpdate} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">About you</label>
                <textarea
                  name="bio"
                  value={formData.bio}
                  onChange={handleInputChange}
                  rows="4"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#CDA434] focus:border-[#CDA434]"
                  placeholder="Type here"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Speciality</label>
                  <input
                    type="text"
                    name="specialization"
                    value={formData.specialization}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#CDA434] focus:border-[#CDA434]"
                    placeholder="Type here"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Country</label>
                  <input
                    type="text"
                    name="country"
                    value={formData.country}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#CDA434] focus:border-[#CDA434]"
                    placeholder="Type here"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">City</label>
                  <input
                    type="text"
                    name="city"
                    value={formData.city}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#CDA434] focus:border-[#CDA434]"
                    placeholder="Type here"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Address</label>
                  <input
                    type="text"
                    name="address"
                    value={formData.address}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#CDA434] focus:border-[#CDA434]"
                    placeholder="Type here"
                  />
                </div>
              </div>
            </form>
          </section>

          {/* Upload Certificates Section */}
          <section className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-semibold text-gray-800">Upload Certificates</h2>
              <button
                type="button"
                onClick={handleCertificateUpload}
                disabled={!certificateFile || loading}
                className={`px-6 py-2 rounded-lg font-medium text-white ${!certificateFile || loading ? 'bg-gray-400 cursor-not-allowed' : 'bg-islamic-green hover:bg-islamic-green/90'}`}
              >
                {loading ? 'Saving...' : 'Save'}
              </button>
            </div>
            
            <div className="flex gap-6 items-start">
              {formData.certificatePath && (
                <div className="flex-shrink-0">
                  {formData.certificatePath.toLowerCase().endsWith('.pdf') ? (
                    <div className="w-48 h-32 bg-white border border-gray-200 rounded-lg p-2 shadow-sm">
                      <div className="w-full h-full bg-gradient-to-b from-green-50 to-white rounded border border-gray-100 flex flex-col items-center justify-center text-center p-2">
                        <div className="w-full h-1 bg-islamic-green mb-2"></div>
                        <div className="text-xs font-semibold text-gray-700 mb-1">CERTIFICATE OF COMPLETION</div>
                        <div className="text-sm font-bold text-gray-800">{formData.name || 'Certificate'}</div>
                        <div className="text-[10px] text-gray-500 mt-1">PDF Certificate</div>
                      </div>
                    </div>
                  ) : certificateImageError ? (
                    <div className="w-48 h-32 bg-white border border-gray-200 rounded-lg p-2 shadow-sm">
                      <div className="w-full h-full bg-gradient-to-b from-green-50 to-white rounded border border-gray-100 flex flex-col items-center justify-center text-center p-2">
                        <div className="w-full h-1 bg-islamic-green mb-2"></div>
                        <div className="text-xs font-semibold text-gray-700 mb-1">CERTIFICATE</div>
                        <div className="text-sm font-bold text-gray-800">{formData.name || 'Certificate'}</div>
                      </div>
                    </div>
                  ) : (
                    <div className="w-48 h-32 border border-gray-200 rounded-lg shadow-sm overflow-hidden bg-white">
                      <img
                        src={userId ? `${API_URL}/api/auth/certificate/${userId}` : ''}
                        alt="Certificate"
                        className="w-full h-full object-contain"
                        onError={() => setCertificateImageError(true)}
                      />
                    </div>
                  )}
                </div>
              )}
              
              <div className="flex-1">
                <label 
                  htmlFor="certificate-upload"
                  className="block border-2 border-dashed border-gray-300 rounded-lg p-8 text-center cursor-pointer hover:border-[#CDA434] transition-colors"
                >
                  <input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png"
                    onChange={(e) => setCertificateFile(e.target.files?.[0] || null)}
                    className="hidden"
                    id="certificate-upload"
                  />
                  <span className="text-gray-600">Upload file here</span>
                </label>
                {certificateFile && (
                  <div className="mt-2 text-sm text-gray-600">
                    Selected: <span className="font-medium">{certificateFile.name}</span>
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* Change Your Password Section */}
          <section className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
            <h2 className="text-lg font-semibold text-gray-800 mb-6">Change Your Password</h2>
            
            <form onSubmit={handleChangePassword} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Create password</label>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      name="newPassword"
                      value={formData.newPassword}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#CDA434] focus:border-[#CDA434] pr-16"
                      placeholder="Password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-600 hover:text-gray-800 text-sm font-medium"
                    >
                      Show
                    </button>
                  </div>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Confirm Password</label>
                  <div className="relative">
                    <input
                      type={showConfirmPassword ? "text" : "password"}
                      name="confirmPassword"
                      value={formData.confirmPassword}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#CDA434] focus:border-[#CDA434] pr-16"
                      placeholder="Confirm Password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-600 hover:text-gray-800 text-sm font-medium"
                    >
                      Show
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={loading}
                  className={`px-6 py-2 rounded-lg font-medium text-white ${loading ? 'bg-gray-400' : 'bg-islamic-green hover:bg-islamic-green/90'}`}
                >
                  {loading ? 'Saving...' : 'Save'}
                </button>
              </div>
            </form>
          </section>
        </div>
      </div>
    </main>
  );
}

// Export with role guard - only qaris can access this component
export default function QariSettingsWithGuard() {
  return (
    <RoleGuard 
      allowedRoles={[USER_ROLES.QARI, USER_ROLES.ADMIN]}
      fallback={<div className="p-8 text-center text-gray-500">This page is only available for Qaris and Admins.</div>}
    >
      <QariSettings />
    </RoleGuard>
  );
}

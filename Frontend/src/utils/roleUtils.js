// Role-based access control utilities

export const USER_ROLES = {
  STUDENT: 'student',
  QARI: 'qari',
  ADMIN: 'admin'
}

export const ROLE_PERMISSIONS = {
  [USER_ROLES.STUDENT]: {
    canAccessSettings: true,
    canAccessQuran: true,
    canAccessResources: true,
    canAccessCalendar: true,
    canAccessOverview: true,
    canManageStudents: true,
    canManageQaris: false,
    canAccessAdminPanel: false
  },
  [USER_ROLES.QARI]: {
    canAccessSettings: true,
    canAccessQuran: true,
    canAccessResources: true,
    canAccessCalendar: true,
    canAccessOverview: true,
    canManageStudents: true,
    canManageQaris: false,
    canAccessAdminPanel: false
  },
  [USER_ROLES.ADMIN]: {
    canAccessSettings: true,
    canAccessQuran: true,
    canAccessResources: true,
    canAccessCalendar: true,
    canAccessOverview: true,
    canManageStudents: true,
    canManageQaris: true,
    canAccessAdminPanel: true
  }
}

/**
 * Get user role from localStorage
 * @returns {string|null} User role or null if not found
 */
export const getUserRole = () => {
  try {
    const user = JSON.parse(localStorage.getItem('user') || '{}')
    return user.role || null
  } catch {
    return null
  }
}

/**
 * Check if user has specific permission
 * @param {string} permission - Permission to check
 * @param {string} role - User role (optional, will get from localStorage if not provided)
 * @returns {boolean} Whether user has permission
 */
export const hasPermission = (permission, role = null) => {
  const userRole = role || getUserRole()
  if (!userRole || !ROLE_PERMISSIONS[userRole]) {
    return false
  }
  return ROLE_PERMISSIONS[userRole][permission] || false
}

/**
 * Check if user is authenticated
 * @returns {boolean} Whether user is authenticated
 */
export const isAuthenticated = () => {
  return !!localStorage.getItem('token')
}

/**
 * Get user data from localStorage
 * @returns {object|null} User data or null if not found
 */
export const getUserData = () => {
  try {
    const userData = JSON.parse(localStorage.getItem('user') || '{}')
    
    // If user data is empty but we have a token, try to extract user info from token
    if (!userData || Object.keys(userData).length === 0) {
      const token = localStorage.getItem('token')
      if (token) {
        try {
          // Decode JWT token to get user info (without verification for frontend use)
          const payload = JSON.parse(atob(token.split('.')[1]))
          console.log('roleUtils: Extracted user from token:', payload)
          
          // Create a temporary user object from token
          const userFromToken = {
            id: payload.userId,
            email: payload.email,
            role: payload.role,
            name: payload.name || payload.email?.split('@')[0] || 'User'
          }
          
          // Store this temporary user data in localStorage
          localStorage.setItem('user', JSON.stringify(userFromToken))
          console.log('roleUtils: Stored user from token:', userFromToken)
          
          return userFromToken
        } catch (error) {
          console.error('roleUtils: Error decoding token:', error)
        }
      }
    }
    
    return userData
  } catch {
    return null
  }
}

/**
 * Check if current user is student
 * @returns {boolean} Whether user is student
 */
export const isStudent = () => {
  return getUserRole() === USER_ROLES.STUDENT
}

/**
 * Check if current user is qari
 * @returns {boolean} Whether user is qari
 */
export const isQari = () => {
  return getUserRole() === USER_ROLES.QARI
}

/**
 * Check if current user is admin
 * @returns {boolean} Whether user is admin
 */
export const isAdmin = () => {
  return getUserRole() === USER_ROLES.ADMIN
}

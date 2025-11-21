// frontend-admin/src/utils/roleUtils.js
export const USER_ROLES = {
  STUDENT: 'student',
  QARI: 'qari',
  ADMIN: 'admin'
}

export const isAuthenticated = () => {
  const token = localStorage.getItem('token')
  const user = localStorage.getItem('user')
  return !!(token && user)
}

export const getUserRole = () => {
  try {
    const userData = localStorage.getItem('user')
    if (userData) {
      const user = JSON.parse(userData)
      return user.role
    }

    // Fallback: check token payload
    const token = localStorage.getItem('token')
    if (token) {
      const payload = JSON.parse(atob(token.split('.')[1]))
      return payload.role
    }

    return null
  } catch (error) {
    console.error('Error getting user role:', error)
    return null
  }
}

export const isAdmin = () => {
  const role = getUserRole()
  return role === USER_ROLES.ADMIN
}

export const getUserData = () => {
  try {
    const userData = localStorage.getItem('user')
    return userData ? JSON.parse(userData) : null
  } catch (error) {
    console.error('Error getting user data:', error)
    return null
  }
}
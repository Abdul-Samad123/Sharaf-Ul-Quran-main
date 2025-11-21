import { useEffect, useState } from 'react'
import { USER_ROLES } from '../utils/roleUtils'

export function useUserInfo() {
  const [role, setRole] = useState('')
  const [userInfo, setUserInfo] = useState(null)

  useEffect(() => {
    let userRole = localStorage.getItem('userRole')
    const possibleRoleKeys = ['userRole', 'role', 'user_role', 'userType', 'user_type']
    for (const key of possibleRoleKeys) {
      const stored = localStorage.getItem(key)
      if (stored) {
        userRole = stored
        break
      }
    }

    let user = null
    const possibleKeys = ['userInfo', 'user', 'currentUser', 'authUser']
    for (const key of possibleKeys) {
      const stored = localStorage.getItem(key)
      if (stored) {
        try {
          const parsed = JSON.parse(stored)
          if (parsed && (parsed.role || parsed.userType || parsed.user_type)) {
            user = parsed
            if (!userRole) {
              userRole = parsed.role || parsed.userType || parsed.user_type
            }
            break
          }
        } catch {
          // ignore parse errors
        }
      }
    }

    if (!user) {
      user = {
        id: localStorage.getItem('userId') || localStorage.getItem('id') || localStorage.getItem('user_id'),
        name: localStorage.getItem('userName') || localStorage.getItem('name'),
        email: localStorage.getItem('userEmail') || localStorage.getItem('email'),
        role: userRole
      }
    }

    const token = localStorage.getItem('token')
    if (token && !userRole) {
      userRole = USER_ROLES.STUDENT
    }

    setRole(userRole)
    setUserInfo(user)
  }, [])

  return { role, userInfo }
}



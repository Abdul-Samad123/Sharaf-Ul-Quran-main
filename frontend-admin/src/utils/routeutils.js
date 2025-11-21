// frontend-admin/src/utils/routeUtils.js
export const ADMIN_ROUTES = {
    OVERVIEW: '#/admin',
    APPOINTMENTS: '#/admin/appointments',
    QARI: '#/admin/qari',
    STUDENTS: '#/admin/students',
    TRANSACTIONS: '#/admin/transactions',
    SETTINGS: '#/admin/settings'
  }
  
  export const getCurrentAdminPage = (route) => {
    const routeMap = {
      '#/': 'Overview',
      '#/admin': 'Overview',
      '#/admin/appointments': 'Appointments',
      '#/admin/qari': 'Qari',
      '#/admin/students': 'Students',
      '#/admin/transactions': 'Transactions',
      '#/admin/settings': 'Settings'
    }
    
    return routeMap[route] || 'Overview'
  }
  
  export const navigateToAdminRoute = (page) => {
    const routeMap = {
      'Overview': ADMIN_ROUTES.OVERVIEW,
      'Appointments': ADMIN_ROUTES.APPOINTMENTS,
      'Qari': ADMIN_ROUTES.QARI,
      'Students': ADMIN_ROUTES.STUDENTS,
      'Transactions': ADMIN_ROUTES.TRANSACTIONS,
      'Settings': ADMIN_ROUTES.SETTINGS
    }
    
    if (routeMap[page]) {
      window.location.hash = routeMap[page]
    }
  }
  
  export const isQariProfileRoute = (route) => {
    return route.match(/^#\/admin\/qari\/(\d+)$/)
  }
  
  export const getQariIdFromRoute = (route) => {
    const match = route.match(/^#\/admin\/qari\/(\d+)$/)
    return match ? match[1] : null
  }
import { hasPermission, getUserRole } from '../utils/roleUtils';

/**
 * RoleGuard component - Controls access to components based on user roles
 * @param {Object} props
 * @param {React.ReactNode} props.children - Component to render if access is allowed
 * @param {string|Array} props.allowedRoles - Role(s) that can access this component
 * @param {string} props.permission - Specific permission required
 * @param {React.ReactNode} props.fallback - Component to render if access is denied
 * @param {boolean} props.requireAuth - Whether user must be authenticated
 */
export default function RoleGuard({ 
  children, 
  allowedRoles = [], 
  permission = null, 
  fallback = null, 
  requireAuth = true 
}) {
  const userRole = getUserRole();
  
  // If requireAuth is true and user is not authenticated, show fallback
  if (requireAuth && !userRole) {
    return fallback || <div className="p-8 text-center text-gray-500">Please log in to access this content.</div>;
  }

  // If specific permission is required, check it
  if (permission && !hasPermission(permission)) {
    return fallback || <div className="p-8 text-center text-gray-500">You don't have permission to access this content.</div>;
  }

  // If allowedRoles is specified, check if user role is in the list
  if (allowedRoles.length > 0) {
    const rolesArray = Array.isArray(allowedRoles) ? allowedRoles : [allowedRoles];
    if (!rolesArray.includes(userRole)) {
      return fallback || <div className="p-8 text-center text-gray-500">Access denied. This content is not available for your role.</div>;
    }
  }

  // If all checks pass, render children
  return children;
}

/**
 * Higher-order component for role-based access control
 * @param {React.Component} WrappedComponent - Component to wrap
 * @param {Object} accessConfig - Access configuration
 */
export function withRoleGuard(WrappedComponent, accessConfig = {}) {
  return function RoleGuardedComponent(props) {
    return (
      <RoleGuard {...accessConfig}>
        <WrappedComponent {...props} />
      </RoleGuard>
    );
  };
}

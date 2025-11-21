# Role-Based Access Control (RBAC) System

This document describes the role-based access control system implemented in the Sharif ul Quran application.

## Overview

The application now supports role-based access control with three main user roles:
- **Student**: Can access learning content, settings, and basic features
- **Qari**: Can access teaching features, student management, and advanced settings
- **Admin**: Can access all features including administrative functions

## User Roles

### Student Role
- **Access**: Overview, Quran, Resources, Calendar, Settings
- **Permissions**: 
  - Can access student-specific settings
  - Can view learning content
  - Can manage their own profile
  - Cannot access student management or admin features

### Qari Role
- **Access**: Overview, Quran, Resources, Calendar, Students, Settings
- **Permissions**:
  - Can access all student features
  - Can manage students assigned to them
  - Can access qari-specific settings with professional information
  - Can view student details and interact with them
  - Cannot access admin panel or manage other qaris

### Admin Role
- **Access**: Overview, Quran, Resources, Calendar, Students, Qaris, Admin Panel, Settings
- **Permissions**:
  - Can access all features
  - Can manage all users (students and qaris)
  - Can access administrative functions
  - Can view platform-wide statistics and settings

## Implementation Details

### 1. Role Utilities (`src/utils/roleUtils.js`)

Contains utility functions for role management:
- `getUserRole()`: Gets current user's role from localStorage
- `hasPermission(permission, role)`: Checks if user has specific permission
- `isAuthenticated()`: Checks if user is logged in
- `getUserData()`: Gets user data from localStorage
- `isStudent()`, `isQari()`, `isAdmin()`: Role-specific helper functions

### 2. Role-Based Sidebar (`src/components/RoleBasedSidebar.jsx`)

Dynamic sidebar that shows different navigation items based on user role:
- Students see: Overview, Quran, Resources, Calendar, Settings
- Qaris see: Overview, Quran, Resources, Calendar, Students, Settings
- Admins see: Overview, Quran, Resources, Calendar, Students, Qaris, Admin Panel, Settings

### 3. Role Guard Component (`src/components/RoleGuard.jsx`)

A wrapper component that controls access to other components:
```jsx
<RoleGuard 
  allowedRoles={[USER_ROLES.STUDENT]}
  fallback={<div>Access denied</div>}
>
  <StudentOnlyComponent />
</RoleGuard>
```

### 4. Role-Specific Components

#### Student Settings (`src/components/studentsettings.jsx`)
- Wrapped with RoleGuard to only allow student access
- Contains basic profile and password management
- Student-specific features and information

#### Qari Settings (`src/components/QariSettings.jsx`)
- Wrapped with RoleGuard to allow qari and admin access
- Contains professional information fields:
  - Specialization (Tajweed, Memorization, etc.)
  - Years of experience
  - Languages spoken
  - Teaching style
  - Availability
  - Hourly rate
  - Bio

#### Students Management (`src/components/StudentsManagement.jsx`)
- Wrapped with RoleGuard to allow qari and admin access
- Allows qaris to view and manage their students
- Features:
  - Student search and filtering
  - Student detail view
  - Messaging and scheduling capabilities

#### Role-Based Overview (`src/components/RoleBasedOverview.jsx`)
- Dynamic dashboard that shows different content based on user role
- Student view: Learning progress, upcoming sessions, study time
- Qari view: Student count, session statistics, ratings
- Admin view: Platform-wide statistics and management tools

## Usage Examples

### Protecting a Component
```jsx
import RoleGuard from './components/RoleGuard';
import { USER_ROLES } from './utils/roleUtils';

function AdminOnlyComponent() {
  return (
    <RoleGuard 
      allowedRoles={[USER_ROLES.ADMIN]}
      fallback={<div>Admin access required</div>}
    >
      <div>Admin content here</div>
    </RoleGuard>
  );
}
```

### Checking Permissions
```jsx
import { hasPermission, USER_ROLES } from './utils/roleUtils';

function MyComponent() {
  const canManageStudents = hasPermission('canManageStudents');
  
  return (
    <div>
      {canManageStudents && (
        <button>Manage Students</button>
      )}
    </div>
  );
}
```

### Role-Based Navigation
```jsx
import { getUserRole, USER_ROLES } from './utils/roleUtils';

function Navigation() {
  const userRole = getUserRole();
  
  return (
    <nav>
      <a href="/overview">Overview</a>
      {userRole === USER_ROLES.QARI && (
        <a href="/students">Students</a>
      )}
      {userRole === USER_ROLES.ADMIN && (
        <a href="/admin">Admin Panel</a>
      )}
    </nav>
  );
}
```

## Security Considerations

1. **Frontend Protection**: The role-based access control is implemented on the frontend for UX purposes. Always implement proper backend validation for security.

2. **Token Validation**: User roles are stored in JWT tokens and validated on the backend.

3. **API Endpoints**: Backend API endpoints should validate user roles before allowing access to sensitive operations.

4. **Data Filtering**: Ensure that users can only access data they're authorized to see (e.g., qaris can only see their assigned students).

## Future Enhancements

1. **Granular Permissions**: Add more specific permissions beyond basic role checks
2. **Role Hierarchy**: Implement role inheritance (e.g., admin inherits qari permissions)
3. **Dynamic Roles**: Allow custom roles to be created and assigned
4. **Audit Logging**: Track role-based actions for security monitoring
5. **Role-Based API**: Implement comprehensive backend role validation

## Testing

To test the role-based access control:

1. **Login as Student**: Navigate to `#/portal` and verify only student features are visible
2. **Login as Qari**: Verify qari-specific features like student management are accessible
3. **Login as Admin**: Verify all features including admin panel are accessible
4. **Unauthorized Access**: Try accessing restricted URLs directly to verify fallback messages

## Troubleshooting

### Common Issues

1. **Role Not Detected**: Ensure user data is properly stored in localStorage after login
2. **Access Denied**: Check if the user's role is correctly set in the database
3. **Navigation Issues**: Verify RoleBasedSidebar is receiving the correct user role
4. **Component Not Rendering**: Check RoleGuard configuration and allowedRoles array

### Debug Mode

Add this to your component to debug role information:
```jsx
import { getUserRole, getUserData } from './utils/roleUtils';

function DebugInfo() {
  console.log('User Role:', getUserRole());
  console.log('User Data:', getUserData());
  return null;
}
```

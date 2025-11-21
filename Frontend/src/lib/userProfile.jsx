import React from 'react'

export function UserProfileSection({ name = 'User', role = 'Student' }) {
  const initials = String(name)
    .split(' ')
    .map(part => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  return (
    <div className="flex items-center gap-3">
      <div className="h-9 w-9 rounded-full bg-islamic-green/10 text-islamic-green flex items-center justify-center text-xs font-semibold">
        {initials || 'U'}
      </div>
      <div className="leading-tight">
        <div className="text-sm font-medium text-gray-900">{name}</div>
        <div className="text-[11px] text-gray-500">{role}</div>
      </div>
    </div>
  )
}

export default UserProfileSection



export function formatDateToYMD(date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function toLocalDateYMD(isoOrYmd) {
  if (!isoOrYmd) return ''
  if (isoOrYmd.includes('T')) {
    const d = new Date(isoOrYmd)
    return formatDateToYMD(d)
  }
  return isoOrYmd
}

export function isPastDate(date) {
  const startOfToday = new Date()
  startOfToday.setHours(0, 0, 0, 0)
  return date < startOfToday
}





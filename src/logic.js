export const START = 7 * 60
export const END = 18 * 60
export const HOUR_HEIGHT = 36

const COLORS = new Set(['peach', 'green', 'blue', 'yellow', 'purple', 'pink'])

export const uid = () => globalThis.crypto?.randomUUID?.() || String(Date.now() + Math.random())

export const clock = value => {
  const minutes = Number.isFinite(Number(value)) ? Math.max(0, Math.floor(Number(value))) : START
  return String(Math.floor(minutes / 60)).padStart(2, '0') + ':' + String(minutes % 60).padStart(2, '0')
}

export const snap = value => {
  const numeric = Number(value)
  const safe = Number.isFinite(numeric) ? numeric : START
  return Math.max(START, Math.min(END - 15, Math.round(safe / 15) * 15))
}

export const normalizeDuration = value => {
  const numeric = Number(value)
  const safe = Number.isFinite(numeric) && numeric > 0 ? numeric : 60
  return Math.max(15, Math.min(END - START, Math.round(safe / 15) * 15))
}

// Keeps every activity inside the visible 07:00–18:00 timetable.
export const fitActivityTime = (start, duration) => {
  const safeDuration = normalizeDuration(duration)
  const safeStart = snap(start)
  return {
    start: Math.min(safeStart, END - safeDuration),
    duration: safeDuration
  }
}

const parseISO = iso => {
  if (typeof iso !== 'string') return null
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso)
  if (!match) return null
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
  if (date.getFullYear() !== Number(match[1]) || date.getMonth() !== Number(match[2]) - 1 || date.getDate() !== Number(match[3])) return null
  return date
}

const toISO = date => [
  date.getFullYear(),
  String(date.getMonth() + 1).padStart(2, '0'),
  String(date.getDate()).padStart(2, '0')
].join('-')

const isWeekend = date => date.getDay() === 0 || date.getDay() === 6

export const addWeekdays = (iso, count = 1) => {
  const date = parseISO(iso)
  if (!date) return ''
  let remaining = Math.max(0, Math.floor(Number(count) || 0))
  while (remaining > 0) {
    date.setDate(date.getDate() + 1)
    if (!isWeekend(date)) remaining--
  }
  while (isWeekend(date)) date.setDate(date.getDate() + 1)
  return toISO(date)
}

// The first selected date is also normalized, so a weekend is never created as a plan day.
export const dateForIndex = (iso, index) => {
  const date = parseISO(iso)
  if (!date) return ''
  while (isWeekend(date)) date.setDate(date.getDate() + 1)
  let remaining = Math.max(0, Math.floor(Number(index) || 0))
  while (remaining > 0) {
    date.setDate(date.getDate() + 1)
    if (!isWeekend(date)) remaining--
  }
  return toISO(date)
}

export const dayDateLabel = date => {
  const parsed = parseISO(date)
  if (!parsed) return ''
  return new Intl.DateTimeFormat('sv-SE', {
    weekday: 'long',
    day: 'numeric',
    month: 'long'
  }).format(parsed)
}

export const dayDisplayName = (day, index) =>
  day?.label?.trim() && !/^Dag \d+$/i.test(day.label.trim())
    ? day.label.trim()
    : (day?.date ? dayDateLabel(day.date) : 'Välj datum')

export function placement(items) {
  const sorted = [...items].sort((a, b) => a.start - b.start || a.duration - b.duration)
  const output = []
  let group = []
  let groupEnd = -1

  const finish = () => {
    if (!group.length) return
    const ends = []
    const assigned = group.map(activity => {
      let column = ends.findIndex(end => end <= activity.start)
      if (column < 0) column = ends.length
      ends[column] = activity.start + activity.duration
      return { ...activity, col: column }
    })
    assigned.forEach(activity => output.push({ ...activity, total: Math.max(1, ends.length) }))
    group = []
    groupEnd = -1
  }

  sorted.forEach(activity => {
    if (group.length && activity.start >= groupEnd) finish()
    group.push(activity)
    groupEnd = Math.max(groupEnd, activity.start + activity.duration)
  })

  finish()
  return output
}

const normalizeActivity = (activity, index) => {
  const source = activity && typeof activity === 'object' ? activity : {}
  const times = fitActivityTime(source.start ?? START, source.duration ?? 60)
  return {
    ...source,
    id: String(source.id || uid() + '-' + index),
    title: typeof source.title === 'string' && source.title.trim() ? source.title.trim() : 'Aktivitet',
    emoji: typeof source.emoji === 'string' && source.emoji ? source.emoji : '⭐',
    color: COLORS.has(source.color) ? source.color : 'green',
    ...times,
    staff: [...new Set((Array.isArray(source.staff) ? source.staff : typeof source.staff === 'string' && source.staff.trim() ? [source.staff] : []).filter(name => typeof name === 'string').map(name => name.trim()).filter(Boolean))]
  }
}

const normalizeLibrary = (library, fallback) => (Array.isArray(library) ? library : fallback).map((item, index) => {
  const source = item && typeof item === 'object' ? item : {}
  return {
    ...source,
    id: String(source.id || uid() + '-lib-' + index),
    title: typeof source.title === 'string' && source.title.trim() ? source.title.trim() : 'Aktivitet',
    emoji: typeof source.emoji === 'string' && source.emoji ? source.emoji : '⭐',
    color: COLORS.has(source.color) ? source.color : 'green',
    duration: normalizeDuration(source.duration ?? 60)
  }
})

export const normalizeDays = days => (Array.isArray(days) ? days : []).map((day, index) => {
  const source = day && typeof day === 'object' ? day : {}
  const rawChildren = source.children
  const numericChildren = Number(rawChildren)
  const children = rawChildren === '' ? '' : (Number.isFinite(numericChildren) ? Math.max(0, Math.floor(numericChildren)) : 0)
  const staff = Array.isArray(source.staff)
    ? [...new Set(source.staff.filter(name => typeof name === 'string').map(name => name.trim()).filter(Boolean))]
    : []

  return {
    ...source,
    id: String(source.id || uid() + '-day-' + index),
    label: typeof source.label === 'string' ? source.label : '',
    date: typeof source.date === 'string' ? source.date : '',
    children,
    redDay: Boolean(source.redDay),
    staff,
    activities: Array.isArray(source.activities) ? source.activities.map(normalizeActivity) : []
  }
})

export const normalizeStoredData = (stored, defaultLibrary) => {
  const source = stored && typeof stored === 'object' ? stored : {}
  const days = normalizeDays(source.days)
  const roster = new Set(days.flatMap(day => day.staff))
  const syncedDays = days.map(day => ({
    ...day,
    activities: day.activities.map(activity => ({
      ...activity,
      staff: activity.staff.filter(name => roster.has(name))
    }))
  }))
  return {
    ...source,
    days: syncedDays,
    library: normalizeLibrary(source.library, defaultLibrary),
    activeDay: typeof source.activeDay === 'string' ? source.activeDay : null
  }
}

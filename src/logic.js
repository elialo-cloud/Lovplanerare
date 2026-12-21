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
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 12))
  if (date.getUTCFullYear() !== Number(match[1]) || date.getUTCMonth() !== Number(match[2]) - 1 || date.getUTCDate() !== Number(match[3])) return null
  return date
}

export const isValidISODate = iso => !!parseISO(iso)

const toISO = date => [
  date.getUTCFullYear(),
  String(date.getUTCMonth() + 1).padStart(2, '0'),
  String(date.getUTCDate()).padStart(2, '0')
].join('-')

const isWeekend = date => date.getUTCDay() === 0 || date.getUTCDay() === 6

// ISO 8601: weeks start Monday; week 1 is the week containing 4 January.
export const dayWeekNumber = iso => {
  const date = parseISO(iso)
  if (!date) return null
  const thursday = new Date(date)
  thursday.setUTCDate(date.getUTCDate() + 4 - (date.getUTCDay() || 7))
  const yearStart = new Date(Date.UTC(thursday.getUTCFullYear(), 0, 1, 12))
  return Math.ceil((((thursday - yearStart) / 86400000) + 1) / 7)
}

const easterSunday = year => {
  const a = year % 19
  const b = Math.floor(year / 100)
  const c = year % 100
  const d = Math.floor(b / 4)
  const e = b % 4
  const f = Math.floor((b + 8) / 25)
  const g = Math.floor((b - f + 1) / 3)
  const h = (19 * a + b - d - g + 15) % 30
  const i = Math.floor(c / 4)
  const k = c % 4
  const l = (32 + 2 * e + 2 * i - h - k) % 7
  const m = Math.floor((a + 11 * h + 22 * l) / 451)
  const month = Math.floor((h + l - 7 * m + 114) / 31)
  const day = ((h + l - 7 * m + 114) % 31) + 1
  return new Date(Date.UTC(year, month - 1, day, 12))
}

const shiftDate = (date, amount) => {
  const next = new Date(date)
  next.setUTCDate(next.getUTCDate() + amount)
  return next
}

export const getSwedishCalendarInfo = iso => {
  const date = parseISO(iso)
  if (!date) return { holidayName: '', isRedDay: false, note: '' }
  const year = date.getUTCFullYear()
  const month = date.getUTCMonth() + 1
  const day = date.getUTCDate()
  const easter = easterSunday(year)
  const easterOffset = Math.round((date - easter) / 86400000)
  const fixed = {
    '1-1': 'Nyårsdagen',
    '1-6': 'Trettondedag jul',
    '5-1': 'Första maj',
    '6-6': 'Sveriges nationaldag',
    '12-25': 'Juldagen',
    '12-26': 'Annandag jul'
  }
  const fixedName = fixed[month + '-' + day]
  if (fixedName) return { holidayName: fixedName, isRedDay: true, note: '' }
  const easterNames = {
    [-2]: 'Långfredagen',
    [0]: 'Påskdagen',
    [1]: 'Annandag påsk',
    [39]: 'Kristi himmelsfärdsdag'
  }
  if (easterNames[easterOffset]) return { holidayName: easterNames[easterOffset], isRedDay: true, note: '' }

  // Midsummer Day is the Saturday between 20 and 26 June.
  if (month === 6 && date.getUTCDay() === 6 && day >= 20 && day <= 26)
    return { holidayName: 'Midsommardagen', isRedDay: true, note: '' }

  // All Saints' Day is the Saturday between 31 October and 6 November.
  if (date.getUTCDay() === 6 && ((month === 10 && day >= 31) || (month === 11 && day <= 6)))
    return { holidayName: 'Alla helgons dag', isRedDay: true, note: '' }

  const eves = {
    '1-5': 'Trettondagsafton',
    '12-24': 'Julafton',
    '12-31': 'Nyårsafton'
  }
  if (eves[month + '-' + day]) return { holidayName: '', isRedDay: false, note: eves[month + '-' + day] }
  // Midsummer Eve is the Friday immediately before Midsummer Day.
  const nextDay = shiftDate(date, 1)
  if (month === 6 && date.getUTCDay() === 5 && nextDay.getUTCDate() >= 20 && nextDay.getUTCDate() <= 26)
    return { holidayName: '', isRedDay: false, note: 'Midsommarafton' }

  return { holidayName: '', isRedDay: false, note: '' }
}

export const addWeekdays = (iso, count = 1) => {
  const date = parseISO(iso)
  if (!date) return ''
  let remaining = Math.max(0, Math.floor(Number(count) || 0))
  while (remaining > 0) {
    date.setUTCDate(date.getUTCDate() + 1)
    if (!isWeekend(date)) remaining--
  }
  while (isWeekend(date)) date.setUTCDate(date.getUTCDate() + 1)
  return toISO(date)
}

// The first selected date is also normalized, so a weekend is never created as a plan day.
export const dateForIndex = (iso, index) => {
  const date = parseISO(iso)
  if (!date) return ''
  while (isWeekend(date)) date.setUTCDate(date.getUTCDate() + 1)
  let remaining = Math.max(0, Math.floor(Number(index) || 0))
  while (remaining > 0) {
    date.setUTCDate(date.getUTCDate() + 1)
    if (!isWeekend(date)) remaining--
  }
  return toISO(date)
}

export const resizePlanDays = (previousDays, dayCount, startDate, createDay) => {
  const existing = Array.isArray(previousDays) ? previousDays : []
  const days = []
  for (let index = 0; index < dayCount; index++) {
    if (existing[index]) {
      const retained = existing[index]
      days.push({
        ...retained,
        ...(!retained.date && !retained.label?.trim() ? { label: 'Dag ' + (index + 1) } : {})
      })
      continue
    }
    const previousDate = days[index - 1]?.date || existing[existing.length - 1]?.date || ''
    const date = previousDate
      ? addWeekdays(previousDate, 1)
      : (startDate ? dateForIndex(startDate, index) : '')
    days.push({
      ...createDay(),
      date,
      label: date ? '' : 'Dag ' + (index + 1),
      staff: []
    })
  }
  return days
}

export const dayDateLabel = date => {
  const parsed = parseISO(date)
  if (!parsed) return ''
  return new Intl.DateTimeFormat('sv-SE', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC'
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
  const children = rawChildren === '' ? '' : (Number.isInteger(numericChildren) && numericChildren >= 0 && numericChildren <= 99 ? numericChildren : 0)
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

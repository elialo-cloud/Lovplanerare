import test from 'node:test'
import assert from 'node:assert/strict'
import {
  START,
  END,
  clock,
  dateForIndex,
  addWeekdays,
  dayWeekNumber,
  getSwedishCalendarInfo,
  fitActivityTime,
  normalizeDays,
  resizePlanDays,
  isValidISODate,
  placement
} from '../src/logic.js'

test('clock formats minutes as Swedish 24-hour time', () => {
  assert.equal(clock(420), '07:00')
  assert.equal(clock(1080), '18:00')
})

test('date generation skips weekends, including a weekend start date', () => {
  assert.equal(dateForIndex('2026-12-04', 1), '2026-12-07')
  assert.equal(dateForIndex('2026-12-05', 0), '2026-12-07')
  assert.equal(dateForIndex('2026-12-05', 1), '2026-12-08')
  assert.equal(addWeekdays('2026-12-11', 1), '2026-12-14')
})

test('invalid dates are rejected rather than silently shifted', () => {
  assert.equal(dateForIndex('2026-02-30', 0), '')
  assert.equal(addWeekdays('not-a-date', 1), '')
})

test('activity start and duration are kept inside 07:00–18:00', () => {
  assert.deepEqual(fitActivityTime(17 * 60 + 45, 60), { start: 17 * 60, duration: 60 })
  assert.deepEqual(fitActivityTime(7 * 60, 0), { start: START, duration: 60 })
  assert.deepEqual(fitActivityTime(7 * 60, 9999), { start: START, duration: END - START })
})

test('overlapping activities are assigned separate columns and adjacent ones can reuse a column', () => {
  const result = placement([
    { id: 'a', start: 480, duration: 60 },
    { id: 'b', start: 510, duration: 60 },
    { id: 'c', start: 570, duration: 30 }
  ])
  const byId = Object.fromEntries(result.map(item => [item.id, item]))
  assert.equal(byId.a.total, 2)
  assert.equal(byId.b.total, 2)
  assert.notEqual(byId.a.col, byId.b.col)
  assert.equal(byId.c.total, 1)
  assert.equal(byId.c.col, 0)
})

test('stored days are normalized so malformed older data does not break the schedule', () => {
  const days = normalizeDays([{
    id: 'day-1',
    children: '-4',
    staff: [' Johan ', '', 12, 'Johan'],
    activities: [{ id: 'a1', title: ' Sen aktivitet ', start: 1070, duration: 60 }]
  }])
  assert.equal(days[0].children, 0)
  assert.deepEqual(days[0].staff, ['Johan'])
  assert.equal(days[0].activities[0].title, 'Sen aktivitet')
  assert.equal(days[0].activities[0].start + days[0].activities[0].duration, END)
})

test('ISO week numbers follow the Swedish Monday-first calendar across year boundaries', () => {
  assert.equal(dayWeekNumber('2026-12-28'), 53)
  assert.equal(dayWeekNumber('2027-01-01'), 53)
  assert.equal(dayWeekNumber('2027-01-04'), 1)
  assert.equal(dayWeekNumber('2027-01-11'), 2)
  assert.equal(dayWeekNumber('invalid'), null)
})

test('Swedish public holidays and important eves are identified automatically', () => {
  assert.deepEqual(getSwedishCalendarInfo('2026-01-01'), {
    holidayName: 'Nyårsdagen', isRedDay: true, note: ''
  })
  assert.equal(getSwedishCalendarInfo('2026-04-03').holidayName, 'Långfredagen')
  assert.equal(getSwedishCalendarInfo('2026-06-19').note, 'Midsommarafton')
  assert.equal(getSwedishCalendarInfo('2026-06-20').holidayName, 'Midsommardagen')
  assert.equal(getSwedishCalendarInfo('2026-10-31').holidayName, 'Alla helgons dag')
  assert.equal(getSwedishCalendarInfo('2026-12-25').holidayName, 'Juldagen')
})

test('child counts accept only whole numbers from 0 through 99', () => {
  const days = normalizeDays([
    { id: 'zero', children: '0' },
    { id: 'max', children: '99' },
    { id: 'decimal', children: '12.5' },
    { id: 'too-many', children: '9999' },
    { id: 'negative', children: '-5' },
    { id: 'empty', children: '' }
  ])
  assert.deepEqual(days.map(day => day.children), [0, 99, 0, 0, 0, ''])
})

test('three overlapping activities occupy three columns within one day', () => {
  const result = placement([
    { id: 'first', start: 510, duration: 90 },
    { id: 'second', start: 540, duration: 60 },
    { id: 'third', start: 570, duration: 60 }
  ])
  const byId = Object.fromEntries(result.map(item => [item.id, item]))
  assert.deepEqual([byId.first.total, byId.second.total, byId.third.total], [3, 3, 3])
  assert.deepEqual([byId.first.col, byId.second.col, byId.third.col].sort(), [0, 1, 2])
  assert.ok(result.every(item => item.col >= 0 && item.col < item.total))
})

test('start times snap to 15-minute intervals and stay within the timetable', async () => {
  const { snap } = await import('../src/logic.js')
  assert.equal(snap(427), 420)
  assert.equal(snap(433), 435)
  assert.equal(snap(360), START)
  assert.equal(snap(1080), END - 15)
})


test('resizing a plan preserves every retained day and its complete contents', () => {
  const original = [
    { id: 'monday', date: '2026-12-14', label: '', children: 18, staff: ['Elias'], activities: [{ id: 'a1', title: 'Pyssel' }] },
    { id: 'tuesday', date: '2026-12-15', label: 'Utflyktsdag', children: 12, staff: ['Anna'], activities: [{ id: 'a2', title: 'Utflykt' }] },
    { id: 'wednesday', date: '2026-12-16', label: '', children: 9, staff: [], activities: [{ id: 'a3', title: 'Sport' }] }
  ]
  const retained = resizePlanDays(original, 2, '2026-12-14', () => ({ id: 'new', children: 0, staff: [], activities: [] }))
  assert.equal(retained.length, 2)
  assert.deepEqual(retained[0], original[0])
  assert.deepEqual(retained[1], original[1])
  assert.deepEqual(retained[0].activities, [{ id: 'a1', title: 'Pyssel' }])
  assert.deepEqual(retained[1].activities, [{ id: 'a2', title: 'Utflykt' }])
})

test('undated days get distinct labels when a plan is resized', () => {
  const days = resizePlanDays([
    { id: 'one', date: '', label: '', children: 3, staff: [], activities: [] },
    { id: 'two', date: '', label: '', children: 4, staff: [], activities: [] }
  ], 3, '', () => ({ id: 'three', children: 0, staff: [], activities: [] }))
  assert.deepEqual(days.map(day => day.label), ['Dag 1', 'Dag 2', 'Dag 3'])
})

test('new plans require a valid start date', () => {
  assert.equal(isValidISODate(''), false)
  assert.equal(isValidISODate('2026-02-30'), false)
  assert.equal(isValidISODate('2026-12-14'), true)
})

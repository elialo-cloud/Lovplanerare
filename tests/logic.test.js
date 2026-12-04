import test from 'node:test'
import assert from 'node:assert/strict'
import {
  START,
  END,
  clock,
  dateForIndex,
  addWeekdays,
  fitActivityTime,
  normalizeDays,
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
  assert.deepEqual(fitActivityTime(7 * 60, 0), { start: START, duration: 15 })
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

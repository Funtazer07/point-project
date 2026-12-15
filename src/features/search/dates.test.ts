import { expect, test } from 'vitest'
import {
  checkRange,
  describeDates,
  initialInput,
  monthOptions,
  toDates,
  toIsoDate,
} from './dates.ts'

const today = new Date(2026, 11, 15)

test('the month list starts with this month and covers twelve months', () => {
  const options = monthOptions(today)

  expect(options).toHaveLength(12)
  expect(options[0]).toEqual({ value: '2026-12', label: 'December 2026' })
  expect(options[1]).toEqual({ value: '2027-01', label: 'January 2027' })
  expect(options[11].value).toBe('2027-11')
})

test('dates are written as year, month and day without a time zone shift', () => {
  expect(toIsoDate(new Date(2027, 0, 5))).toBe('2027-01-05')
})

test('the form starts on this month with a weekend trip', () => {
  expect(initialInput(today)).toMatchObject({ kind: 'month', month: '2026-12', nights: 2 })
})

test('a range needs both days', () => {
  expect(checkRange('', '', 2, today)).toBe('Enter the earliest day you can leave.')
  expect(checkRange('2027-01-10', '', 2, today)).toBe('Enter the latest day you can come back.')
})

test('a range that starts in the past is refused', () => {
  expect(checkRange('2026-12-14', '2026-12-20', 2, today)).toContain('in the past')
})

test('today is a valid first day', () => {
  expect(checkRange('2026-12-15', '2026-12-20', 2, today)).toBeNull()
})

test('a range that ends before it starts is refused', () => {
  expect(checkRange('2027-01-10', '2027-01-09', 1, today)).toContain('before')
})

test('a range shorter than the trip is refused and says how long the trip is', () => {
  expect(checkRange('2027-01-10', '2027-01-12', 3, today)).toContain('too short for 3 nights')
  expect(checkRange('2027-01-10', '2027-01-11', 2, today)).toContain('too short for 2 nights')
})

test('a range exactly as long as the trip is accepted', () => {
  expect(checkRange('2027-01-10', '2027-01-13', 3, today)).toBeNull()
})

test('a month choice is always valid and a bad range gives no dates', () => {
  const input = initialInput(today)

  expect(toDates(input, today)).toEqual({
    when: { kind: 'month', month: '2026-12' },
    nights: 2,
  })
  expect(toDates({ ...input, kind: 'range' }, today)).toBeNull()
})

test('the dates are described in plain words', () => {
  expect(describeDates({ when: { kind: 'month', month: '2027-01' }, nights: 1 })).toBe(
    'Any time in January 2027, 1 night',
  )
  expect(
    describeDates({ when: { kind: 'range', from: '2027-01-10', until: '2027-01-20' }, nights: 3 }),
  ).toBe('Between 10 Jan 2027 and 20 Jan 2027, 3 nights')
})

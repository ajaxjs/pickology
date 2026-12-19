import { describe, expect, it } from 'vitest'
import legacy from './legacy/Nongli.js'
import nongli from '../src/lib/nongli'

const START = Date.UTC(1900, 0, 31)
const END = Date.UTC(2100, 11, 31)
const DAY = 86400000

function eachSolarDate(fn: (y: number, m: number, d: number) => void): void {
  for (let ms = START; ms <= END; ms += DAY) {
    const date = new Date(ms)
    fn(date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate())
  }
}

describe('nongli 与 Nongli.js 输出一致', () => {
  it('solar2lunar 全区间一致', () => {
    let count = 0
    eachSolarDate((y, m, d) => {
      expect(nongli.solar2lunar(y, m, d), `${y}-${m}-${d}`).toEqual(legacy.solar2lunar(y, m, d))
      count++
    })
    expect(count).toBeGreaterThan(73000)
  })

  it('lunar2solar 全区间一致并可与 solar2lunar 往返', () => {
    eachSolarDate((y, m, d) => {
      const lunar = nongli.solar2lunar(y, m, d)!
      const back = nongli.lunar2solar(lunar.lunarYear, lunar.lunarMonth, lunar.lunarDay, lunar.isLeap)
      expect(back, `${y}-${m}-${d}`).toEqual({ solarYear: y, solarMonth: m, solarDay: d, weekday: lunar.weekday, lunarYear: lunar.lunarYear, lunarMonth: lunar.lunarMonth, lunarDay: lunar.lunarDay, isLeap: lunar.isLeap })
      expect(legacy.lunar2solar(lunar.lunarYear, lunar.lunarMonth, lunar.lunarDay, lunar.isLeap)).toEqual(back)
    })
  })

  it('各年天数、闰月、月天数一致', () => {
    for (let y = 1900; y <= 2100; y++) {
      expect(nongli.lunarYearDays(y)).toBe(legacy.lunarYearDays(y))
      expect(nongli.leapMonth(y)).toBe(legacy.leapMonth(y))
      expect(nongli.leapDays(y)).toBe(legacy.leapDays(y))
      expect(nongli.lunarMonths(y)).toEqual(legacy.lunarMonths(y))
      for (let m = 1; m <= 12; m++) {
        expect(nongli.monthDays(y, m)).toBe(legacy.monthDays(y, m))
        expect(nongli.lunarMonthDays(y, m, true)).toBe(legacy.lunarMonthDays(y, m, true))
        expect(nongli.solarMonthDays(y, m)).toBe(legacy.solarMonthDays(y, m))
      }
    }
  })

  it('中文转换一致', () => {
    for (let m = 1; m <= 12; m++) expect(nongli.toChinaMonth(m)).toBe(legacy.toChinaMonth(m))
    for (let d = 1; d <= 30; d++) expect(nongli.toChinaDay(d)).toBe(legacy.toChinaDay(d))
    for (let y = 1900; y <= 2100; y++) expect(nongli.toChinaYear(y)).toBe(legacy.toChinaYear(y))
  })

  it('parseDate 一致', () => {
    const inputs: (string | number | Date | null)[] = [
      '2024-02-10',
      '2024-2-10',
      '公历 2024-02-10 10:30',
      '公历 2024-02-10 10:30:15',
      '农历 2024-02-10',
      '农历 2023-02-10 (闰月)',
      '1995年5月16日',
      '10:30',
      '10时30分15秒',
      '2024-02-30',
      '农历 2023-13-01',
      'abc',
      '',
      null,
      new Date(Date.UTC(2024, 1, 10, 3, 4, 5)),
      1707523200000,
      1707523200,
    ]
    for (const input of inputs) {
      expect(nongli.parseDate(input as never), String(input)).toEqual(legacy.parseDate(input as never))
    }
  })

  it('formatDate：公历补零，其余与旧版一致', () => {
    const cases: [Record<string, unknown> | null, Record<string, unknown>, string][] = [
      [{ calendar: 'solar', year: 1995, month: 5, day: 16, hour: 10, minute: 30 }, { type: 'datetime' }, '公历 1995-05-16 10:30'],
      [{ calendar: 'solar', year: 2024, month: 2, day: 10 }, { type: 'date' }, '公历 2024-02-10'],
      [{ calendar: 'solar', year: 2024, month: 12, day: 31, hour: 9, minute: 5, second: 7 }, { type: 'datetime', precision: 'second' }, '公历 2024-12-31 09:05:07'],
      [{ calendar: 'lunar', year: 2024, month: 2, day: 10, hour: 10, minute: 30 }, { type: 'datetime' }, '农历 2024-02-10 10:30'],
      [{ calendar: 'lunar', year: 2023, month: 2, day: 10, isLeap: true }, { type: 'date' }, '农历 2023-02-10 (闰月)'],
      [{ hour: 8, minute: 5, second: 9 }, { type: 'time', precision: 'second' }, '08:05:09'],
      [{ hour: 23, minute: 59 }, { type: 'time' }, '23:59'],
      [{ calendar: 'solar', year: 2024, month: 2, day: 10, hour: 24 }, { type: 'datetime' }, ''],
      [null, { type: 'datetime' }, ''],
    ]
    for (const [parts, options, expected] of cases) {
      expect(nongli.formatDate(parts as never, options as never), expected).toBe(expected)
    }
    // 农历与时间输出与旧版完全一致
    expect(nongli.formatDate({ calendar: 'lunar', year: 2024, month: 2, day: 10, hour: 10, minute: 30 } as never, { type: 'datetime' } as never))
      .toBe(legacy.formatDate({ calendar: 'lunar', year: 2024, month: 2, day: 10, hour: 10, minute: 30 } as never, { type: 'datetime' } as never))
  })

  it('formatDate 与 parseDate 互逆', () => {
    eachSolarDate((y, m, d) => {
      if (d % 7 !== 0) return
      for (const type of ['date', 'datetime'] as const) {
        for (const precision of ['minute', 'second'] as const) {
          const lunar = nongli.solar2lunar(y, m, d)!
          for (const calendarType of ['solar', 'lunar'] as const) {
            const parts = calendarType === 'solar'
              ? { calendar: calendarType, year: y, month: m, day: d, hour: 8, minute: 9, second: 10, isLeap: false }
              : { calendar: calendarType, year: lunar.lunarYear, month: lunar.lunarMonth, day: lunar.lunarDay, hour: 8, minute: 9, second: 10, isLeap: lunar.isLeap }
            const text = nongli.formatDate(parts as never, { type, precision })
            const parsed = nongli.parseDate(text)!
            expect(parsed.calendar, text).toBe(calendarType)
            expect(parsed.year, text).toBe(parts.year)
            expect(parsed.month, text).toBe(parts.month)
            expect(parsed.day, text).toBe(parts.day)
            expect(parsed.isLeap, text).toBe(parts.isLeap)
            if (type === 'datetime') {
              expect(parsed.hour, text).toBe(8)
              expect(parsed.minute, text).toBe(9)
              expect(parsed.second, text).toBe(precision === 'second' ? 10 : 0)
            }
          }
        }
      }
    })
  })
})

describe('nongli 已知锚点', () => {
  const springFestivals: [number, number, number][] = [
    [2000, 2, 5],
    [2020, 1, 25],
    [2021, 2, 12],
    [2022, 2, 1],
    [2023, 1, 22],
    [2024, 2, 10],
    [2025, 1, 29],
    [2026, 2, 17],
  ]

  it('春节日期', () => {
    for (const [y, m, d] of springFestivals) {
      const lunar = nongli.solar2lunar(y, m, d)!
      expect([lunar.lunarYear, lunar.lunarMonth, lunar.lunarDay, lunar.isLeap], `${y}-${m}-${d}`)
        .toEqual([y, 1, 1, false])
    }
  })

  it('闰月年份', () => {
    expect(nongli.leapMonth(2023)).toBe(2)
    expect(nongli.leapMonth(2025)).toBe(6)
    expect(nongli.leapMonth(2028)).toBe(5)
    expect(nongli.leapDays(2023)).toBe(29)
    expect(nongli.lunarMonths(2023).filter((m) => m.month === 2)).toHaveLength(2)
  })

  it('1933 / 1996 / 2060 大小月修正点', () => {
    expect(nongli.monthDays(1933, 5)).toBe(30)
    expect(nongli.leapDays(1933)).toBe(30)
    expect(nongli.monthDays(1933, 6)).toBe(29)
    expect(nongli.monthDays(1996, 5)).toBe(30)
    expect(nongli.monthDays(1996, 6)).toBe(29)
    expect(nongli.monthDays(2060, 3)).toBe(29)
    expect(nongli.monthDays(2060, 4)).toBe(30)
  })

  it('边界日期', () => {
    expect(nongli.solar2lunar(1900, 1, 31)).toMatchObject({ lunarYear: 1900, lunarMonth: 1, lunarDay: 1 })
    expect(nongli.solar2lunar(1900, 1, 30)).toBeNull()
    expect(nongli.solar2lunar(2100, 12, 31)).not.toBeNull()
    expect(nongli.solar2lunar(2101, 1, 1)).toBeNull()
    expect(nongli.toSolarDayNumber(1900, 1, 31)).toBe(0)
    expect(nongli.fromSolarDayNumber(0)).toEqual({ year: 1900, month: 1, day: 31 })
  })
})

import { describe, expect, it } from 'vitest'
import nongli from '../src/lib/nongli'
import {
  applyUnit,
  boundsInverted,
  buildColumns,
  indexOfColumn,
  normalizeState,
  parseBound,
  stateFromParts,
  unitsOf,
} from '../src/vue/datetime-columns'
import type { DatetimeConfig, DatetimeState } from '../src/vue/datetime-columns'

function cfg(overrides: Partial<DatetimeConfig> = {}): DatetimeConfig {
  return { type: 'datetime', precision: 'minute', min: null, max: null, ...overrides }
}

function st(overrides: Partial<DatetimeState> = {}): DatetimeState {
  return { calendar: 'solar', year: 2024, month: 2, day: 10, isLeap: false, hour: 10, minute: 30, second: 0, ...overrides }
}

function column(state: DatetimeState, unit: string, config = cfg()) {
  return buildColumns(state, config).find((item) => item.unit === unit)!
}

describe('datetime 列生成', () => {
  it('各 type / precision 的列组合', () => {
    expect(unitsOf('date', 'minute')).toEqual(['year', 'month', 'day'])
    expect(unitsOf('time', 'minute')).toEqual(['hour', 'minute'])
    expect(unitsOf('time', 'second')).toEqual(['hour', 'minute', 'second'])
    expect(unitsOf('datetime', 'minute')).toEqual(['year', 'month', 'day', 'hour', 'minute'])
    expect(unitsOf('datetime', 'second')).toEqual(['year', 'month', 'day', 'hour', 'minute', 'second'])
  })

  it('公历列：label 补零，value 是数字', () => {
    const state = st()
    expect(column(state, 'year').options[0]).toMatchObject({ label: '1900年', value: 1900 })
    const month = column(state, 'month')
    expect(month.options).toHaveLength(12)
    expect(month.options[1]).toMatchObject({ label: '02月', value: 2 })
    const day = column(state, 'day')
    expect(day.options).toHaveLength(29)
    expect(day.options[9]).toMatchObject({ label: '10日', value: 10 })
    expect(column(state, 'hour').options[8]).toMatchObject({ label: '08时', value: 8 })
    expect(column(state, 'minute').options[5]).toMatchObject({ label: '05分', value: 5 })
  })

  it('公历日列附带农历文本', () => {
    const day = column(st(), 'day')
    expect(day.options[9].lunarText).toBe('正月')
    expect(nongli.solar2lunar(2024, 2, 10)).toMatchObject({ lunarMonth: 1, lunarDay: 1 })
    expect(day.options[10].lunarText).toBe('初二')
    expect(day.options[0].lunarText).toBe('廿二')
  })

  it('农历月日用中文，闰月单独成项', () => {
    const state = st({ calendar: 'lunar', year: 2023, month: 2, day: 10, isLeap: true })
    const month = column(state, 'month')
    expect(month.options).toHaveLength(13)
    expect(month.options.map((option) => option.label)).toContain('闰二月')
    expect(month.options[0].label).toBe('正月')
    expect(month.options[11].label).toBe('冬月')
    expect(month.options[12].label).toBe('腊月')
    expect(month.options.filter((option) => option.value === 2)).toHaveLength(2)

    const day = column(state, 'day')
    expect(day.options).toHaveLength(29)
    expect(day.options[0].label).toBe('初一')
    expect(day.options[9].label).toBe('初十')
    expect(day.options[20].label).toBe('廿一')
    expect(day.options[28].label).toBe('廿九')
  })

  it('农历闰月按 isLeap 定位索引', () => {
    const state = st({ calendar: 'lunar', year: 2023, month: 2, day: 10, isLeap: true })
    const monthColumn = column(state, 'month')
    expect(indexOfColumn(monthColumn, state)).toBe(2)
    expect(indexOfColumn(monthColumn, { ...state, isLeap: false })).toBe(1)
  })

  it('农历列不受 min/max 影响', () => {
    const state = st({ calendar: 'lunar' })
    const config = cfg({ min: parseBound('2024-03-15', false), max: parseBound('2024-03-20', true) })
    expect(column(state, 'month', config).options.some((option) => option.disabled)).toBe(false)
  })
})

describe('min / max 范围裁剪', () => {
  it('只给日期时，max 补到当天末尾', () => {
    const state = st({ year: 2024, month: 3, day: 20, hour: 18, minute: 30 })
    const config = cfg({ max: parseBound('2024-03-20', true) })
    const day = column(state, 'day', config)
    expect(day.options[19].disabled).toBe(false)
    expect(day.options[20].disabled).toBe(true)
    expect(column(state, 'hour', config).options[23].disabled).toBe(false)
  })

  it('边界日的时、分按范围禁用', () => {
    const state = st({ year: 2024, month: 3, day: 15, hour: 8, minute: 30 })
    const config = cfg({ min: parseBound('2024-03-15 08:30', false) })
    const hour = column(state, 'hour', config)
    expect(hour.options[7].disabled).toBe(true)
    expect(hour.options[8].disabled).toBe(false)
    const minute = column(state, 'minute', config)
    expect(minute.options[29].disabled).toBe(true)
    expect(minute.options[30].disabled).toBe(false)
  })

  it('离开边界日后时、分全部可选', () => {
    const state = st({ year: 2024, month: 3, day: 16 })
    const config = cfg({ min: parseBound('2024-03-15 08:30', false), max: parseBound('2024-03-20 18:00', true) })
    expect(column(state, 'hour', config).options.every((option) => !option.disabled)).toBe(true)
    expect(column(state, 'minute', config).options.every((option) => !option.disabled)).toBe(true)
  })

  it('边界年的月按范围禁用', () => {
    const state = st({ year: 2024, month: 3, day: 15 })
    const config = cfg({ min: parseBound('2024-03-15', false), max: parseBound('2026-08-20', true) })
    const month = column(state, 'month', config)
    expect(month.options[1].disabled).toBe(true)
    expect(month.options[2].disabled).toBe(false)
    const atMax = st({ year: 2026, month: 8, day: 20 })
    const maxMonth = column(atMax, 'month', config)
    expect(maxMonth.options[8].disabled).toBe(true)
    expect(maxMonth.options[7].disabled).toBe(false)
  })

  it('年列裁剪到 min/max 年份', () => {
    const config = cfg({ min: parseBound('2024-03-15', false), max: parseBound('2026-08-20', true) })
    const years = column(st(), 'year', config).options
    expect(years.map((option) => option.value)).toEqual([2024, 2025, 2026])
  })

  it('type=date 忽略时间部分', () => {
    const state = st({ year: 2024, month: 3, day: 15, hour: 0, minute: 0 })
    const config = cfg({ type: 'date', min: parseBound('2024-03-15 08:30', false) })
    expect(column(state, 'day', config).options[14].disabled).toBe(false)
    expect(buildColumns(state, config).map((item) => item.unit)).toEqual(['year', 'month', 'day'])
  })

  it('type=time 只比较时间', () => {
    const state = st({ hour: 8, minute: 30 })
    const config = cfg({ type: 'time', min: parseBound('08:30', false), max: parseBound('18:00', true) })
    const hour = column(state, 'hour', config)
    expect(hour.options[7].disabled).toBe(true)
    expect(hour.options[8].disabled).toBe(false)
    expect(hour.options[18].disabled).toBe(false)
    expect(hour.options[19].disabled).toBe(true)
    const minute = column(state, 'minute', config)
    expect(minute.options[29].disabled).toBe(true)
    expect(minute.options[30].disabled).toBe(false)
  })

  it('min 晚于 max 时忽略范围', () => {
    const min = parseBound('2026-01-01', false)
    const max = parseBound('2024-01-01', true)
    expect(boundsInverted(min, max, 'datetime')).toBe(true)
    expect(boundsInverted(parseBound('2024-01-01', false), parseBound('2026-01-01', true), 'datetime')).toBe(false)
  })
})

describe('状态归一化', () => {
  it('月份变化后日超出范围时收到当月最后一天', () => {
    const state = st({ year: 2024, month: 1, day: 31 })
    applyUnit(state, 'month', { label: '02月', value: 2 }, cfg())
    expect(state.month).toBe(2)
    expect(state.day).toBe(29)
  })

  it('整体值超出范围时收进范围', () => {
    const state = st({ year: 2020, month: 1, day: 1 })
    normalizeState(state, cfg({ min: parseBound('2024-03-15 08:30', false) }))
    expect([state.year, state.month, state.day, state.hour, state.minute]).toEqual([2024, 3, 15, 8, 30])
  })

  it('从解析结果构造状态', () => {
    const parts = nongli.parseDate('公历 2024-02-10 10:30')!
    const state = stateFromParts(parts, cfg())
    expect(state).toMatchObject({ calendar: 'solar', year: 2024, month: 2, day: 10, hour: 10, minute: 30 })

    const lunarParts = nongli.parseDate('农历 2023-02-10 (闰月)')!
    const lunarState = stateFromParts(lunarParts, cfg())
    expect(lunarState).toMatchObject({ calendar: 'lunar', year: 2023, month: 2, day: 10, isLeap: true })
  })

  it('公历与农历互转保持一致', () => {
    const solar = st({ year: 2024, month: 2, day: 10 })
    const lunar = nongli.solar2lunar(solar.year, solar.month, solar.day)!
    const back = nongli.lunar2solar(lunar.lunarYear, lunar.lunarMonth, lunar.lunarDay, lunar.isLeap)!
    expect([back.solarYear, back.solarMonth, back.solarDay]).toEqual([2024, 2, 10])
  })
})

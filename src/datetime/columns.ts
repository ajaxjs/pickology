import type { PickerOption } from '../core/types'
import { clamp } from '../core/utils'
import type { CalendarType, DateParts, DateType, Precision } from '../lib/nongli'
import nongli from '../lib/nongli'

export type DatetimeUnit = 'year' | 'month' | 'day' | 'hour' | 'minute' | 'second'

export interface DatetimeState {
  calendar: CalendarType
  year: number
  month: number
  day: number
  isLeap: boolean
  hour: number
  minute: number
  second: number
}

export interface DateBound {
  year: number
  month: number
  day: number
  hour: number
  minute: number
  second: number
}

export interface DatetimeConfig {
  type: DateType
  precision: Precision
  min: DateBound | null
  max: DateBound | null
}

export interface DatetimeColumn {
  unit: DatetimeUnit
  options: PickerOption[]
}

const ORDER: DatetimeUnit[] = ['year', 'month', 'day', 'hour', 'minute', 'second']

export function unitsOf(type: DateType, precision: Precision): DatetimeUnit[] {
  if (type === 'date') return ['year', 'month', 'day']
  if (type === 'time') return precision === 'second' ? ['hour', 'minute', 'second'] : ['hour', 'minute']
  return precision === 'second'
    ? ['year', 'month', 'day', 'hour', 'minute', 'second']
    : ['year', 'month', 'day', 'hour', 'minute']
}

/** min 晚于 max 时视为无效范围 */
export function boundsInverted(min: DateBound | null, max: DateBound | null, type: DateType): boolean {
  if (!min || !max) return false
  const key = (bound: DateBound) =>
    type === 'time'
      ? [bound.hour, bound.minute, bound.second]
      : [bound.year, bound.month, bound.day, bound.hour, bound.minute, bound.second]
  return compare(key(min), key(max)) > 0
}

/** 解析 min / max；只给日期时，max 补到当天末尾，min 补到当天开始 */
export function parseBound(value: string | number | Date | undefined, isMax: boolean): DateBound | null {
  if (value === undefined || value === null || value === '') return null
  const parts = nongli.parseDate(value)
  if (!parts) return null
  const edge = isMax ? 59 : 0
  return {
    year: parts.year ?? (isMax ? nongli.SOLAR_MAX.year : nongli.SOLAR_MIN.year),
    month: parts.month ?? (isMax ? 12 : 1),
    day: parts.day ?? (isMax ? 31 : 1),
    hour: parts.hasTime ? parts.hour : (isMax ? 23 : 0),
    minute: parts.hasTime ? parts.minute : edge,
    second: parts.hasTime ? parts.second : edge,
  }
}

function timeOffset(config: DatetimeConfig): number {
  return config.type === 'time' ? 3 : 0
}

function keyOf(state: DatetimeState, config: DatetimeConfig): number[] {
  return config.type === 'time'
    ? [state.hour, state.minute, state.second]
    : [state.year, state.month, state.day, state.hour, state.minute, state.second]
}

function boundKey(bound: DateBound, config: DatetimeConfig): number[] {
  return config.type === 'time'
    ? [bound.hour, bound.minute, bound.second]
    : [bound.year, bound.month, bound.day, bound.hour, bound.minute, bound.second]
}

function compare(a: number[], b: number[]): number {
  const len = Math.min(a.length, b.length)
  for (let i = 0; i < len; i++) {
    if (a[i] !== b[i]) return a[i] < b[i] ? -1 : 1
  }
  return 0
}

/** 范围外的项保留在列表里，但标记为 disabled */
function outOfRange(state: DatetimeState, unit: DatetimeUnit, value: number, config: DatetimeConfig): boolean {
  if (config.type !== 'time' && state.calendar === 'lunar') return false
  if (!config.min && !config.max) return false

  const depth = ORDER.indexOf(unit) + 1 - timeOffset(config)
  const key = keyOf(state, config)
  key[ORDER.indexOf(unit) - timeOffset(config)] = value
  const slice = key.slice(0, depth)

  if (config.min && compare(slice, boundKey(config.min, config).slice(0, depth)) < 0) return true
  if (config.max && compare(slice, boundKey(config.max, config).slice(0, depth)) > 0) return true
  return false
}

function option(label: string, value: number, disabled: boolean, extra?: Record<string, unknown>): PickerOption {
  return { label, value, disabled, ...extra }
}

function yearRange(config: DatetimeConfig): [number, number] {
  if (config.type === 'time') return [1900, 2100]
  return [config.min?.year ?? nongli.LUNAR_MIN_YEAR, config.max?.year ?? nongli.LUNAR_MAX_YEAR]
}

function buildYear(state: DatetimeState, config: DatetimeConfig): PickerOption[] {
  if (state.calendar === 'lunar') {
    const list: PickerOption[] = []
    for (let y = nongli.LUNAR_MIN_YEAR; y <= nongli.LUNAR_MAX_YEAR; y++) {
      list.push(option(`${y}年`, y, false))
    }
    return list
  }
  const [from, to] = yearRange(config)
  const list: PickerOption[] = []
  for (let y = from; y <= to; y++) list.push(option(`${y}年`, y, false))
  return list
}

function buildMonth(state: DatetimeState, config: DatetimeConfig): PickerOption[] {
  if (state.calendar === 'lunar') {
    return nongli.lunarMonths(state.year).map((item) =>
      option(`${item.leap ? '闰' : ''}${nongli.toChinaMonth(item.month)}`, item.month, false, { isLeap: item.leap }),
    )
  }
  const list: PickerOption[] = []
  for (let m = 1; m <= 12; m++) {
    list.push(option(`${m < 10 ? '0' : ''}${m}月`, m, outOfRange(state, 'month', m, config)))
  }
  return list
}

function buildDay(state: DatetimeState, config: DatetimeConfig): PickerOption[] {
  const list: PickerOption[] = []
  if (state.calendar === 'lunar') {
    const days = nongli.lunarMonthDays(state.year, state.month, state.isLeap) || 30
    for (let d = 1; d <= days; d++) list.push(option(nongli.toChinaDay(d), d, false))
    return list
  }
  const days = nongli.solarMonthDays(state.year, state.month) || 31
  for (let d = 1; d <= days; d++) {
    const lunar = nongli.solar2lunar(state.year, state.month, d)
    const lunarText = lunar
      ? lunar.lunarDay === 1
        ? `${lunar.isLeap ? '闰' : ''}${nongli.toChinaMonth(lunar.lunarMonth)}`
        : nongli.toChinaDay(lunar.lunarDay)
      : ''
    list.push(option(`${d < 10 ? '0' : ''}${d}日`, d, outOfRange(state, 'day', d, config), { lunarText }))
  }
  return list
}

function buildTime(unit: 'hour' | 'minute' | 'second', state: DatetimeState, config: DatetimeConfig): PickerOption[] {
  const max = unit === 'hour' ? 23 : 59
  const suffix = unit === 'hour' ? '时' : unit === 'minute' ? '分' : '秒'
  const list: PickerOption[] = []
  for (let v = 0; v <= max; v++) {
    list.push(option(`${v < 10 ? '0' : ''}${v}${suffix}`, v, outOfRange(state, unit, v, config)))
  }
  return list
}

export function buildColumns(state: DatetimeState, config: DatetimeConfig): DatetimeColumn[] {
  return unitsOf(config.type, config.precision).map((unit) => {
    let options: PickerOption[]
    if (unit === 'year') options = buildYear(state, config)
    else if (unit === 'month') options = buildMonth(state, config)
    else if (unit === 'day') options = buildDay(state, config)
    else options = buildTime(unit, state, config)
    return { unit, options }
  })
}

export function indexOfColumn(column: DatetimeColumn, state: DatetimeState): number {
  const { unit, options } = column
  const found = options.findIndex((item) => {
    if (unit === 'month' && state.calendar === 'lunar') {
      return item.value === state.month && !!item.isLeap === state.isLeap
    }
    return item.value === state[unit]
  })
  return found >= 0 ? found : 0
}

export function normalizeState(state: DatetimeState, config: DatetimeConfig): void {
  if (state.calendar === 'lunar') {
    state.year = clamp(state.year, nongli.LUNAR_MIN_YEAR, nongli.LUNAR_MAX_YEAR)
    const months = nongli.lunarMonths(state.year)
    if (!months.some((item) => item.month === state.month && item.leap === state.isLeap)) {
      const matched = months.find((item) => item.month === state.month)
      state.isLeap = !!matched?.leap
    }
    const days = nongli.lunarMonthDays(state.year, state.month, state.isLeap) || 30
    state.day = clamp(state.day, 1, days)
  } else {
    const [from, to] = yearRange(config)
    state.year = clamp(state.year, from, to)
    state.month = clamp(state.month, 1, 12)
    state.day = clamp(state.day, 1, nongli.solarMonthDays(state.year, state.month) || 31)
  }
  state.hour = clamp(state.hour, 0, 23)
  state.minute = clamp(state.minute, 0, 59)
  state.second = clamp(state.second, 0, 59)
  clampToRange(state, config)
}

/** 整体值落到 min / max 之内 */
export function clampToRange(state: DatetimeState, config: DatetimeConfig): void {
  if (config.type !== 'time' && state.calendar === 'lunar') return
  const key = keyOf(state, config)
  for (const [bound, sign] of [
    [config.min, -1],
    [config.max, 1],
  ] as [DateBound | null, number][]) {
    if (!bound) continue
    if (sign < 0 ? compare(key, boundKey(bound, config)) < 0 : compare(key, boundKey(bound, config)) > 0) {
      const source = boundKey(bound, config)
      if (config.type !== 'time') {
        state.year = source[0]
        state.month = source[1]
        state.day = source[2]
      }
      state.hour = source[3]
      state.minute = source[4]
      state.second = source[5]
    }
  }
}

export function applyUnit(state: DatetimeState, unit: DatetimeUnit, selected: PickerOption | undefined, config: DatetimeConfig): void {
  if (!selected) return
  const value = Number(selected.value)
  if (unit === 'year') state.year = value
  else if (unit === 'month') {
    state.month = value
    if (state.calendar === 'lunar') state.isLeap = !!selected.isLeap
  } else if (unit === 'day') state.day = value
  else if (unit === 'hour') state.hour = value
  else if (unit === 'minute') state.minute = value
  else state.second = value
  normalizeState(state, config)
}

export function todayState(calendar: CalendarType): DatetimeState {
  const now = new Date()
  if (calendar === 'lunar') {
    const lunar = nongli.solar2lunar(now.getFullYear(), now.getMonth() + 1, now.getDate())
    if (lunar) {
      return {
        calendar: 'lunar',
        year: lunar.lunarYear,
        month: lunar.lunarMonth,
        day: lunar.lunarDay,
        isLeap: lunar.isLeap,
        hour: now.getHours(),
        minute: now.getMinutes(),
        second: now.getSeconds(),
      }
    }
  }
  return {
    calendar,
    year: now.getFullYear(),
    month: now.getMonth() + 1,
    day: now.getDate(),
    isLeap: false,
    hour: now.getHours(),
    minute: now.getMinutes(),
    second: now.getSeconds(),
  }
}

export function stateFromParts(parts: DateParts, config: DatetimeConfig): DatetimeState {
  const base = todayState(parts.calendar)
  const state: DatetimeState = {
    calendar: parts.calendar,
    year: parts.hasDate && parts.year !== null ? parts.year : base.year,
    month: parts.hasDate && parts.month !== null ? parts.month : base.month,
    day: parts.hasDate && parts.day !== null ? parts.day : base.day,
    isLeap: parts.calendar === 'lunar' ? parts.isLeap : false,
    hour: parts.hasTime ? parts.hour : 0,
    minute: parts.hasTime ? parts.minute : 0,
    second: parts.hasTime ? parts.second : 0,
  }
  normalizeState(state, config)
  return state
}

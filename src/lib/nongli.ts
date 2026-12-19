/**
 * 1900-2100 区间内的公历、农历互转。
 *
 * 由 src/lib/Nongli.js 转换而来：方法名、参数、返回结构保持一致，
 * 仅 formatDate 的公历月日改为补零，以及年定位改用前缀表 + 二分查找。
 */

export type CalendarType = 'solar' | 'lunar'
export type DateType = 'date' | 'time' | 'datetime'
export type Precision = 'minute' | 'second'

export interface LunarMonth {
  month: number
  leap: boolean
  days: number
}

export interface SolarToLunarResult {
  solarYear: number
  solarMonth: number
  solarDay: number
  lunarYear: number
  lunarMonth: number
  lunarDay: number
  isLeap: boolean
  weekday: number
  lunarText: string
}

export interface LunarToSolarResult {
  solarYear: number
  solarMonth: number
  solarDay: number
  weekday: number
  lunarYear: number
  lunarMonth: number
  lunarDay: number
  isLeap: boolean
}

export interface DateParts {
  calendar: CalendarType
  hasDate: boolean
  hasTime: boolean
  year: number | null
  month: number | null
  day: number | null
  hour: number
  minute: number
  second: number
  isLeap: boolean
}

export interface FormatParts {
  calendar?: CalendarType
  year?: number | null
  month?: number | null
  day?: number | null
  hour?: number | string | null
  minute?: number | string | null
  second?: number | string | null
  isLeap?: boolean
}

export interface FormatOptions {
  type?: DateType
  precision?: Precision
}

export interface SolarDate {
  year: number
  month: number
  day: number
}

const LUNAR_MIN_YEAR = 1900
const LUNAR_MAX_YEAR = 2100

/** 农历 1900-2100 的闰大小信息表 */
const LUNAR_INFO = [
  0x04bd8, 0x04ae0, 0x0a570, 0x054d5, 0x0d260, 0x0d950, 0x16554, 0x056a0, 0x09ad0, 0x055d2, // 1900-1909
  0x04ae0, 0x0a5b6, 0x0a4d0, 0x0d250, 0x1d255, 0x0b540, 0x0d6a0, 0x0ada2, 0x095b0, 0x14977, // 1910-1919
  0x04970, 0x0a4b0, 0x0b4b5, 0x06a50, 0x06d40, 0x1ab54, 0x02b60, 0x09570, 0x052f2, 0x04970, // 1920-1929
  0x06566, 0x0d4a0, 0x0ea50, 0x16a95, 0x05ad0, 0x02b60, 0x186e3, 0x092e0, 0x1c8d7, 0x0c950, // 1930-1939
  0x0d4a0, 0x1d8a6, 0x0b550, 0x056a0, 0x1a5b4, 0x025d0, 0x092d0, 0x0d2b2, 0x0a950, 0x0b557, // 1940-1949
  0x06ca0, 0x0b550, 0x15355, 0x04da0, 0x0a5b0, 0x14573, 0x052b0, 0x0a9a8, 0x0e950, 0x06aa0, // 1950-1959
  0x0aea6, 0x0ab50, 0x04b60, 0x0aae4, 0x0a570, 0x05260, 0x0f263, 0x0d950, 0x05b57, 0x056a0, // 1960-1969
  0x096d0, 0x04dd5, 0x04ad0, 0x0a4d0, 0x0d4d4, 0x0d250, 0x0d558, 0x0b540, 0x0b6a0, 0x195a6, // 1970-1979
  0x095b0, 0x049b0, 0x0a974, 0x0a4b0, 0x0b27a, 0x06a50, 0x06d40, 0x0af46, 0x0ab60, 0x09570, // 1980-1989
  0x04af5, 0x04970, 0x064b0, 0x074a3, 0x0ea50, 0x06b58, 0x05ac0, 0x0ab60, 0x096d5, 0x092e0, // 1990-1999
  0x0c960, 0x0d954, 0x0d4a0, 0x0da50, 0x07552, 0x056a0, 0x0abb7, 0x025d0, 0x092d0, 0x0cab5, // 2000-2009
  0x0a950, 0x0b4a0, 0x0baa4, 0x0ad50, 0x055d9, 0x04ba0, 0x0a5b0, 0x15176, 0x052b0, 0x0a930, // 2010-2019
  0x07954, 0x06aa0, 0x0ad50, 0x05b52, 0x04b60, 0x0a6e6, 0x0a4e0, 0x0d260, 0x0ea65, 0x0d530, // 2020-2029
  0x05aa0, 0x076a3, 0x096d0, 0x04afb, 0x04ad0, 0x0a4d0, 0x1d0b6, 0x0d250, 0x0d520, 0x0dd45, // 2030-2039
  0x0b5a0, 0x056d0, 0x055b2, 0x049b0, 0x0a577, 0x0a4b0, 0x0aa50, 0x1b255, 0x06d20, 0x0ada0, // 2040-2049
  0x14b63, 0x09370, 0x049f8, 0x04970, 0x064b0, 0x168a6, 0x0ea50, 0x06b20, 0x1a6c4, 0x0aae0, // 2050-2059
  0x092e0, 0x0d2e3, 0x0c960, 0x0d557, 0x0d4a0, 0x0da50, 0x05d55, 0x056a0, 0x0a6d0, 0x055d4, // 2060-2069
  0x052d0, 0x0a9b8, 0x0a950, 0x0b4a0, 0x0b6a6, 0x0ad50, 0x055a0, 0x0aba4, 0x0a5b0, 0x052b0, // 2070-2079
  0x0b273, 0x06930, 0x07337, 0x06aa0, 0x0ad50, 0x14b55, 0x04b60, 0x0a570, 0x054e4, 0x0d160, // 2080-2089
  0x0e968, 0x0d520, 0x0daa0, 0x16aa6, 0x056d0, 0x04ae0, 0x0a9d4, 0x0a2d0, 0x0d150, 0x0f252, // 2090-2099
  0x0d520, // 2100
]

/**
 * 上表为经典 calendar.js 数据，并按香港天文台《公历与农历日期对照表》
 * 修正了 1933、1996、2060 三年的大小月数据（原表把相邻两个月的大小写反，
 * 年总天数不变，但会造成部分月份的日期错位）：
 *   1933: 0x06e95 -> 0x16a95（闰五月30天、六月29天）
 *   1996: 0x055c0 -> 0x05ac0（五月30/六月29、七月30/八月29）
 *   2060: 0x0a2e0 -> 0x092e0（三月29/四月30）
 */

const SOLAR_MONTH = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]

/** ['日','一','二',...'十'] */
const N_STR1 = ['日', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十']
/** ['初','十','廿','卅'] */
const N_STR2 = ['初', '十', '廿', '卅']
/** ['正','二','三',...'冬','腊'] */
const N_STR3 = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '冬', '腊']
const DIGITS = ['〇', '一', '二', '三', '四', '五', '六', '七', '八', '九']

function isInteger(n: unknown): n is number {
  return typeof n === 'number' && Number.isFinite(n) && Math.floor(n) === n
}

function isLunarYear(y: unknown): y is number {
  return isInteger(y) && y >= LUNAR_MIN_YEAR && y <= LUNAR_MAX_YEAR
}

function pad2(n: number): string {
  return (n < 10 ? '0' : '') + n
}

function readNumber(value: number | string | null | undefined, max: number): number | null {
  if (value === undefined || value === null || value === '') return 0
  const n = Number(value)
  if (!Number.isFinite(n) || Math.floor(n) !== n || n < 0 || n > max) return null
  return n
}

/** 返回最大的 i 使 sorted[i] <= target；target 小于首项时返回 -1 */
function upperBound(sorted: number[], target: number): number {
  let lo = 0
  let hi = sorted.length - 1
  let ans = -1
  while (lo <= hi) {
    const mid = (lo + hi) >> 1
    if (sorted[mid] <= target) {
      ans = mid
      lo = mid + 1
    } else {
      hi = mid - 1
    }
  }
  return ans
}

function lunarYearDaysRaw(y: number): number {
  let sum = 348
  for (let i = 0x8000; i > 0x8; i >>= 1) {
    sum += LUNAR_INFO[y - LUNAR_MIN_YEAR] & i ? 1 : 0
  }
  const leap = LUNAR_INFO[y - LUNAR_MIN_YEAR] & 0xf
  if (leap) sum += LUNAR_INFO[y - LUNAR_MIN_YEAR] & 0x10000 ? 30 : 29
  return sum
}

/**
 * LUNAR_YEAR_START[i] = 农历 (1900 + i) 年正月初一距 1900-01-31 的天数。
 * 最后一项是 2101 年正月初一，用作 2100 年的上界。
 */
const LUNAR_YEAR_START: number[] = (() => {
  const starts: number[] = [0]
  for (let y = LUNAR_MIN_YEAR; y <= LUNAR_MAX_YEAR; y++) {
    starts.push(starts[y - LUNAR_MIN_YEAR] + lunarYearDaysRaw(y))
  }
  return starts
})()

export const calendar = {
  LUNAR_MIN_YEAR,
  LUNAR_MAX_YEAR,
  SOLAR_MIN: { year: 1900, month: 1, day: 31 } as SolarDate,
  SOLAR_MAX: { year: 2100, month: 12, day: 31 } as SolarDate,

  /** 农历 y 年闰月是哪个月，无闰月返回 0 */
  leapMonth(y: number): number {
    if (!isLunarYear(y)) return 0
    return LUNAR_INFO[y - LUNAR_MIN_YEAR] & 0xf
  },

  /** 农历 y 年闰月的天数，无闰月返回 0 */
  leapDays(y: number): number {
    if (!isLunarYear(y)) return 0
    if (!(LUNAR_INFO[y - LUNAR_MIN_YEAR] & 0xf)) return 0
    return LUNAR_INFO[y - LUNAR_MIN_YEAR] & 0x10000 ? 30 : 29
  },

  /** 农历 y 年 m 月（非闰月）的天数，月份非法返回 -1 */
  monthDays(y: number, m: number): number {
    if (!isLunarYear(y) || m > 12 || m < 1) return -1
    return LUNAR_INFO[y - LUNAR_MIN_YEAR] & (0x10000 >> m) ? 30 : 29
  },

  /** 公历 y 年 m 月的天数，参数非法返回 -1 */
  solarDays(y: number, m: number): number {
    if (m > 12 || m < 1 || !isInteger(y) || y < 1) return -1
    const ms = m - 1
    if (ms === 1) return ((y % 4 === 0 && y % 100 !== 0) || y % 400 === 0) ? 29 : 28
    return SOLAR_MONTH[ms]
  },

  /** 农历月份数字转汉语，如 12 => '腊月' */
  toChinaMonth(m: number): string | -1 {
    if (m > 12 || m < 1) return -1
    return N_STR3[m - 1] + '月'
  },

  /** 农历日期数字转汉语，如 21 => '廿一' */
  toChinaDay(d: number): string {
    switch (d) {
      case 10:
        return '初十'
      case 20:
        return '二十'
      case 30:
        return '三十'
      default:
        return N_STR2[Math.floor(d / 10)] + N_STR1[d % 10]
    }
  },

  /** 农历年份数字转汉语，如 1979 => '一九七九' */
  toChinaYear(y: number): string {
    if (!isInteger(y) || y < 0) return ''
    let s = ''
    for (const ch of String(y)) s += DIGITS[Number(ch)]
    return s
  },

  /** 农历 y 年总天数（含闰月），年份越界返回 0 */
  lunarYearDays(y: number): number {
    if (!isLunarYear(y)) return 0
    return LUNAR_YEAR_START[y - LUNAR_MIN_YEAR + 1] - LUNAR_YEAR_START[y - LUNAR_MIN_YEAR]
  },

  /** 农历 y 年各月列表，闰月紧跟同月之后 */
  lunarMonths(y: number): LunarMonth[] {
    if (!isLunarYear(y)) return []
    const list: LunarMonth[] = []
    const leap = calendar.leapMonth(y)
    for (let m = 1; m <= 12; m++) {
      list.push({ month: m, leap: false, days: calendar.monthDays(y, m) })
      if (leap === m) list.push({ month: m, leap: true, days: calendar.leapDays(y) })
    }
    return list
  },

  /** 农历 y 年 m 月天数，isLeap 为 true 时取闰月；该月不存在返回 0 */
  lunarMonthDays(y: number, m: number, isLeap?: boolean): number {
    if (!isLunarYear(y) || !isInteger(m) || m < 1 || m > 12) return 0
    if (isLeap) return calendar.leapMonth(y) === m ? calendar.leapDays(y) : 0
    return calendar.monthDays(y, m)
  },

  /** 公历 y 年 m 月天数，参数非法返回 0 */
  solarMonthDays(y: number, m: number): number {
    if (!isInteger(y) || y < 1 || !isInteger(m) || m < 1 || m > 12) return 0
    return calendar.solarDays(y, m)
  },

  /** 公历日期距 1900-01-31 的天数（0 起），非法或越界返回 null */
  toSolarDayNumber(y: number, m: number, d: number): number | null {
    if (!calendar.isValidSolarDate(y, m, d)) return null
    if (y < calendar.SOLAR_MIN.year || y > calendar.SOLAR_MAX.year) return null
    const ms = Date.UTC(y, m - 1, d)
    const minMs = Date.UTC(calendar.SOLAR_MIN.year, calendar.SOLAR_MIN.month - 1, calendar.SOLAR_MIN.day)
    const maxMs = Date.UTC(calendar.SOLAR_MAX.year, calendar.SOLAR_MAX.month - 1, calendar.SOLAR_MAX.day)
    if (ms < minMs || ms > maxMs) return null
    return Math.round((ms - minMs) / 86400000)
  },

  /** 距 1900-01-31 的天数转公历日期，与 toSolarDayNumber 互逆 */
  fromSolarDayNumber(n: number): SolarDate | null {
    if (!isInteger(n)) return null
    const minMs = Date.UTC(calendar.SOLAR_MIN.year, calendar.SOLAR_MIN.month - 1, calendar.SOLAR_MIN.day)
    const maxMs = Date.UTC(calendar.SOLAR_MAX.year + 1, 11, 31)
    const ms = minMs + n * 86400000
    if (ms < minMs || ms > maxMs) return null
    const date = new Date(ms)
    return { year: date.getUTCFullYear(), month: date.getUTCMonth() + 1, day: date.getUTCDate() }
  },

  isValidSolarDate(y: number, m: number, d: number): boolean {
    if (!isInteger(y) || y < 1) return false
    if (!isInteger(m) || m < 1 || m > 12) return false
    if (!isInteger(d) || d < 1) return false
    return d <= calendar.solarMonthDays(y, m)
  },

  isValidLunarDate(y: number, m: number, d: number, isLeap?: boolean): boolean {
    if (!isLunarYear(y)) return false
    if (!isInteger(m) || m < 1 || m > 12) return false
    if (!isInteger(d) || d < 1) return false
    const days = calendar.lunarMonthDays(y, m, !!isLeap)
    if (days === 0) return false
    return d <= days
  },

  /** 公历转农历，非法或越界返回 null */
  solar2lunar(y: number, m: number, d: number): SolarToLunarResult | null {
    if (!calendar.isValidSolarDate(y, m, d)) return null
    const total = calendar.toSolarDayNumber(y, m, d)
    if (total === null) return null

    const idx = upperBound(LUNAR_YEAR_START, total)
    if (idx < 0 || idx > LUNAR_MAX_YEAR - LUNAR_MIN_YEAR) return null
    const lunarYear = LUNAR_MIN_YEAR + idx
    let offset = total - LUNAR_YEAR_START[idx]

    const months = calendar.lunarMonths(lunarYear)
    let lunarMonth = 1
    let lunarDay = 1
    let isLeap = false
    for (const item of months) {
      if (offset < item.days) {
        lunarMonth = item.month
        lunarDay = offset + 1
        isLeap = item.leap
        break
      }
      offset -= item.days
    }

    const weekday = new Date(Date.UTC(y, m - 1, d)).getUTCDay()
    const lunarText =
      calendar.toChinaYear(lunarYear) +
      '年' +
      (isLeap ? '闰' : '') +
      calendar.toChinaMonth(lunarMonth) +
      calendar.toChinaDay(lunarDay)

    return {
      solarYear: y,
      solarMonth: m,
      solarDay: d,
      lunarYear,
      lunarMonth,
      lunarDay,
      isLeap,
      weekday,
      lunarText,
    }
  },

  /** 农历转公历，非法或该农历月日不存在返回 null */
  lunar2solar(y: number, m: number, d: number, isLeap?: boolean): LunarToSolarResult | null {
    const leap = !!isLeap
    if (!calendar.isValidLunarDate(y, m, d, leap)) return null

    let offset = LUNAR_YEAR_START[y - LUNAR_MIN_YEAR]
    const months = calendar.lunarMonths(y)
    let found = false
    for (const item of months) {
      if (item.month === m && item.leap === leap) {
        found = true
        break
      }
      offset += item.days
    }
    if (!found) return null
    offset += d - 1

    const solar = calendar.fromSolarDayNumber(offset)
    if (!solar) return null
    const weekday = new Date(Date.UTC(solar.year, solar.month - 1, solar.day)).getUTCDay()
    return {
      solarYear: solar.year,
      solarMonth: solar.month,
      solarDay: solar.day,
      weekday,
      lunarYear: y,
      lunarMonth: m,
      lunarDay: d,
      isLeap: leap,
    }
  },

  /** 解析日期，支持字符串、时间戳（Number）与 Date 对象 */
  parseDate(value: string | number | Date | null | undefined): DateParts | null {
    if (value === null || value === undefined) return null

    if (value instanceof Date) {
      if (Number.isNaN(value.getTime())) return null
      const parts: DateParts = {
        calendar: 'solar',
        hasDate: true,
        hasTime: true,
        year: value.getFullYear(),
        month: value.getMonth() + 1,
        day: value.getDate(),
        hour: value.getHours(),
        minute: value.getMinutes(),
        second: value.getSeconds(),
        isLeap: false,
      }
      return calendar.isValidSolarDate(parts.year!, parts.month!, parts.day!) ? parts : null
    }

    if (typeof value === 'number') {
      if (!Number.isFinite(value)) return null
      const timestamp = Math.abs(value) < 1e11 ? value * 1000 : value
      const date = new Date(timestamp)
      if (Number.isNaN(date.getTime())) return null
      const parts: DateParts = {
        calendar: 'solar',
        hasDate: true,
        hasTime: true,
        year: date.getFullYear(),
        month: date.getMonth() + 1,
        day: date.getDate(),
        hour: date.getHours(),
        minute: date.getMinutes(),
        second: date.getSeconds(),
        isLeap: false,
      }
      return calendar.isValidSolarDate(parts.year!, parts.month!, parts.day!) ? parts : null
    }

    if (typeof value === 'string') return parseDateString(value)
    return null
  },

  /** 按指定规则格式化日期，组件 v-model 输出格式 */
  formatDate(parts: FormatParts | null | undefined, options?: FormatOptions): string {
    if (!parts || typeof parts !== 'object') return ''
    const opt = options ?? {}
    const type: DateType = opt.type === 'date' || opt.type === 'time' ? opt.type : 'datetime'
    const precision: Precision = opt.precision === 'second' ? 'second' : 'minute'
    const isLunar = parts.calendar === 'lunar'

    const hour = readNumber(parts.hour, 23)
    const minute = readNumber(parts.minute, 59)
    const second = readNumber(parts.second, 59)
    if (hour === null || minute === null || second === null) return ''

    let timeText = pad2(hour) + ':' + pad2(minute)
    if (precision === 'second') timeText += ':' + pad2(second)
    if (type === 'time') return timeText

    if (!isInteger(parts.year) || !isInteger(parts.month) || !isInteger(parts.day)) return ''

    let text: string
    if (isLunar) {
      text = '农历 ' + parts.year + '-' + pad2(parts.month) + '-' + pad2(parts.day)
    } else {
      text = '公历 ' + parts.year + '-' + pad2(parts.month) + '-' + pad2(parts.day)
    }
    if (type === 'datetime') text += ' ' + timeText
    if (isLunar && parts.isLeap) text += ' (闰月)'
    return text
  },
}

function parseTimeString(text: string): { hour: number; minute: number; second: number } | null {
  const str = text.replace(/^[\s\u3000]+|[\s\u3000]+$/g, '')
  if (!str) return null
  let match = str.match(/^(\d{1,2})\s*:\s*(\d{1,2})(?:\s*:\s*(\d{1,2}))?$/)
  if (!match) match = str.match(/^(\d{1,2})\s*[时点點]\s*(?:(\d{1,2})\s*分?)?\s*(?:(\d{1,2})\s*秒)?$/)
  if (!match) return null
  const hour = parseInt(match[1], 10)
  const minute = match[2] ? parseInt(match[2], 10) : 0
  const second = match[3] ? parseInt(match[3], 10) : 0
  if (hour > 23 || minute > 59 || second > 59) return null
  return { hour, minute, second }
}

function parseDateString(text: string): DateParts | null {
  let str = text.replace(/^[\s\u3000]+|[\s\u3000]+$/g, '')
  if (!str) return null

  const result: DateParts = {
    calendar: 'solar',
    hasDate: false,
    hasTime: false,
    year: null,
    month: null,
    day: null,
    hour: 0,
    minute: 0,
    second: 0,
    isLeap: false,
  }

  const prefix = str.match(/^(公历|阳历|农历|阴历)\s*/)
  if (prefix) {
    result.calendar = prefix[1] === '农历' || prefix[1] === '阴历' ? 'lunar' : 'solar'
    str = str.slice(prefix[0].length)
  }

  const leapMark = str.match(/[（(【[]?\s*闰月\s*[）)】\]]?$/)
  if (leapMark) {
    result.isLeap = true
    str = str.slice(0, leapMark.index)
  }
  str = str.replace(/^[\s\u3000]+|[\s\u3000]+$/g, '')
  if (!str) return null

  let dateMatch = str.match(/^(\d{1,4})\s*[-/]\s*(\d{1,2})\s*[-/]\s*(\d{1,2})/)
  if (!dateMatch) dateMatch = str.match(/^(\d{1,4})\s*年\s*(\d{1,2})\s*月\s*(\d{1,2})\s*[日号]?/)

  let rest = str
  if (dateMatch) {
    result.hasDate = true
    result.year = parseInt(dateMatch[1], 10)
    result.month = parseInt(dateMatch[2], 10)
    result.day = parseInt(dateMatch[3], 10)
    rest = str.slice(dateMatch[0].length)
  }

  rest = rest.replace(/^[\s\u3000]+|[\s\u3000]+$/g, '').replace(/^T/i, '').replace(/^[\s\u3000]+/, '')
  if (rest) {
    const time = parseTimeString(rest)
    if (!time) return null
    result.hasTime = true
    result.hour = time.hour
    result.minute = time.minute
    result.second = time.second
  }

  if (!result.hasDate && !result.hasTime) return null
  if (result.calendar !== 'lunar') {
    result.isLeap = false
  } else if (result.isLeap && !result.hasDate) {
    return null
  }

  if (result.hasDate) {
    if (result.calendar === 'lunar') {
      if (!calendar.isValidLunarDate(result.year!, result.month!, result.day!, result.isLeap)) return null
    } else if (!calendar.isValidSolarDate(result.year!, result.month!, result.day!)) {
      return null
    }
  }
  return result
}

export default calendar

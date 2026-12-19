import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import {
  applyUnit,
  boundsInverted,
  buildColumns,
  indexOfColumn,
  normalizeState,
  parseBound,
  stateFromParts,
  todayState,
} from '../datetime/columns'
import type { DatetimeConfig, DatetimeState, DatetimeUnit } from '../datetime/columns'
import type { CalendarType, DateParts, DateType, FormatParts, Precision } from '../lib/nongli'
import nongli from '../lib/nongli'
import type { PopupMode } from '../shared'
import { PickerPanel } from './PickerPanel'
import { Popup } from './Popup'
import { WheelColumn } from './WheelColumn'
import type { WheelItemInfo } from './WheelColumn'

export interface DatetimeItemInfo extends WheelItemInfo {
  unit: DatetimeUnit
}

export interface DatetimeProps {
  /** 输出字符串，默认格式见 nongli.formatDate */
  value?: string
  onValueChange?: (value: string) => void
  open?: boolean
  onOpenChange?: (open: boolean) => void
  type?: DateType
  calendar?: CalendarType
  onCalendarChange?: (calendar: CalendarType) => void
  showCalendarSwitch?: boolean
  precision?: Precision
  minDate?: string | number | Date
  maxDate?: string | number | Date
  formatter?: (parts: DateParts, options: { type: DateType; precision: Precision }) => string
  parser?: (value: string) => DateParts | null
  onChange?: (value: string, parts: DateParts) => void
  onConfirm?: (value: string, parts: DateParts) => void
  onCancel?: () => void
  mode?: PopupMode
  anchor?: string | HTMLElement
  title?: ReactNode
  hint?: ReactNode
  foot?: ReactNode
  confirmText?: ReactNode
  cancelText?: ReactNode
  toolbar?: ReactNode
  renderItem?: (info: DatetimeItemInfo) => ReactNode
  itemHeight?: number
  lineCount?: number
  rotate?: number
  perspective?: number
  closeOnClickOverlay?: boolean
  teleport?: boolean
  zIndex?: number
}

function toParts(state: DatetimeState, type: DateType): DateParts {
  return {
    calendar: state.calendar,
    hasDate: type !== 'time',
    hasTime: type !== 'date',
    year: state.year,
    month: state.month,
    day: state.day,
    hour: state.hour,
    minute: state.minute,
    second: state.second,
    isLeap: state.isLeap,
  }
}

/** 日期时间选择器：公历 / 农历，范围外的项显示但禁用 */
export function Datetime({
  value = '',
  onValueChange,
  open = false,
  onOpenChange,
  type = 'datetime',
  calendar = 'solar',
  onCalendarChange,
  showCalendarSwitch = true,
  precision = 'minute',
  minDate,
  maxDate,
  formatter,
  parser,
  onChange,
  onConfirm,
  onCancel,
  mode = 'dialog',
  anchor,
  title,
  hint,
  foot,
  confirmText,
  cancelText,
  toolbar,
  renderItem,
  itemHeight = 44,
  lineCount = 5,
  rotate = 20,
  perspective = 1000,
  closeOnClickOverlay = true,
  teleport = true,
  zIndex = 2000,
}: DatetimeProps) {
  const [state, setState] = useState<DatetimeState>(() => todayState(calendar))
  const stateRef = useRef(state)
  stateRef.current = state

  const config = useMemo<DatetimeConfig>(() => {
    const min = parseBound(minDate, false)
    const max = parseBound(maxDate, true)
    const inverted = boundsInverted(min, max, type)
    return { type, precision, min: inverted ? null : min, max: inverted ? null : max }
  }, [type, precision, minDate, maxDate])

  const configRef = useRef(config)
  configRef.current = config
  const valueRef = useRef(value)
  valueRef.current = value
  const calendarRef = useRef(calendar)
  calendarRef.current = calendar
  const parserRef = useRef(parser)
  parserRef.current = parser
  const formatterRef = useRef(formatter)
  formatterRef.current = formatter
  const typeRef = useRef(type)
  typeRef.current = type
  const precisionRef = useRef(precision)
  precisionRef.current = precision
  const changeRef = useRef(onChange)
  changeRef.current = onChange
  const valueChangeRef = useRef(onValueChange)
  valueChangeRef.current = onValueChange
  const modeRef = useRef(mode)
  modeRef.current = mode

  const columns = useMemo(() => buildColumns(state, config), [state, config])
  const indexes = useMemo(() => columns.map((column) => indexOfColumn(column, state)), [columns, state])
  const showSwitch = showCalendarSwitch && type !== 'time'

  const format = useCallback((next: DatetimeState): { text: string; parts: DateParts } => {
    const parts = toParts(next, typeRef.current)
    const options = { type: typeRef.current, precision: precisionRef.current }
    const text = formatterRef.current
      ? formatterRef.current(parts, options)
      : nongli.formatDate(parts as FormatParts, options)
    return { text, parts }
  }, [])

  const commit = useCallback(
    (next: DatetimeState): void => {
      stateRef.current = next
      setState(next)
      const { text, parts } = format(next)
      changeRef.current?.(text, parts)
      if (modeRef.current === 'block') valueChangeRef.current?.(text)
    },
    [format],
  )

  const applyValue = useCallback((): void => {
    const raw = valueRef.current
    if (!raw) {
      const next = todayState(calendarRef.current)
      normalizeState(next, configRef.current)
      stateRef.current = next
      setState(next)
      return
    }
    const parsed = (parserRef.current ?? nongli.parseDate)(raw)
    if (!parsed) return
    // 字符串没写历法前缀时，按 calendar 属性解释
    if (
      parsed.hasDate &&
      !/^(公历|阳历|农历|阴历)/.test(raw.trim()) &&
      calendarRef.current === 'lunar' &&
      parsed.calendar === 'solar'
    ) {
      const lunar = nongli.solar2lunar(parsed.year!, parsed.month!, parsed.day!)
      if (lunar) {
        parsed.calendar = 'lunar'
        parsed.year = lunar.lunarYear
        parsed.month = lunar.lunarMonth
        parsed.day = lunar.lunarDay
        parsed.isLeap = lunar.isLeap
      }
    }
    const next = stateFromParts(parsed, configRef.current)
    stateRef.current = next
    setState(next)
  }, [])

  const setCalendar = useCallback(
    (next: CalendarType): void => {
      const current = stateRef.current
      if (next === current.calendar) return
      let updated: DatetimeState
      if (next === 'lunar') {
        const lunar = nongli.solar2lunar(current.year, current.month, current.day)
        if (!lunar) return
        updated = {
          ...current,
          calendar: 'lunar',
          year: lunar.lunarYear,
          month: lunar.lunarMonth,
          day: lunar.lunarDay,
          isLeap: lunar.isLeap,
        }
      } else {
        const solar = nongli.lunar2solar(current.year, current.month, current.day, current.isLeap)
        if (!solar) return
        updated = {
          ...current,
          calendar: 'solar',
          year: solar.solarYear,
          month: solar.solarMonth,
          day: solar.solarDay,
          isLeap: false,
        }
      }
      normalizeState(updated, configRef.current)
      commit(updated)
      onCalendarChange?.(updated.calendar)
    },
    [commit, onCalendarChange],
  )

  useEffect(() => {
    applyValue()
  }, [applyValue])

  useEffect(() => {
    applyValue()
  }, [value, applyValue])

  useEffect(() => {
    if (open) applyValue()
  }, [open, applyValue])

  const calendarFirst = useRef(true)
  useEffect(() => {
    if (calendarFirst.current) {
      calendarFirst.current = false
      return
    }
    setCalendar(calendar)
  }, [calendar, setCalendar])

  useEffect(() => {
    const next = { ...stateRef.current }
    normalizeState(next, configRef.current)
    stateRef.current = next
    setState(next)
  }, [type, precision, minDate, maxDate])

  const handleSettle = useCallback(
    (column: number, index: number): void => {
      const target = columns[column]
      if (!target) return
      const next = { ...stateRef.current }
      applyUnit(next, target.unit, target.options[index], configRef.current)
      commit(next)
    },
    [columns, commit],
  )

  const handleConfirm = useCallback((): void => {
    const { text, parts } = format(stateRef.current)
    valueChangeRef.current?.(text)
    onConfirm?.(text, parts)
    onOpenChange?.(false)
  }, [format, onConfirm, onOpenChange])

  const handleCancel = useCallback((): void => {
    onCancel?.()
    onOpenChange?.(false)
  }, [onCancel, onOpenChange])

  const center = showSwitch ? (
    <div className="pk-segmented">
      <button
        type="button"
        className={`pk-segmented__item${state.calendar === 'solar' ? ' is-active' : ''}`}
        onClick={() => setCalendar('solar')}
      >
        公历
      </button>
      <button
        type="button"
        className={`pk-segmented__item${state.calendar === 'lunar' ? ' is-active' : ''}`}
        onClick={() => setCalendar('lunar')}
      >
        农历
      </button>
    </div>
  ) : (
    title
  )

  return (
    <Popup
      open={mode === 'block' ? true : open}
      mode={mode}
      anchor={anchor}
      zIndex={zIndex}
      teleport={teleport}
      closeOnClickOverlay={closeOnClickOverlay}
      onClose={handleCancel}
    >
      <PickerPanel
        mode={mode}
        title={title}
        hint={hint}
        foot={foot}
        confirmText={confirmText}
        cancelText={cancelText}
        toolbar={toolbar}
        center={center}
        onConfirm={handleConfirm}
        onCancel={handleCancel}
      >
        {columns.map((column, i) => (
          <WheelColumn
            key={column.unit}
            columnIndex={i}
            index={indexes[i] ?? 0}
            options={column.options}
            itemHeight={itemHeight}
            lineCount={lineCount}
            rotate={rotate}
            perspective={perspective}
            renderItem={
              renderItem
                ? (info) => renderItem({ ...info, unit: column.unit })
                : undefined
            }
            onSettle={(next) => handleSettle(i, next)}
          />
        ))}
      </PickerPanel>
    </Popup>
  )
}

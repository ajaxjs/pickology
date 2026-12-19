import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import type { PickerOption, PickerValue } from '../core/types'
import { optionValue } from '../shared'
import { WheelColumn } from './WheelColumn'
import type { WheelItemInfo } from './WheelColumn'

export interface WheelProps {
  /** 只接收一维数组 */
  options: PickerOption[]
  value?: PickerValue
  onValueChange?: (value: PickerValue | undefined) => void
  onChange?: (value: PickerValue | undefined, option: PickerOption | undefined) => void
  itemLabel?: string
  itemValue?: string
  itemHeight?: number
  lineCount?: number
  rotate?: number
  perspective?: number
  renderItem?: (info: WheelItemInfo) => ReactNode
}

/** 内联单列滚轮，没有弹窗与工具栏，滚动即提交值 */
export function Wheel({
  options,
  value,
  onValueChange,
  onChange,
  itemLabel = 'label',
  itemValue = 'value',
  itemHeight = 44,
  lineCount = 5,
  rotate = 20,
  perspective = 1000,
  renderItem,
}: WheelProps) {
  const findIndex = (target: PickerValue | undefined, list: PickerOption[]): number => {
    if (target === undefined) return 0
    const found = list.findIndex((option) => optionValue(option, itemLabel, itemValue) === target)
    return found >= 0 ? found : 0
  }

  const [index, setIndex] = useState(() => findIndex(value, options))
  const valueRef = useRef(value)
  valueRef.current = value
  const optionsRef = useRef(options)
  optionsRef.current = options
  const changeRef = useRef(onChange)
  changeRef.current = onChange
  const valueChangeRef = useRef(onValueChange)
  valueChangeRef.current = onValueChange

  useEffect(() => {
    const next = findIndex(valueRef.current, optionsRef.current)
    setIndex((prev) => (prev === next ? prev : next))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value])

  useEffect(() => {
    const next = findIndex(valueRef.current, optionsRef.current)
    setIndex((prev) => (prev === next ? prev : next))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [options])

  const handleSettle = (next: number): void => {
    setIndex(next)
    const option = optionsRef.current[next]
    const resolved = optionValue(option, itemLabel, itemValue)
    valueChangeRef.current?.(resolved)
    changeRef.current?.(resolved, option)
  }

  return (
    <WheelColumn
      index={index}
      options={options}
      itemLabel={itemLabel}
      itemHeight={itemHeight}
      lineCount={lineCount}
      rotate={rotate}
      perspective={perspective}
      renderItem={renderItem}
      onSettle={handleSettle}
    />
  )
}

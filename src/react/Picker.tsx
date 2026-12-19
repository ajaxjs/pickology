import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { ColumnsModel } from '../core/columns'
import type { OptionsInput, PickerOption, PickerValue } from '../core/types'
import { normalizeValues, optionValue, sameValues } from '../shared'
import type { PopupMode } from '../shared'
import { PickerPanel } from './PickerPanel'
import { Popup } from './Popup'
import { WheelColumn } from './WheelColumn'
import type { WheelItemInfo } from './WheelColumn'

export interface PickerProps {
  options?: OptionsInput
  /** 选中值：单列为标量，多列/多级为数组 */
  value?: PickerValue | PickerValue[]
  /** 值提交：dialog/popup 点确定时触发，block 滚动即触发 */
  onValueChange?: (value: PickerValue | PickerValue[]) => void
  open?: boolean
  onOpenChange?: (open: boolean) => void
  /** 滚动落点变化即触发（实时） */
  onChange?: (value: PickerValue | PickerValue[], selected: unknown) => void
  onConfirm?: (value: PickerValue | PickerValue[], selected: unknown) => void
  onCancel?: () => void
  mode?: PopupMode
  anchor?: string | HTMLElement
  itemLabel?: string
  itemValue?: string
  itemChildren?: string
  maxLevel?: number
  title?: ReactNode
  hint?: ReactNode
  foot?: ReactNode
  confirmText?: ReactNode
  cancelText?: ReactNode
  toolbar?: ReactNode
  renderItem?: (info: WheelItemInfo) => ReactNode
  itemHeight?: number
  lineCount?: number
  rotate?: number
  perspective?: number
  closeOnClickOverlay?: boolean
  teleport?: boolean
  zIndex?: number
}

interface ModelSnapshot {
  values: PickerValue[]
  selected: (PickerOption | undefined)[]
  output: PickerValue | PickerValue[]
  selectedOutput: unknown
}

function readModel(model: ColumnsModel, itemLabel: string, itemValue: string): ModelSnapshot {
  const values = model.columns.map(
    (list, i) => optionValue(list[model.indexes[i]], itemLabel, itemValue) ?? '',
  )
  const selected = model.columns.map((list, i) => list[model.indexes[i]])
  const single = !model.cascade && model.columns.length === 1
  return {
    values,
    selected,
    output: single ? (values[0] ?? '') : values,
    selectedOutput: single ? selected[0] : selected,
  }
}

/** 选择器：单列 / 多列 / 多级联动，列数由 maxLevel 或数据最大层级决定 */
export function Picker({
  options,
  value,
  onValueChange,
  open = false,
  onOpenChange,
  onChange,
  onConfirm,
  onCancel,
  mode = 'dialog',
  anchor,
  itemLabel = 'label',
  itemValue = 'value',
  itemChildren = 'children',
  maxLevel,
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
}: PickerProps) {
  const modelRef = useRef<ColumnsModel | null>(null)
  if (!modelRef.current) {
    modelRef.current = new ColumnsModel(options, { itemValue, itemChildren, maxLevel })
  }
  const model = modelRef.current

  const [columns, setColumns] = useState<PickerOption[][]>(() => model.columns.slice())
  const [indexes, setIndexes] = useState<number[]>(() => model.indexes.slice())
  const [cascade, setCascade] = useState(model.cascade)

  const valueRef = useRef(value)
  valueRef.current = value
  const changeRef = useRef(onChange)
  changeRef.current = onChange
  const valueChangeRef = useRef(onValueChange)
  valueChangeRef.current = onValueChange

  const sync = useCallback((): void => {
    const nextColumns = model.columns
    const nextIndexes = model.indexes
    setCascade(model.cascade)
    // 引用未变则不触发重渲染，避免内联 options 造成循环
    setColumns((prev) =>
      nextColumns.length !== prev.length || nextColumns.some((list, i) => list !== prev[i])
        ? nextColumns.slice()
        : prev,
    )
    setIndexes((prev) =>
      prev.length === nextIndexes.length && prev.every((item, i) => item === nextIndexes[i]) ? prev : nextIndexes.slice(),
    )
  }, [model])

  const snapshot = useMemo<ModelSnapshot>(
    () => ({
      values: columns.map((list, i) => optionValue(list[indexes[i]], itemLabel, itemValue) ?? ''),
      selected: columns.map((list, i) => list[indexes[i]]),
      output:
        !cascade && columns.length === 1
          ? (optionValue(columns[0]?.[indexes[0]], itemLabel, itemValue) ?? '')
          : columns.map((list, i) => optionValue(list[indexes[i]], itemLabel, itemValue) ?? ''),
      selectedOutput:
        !cascade && columns.length === 1 ? columns[0]?.[indexes[0]] : columns.map((list, i) => list[indexes[i]]),
    }),
    [columns, indexes, cascade, itemLabel, itemValue],
  )

  const valuesRef = useRef(snapshot.values)
  valuesRef.current = snapshot.values

  const applyValue = useCallback((): void => {
    const next = normalizeValues(valueRef.current)
    if (next.length && !sameValues(next, valuesRef.current)) model.setValues(next)
    sync()
  }, [model, sync])

  useEffect(() => {
    model.setOptions(options, { keepValue: true })
    applyValue()
  }, [options, model, applyValue])

  useEffect(() => {
    model.setMaxLevel(maxLevel)
    sync()
  }, [maxLevel, model, sync])

  useEffect(() => {
    applyValue()
  }, [value, applyValue])

  useEffect(() => {
    if (open) applyValue()
  }, [open, applyValue])

  const handleSettle = useCallback(
    (column: number, index: number): void => {
      model.setIndex(column, index)
      sync()
      const next = readModel(model, itemLabel, itemValue)
      changeRef.current?.(next.output, next.selectedOutput)
      if (mode === 'block') valueChangeRef.current?.(next.output)
    },
    [model, sync, itemLabel, itemValue, mode],
  )

  const handleConfirm = useCallback((): void => {
    const next = readModel(model, itemLabel, itemValue)
    valueChangeRef.current?.(next.output)
    onConfirm?.(next.output, next.selectedOutput)
    onOpenChange?.(false)
  }, [model, itemLabel, itemValue, onConfirm, onOpenChange])

  const handleCancel = useCallback((): void => {
    onCancel?.()
    onOpenChange?.(false)
  }, [onCancel, onOpenChange])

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
        onConfirm={handleConfirm}
        onCancel={handleCancel}
      >
        {columns.map((list, i) => (
          <WheelColumn
            key={i}
            columnIndex={i}
            index={indexes[i] ?? 0}
            options={list}
            itemLabel={itemLabel}
            itemHeight={itemHeight}
            lineCount={lineCount}
            rotate={rotate}
            perspective={perspective}
            renderItem={renderItem}
            onSettle={(next) => handleSettle(i, next)}
          />
        ))}
      </PickerPanel>
    </Popup>
  )
}

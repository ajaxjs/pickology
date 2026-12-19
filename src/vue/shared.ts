import type { PickerOption, PickerValue } from '../core/types'

export type PopupMode = 'dialog' | 'popup' | 'block'

export function optionValue(
  option: PickerOption | undefined,
  itemLabel: string,
  itemValue: string,
): PickerValue | undefined {
  if (!option) return undefined
  const raw = option[itemValue]
  if (raw !== undefined && raw !== null) return raw as PickerValue
  const label = option[itemLabel]
  return label === undefined || label === null ? undefined : (label as PickerValue)
}

export function normalizeValues(value: unknown): PickerValue[] {
  if (value === undefined || value === null || value === '') return []
  return Array.isArray(value) ? (value as PickerValue[]) : [value as PickerValue]
}

export function sameValues(a: PickerValue[], b: PickerValue[]): boolean {
  return a.length === b.length && a.every((value, i) => value === b[i])
}

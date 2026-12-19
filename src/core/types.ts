export type PickerValue = string | number

import type { Picker } from './picker'
import type { Wheel } from './wheel'

export interface PickerOption {
  label?: string
  value?: PickerValue
  disabled?: boolean
  children?: PickerOption[]
  [key: string]: unknown
}

/** 单列 / 多列 / 多级（含 children）三种形态 */
export type OptionsInput = PickerOption[] | PickerOption[][]

export interface ColumnConfig {
  options?: PickerOption[]
  /** 已存在的 item 容器，读取其子元素的 data-* 作为数据 */
  el?: string | HTMLElement
  itemLabel?: string
  itemValue?: string
  itemHeight?: number
  lineCount?: number
  rotate?: number
}

export interface ScrollerOptions {
  /** 吸附步长（px），同时是 index 的换算单位 */
  itemHeight?: number
  /** y 的下界，对应最后一个 item */
  min?: number
  /** y 的上界，对应 index 0 */
  max?: number
  /** 越界橡皮筋，默认 true */
  bounce?: boolean
  /** 鼠标滚轮每格移动的 item 数，默认 1 */
  wheelStep?: number
  /** 落点修正，用于跳过禁用项 */
  snapTo?: (index: number) => number
  /** 事件监听元素，默认取 track 的父元素 */
  listenEl?: HTMLElement | null
  onScroll?: (y: number, indexFloat: number) => void
  /** 目标确定的瞬间触发（动画开始前） */
  onSettle?: (index: number) => void
  onScrollEnd?: (y: number, index: number) => void
}

export interface ScrollToOptions {
  animate?: boolean
  duration?: number
  /** 不触发 onSettle */
  silent?: boolean
}

export interface WheelOptions {
  itemHeight?: number
  /** 可见行数，自动取奇数，默认 5 */
  lineCount?: number
  /** 3D 旋转角/行，0 为平面模式，默认 20 */
  rotate?: number
  perspective?: number
  options?: PickerOption[]
  itemLabel?: string
  itemValue?: string
  renderItem?: (option: PickerOption, index: number) => HTMLElement
  formatter?: (option: PickerOption, index: number) => string
  value?: PickerValue
  defaultIndex?: number
  onChange?: (index: number, option: PickerOption | undefined, wheel: Wheel) => void
}

export interface SetOptionsOptions {
  /** 原值仍存在则保持，否则回到第 0 项 */
  keepValue?: boolean
  animate?: boolean
}

export interface PickerOptions {
  el: string | HTMLElement
  options?: OptionsInput
  columns?: ColumnConfig[]
  itemHeight?: number
  lineCount?: number
  rotate?: number
  perspective?: number
  itemLabel?: string
  itemValue?: string
  itemChildren?: string
  /** 级联时固定列数：不足补空列、超出截断；不传则取数据的最大层级 */
  maxLevel?: number
  value?: PickerValue | PickerValue[]
  defaultIndex?: number[]
  onChange?: (values: PickerValue[], selected: (PickerOption | undefined)[], picker: Picker) => void
}

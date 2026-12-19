import { childrenOf, isCascadeTree, isMultiColumn, treeDepth } from './cascade'
import type { OptionsInput, PickerOption, PickerValue } from './types'
import { nearestEnabled } from './utils'

export interface ColumnsModelOptions {
  itemValue?: string
  itemChildren?: string
  /** 固定层级数；0 或不传表示取数据的最大层级 */
  maxLevel?: number
}

/** 0 表示自动（按数据最大层级） */
function normalizeLevel(level: number | undefined): number {
  if (level === undefined || level === null) return 0
  const n = Math.floor(level)
  return Number.isFinite(n) && n > 0 ? n : 0
}

/**
 * 列数据模型：单列 / 多列 / 多级联动的列生成、选中索引、禁用吸附。
 * 不涉及 DOM，核心层 Picker 与 Vue 组件共用同一套联动规则。
 */
export class ColumnsModel {
  private isCascade: boolean

  private tree: PickerOption[] = []
  private cols: PickerOption[][] = []
  private idx: number[] = []
  private itemValue: string
  private itemChildren: string
  private maxLevel: number
  private depth = 1

  constructor(input: OptionsInput | undefined, options: ColumnsModelOptions = {}) {
    this.itemValue = options.itemValue ?? 'value'
    this.itemChildren = options.itemChildren ?? 'children'
    this.maxLevel = normalizeLevel(options.maxLevel)
    this.isCascade = this.detect(input)
    this.rebuild([])
  }

  /** 数据源可能从单列换成多级，每次都要重新判定 */
  get cascade(): boolean {
    return this.isCascade
  }

  /** 级联时固定的列数：显式设置优先，否则取数据最大层级 */
  get levelCount(): number {
    return this.maxLevel > 0 ? this.maxLevel : this.depth
  }

  setMaxLevel(level: number | undefined): void {
    const next = normalizeLevel(level)
    if (next === this.maxLevel) return
    this.maxLevel = next
    this.rebuild(this.getValues())
  }

  get columns(): PickerOption[][] {
    return this.cols
  }

  get indexes(): number[] {
    return this.idx
  }

  getColumnCount(): number {
    return this.cols.length
  }

  getOptions(column: number): PickerOption[] {
    return this.cols[column] ?? []
  }

  getIndex(column: number): number {
    return this.idx[column] ?? 0
  }

  getOption(column: number): PickerOption | undefined {
    return this.cols[column]?.[this.idx[column] ?? 0]
  }

  getSelected(): (PickerOption | undefined)[] {
    return this.cols.map((_, i) => this.getOption(i))
  }

  getValues(): PickerValue[] {
    return this.cols.map((_, i) => this.valueOf(this.getOption(i)) ?? '')
  }

  valueOf(option: PickerOption | undefined): PickerValue | undefined {
    if (!option) return undefined
    const raw = option[this.itemValue]
    if (raw !== undefined && raw !== null) return raw as PickerValue
    const label = option.label
    return label === undefined || label === null ? undefined : (label as PickerValue)
  }

  indexOfValue(column: number, value: PickerValue | undefined): number {
    if (value === undefined) return -1
    return this.getOptions(column).findIndex((option) => this.valueOf(option) === value)
  }

  /** 某一列落到 index，级联列立即按新路径重算 */
  setIndex(column: number, index: number): void {
    const list = this.cols[column]
    if (!list || !list.length) return
    const dir = Math.sign(index - (this.idx[column] ?? 0)) || 1
    const snapped = this.snap(list, index, dir)
    const values = this.getValues()
    this.idx[column] = snapped
    values[column] = this.valueOf(list[snapped]) ?? ''
    this.rebuild(values)
  }

  setValues(values: PickerValue | PickerValue[]): void {
    const list = Array.isArray(values) ? values : [values]
    const merged = this.getValues().map((value, i) => (i < list.length ? list[i] : value))
    this.rebuild(merged)
  }

  /** 按索引定位，用于值可能重复的场景（如农历闰月） */
  setIndexes(indexes: number[]): void {
    if (!this.cascade) {
      this.idx = this.cols.map((list, i) => this.snap(list, indexes[i] ?? this.idx[i] ?? 0, 1))
      return
    }
    const level = this.levelCount
    const cols: PickerOption[][] = [this.tree]
    const idx: number[] = [this.snap(this.tree, indexes[0] ?? 0, 1)]
    for (let i = 0; i < level - 1; i++) {
      const children = childrenOf(cols[i][idx[i]], this.itemChildren)
      cols.push(children)
      idx.push(this.snap(children, indexes[i + 1] ?? 0, 1))
    }
    this.cols = cols
    this.idx = idx
  }

  setOptions(input: OptionsInput | undefined, options: { keepValue?: boolean } = {}): void {
    const keep = options.keepValue !== false
    const values = keep ? this.getValues() : []
    const indexes = keep ? this.idx.slice() : []
    this.isCascade = this.detect(input)
    this.idx = indexes
    this.rebuild(values)
  }

  private detect(input: OptionsInput | undefined): boolean {
    const raw = (input ?? []) as unknown[]
    if (isMultiColumn(raw)) {
      this.tree = []
      this.cols = raw
      return false
    }
    const list = raw as PickerOption[]
    const cascade = isCascadeTree(list, this.itemChildren)
    this.tree = list
    this.cols = [list]
    this.depth = cascade ? treeDepth(list, this.itemChildren) : 1
    return cascade
  }

  /** 依据 values 重新解析各列选中项；级联时列数固定，不足补空列、超出截断 */
  private rebuild(values: (PickerValue | undefined)[]): void {
    if (!this.isCascade) {
      this.idx = this.cols.map((list, i) => this.resolve(list, values[i], this.idx[i]))
      return
    }
    const level = this.levelCount
    const cols: PickerOption[][] = [this.tree]
    const idx: number[] = [this.resolve(this.tree, values[0], this.idx[0])]
    for (let i = 0; i < level - 1; i++) {
      const children = childrenOf(cols[i][idx[i]], this.itemChildren)
      cols.push(children)
      idx.push(this.resolve(children, values[i + 1], this.idx[i + 1]))
    }
    this.cols = cols
    this.idx = idx
  }

  /** 有值时按值定位（找不到则回到第 0 项），无值时沿用原索引 */
  private resolve(list: PickerOption[], value: PickerValue | undefined, fallback?: number): number {
    if (value !== undefined) {
      const found = list.findIndex((option) => this.valueOf(option) === value)
      return this.snap(list, found >= 0 ? found : 0, 1)
    }
    return this.snap(list, fallback ?? 0, 1)
  }

  private snap(list: PickerOption[], index: number, dir: number): number {
    return nearestEnabled(list.length, (i) => !!list[i]?.disabled, index, dir)
  }
}

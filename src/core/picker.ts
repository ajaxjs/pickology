import { ColumnsModel } from './columns'
import type { ColumnConfig, OptionsInput, PickerOption, PickerOptions, PickerValue, WheelOptions } from './types'
import { resolveEl } from './utils'
import { Wheel } from './wheel'

const SEP = '\u0000'

export interface PickerSetOptions {
  animate?: boolean
}

/**
 * 多列编排：单列 / 多列 / 多级联动。
 * 某一列落点确定的瞬间就会重算后续列的数据并触发 onChange。
 */
export class Picker {
  readonly el: HTMLElement

  private model: ColumnsModel | null = null
  private wheels: Wheel[] = []
  private createdEls: HTMLElement[] = []
  private columnConfigs: ColumnConfig[] = []
  private suppress = false
  private changeHandler?: PickerOptions['onChange']
  private defaults: {
    itemHeight: number
    lineCount: number
    rotate: number
    perspective: number
    itemLabel: string
    itemValue: string
  }

  constructor(options: PickerOptions) {
    const el = resolveEl(options.el)
    if (!el) throw new Error('[pickology] Picker: 找不到容器元素')
    this.el = el
    el.classList.add('pk-picker')

    this.defaults = {
      itemHeight: options.itemHeight ?? 44,
      lineCount: options.lineCount ?? 5,
      rotate: options.rotate ?? 20,
      perspective: options.perspective ?? 1000,
      itemLabel: options.itemLabel ?? 'label',
      itemValue: options.itemValue ?? 'value',
    }
    this.changeHandler = options.onChange

    if (options.columns?.length) {
      this.columnConfigs = options.columns
      this.columnConfigs.forEach((config) => this.appendColumn(config.options, config))
      this.applyInitial(this.wheels.map((_, i) => i), options.value, options.defaultIndex)
      return
    }

    this.model = new ColumnsModel(options.options, {
      itemValue: this.defaults.itemValue,
      itemChildren: options.itemChildren,
      maxLevel: options.maxLevel,
    })
    this.model.setValues(options.value ?? [])
    if (options.defaultIndex?.length) this.model.setIndexes(options.defaultIndex)
    this.syncWheels(false)
  }

  getValues(): PickerValue[] {
    if (this.model) return this.model.getValues()
    return this.wheels.map((wheel) => wheel.getValue() ?? '')
  }

  getIndexes(): number[] {
    if (this.model) return this.model.indexes.slice()
    return this.wheels.map((wheel) => wheel.getIndex())
  }

  getSelected(): (PickerOption | undefined)[] {
    if (this.model) return this.model.getSelected()
    return this.wheels.map((wheel) => wheel.getOption())
  }

  getWheels(): Wheel[] {
    return this.wheels
  }

  getColumnCount(): number {
    return this.wheels.length
  }

  isCascade(): boolean {
    return this.model?.cascade ?? false
  }

  setValues(values: PickerValue | PickerValue[], options: PickerSetOptions = {}): void {
    const before = this.signature()
    this.suppress = true
    if (this.model) {
      this.model.setValues(values)
      this.syncWheels(options.animate ?? false)
    } else {
      const list = Array.isArray(values) ? values : [values]
      this.wheels.forEach((wheel, i) => {
        if (i >= list.length) return
        wheel.scrollToValue(list[i], { animate: options.animate ?? false, silent: true })
      })
    }
    this.suppress = false
    if (this.signature() !== before) this.emitChange()
  }

  setIndexes(indexes: number[], options: PickerSetOptions = {}): void {
    const before = this.signature()
    this.suppress = true
    if (this.model) {
      this.model.setIndexes(indexes)
      this.syncWheels(options.animate ?? false)
    } else {
      this.wheels.forEach((wheel, i) => {
        wheel.scrollToIndex(indexes[i] ?? 0, { animate: options.animate ?? false, silent: true })
      })
    }
    this.suppress = false
    if (this.signature() !== before) this.emitChange()
  }

  /** 整体替换数据源（columns 模式下需传入与列数一致的多列数据） */
  setOptions(input: OptionsInput, options: { keepValue?: boolean } = {}): void {
    const before = this.signature()
    this.suppress = true
    if (this.model) {
      this.model.setOptions(input, options)
      this.syncWheels(false)
    } else {
      const raw = (input ?? []) as unknown[]
      if (Array.isArray(raw[0]) && raw.length === this.wheels.length) {
        raw.forEach((list, i) => this.wheels[i].setOptions(list as PickerOption[], options))
      }
    }
    this.suppress = false
    if (this.signature() !== before) this.emitChange()
  }

  destroy(): void {
    this.wheels.forEach((wheel) => wheel.destroy())
    this.createdEls.forEach((el) => el.remove())
    this.wheels = []
    this.createdEls = []
    this.model = null
    this.el.classList.remove('pk-picker')
  }

  /** 把模型的列与索引同步到各列 Wheel */
  private syncWheels(animate: boolean): void {
    if (!this.model) return
    const columns = this.model.columns

    while (this.wheels.length > columns.length) this.removeColumn(this.wheels.length - 1)
    while (this.wheels.length < columns.length) this.appendColumn(columns[this.wheels.length])

    columns.forEach((options, i) => {
      const wheel = this.wheels[i]
      if (!wheel) return
      if (wheel.getOptions() !== options) wheel.setOptions(options, { keepValue: false, animate: false })
      const target = this.model?.getIndex(i) ?? 0
      // 已在目标位置的列不再重设，否则会打断它正在播放的惯性动画
      if (wheel.getIndex() !== target) wheel.scrollToIndex(target, { animate, silent: true })
    })
  }

  private applyInitial(columns: number[], value: PickerValue | PickerValue[] | undefined, defaultIndex?: number[]): void {
    const values = value === undefined || value === null ? [] : Array.isArray(value) ? value : [value]
    columns.forEach((i) => {
      const wheel = this.wheels[i]
      if (!wheel) return
      const target = values[i]
      if (target !== undefined && wheel.indexOfValue(target) >= 0) wheel.scrollToValue(target, { animate: false, silent: true })
      else wheel.scrollToIndex(defaultIndex?.[i] ?? 0, { animate: false, silent: true })
    })
  }

  private appendColumn(options: PickerOption[] | undefined, config?: ColumnConfig): Wheel {
    const provided = config?.el ? resolveEl(config.el) : null
    let columnEl = provided
    if (!columnEl) {
      columnEl = document.createElement('div')
      columnEl.className = 'pk-picker__column'
      this.createdEls.push(columnEl)
      this.el.append(columnEl)
    }
    const wheelOptions: WheelOptions = {
      itemHeight: config?.itemHeight ?? this.defaults.itemHeight,
      lineCount: config?.lineCount ?? this.defaults.lineCount,
      rotate: config?.rotate ?? this.defaults.rotate,
      perspective: this.defaults.perspective,
      itemLabel: config?.itemLabel ?? this.defaults.itemLabel,
      itemValue: config?.itemValue ?? this.defaults.itemValue,
      options,
      onChange: (index, _option, wheel) => this.handleWheelChange(wheel, index),
    }
    const wheel = new Wheel(columnEl, wheelOptions)
    this.wheels.push(wheel)
    return wheel
  }

  private removeColumn(index: number): void {
    const wheel = this.wheels[index]
    if (!wheel) return
    const el = wheel.el
    wheel.destroy()
    const created = this.createdEls.indexOf(el)
    if (created >= 0) {
      el.remove()
      this.createdEls.splice(created, 1)
    }
    this.wheels.splice(index, 1)
  }

  private handleWheelChange(wheel: Wheel, index: number): void {
    if (this.suppress) return
    const column = this.wheels.indexOf(wheel)
    if (column < 0) return
    this.suppress = true
    if (this.model) {
      this.model.setIndex(column, index)
      this.syncWheels(false)
    }
    this.suppress = false
    this.emitChange()
  }

  private signature(): string {
    return `${this.getIndexes().join(',')}|${this.getValues().join(SEP)}`
  }

  private emitChange(): void {
    this.changeHandler?.(this.getValues(), this.getSelected(), this)
  }
}

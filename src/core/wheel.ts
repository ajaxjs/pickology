import { WheelPainter } from './paint'
import { Scroller } from './scroller'
import type { PickerOption, PickerValue, ScrollToOptions, SetOptionsOptions, WheelOptions } from './types'
import { nearestEnabled, resolveEl, toOddLineCount } from './utils'

const ITEM_CLASS = 'pk-wheel__item'

/**
 * 单列滚轮。渲染 item、维护选中索引，并在落点确定的瞬间触发 onChange。
 */
export class Wheel {
  readonly el: HTMLElement

  private track: HTMLElement
  private scroller: Scroller
  private itemHeight: number
  private lineCount: number
  private rotate: number
  private itemLabel: string
  private itemValue: string
  private renderItem?: (option: PickerOption, index: number) => HTMLElement
  private formatter?: (option: PickerOption, index: number) => string
  private changeHandler?: WheelOptions['onChange']

  private list: PickerOption[] = []
  private items: HTMLElement[] = []
  private painter: WheelPainter
  private index = 0
  private selectedMark = -1
  private suppressChange = false

  constructor(el: string | HTMLElement, options: WheelOptions = {}) {
    const root = resolveEl(el)
    if (!root) throw new Error('[pickology] Wheel: 找不到容器元素')
    this.el = root
    this.itemHeight = options.itemHeight ?? 44
    this.lineCount = toOddLineCount(options.lineCount ?? 5)
    this.rotate = options.rotate ?? 20
    this.itemLabel = options.itemLabel ?? 'label'
    this.itemValue = options.itemValue ?? 'value'
    this.renderItem = options.renderItem
    this.formatter = options.formatter
    this.changeHandler = options.onChange
    this.painter = new WheelPainter({ lineCount: this.lineCount, rotate: this.rotate })

    root.classList.add('pk-wheel')
    root.style.height = `${this.lineCount * this.itemHeight}px`
    root.style.perspective = `${options.perspective ?? 1000}px`
    root.style.setProperty('--pk-item-height', `${this.itemHeight}px`)
    root.setAttribute('role', 'listbox')
    if (!root.hasAttribute('tabindex')) root.setAttribute('tabindex', '0')

    const adopted = !options.options && root.children.length > 0 ? this.adoptDom(root) : null
    this.track = document.createElement('div')
    this.track.className = 'pk-wheel__track'
    this.track.style.transformStyle = 'preserve-3d'

    const mask = document.createElement('div')
    mask.className = 'pk-wheel__mask'
    root.append(mask, this.track)
    if (adopted) this.track.append(...adopted)

    this.scroller = new Scroller(this.track, {
      itemHeight: this.itemHeight,
      listenEl: root,
      snapTo: (i) => this.nearestEnabled(i, Math.sign(i - this.index) || 1),
      onScroll: (_y, indexFloat) => this.paint(indexFloat),
      onSettle: (i) => this.handleSettle(i),
    })

    root.addEventListener('click', this.handleClick)

    this.list = adopted ? this.readOptions(adopted) : (options.options ?? [])
    this.render(adopted)

    let initial = options.defaultIndex ?? 0
    if (options.value !== undefined) {
      const found = this.indexOfValue(options.value)
      if (found >= 0) initial = found
    }
    this.suppressChange = true
    this.scrollToIndex(initial, { animate: false })
    this.suppressChange = false
  }

  getIndex(): number {
    return this.index
  }

  getOption(): PickerOption | undefined {
    return this.list[this.index]
  }

  getValue(): PickerValue | undefined {
    return this.valueAt(this.index)
  }

  getOptions(): PickerOption[] {
    return this.list
  }

  getCount(): number {
    return this.list.length
  }

  indexOfValue(value: PickerValue | undefined): number {
    if (value === undefined) return -1
    return this.list.findIndex((option) => this.valueOf(option) === value)
  }

  scrollToIndex(index: number, options: ScrollToOptions = {}): void {
    if (!this.list.length) return
    if (options.silent !== true) {
      this.scroller.scrollToIndex(index, options)
      return
    }
    const target = this.nearestEnabled(index, 1)
    this.scroller.scrollToIndex(target, options)
    this.index = target
    this.markSelected(target)
  }

  scrollToValue(value: PickerValue, options: ScrollToOptions = {}): void {
    const found = this.indexOfValue(value)
    this.scrollToIndex(found >= 0 ? found : 0, options)
  }

  /** 替换数据；默认保留原值（仍存在时），否则回到第 0 项 */
  setOptions(next: PickerOption[] | undefined, config: SetOptionsOptions = {}): void {
    const previous = config.keepValue !== false ? this.getValue() : undefined
    this.list = next ?? []
    this.render()
    let index = 0
    if (previous !== undefined) {
      const found = this.indexOfValue(previous)
      if (found >= 0) index = found
    }
    this.scroller.updateRange(this.minY(), this.maxY())
    this.scrollToIndex(index, { animate: config.animate ?? false, silent: true })
    this.paint(this.scroller.getIndexFloat())
  }

  destroy(): void {
    this.el.removeEventListener('click', this.handleClick)
    this.scroller.destroy()
    this.track.remove()
    this.el.querySelector('.pk-wheel__mask')?.remove()
    this.items = []
    this.list = []
  }

  private minY(): number {
    return this.maxY() - Math.max(0, this.list.length - 1) * this.itemHeight
  }

  private maxY(): number {
    return Math.floor(this.lineCount / 2) * this.itemHeight
  }

  private valueAt(index: number): PickerValue | undefined {
    return this.valueOf(this.list[index])
  }

  private valueOf(option: PickerOption | undefined): PickerValue | undefined {
    if (!option) return undefined
    const raw = option[this.itemValue]
    if (raw !== undefined && raw !== null) return raw as PickerValue
    const label = option[this.itemLabel]
    return label === undefined || label === null ? undefined : (label as PickerValue)
  }

  private textOf(option: PickerOption, index: number): string {
    if (this.formatter) return this.formatter(option, index)
    const label = option[this.itemLabel]
    return label === undefined || label === null ? '' : String(label)
  }

  /** 沿运动方向找最近的可用项，找不到再反向找 */
  private nearestEnabled(index: number, dir: number): number {
    return nearestEnabled(this.list.length, (i) => !!this.list[i]?.disabled, index, dir)
  }

  /** 直接采用容器里已有的子元素作为 item */
  private adoptDom(root: HTMLElement): HTMLElement[] {
    return Array.from(root.children) as HTMLElement[]
  }

  private readOptions(elements: HTMLElement[]): PickerOption[] {
    const labelAttr = `data-${this.itemLabel.toLowerCase()}`
    const valueAttr = `data-${this.itemValue.toLowerCase()}`
    return elements.map((element) => {
      const text = (element.textContent ?? '').trim()
      const label = element.getAttribute(labelAttr) ?? element.getAttribute('data-label') ?? text
      const value = element.getAttribute(valueAttr) ?? element.getAttribute('data-value') ?? label
      const disabled =
        element.hasAttribute('disabled') ||
        element.hasAttribute('data-disabled') ||
        element.getAttribute('aria-disabled') === 'true'
      const option: PickerOption = { label, value, disabled }
      option[this.itemLabel] = label
      option[this.itemValue] = value
      return option
    })
  }

  private render(adopted?: HTMLElement[] | null): void {
    this.track.replaceChildren()
    this.items = []
    this.painter.reset()
    this.selectedMark = -1
    if (!this.list.length) {
      this.scroller?.updateRange(this.minY(), this.maxY())
      return
    }

    const fragment = document.createDocumentFragment()
    this.list.forEach((option, i) => {
      const element = adopted?.[i] ?? this.createItem(option, i)
      if (!adopted) this.fillItem(element, option, i)
      element.classList.add(ITEM_CLASS)
      element.dataset.index = String(i)
      element.style.height = `${this.itemHeight}px`
      element.setAttribute('role', 'option')
      if (option.disabled) {
        element.classList.add(`${ITEM_CLASS}--disabled`)
        element.setAttribute('aria-disabled', 'true')
      } else {
        element.classList.remove(`${ITEM_CLASS}--disabled`)
        element.removeAttribute('aria-disabled')
      }
      if (!this.rotate) element.style.transform = ''
      fragment.append(element)
      this.items.push(element)
    })
    this.track.append(fragment)
    this.scroller?.updateRange(this.minY(), this.maxY())
  }

  private createItem(option: PickerOption, index: number): HTMLElement {
    if (this.renderItem) return this.renderItem(option, index)
    const element = document.createElement('div')
    element.textContent = this.textOf(option, index)
    return element
  }

  private fillItem(element: HTMLElement, option: PickerOption, index: number): void {
    if (this.renderItem) return
    element.textContent = this.textOf(option, index)
    element.setAttribute('data-label', String(option[this.itemLabel] ?? ''))
    element.setAttribute('data-value', String(this.valueOf(option) ?? ''))
  }

  private handleSettle(index: number): void {
    const changed = index !== this.index
    this.index = index
    this.markSelected(index)
    if (changed && !this.suppressChange) this.changeHandler?.(index, this.list[index], this)
  }

  private markSelected(index: number): void {
    if (index === this.selectedMark) return
    const previous = this.selectedMark
    this.selectedMark = index
    if (previous >= 0) this.applySelected(this.items[previous], false)
    this.applySelected(this.items[index], true)
  }

  private applySelected(item: HTMLElement | undefined, selected: boolean): void {
    if (!item) return
    item.classList.toggle(`${ITEM_CLASS}--selected`, selected)
    item.setAttribute('aria-selected', selected ? 'true' : 'false')
  }

  private paint(indexFloat: number): void {
    this.painter.paint(this.items, indexFloat)
  }

  private handleClick = (e: MouseEvent): void => {
    if (this.scroller.hasMoved()) return
    const target = (e.target as HTMLElement | null)?.closest?.(`.${ITEM_CLASS}`) as HTMLElement | null
    if (!target || !this.el.contains(target)) return
    const index = Number(target.dataset.index)
    if (!Number.isFinite(index) || this.list[index]?.disabled) return
    this.scrollToIndex(index, { animate: true })
  }
}

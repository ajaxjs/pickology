import { beforeEach, describe, expect, it, vi } from 'vitest'
import { Scroller } from '../src/core/scroller'
import type { ScrollerOptions } from '../src/core/types'
import { drag, mount } from './helpers'

const ITEM = 44
const LINE = 5
const BASE = Math.floor(LINE / 2) * ITEM

function setup(count: number, options: ScrollerOptions = {}) {
  const host = mount('<div class="viewport"><div class="track"></div></div>')
  const track = host.querySelector('.track') as HTMLElement
  const onSettle = vi.fn()
  const onScrollEnd = vi.fn()
  const scroller = new Scroller(track, {
    itemHeight: ITEM,
    min: BASE - (count - 1) * ITEM,
    max: BASE,
    onSettle,
    onScrollEnd,
    ...options,
  })
  return { host, track, scroller, onSettle, onScrollEnd }
}

function fire(target: HTMLElement, type: string, init: Record<string, unknown>): void {
  const event = new MouseEvent(type, { bubbles: true, cancelable: true })
  for (const [key, value] of Object.entries(init)) Object.defineProperty(event, key, { value })
  target.dispatchEvent(event)
}

describe('Scroller', () => {
  beforeEach(() => {
    document.body.replaceChildren()
  })

  it('初始停在 index 0，max 对应 index 0', () => {
    const { scroller } = setup(9)
    expect(scroller.getY()).toBe(BASE)
    expect(scroller.getIndex()).toBe(0)
    expect(scroller.getMaxIndex()).toBe(8)
  })

  it('scrollToIndex 不带动画时立即到位并触发 onScrollEnd', () => {
    const { scroller, onScrollEnd } = setup(9)
    scroller.scrollToIndex(4, { animate: false })
    expect(scroller.getY()).toBe(BASE - 4 * ITEM)
    expect(scroller.getIndex()).toBe(4)
    expect(onScrollEnd).toHaveBeenCalledWith(BASE - 4 * ITEM, 4)
  })

  it('慢速拖拽松手吸附到最近的 item', () => {
    const { scroller, onSettle } = setup(9)
    scroller.scrollToIndex(4, { animate: false, silent: true })
    drag(scroller.listenEl, [
      { y: 0, t: 0 },
      { y: -10, t: 400 },
      { y: -20, t: 800 },
      { y: -20, t: 801 },
    ])
    expect(onSettle).toHaveBeenCalledWith(4)
  })

  it('快速甩动带惯性，落点远于拖拽距离', () => {
    const { scroller, onSettle } = setup(30)
    scroller.scrollToIndex(4, { animate: false, silent: true })
    drag(scroller.listenEl, [
      { y: 0, t: 0 },
      { y: -100, t: 100 },
      { y: -100, t: 101 },
    ])
    const index = onSettle.mock.calls[0][0] as number
    expect(index).toBeGreaterThan(6)
    expect(index).toBeLessThanOrEqual(29)
  })

  it('甩动被限制在最后一项', () => {
    const { scroller, onSettle } = setup(9)
    scroller.scrollToIndex(4, { animate: false, silent: true })
    drag(scroller.listenEl, [
      { y: 0, t: 0 },
      { y: -400, t: 20 },
      { y: -400, t: 21 },
    ])
    expect(onSettle).toHaveBeenCalledWith(8)
  })

  it('onSettle 在松手瞬间同步触发，早于动画结束', () => {
    const { scroller, onSettle, onScrollEnd } = setup(30)
    scroller.scrollToIndex(4, { animate: false, silent: true })
    drag(scroller.listenEl, [
      { y: 0, t: 0 },
      { y: -100, t: 100 },
      { y: -100, t: 101 },
    ])
    expect(onSettle).toHaveBeenCalledTimes(1)
    expect(onScrollEnd).not.toHaveBeenCalled()
    expect(scroller.getY()).not.toBe(BASE - onSettle.mock.calls[0][0] * ITEM)
  })

  it('越界拖拽松手弹回边界', () => {
    const { scroller, onSettle } = setup(9)
    drag(scroller.listenEl, [
      { y: 0, t: 0 },
      { y: 100, t: 50 },
      { y: 100, t: 51 },
    ])
    expect(scroller.getY()).toBeGreaterThan(BASE)
    expect(onSettle).toHaveBeenLastCalledWith(0)
  })

  it('snapTo 跳过禁用项', () => {
    const disabled = new Set([1, 2, 3])
    const { scroller, onSettle } = setup(9, {
      snapTo: (index) => (disabled.has(index) ? 4 : index),
    })
    scroller.scrollToIndex(1, { animate: false })
    expect(onSettle).toHaveBeenCalledWith(4)
    expect(scroller.getIndex()).toBe(4)
  })

  it('滚轮每格移动一项', () => {
    const { scroller, onSettle } = setup(9)
    fire(scroller.listenEl, 'wheel', { deltaY: 120 })
    expect(onSettle).toHaveBeenCalledWith(1)
    fire(scroller.listenEl, 'wheel', { deltaY: -120 })
    expect(onSettle).toHaveBeenLastCalledWith(0)
  })

  it('键盘上下键与 Home/End', () => {
    const { scroller, onSettle } = setup(9)
    fire(scroller.listenEl, 'keydown', { key: 'ArrowDown' })
    expect(onSettle).toHaveBeenLastCalledWith(1)
    fire(scroller.listenEl, 'keydown', { key: 'End' })
    expect(onSettle).toHaveBeenLastCalledWith(8)
    fire(scroller.listenEl, 'keydown', { key: 'Home' })
    expect(onSettle).toHaveBeenLastCalledWith(0)
  })

  it('拖拽时跟手位移 1:1，并写入 transform', () => {
    const { scroller, track } = setup(9)
    scroller.scrollToIndex(4, { animate: false, silent: true })
    drag(scroller.listenEl, [
      { y: 0, t: 0 },
      { y: -30, t: 10 },
      { y: -30, t: 900 },
      { y: -30, t: 901 },
    ])
    expect(track.style.transform).toBe('translate3d(0, -118px, 0)')
  })

  it('updateRange 后越界位置被收回', () => {
    const { scroller } = setup(9)
    scroller.scrollToIndex(8, { animate: false, silent: true })
    scroller.updateRange(BASE - 2 * ITEM, BASE)
    expect(scroller.getMaxIndex()).toBe(2)
    expect(scroller.getY()).toBe(BASE - 2 * ITEM)
  })

  it('destroy 后不再响应事件', () => {
    const { scroller, onSettle } = setup(9)
    scroller.destroy()
    fire(scroller.listenEl, 'wheel', { deltaY: 120 })
    expect(onSettle).not.toHaveBeenCalled()
  })
})

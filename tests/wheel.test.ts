import { beforeEach, describe, expect, it, vi } from 'vitest'
import { Wheel } from '../src/core/wheel'
import { drag, mount, range } from './helpers'

function options(count: number) {
  return range(count, 'v')
}

describe('Wheel', () => {
  beforeEach(() => {
    document.body.replaceChildren()
  })

  it('根据 options 渲染 item，并写入 data-label / data-value', () => {
    const host = mount('<div class="wheel"></div>')
    const wheel = new Wheel(host.querySelector('.wheel') as HTMLElement, { options: options(4) })
    const items = wheel.el.querySelectorAll<HTMLElement>('.pk-wheel__item')
    expect(items).toHaveLength(4)
    expect(items[1].textContent).toBe('v1')
    expect(items[1].getAttribute('data-label')).toBe('v1')
    expect(items[1].getAttribute('data-value')).toBe('v1')
    expect(items[1].style.height).toBe('44px')
  })

  it('行高与行数决定容器高度，行数强制为奇数', () => {
    const host = mount('<div class="wheel"></div>')
    const wheel = new Wheel(host.querySelector('.wheel') as HTMLElement, {
      options: options(9),
      itemHeight: 40,
      lineCount: 4,
    })
    expect(wheel.el.style.height).toBe('200px')
    expect(wheel.el.querySelectorAll('.pk-wheel__item')).toHaveLength(9)
  })

  it('自定义 itemLabel / itemValue', () => {
    const host = mount('<div class="wheel"></div>')
    const wheel = new Wheel(host.querySelector('.wheel') as HTMLElement, {
      options: [{ text: '甲', id: 1 }, { text: '乙', id: 2 }],
      itemLabel: 'text',
      itemValue: 'id',
    })
    expect(wheel.el.querySelector('.pk-wheel__item')!.textContent).toBe('甲')
    expect(wheel.getValue()).toBe(1)
  })

  it('value / defaultIndex 决定初始位置', () => {
    const host = mount('<div class="wheel"></div><div class="wheel2"></div>')
    const byValue = new Wheel(host.querySelector('.wheel') as HTMLElement, {
      options: options(9),
      value: 'v5',
    })
    expect(byValue.getIndex()).toBe(5)
    const byIndex = new Wheel(host.querySelector('.wheel2') as HTMLElement, {
      options: options(9),
      defaultIndex: 3,
    })
    expect(byIndex.getIndex()).toBe(3)
    expect(byIndex.getValue()).toBe('v3')
  })

  it('scrollToIndex / scrollToValue 更新选中项', () => {
    const host = mount('<div class="wheel"></div>')
    const onChange = vi.fn()
    const wheel = new Wheel(host.querySelector('.wheel') as HTMLElement, { options: options(9), onChange })
    wheel.scrollToIndex(6, { animate: false })
    expect(wheel.getIndex()).toBe(6)
    expect(onChange).toHaveBeenCalledWith(6, { label: 'v6', value: 'v6' }, wheel)
    wheel.scrollToValue('v2', { animate: false })
    expect(wheel.getIndex()).toBe(2)
    expect(wheel.el.querySelectorAll('.pk-wheel__item--selected')[0].textContent).toBe('v2')
  })

  it('点击 item 选中该项', () => {
    const host = mount('<div class="wheel"></div>')
    const onChange = vi.fn()
    const wheel = new Wheel(host.querySelector('.wheel') as HTMLElement, { options: options(9), onChange })
    const items = wheel.el.querySelectorAll<HTMLElement>('.pk-wheel__item')
    items[3].dispatchEvent(new MouseEvent('click', { bubbles: true }))
    expect(onChange).toHaveBeenCalledWith(3, { label: 'v3', value: 'v3' }, wheel)
  })

  it('禁用项显示但不可点击，落点也会跳过', () => {
    const host = mount('<div class="wheel"></div>')
    const data = options(9).map((option, i) => ({ ...option, disabled: i === 1 || i === 2 }))
    const onChange = vi.fn()
    const wheel = new Wheel(host.querySelector('.wheel') as HTMLElement, { options: data, onChange })

    const items = wheel.el.querySelectorAll<HTMLElement>('.pk-wheel__item')
    expect(items[1].classList.contains('pk-wheel__item--disabled')).toBe(true)
    expect(items[1].getAttribute('aria-disabled')).toBe('true')
    items[1].dispatchEvent(new MouseEvent('click', { bubbles: true }))
    expect(onChange).not.toHaveBeenCalled()

    wheel.scrollToIndex(1, { animate: false })
    expect(wheel.getIndex()).toBe(3)
  })

  it('拖拽松手落在禁用项时吸附到最近的可用项', () => {
    const host = mount('<div class="wheel"></div>')
    const data = options(9).map((option, i) => ({ ...option, disabled: i === 1 }))
    const onChange = vi.fn()
    const wheel = new Wheel(host.querySelector('.wheel') as HTMLElement, { options: data, onChange })
    drag(wheel.el, [
      { y: 0, t: 0 },
      { y: -50, t: 500 },
      { y: -50, t: 501 },
    ])
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(wheel.getIndex()).toBe(2)
  })

  it('直接采用容器内已有的 item DOM 并读取 data-*', () => {
    const host = mount(`<div class="wheel">
      <div data-label="苹果" data-value="apple">🍎 苹果</div>
      <div data-label="香蕉" data-value="banana" data-disabled>🍌 香蕉</div>
      <div>🍒 樱桃</div>
    </div>`)
    const wheel = new Wheel(host.querySelector('.wheel') as HTMLElement)
    expect(wheel.getOptions().map((option) => option.value)).toEqual(['apple', 'banana', '🍒 樱桃'])
    expect(wheel.getOptions()[1].disabled).toBe(true)
    expect(wheel.el.querySelectorAll('.pk-wheel__item')).toHaveLength(3)
    expect(wheel.el.querySelector('.pk-wheel__item')!.textContent).toContain('🍎 苹果')
  })

  it('renderItem 与 formatter', () => {
    const host = mount('<div class="wheel"></div><div class="wheel2"></div>')
    const custom = new Wheel(host.querySelector('.wheel') as HTMLElement, {
      options: options(3),
      renderItem: (option) => {
        const span = document.createElement('span')
        span.className = 'custom'
        span.textContent = `#${String(option.value)}`
        return span
      },
    })
    expect(custom.el.querySelector('.pk-wheel__item.custom')!.textContent).toBe('#v0')

    const formatted = new Wheel(host.querySelector('.wheel2') as HTMLElement, {
      options: options(3),
      formatter: (option) => `${String(option.label)} 号`,
    })
    expect(formatted.el.querySelector('.pk-wheel__item')!.textContent).toBe('v0 号')
  })

  it('setOptions 默认保留原值，找不到时回到第 0 项', () => {
    const host = mount('<div class="wheel"></div>')
    const wheel = new Wheel(host.querySelector('.wheel') as HTMLElement, { options: options(9), value: 'v5' })
    wheel.setOptions([...options(9)])
    expect(wheel.getIndex()).toBe(5)

    wheel.setOptions(range(3, 'x'))
    expect(wheel.getIndex()).toBe(0)
    expect(wheel.getValue()).toBe('x0')

    wheel.setOptions(options(9), { keepValue: false })
    expect(wheel.getIndex()).toBe(0)
  })

  it('setOptions 后当前项被禁用会自动挪到可用项', () => {
    const host = mount('<div class="wheel"></div>')
    const wheel = new Wheel(host.querySelector('.wheel') as HTMLElement, { options: options(9), value: 'v3' })
    wheel.setOptions(options(9).map((option, i) => ({ ...option, disabled: i === 3 })))
    expect(wheel.getIndex()).toBe(4)
  })

  it('destroy 清理 DOM 与监听', () => {
    const host = mount('<div class="wheel"></div>')
    const onChange = vi.fn()
    const wheel = new Wheel(host.querySelector('.wheel') as HTMLElement, { options: options(9), onChange })
    wheel.destroy()
    expect(wheel.el.querySelector('.pk-wheel__track')).toBeNull()
    expect(wheel.el.querySelectorAll('.pk-wheel__item')).toHaveLength(0)
    drag(wheel.el, [
      { y: 0, t: 0 },
      { y: -100, t: 100 },
      { y: -100, t: 101 },
    ])
    expect(onChange).not.toHaveBeenCalled()
  })
})

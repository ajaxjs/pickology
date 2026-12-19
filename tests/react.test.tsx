import { cleanup, fireEvent, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Datetime, Picker, Wheel } from '../src/react/index'

const cities = [
  { label: '北京', value: 'bj' },
  { label: '上海', value: 'sh' },
  { label: '杭州', value: 'hz' },
]

const tree = [
  {
    label: '浙江省',
    value: 'zj',
    children: [
      { label: '杭州市', value: 'hz', children: [{ label: '西湖区', value: 'xh' }] },
      { label: '宁波市', value: 'nb' },
    ],
  },
  { label: '江苏省', value: 'js', children: [{ label: '南京市', value: 'nj' }] },
]

const base = { teleport: false, open: true }

function columns(root: HTMLElement): Element[] {
  return Array.from(root.querySelectorAll('.pk-picker__column'))
}

function items(column: Element): Element[] {
  return Array.from(column.querySelectorAll('.pk-wheel__item'))
}

afterEach(cleanup)

describe('React Picker', () => {
  it('单列渲染，点确定才提交值', () => {
    const onValueChange = vi.fn()
    const onChange = vi.fn()
    const { container } = render(
      <Picker {...base} options={cities} value="sh" onValueChange={onValueChange} onChange={onChange} />,
    )
    expect(columns(container)).toHaveLength(1)
    expect(items(columns(container)[0])[1].className).toContain('pk-wheel__item--selected')

    fireEvent.click(items(columns(container)[0])[2])
    expect(onChange).toHaveBeenCalled()
    expect(onValueChange).not.toHaveBeenCalled()

    fireEvent.click(container.querySelector('.pk-toolbar__confirm')!)
    expect(onValueChange).toHaveBeenCalledWith('hz')
  })

  it('多级渲染三列，选中叶子后列数不变', () => {
    const { container } = render(<Picker {...base} options={tree} />)
    expect(columns(container)).toHaveLength(3)
    fireEvent.click(items(columns(container)[1])[1])
    expect(columns(container)).toHaveLength(3)
    expect(items(columns(container)[2])).toHaveLength(0)
  })

  it('maxLevel 固定列数，不足补空、超出截断', () => {
    const { container, rerender } = render(<Picker {...base} options={tree} maxLevel={4} />)
    expect(columns(container)).toHaveLength(4)
    rerender(<Picker {...base} options={tree} maxLevel={2} />)
    expect(columns(container)).toHaveLength(2)
    rerender(<Picker {...base} options={tree} />)
    expect(columns(container)).toHaveLength(3)
  })

  it('options 从单列换成多级时展开全部层级', () => {
    const { container, rerender } = render(<Picker {...base} options={cities} value="bj" />)
    expect(columns(container)).toHaveLength(1)
    rerender(<Picker {...base} options={tree} />)
    expect(columns(container)).toHaveLength(3)
    expect(items(columns(container)[2])[0].textContent).toBe('西湖区')
  })

  it('block 模式无工具栏，滚动即提交值', () => {
    const onValueChange = vi.fn()
    const { container } = render(
      <Picker options={cities} value="bj" mode="block" onValueChange={onValueChange} />,
    )
    expect(container.querySelector('.pk-toolbar')).toBeNull()
    expect(container.querySelector('.pk-panel--block')).not.toBeNull()
    fireEvent.click(items(columns(container)[0])[1])
    expect(onValueChange).toHaveBeenCalledWith('sh')
  })

  it('取消不提交值', () => {
    const onValueChange = vi.fn()
    const onCancel = vi.fn()
    const { container } = render(
      <Picker {...base} options={cities} value="bj" onValueChange={onValueChange} onCancel={onCancel} />,
    )
    fireEvent.click(items(columns(container)[0])[2])
    fireEvent.click(container.querySelector('.pk-toolbar__side')!)
    expect(onValueChange).not.toHaveBeenCalled()
    expect(onCancel).toHaveBeenCalledTimes(1)
  })

  it('hint / foot 有内容才渲染', () => {
    const { container, rerender } = render(<Picker {...base} options={cities} />)
    expect(container.querySelector('.pk-hint')).toBeNull()
    expect(container.querySelector('.pk-foot')).toBeNull()
    rerender(<Picker {...base} options={cities} hint="请选择城市" foot={<b>底部</b>} />)
    expect(container.querySelector('.pk-hint')!.textContent).toBe('请选择城市')
    expect(container.querySelector('.pk-foot b')).not.toBeNull()
  })

  it('renderItem 自定义行内容', () => {
    const { container } = render(
      <Picker
        {...base}
        options={cities}
        renderItem={({ option, selected }) => (
          <span className={selected ? 'custom on' : 'custom'}>{String(option.label)}!</span>
        )}
      />,
    )
    expect(container.querySelector('.pk-wheel__item .custom')!.textContent).toBe('北京!')
  })

  it('lineCount 与 itemHeight 生效', () => {
    const { container } = render(<Picker {...base} options={cities} lineCount={3} itemHeight={32} />)
    const wheel = container.querySelector<HTMLElement>('.pk-wheel')!
    expect(wheel.style.height).toBe('96px')
    expect(container.querySelector<HTMLElement>('.pk-wheel__item')!.style.height).toBe('32px')
  })

  it('popup 模式带 pk-popup--popup 类', () => {
    const { container } = render(<Picker {...base} options={cities} mode="popup" />)
    const popup = container.querySelector('.pk-popup')!
    expect(popup.className).toContain('pk-popup--popup')
  })
})

describe('React Datetime', () => {
  it('datetime 默认五列，输出补零字符串', () => {
    const onValueChange = vi.fn()
    const onConfirm = vi.fn()
    const { container } = render(
      <Datetime
        {...base}
        value="公历 2024-02-10 10:30"
        onValueChange={onValueChange}
        onConfirm={onConfirm}
      />,
    )
    expect(columns(container)).toHaveLength(5)
    expect(container.querySelectorAll('.pk-segmented__item')).toHaveLength(2)
    fireEvent.click(container.querySelector('.pk-toolbar__confirm')!)
    expect(onValueChange).toHaveBeenCalledWith('公历 2024-02-10 10:30')
    expect(onConfirm.mock.calls[0][1]).toMatchObject({ year: 2024, month: 2, day: 10, hour: 10, minute: 30 })
  })

  it('切换到农历后月日显示中文', () => {
    const onValueChange = vi.fn()
    const onCalendarChange = vi.fn()
    const { container } = render(
      <Datetime
        {...base}
        value="公历 2024-02-10 10:30"
        onValueChange={onValueChange}
        onCalendarChange={onCalendarChange}
      />,
    )
    fireEvent.click(container.querySelectorAll('.pk-segmented__item')[1])
    const cols = columns(container)
    expect(items(cols[1])[0].textContent).toBe('正月')
    expect(items(cols[2])[0].textContent).toBe('初一')
    expect(onCalendarChange).toHaveBeenCalledWith('lunar')
    fireEvent.click(container.querySelector('.pk-toolbar__confirm')!)
    expect(onValueChange).toHaveBeenLastCalledWith('农历 2024-01-01 10:30')
  })

  it('type=time 不显示历法切换，只有时分', () => {
    const { container } = render(<Datetime {...base} type="time" value="10:30" />)
    expect(columns(container)).toHaveLength(2)
    expect(container.querySelector('.pk-segmented')).toBeNull()
  })

  it('precision=second 增加秒列，type=date 只有年月日', () => {
    const { container, rerender } = render(
      <Datetime {...base} type="time" precision="second" value="10:30:15" />,
    )
    expect(columns(container)).toHaveLength(3)
    rerender(<Datetime {...base} type="date" value="公历 2024-02-10" />)
    expect(columns(container)).toHaveLength(3)
  })

  it('范围外的项显示为禁用且不可点击', () => {
    const onChange = vi.fn()
    const { container } = render(
      <Datetime {...base} value="公历 2024-03-15 08:30" minDate="2024-03-15 08:30" onChange={onChange} />,
    )
    const hours = items(columns(container)[3])
    expect(hours[7].className).toContain('pk-wheel__item--disabled')
    expect(hours[8].className).not.toContain('pk-wheel__item--disabled')
    fireEvent.click(hours[7])
    expect(onChange).not.toHaveBeenCalled()
  })

  it('闰月选项独立成项', () => {
    const { container } = render(<Datetime {...base} value="农历 2023-02-10 (闰月)" />)
    const months = items(columns(container)[1])
    expect(months.map((item) => item.textContent)).toContain('闰二月')
    expect(months[2].className).toContain('pk-wheel__item--selected')
  })

  it('renderItem 可显示农历小字', () => {
    const { container } = render(
      <Datetime
        {...base}
        type="date"
        value="公历 2024-02-10"
        renderItem={({ option, unit }) => (
          <>
            <span>{String(option.label)}</span>
            {unit === 'day' && option.lunarText ? <small className="lunar">{String(option.lunarText)}</small> : null}
          </>
        )}
      />,
    )
    expect(items(columns(container)[2])[9].querySelector('.lunar')!.textContent).toBe('正月')
  })
})

describe('React Wheel', () => {
  it('只接收一维数组，滚动即提交标量', () => {
    const onValueChange = vi.fn()
    const onChange = vi.fn()
    const { container } = render(
      <Wheel options={cities} value="sh" onValueChange={onValueChange} onChange={onChange} />,
    )
    const list = items(container.querySelector('.pk-picker__column')!)
    expect(list).toHaveLength(3)
    expect(list[1].className).toContain('pk-wheel__item--selected')
    fireEvent.click(list[2])
    expect(onValueChange).toHaveBeenCalledWith('hz')
    expect(onChange.mock.calls[0][1]).toMatchObject({ label: '杭州' })
  })
})

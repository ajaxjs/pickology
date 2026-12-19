import { beforeEach, describe, expect, it, vi } from 'vitest'
import { Picker } from '../src/core/picker'
import type { PickerOptions } from '../src/core/types'
import { drag, mount, range } from './helpers'

const cityTree = [
  {
    label: '浙江省',
    value: 'zj',
    children: [
      {
        label: '杭州市',
        value: 'hz',
        children: [
          { label: '西湖区', value: 'xh' },
          { label: '滨江区', value: 'bj' },
        ],
      },
      { label: '宁波市', value: 'nb' },
    ],
  },
  { label: '江苏省', value: 'js', children: [{ label: '南京市', value: 'nj' }] },
]

function create(options: Omit<PickerOptions, 'el'>) {
  const host = mount('<div class="picker"></div>')
  return new Picker({ el: host.querySelector('.picker') as HTMLElement, ...options })
}

describe('Picker', () => {
  beforeEach(() => {
    document.body.replaceChildren()
  })

  it('单列：一维 options 只生成一列', () => {
    const picker = create({ options: range(5) })
    expect(picker.getColumnCount()).toBe(1)
    expect(picker.isCascade()).toBe(false)
    expect(picker.getValues()).toEqual(['item0'])
    expect(picker.el.querySelectorAll('.pk-picker__column')).toHaveLength(1)
  })

  it('单列 value 支持标量或数组', () => {
    expect(create({ options: range(5), value: 'item3' }).getValues()).toEqual(['item3'])
    expect(create({ options: range(5), value: ['item2'] }).getValues()).toEqual(['item2'])
    expect(create({ options: range(5), defaultIndex: [4] }).getValues()).toEqual(['item4'])
  })

  it('多列：二维 options 各列互不联动', () => {
    const picker = create({ options: [range(3, 'a'), range(4, 'b')], value: ['a1', 'b2'] })
    expect(picker.getColumnCount()).toBe(2)
    expect(picker.getValues()).toEqual(['a1', 'b2'])
    picker.getWheels()[0].scrollToIndex(2, { animate: false })
    expect(picker.getValues()).toEqual(['a2', 'b2'])
  })

  it('多级：按选中路径展开全部列', () => {
    const picker = create({ options: cityTree })
    expect(picker.isCascade()).toBe(true)
    expect(picker.getColumnCount()).toBe(3)
    expect(picker.getValues()).toEqual(['zj', 'hz', 'xh'])
  })

  it('多级：改动上级列会立即更新下级列，列数保持不变', () => {
    const onChange = vi.fn()
    const picker = create({ options: cityTree, onChange })
    picker.getWheels()[0].scrollToIndex(1, { animate: false })
    expect(picker.getColumnCount()).toBe(3)
    expect(picker.getValues()).toEqual(['js', 'nj', ''])
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange.mock.calls[0][0]).toEqual(['js', 'nj', ''])
    expect(onChange.mock.calls[0][1].map((option?: { label: string }) => option?.label)).toEqual([
      '江苏省',
      '南京市',
      undefined,
    ])
  })

  it('多级：选中叶子节点时列数不变，后续列补空', () => {
    const picker = create({ options: cityTree })
    expect(picker.getColumnCount()).toBe(3)
    picker.getWheels()[1].scrollToIndex(1, { animate: false })
    expect(picker.getColumnCount()).toBe(3)
    expect(picker.getValues()).toEqual(['zj', 'nb', ''])
    expect(picker.el.querySelectorAll('.pk-picker__column')).toHaveLength(3)
    expect(picker.getWheels()[2].getCount()).toBe(0)
  })

  it('多级：下级列的值在上级变化后仍存在时保留', () => {
    const tree = [
      { label: 'A', value: 'a', children: [{ label: 'X', value: 'x' }, { label: 'Y', value: 'y' }] },
      { label: 'B', value: 'b', children: [{ label: 'X', value: 'x' }, { label: 'Z', value: 'z' }] },
    ]
    const picker = create({ options: tree, value: ['a', 'y'] })
    expect(picker.getValues()).toEqual(['a', 'y'])
    picker.getWheels()[0].scrollToIndex(1, { animate: false })
    expect(picker.getValues()).toEqual(['b', 'x'])
  })

  it('setValues 逐级展开多级数据', () => {
    const picker = create({ options: cityTree })
    picker.setValues(['zj', 'hz', 'bj'])
    expect(picker.getValues()).toEqual(['zj', 'hz', 'bj'])
    expect(picker.getIndexes()).toEqual([0, 0, 1])
    picker.setValues(['js'])
    expect(picker.getValues()).toEqual(['js', 'nj', ''])
  })

  it('maxLevel 大于数据层级时补空列', () => {
    const picker = create({ options: cityTree, maxLevel: 5 })
    expect(picker.getColumnCount()).toBe(5)
    expect(picker.getValues()).toEqual(['zj', 'hz', 'xh', '', ''])
    expect(picker.getWheels()[4].getCount()).toBe(0)
  })

  it('maxLevel 小于数据层级时截断', () => {
    const picker = create({ options: cityTree, maxLevel: 2 })
    expect(picker.getColumnCount()).toBe(2)
    expect(picker.getValues()).toEqual(['zj', 'hz'])
    picker.getWheels()[0].scrollToIndex(1, { animate: false })
    expect(picker.getColumnCount()).toBe(2)
    expect(picker.getValues()).toEqual(['js', 'nj'])
  })

  it('maxLevel=1 只显示第一级', () => {
    const picker = create({ options: cityTree, maxLevel: 1 })
    expect(picker.getColumnCount()).toBe(1)
    expect(picker.getValues()).toEqual(['zj'])
  })

  it('未设 maxLevel 时列数取数据最大层级，选择过程中不抖动', () => {
    const shallow = [{ label: 'A', value: 'a', children: [{ label: 'A1', value: 'a1' }] }]
    const picker = create({ options: [...cityTree, ...shallow] })
    expect(picker.getColumnCount()).toBe(3)
    picker.setValues(['a', 'a1'])
    expect(picker.getColumnCount()).toBe(3)
    picker.getWheels()[0].scrollToIndex(1, { animate: false })
    expect(picker.getColumnCount()).toBe(3)
  })

  it('setIndexes 与 getSelected', () => {
    const picker = create({ options: [range(3, 'a'), range(3, 'b')] })
    picker.setIndexes([2, 1])
    expect(picker.getSelected().map((option) => option?.value)).toEqual(['a2', 'b1'])
  })

  it('setOptions 替换数据源', () => {
    const picker = create({ options: range(5) })
    picker.setValues(['item3'])
    picker.setOptions(range(5, 'x'))
    expect(picker.getValues()).toEqual(['x0'])
    picker.setOptions([range(2, 'm'), range(2, 'n')])
    expect(picker.getColumnCount()).toBe(2)
    expect(picker.getValues()).toEqual(['m0', 'n0'])
  })

  it('setOptions 从单列换成多级时展开全部层级，每级默认第一项', () => {
    const picker = create({ options: range(5) })
    expect(picker.getColumnCount()).toBe(1)
    picker.setOptions(cityTree)
    expect(picker.isCascade()).toBe(true)
    expect(picker.getColumnCount()).toBe(3)
    expect(picker.getValues()).toEqual(['zj', 'hz', 'xh'])
    expect(picker.getIndexes()).toEqual([0, 0, 0])
  })

  it('setOptions 从多级换回单列时收起多余列', () => {
    const picker = create({ options: cityTree })
    expect(picker.getColumnCount()).toBe(3)
    picker.setOptions(range(4))
    expect(picker.isCascade()).toBe(false)
    expect(picker.getColumnCount()).toBe(1)
    expect(picker.getValues()).toEqual(['item0'])
  })

  it('columns 模式：采用已有 DOM 作为列', () => {
    const host = mount(`<div class="picker">
      <div class="col-a"><div data-label="A" data-value="a">A</div><div data-label="B" data-value="b">B</div></div>
      <div class="col-b"><div data-label="1" data-value="1">1</div></div>
    </div>`)
    const root = host.querySelector('.picker') as HTMLElement
    const picker = new Picker({
      el: root,
      columns: [{ el: root.querySelector('.col-a') as HTMLElement }, { el: root.querySelector('.col-b') as HTMLElement }],
    })
    expect(picker.getColumnCount()).toBe(2)
    expect(picker.getValues()).toEqual(['a', '1'])
    expect(root.classList.contains('pk-picker')).toBe(true)
  })

  it('共用配置下发到各列，列级配置可覆盖', () => {
    const host = mount('<div class="picker"></div>')
    const picker = new Picker({
      el: host.querySelector('.picker') as HTMLElement,
      options: [range(3), range(3, 'b')],
      itemHeight: 30,
      lineCount: 3,
      columns: undefined,
    })
    const columns = picker.el.querySelectorAll<HTMLElement>('.pk-wheel')
    expect(columns[0].style.height).toBe('90px')
    expect(columns[0].querySelectorAll<HTMLElement>('.pk-wheel__item')[0].style.height).toBe('30px')
  })

  it('甩动后的惯性动画不被联动同步打断', () => {
    const picker = create({ options: range(30) })
    const wheel = picker.getWheels()[0]
    const track = wheel.el.querySelector('.pk-wheel__track') as HTMLElement
    drag(wheel.el, [
      { y: 0, t: 0 },
      { y: -100, t: 100 },
      { y: -100, t: 101 },
    ])
    const target = wheel.getIndex()
    expect(target).toBeGreaterThan(2)
    // 松手瞬间落点已确定，但动画还没跑完，位置不应已经跳到落点
    expect(track.style.transform).not.toBe(`translate3d(0, ${88 - target * 44}px, 0)`)
  })

  it('destroy 清空所有列', () => {
    const picker = create({ options: cityTree })
    picker.destroy()
    expect(picker.getColumnCount()).toBe(0)
    expect(picker.el.querySelectorAll('.pk-picker__column')).toHaveLength(0)
    expect(picker.el.classList.contains('pk-picker')).toBe(false)
  })
})

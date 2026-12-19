import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { nextTick } from 'vue'
import { Datetime, Picker, Wheel } from '../src/vue/index'
import { drag } from './helpers'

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

const base = { teleport: false, visible: true }

describe('Vue Picker', () => {
  it('单列渲染，v-model 输出标量', async () => {
    const wrapper = mount(Picker, { props: { ...base, options: cities, modelValue: 'sh' } })
    expect(wrapper.findAll('.pk-picker__column')).toHaveLength(1)
    expect(wrapper.findAll('.pk-wheel__item')[1].classes()).toContain('pk-wheel__item--selected')
    wrapper.findAll('.pk-wheel__item')[2].trigger('click')
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('change')?.at(-1)?.[0]).toBe('hz')
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    await wrapper.find('.pk-toolbar__confirm').trigger('click')
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['hz'])
    expect(wrapper.emitted('confirm')?.at(-1)?.[1]).toMatchObject({ label: '杭州', value: 'hz' })
  })

  it('多级渲染三列，点确定才更新 v-model', async () => {
    const wrapper = mount(Picker, { props: { ...base, options: tree, modelValue: ['zj', 'hz', 'xh'] } })
    expect(wrapper.findAll('.pk-picker__column')).toHaveLength(3)
    wrapper.findAll('.pk-wheel__item')[1].trigger('click')
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    await wrapper.find('.pk-toolbar__confirm').trigger('click')
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual([['js', 'nj', '']])
    expect(wrapper.emitted('confirm')?.[0]?.[0]).toEqual(['js', 'nj', ''])
    expect(wrapper.emitted('update:visible')?.at(-1)).toEqual([false])
  })

  it('maxLevel 固定列数，运行时可改', async () => {
    const wrapper = mount(Picker, { props: { ...base, options: tree, maxLevel: 4 } })
    expect(wrapper.findAll('.pk-picker__column')).toHaveLength(4)
    await wrapper.setProps({ maxLevel: 2 })
    expect(wrapper.findAll('.pk-picker__column')).toHaveLength(2)
    await wrapper.setProps({ maxLevel: undefined })
    expect(wrapper.findAll('.pk-picker__column')).toHaveLength(3)
  })

  it('options 从单列换成多级时展开全部层级，每级默认第一项', async () => {
    const wrapper = mount(Picker, { props: { ...base, options: cities, modelValue: 'bj' } })
    expect(wrapper.findAll('.pk-picker__column')).toHaveLength(1)
    await wrapper.setProps({ options: tree, modelValue: undefined })
    const columns = wrapper.findAll('.pk-picker__column')
    expect(columns).toHaveLength(3)
    expect(columns[2].findAll('.pk-wheel__item')[0].classes()).toContain('pk-wheel__item--selected')
    expect(columns[2].findAll('.pk-wheel__item')[0].text()).toBe('西湖区')
  })

  it('取消不更新 v-model', async () => {
    const wrapper = mount(Picker, { props: { ...base, options: cities, modelValue: 'bj' } })
    wrapper.findAll('.pk-wheel__item')[2].trigger('click')
    await wrapper.vm.$nextTick()
    await wrapper.find('.pk-toolbar__side').trigger('click')
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(wrapper.emitted('cancel')).toHaveLength(1)
    expect(wrapper.emitted('update:visible')?.at(-1)).toEqual([false])
  })

  it('block 模式无工具栏，滚动即更新 v-model', async () => {
    const wrapper = mount(Picker, { props: { options: cities, modelValue: 'bj', mode: 'block' } })
    expect(wrapper.find('.pk-toolbar').exists()).toBe(false)
    expect(wrapper.find('.pk-panel--block').exists()).toBe(true)
    wrapper.findAll('.pk-wheel__item')[1].trigger('click')
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['sh'])
  })

  it('hint / foot 有内容才渲染，插槽可替换', () => {
    const plain = mount(Picker, { props: { ...base, options: cities } })
    expect(plain.find('.pk-hint').exists()).toBe(false)
    expect(plain.find('.pk-foot').exists()).toBe(false)

    const filled = mount(Picker, {
      props: { ...base, options: cities, hint: '请选择城市', foot: '底部说明' },
    })
    expect(filled.find('.pk-hint').text()).toBe('请选择城市')
    expect(filled.find('.pk-foot').text()).toBe('底部说明')

    const slotted = mount(Picker, {
      props: { ...base, options: cities },
      slots: { hint: '<b>提示</b>', foot: '<button class="my-foot">按钮</button>' },
    })
    expect(slotted.find('.pk-hint b').exists()).toBe(true)
    expect(slotted.find('.pk-foot .my-foot').exists()).toBe(true)
  })

  it('item 插槽自定义内容', () => {
    const wrapper = mount(Picker, {
      props: { ...base, options: cities },
      slots: { item: '<span class="custom">{{ params.option.label }}!</span>' },
    })
    expect(wrapper.find('.pk-wheel__item .custom').text()).toBe('北京!')
  })

  it('lineCount 与 itemHeight 生效', () => {
    const wrapper = mount(Picker, {
      props: { ...base, options: cities, lineCount: 3, itemHeight: 32 },
    })
    const wheel = wrapper.find<HTMLElement>('.pk-wheel').element
    expect(wheel.style.height).toBe('96px')
    expect(wrapper.find<HTMLElement>('.pk-wheel__item').element.style.height).toBe('32px')
  })
})

describe('Vue Datetime', () => {
  it('datetime 默认五列，输出补零字符串', async () => {
    const wrapper = mount(Datetime, { props: { ...base, modelValue: '公历 2024-02-10 10:30' } })
    expect(wrapper.findAll('.pk-picker__column')).toHaveLength(5)
    expect(wrapper.findAll('.pk-segmented__item')).toHaveLength(2)
    await wrapper.find('.pk-toolbar__confirm').trigger('click')
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual(['公历 2024-02-10 10:30'])
    expect(wrapper.emitted('confirm')?.[0]?.[1]).toMatchObject({ year: 2024, month: 2, day: 10, hour: 10, minute: 30 })
  })

  it('切换到农历后月日显示中文', async () => {
    const wrapper = mount(Datetime, { props: { ...base, modelValue: '公历 2024-02-10 10:30' } })
    await wrapper.findAll('.pk-segmented__item')[1].trigger('click')
    const columns = wrapper.findAll('.pk-picker__column')
    expect(columns[1].findAll('.pk-wheel__item')[0].text()).toBe('正月')
    expect(columns[2].findAll('.pk-wheel__item')[0].text()).toBe('初一')
    expect(wrapper.emitted('update:calendar')?.at(-1)).toEqual(['lunar'])
    await wrapper.find('.pk-toolbar__confirm').trigger('click')
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['农历 2024-01-01 10:30'])
  })

  it('type=time 不显示历法切换，只有时分', () => {
    const wrapper = mount(Datetime, { props: { ...base, type: 'time', modelValue: '10:30' } })
    expect(wrapper.findAll('.pk-picker__column')).toHaveLength(2)
    expect(wrapper.find('.pk-segmented').exists()).toBe(false)
  })

  it('precision=second 增加秒列', () => {
    const wrapper = mount(Datetime, { props: { ...base, type: 'time', precision: 'second', modelValue: '10:30:15' } })
    expect(wrapper.findAll('.pk-picker__column')).toHaveLength(3)
  })

  it('type=date 只有年月日', () => {
    const wrapper = mount(Datetime, { props: { ...base, type: 'date', modelValue: '公历 2024-02-10' } })
    expect(wrapper.findAll('.pk-picker__column')).toHaveLength(3)
  })

  it('范围外的项显示为禁用', () => {
    const wrapper = mount(Datetime, {
      props: { ...base, modelValue: '公历 2024-03-15 08:30', minDate: '2024-03-15 08:30' },
    })
    const hours = wrapper.findAll('.pk-picker__column')[3].findAll('.pk-wheel__item')
    expect(hours[7].classes()).toContain('pk-wheel__item--disabled')
    expect(hours[8].classes()).not.toContain('pk-wheel__item--disabled')
    hours[7].trigger('click')
    expect(wrapper.emitted('change')).toBeUndefined()
  })

  it('闰月选项独立成项', () => {
    const wrapper = mount(Datetime, { props: { ...base, modelValue: '农历 2023-02-10 (闰月)' } })
    const months = wrapper.findAll('.pk-picker__column')[1].findAll('.pk-wheel__item')
    expect(months.map((item) => item.text())).toContain('闰二月')
    expect(months[2].classes()).toContain('pk-wheel__item--selected')
  })

  it('甩动年列后惯性动画不被列重建打断', async () => {
    const wrapper = mount(Datetime, { props: { ...base, modelValue: '公历 2024-02-10 10:30' } })
    const yearColumn = wrapper.findAll('.pk-picker__column')[0]
    const track = yearColumn.find('.pk-wheel__track').element as HTMLElement
    drag(yearColumn.element as HTMLElement, [
      { y: 0, t: 0 },
      { y: -100, t: 100 },
      { y: -100, t: 101 },
    ])
    await wrapper.vm.$nextTick()
    const selected = Number(yearColumn.find('.pk-wheel__item--selected').attributes('data-index'))
    expect(selected).toBeGreaterThan(124)
    expect(track.style.transform).not.toBe(`translate3d(0, ${88 - selected * 44}px, 0)`)
  })

  it('item 插槽可显示农历小字', () => {
    const wrapper = mount(Datetime, {
      props: { ...base, type: 'date', modelValue: '公历 2024-02-10' },
      slots: {
        item: '<span>{{ params.option.label }}</span><small v-if="params.unit === \'day\'" class="lunar">{{ params.option.lunarText }}</small>',
      },
    })
    expect(wrapper.findAll('.pk-picker__column')[2].findAll('.pk-wheel__item')[9].find('.lunar').text()).toBe('正月')
  })
})

describe('popup 定位', () => {
  function setupAnchor(top: number, height = 30) {
    const anchor = document.createElement('button')
    document.body.append(anchor)
    const rect = {
      top,
      bottom: top + height,
      left: 40,
      right: 140,
      width: 100,
      height,
      x: 40,
      y: top,
      toJSON: () => ({}),
    } as DOMRect
    anchor.getBoundingClientRect = () => rect
    Object.defineProperty(window, 'innerHeight', { value: 800, configurable: true })
    Object.defineProperty(window, 'innerWidth', { value: 1000, configurable: true })
    return { anchor, rect }
  }

  it('使用 pk-popup--popup 类，面板不贴屏幕底部', () => {
    const { anchor } = setupAnchor(100)
    const wrapper = mount(Picker, {
      props: { options: cities, visible: true, mode: 'popup', anchor, teleport: false },
    })
    const popup = wrapper.find('.pk-popup')
    expect(popup.classes()).toContain('pk-popup--popup')
    expect(popup.classes()).not.toContain('pk-popup--dialog')
  })

  it('下方有空间时放在触发元素下方', async () => {
    const { anchor, rect } = setupAnchor(100)
    const wrapper = mount(Picker, {
      props: { options: cities, visible: true, mode: 'popup', anchor, teleport: false },
    })
    await nextTick()
    window.dispatchEvent(new Event('resize'))
    const popup = wrapper.find('.pk-popup').element as HTMLElement
    expect(parseFloat(popup.style.top)).toBe(rect.bottom + 6)
  })

  it('下方空间不足时翻到上方', async () => {
    const { anchor, rect } = setupAnchor(700)
    const wrapper = mount(Picker, {
      props: { options: cities, visible: true, mode: 'popup', anchor, teleport: false },
    })
    await nextTick()
    window.dispatchEvent(new Event('resize'))
    const popup = wrapper.find('.pk-popup').element as HTMLElement
    const top = parseFloat(popup.style.top)
    expect(top).toBeLessThan(rect.top)
    expect(top).toBeGreaterThanOrEqual(8)
  })

  it('上下都不够时盖住触发元素且留在视口内', async () => {
    const { anchor } = setupAnchor(100)
    Object.defineProperty(window, 'innerHeight', { value: 300, configurable: true })
    const wrapper = mount(Picker, {
      props: { options: cities, visible: true, mode: 'popup', anchor, teleport: false, lineCount: 9 },
    })
    await nextTick()
    window.dispatchEvent(new Event('resize'))
    const popup = wrapper.find('.pk-popup').element as HTMLElement
    const top = parseFloat(popup.style.top)
    expect(top).toBeGreaterThanOrEqual(8)
    expect(top).toBeLessThanOrEqual(300 - 8)
  })
})

describe('Vue Wheel', () => {
  it('只接收一维数组，v-model 为标量', async () => {
    const wrapper = mount(Wheel, { props: { options: cities, modelValue: 'sh' } })
    expect(wrapper.findAll('.pk-wheel__item')).toHaveLength(3)
    expect(wrapper.findAll('.pk-wheel__item')[1].classes()).toContain('pk-wheel__item--selected')
    wrapper.findAll('.pk-wheel__item')[2].trigger('click')
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['hz'])
    expect(wrapper.emitted('change')?.at(-1)?.[1]).toMatchObject({ label: '杭州' })
  })
})

# pickology

[![Deploy demo to Pages](https://github.com/ajaxjs/pickology/actions/workflows/deploy-demo.yml/badge.svg)](https://github.com/ajaxjs/pickology/actions/workflows/deploy-demo.yml)

模拟 iOS Wheel 体验的选择器。核心层零依赖、可脱离框架使用；提供 **Vue 3** 与 **React 18+** 两套组件，均为 `Picker`、`Datetime`、`Wheel`。

**在线演示**：<https://ajaxjs.github.io/pickology/> — 可实时改参数、预览效果、复制生成代码，顶部可切换 Vue / React。

- 跟手拖拽 + 惯性滑行，**松手瞬间**算出落点，多级联动在同一时刻更新，不等动画结束
- 单列 / 多列 / 多级联动，日期 / 时间 / 日期时间，公历与农历（1900–2100）
- `dialog` / `popup` / `block` 三种形态，`item` 插槽自定义行内容
- 样式优先复用项目的 Tailwind / shadcn `--color-*` 变量，否则回落到 `--pk-*` 默认值，支持深色模式

## 安装

```bash
pnpm add pickology
```

Vue 与 React 都是可选 peer dependency：只用核心层时都不需要安装，用哪套组件就装哪个框架。

## Vue 组件

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { Picker, Datetime, Wheel } from 'pickology/vue'
import 'pickology/style.css'

const visible = ref(false)
const city = ref(['zj', 'hz', 'xh'])
const regions = [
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

const dateVisible = ref(false)
const date = ref('公历 2024-02-10 10:30')
</script>

<template>
  <button @click="visible = true">选择地区</button>
  <Picker
    v-model="city"
    v-model:visible="visible"
    :options="regions"
    title="选择地区"
    hint="请选择常驻地区"
    @change="(value, selected) => console.log(value, selected)"
    @confirm="(value, selected) => console.log('confirm', value, selected)"
  />

  <button @click="dateVisible = true">{{ date }}</button>
  <Datetime
    v-model="date"
    v-model:visible="dateVisible"
    type="datetime"
    min-date="2024-03-15 08:30"
    @confirm="(value, parts) => console.log(value, parts)"
  />
</template>
```

### 数据结构

`options` 支持三种形态，自动判定：

| 形态 | 写法 | v-model |
| --- | --- | --- |
| 单列 | `[{ label, value }]` | 单个 value |
| 多列 | `[[...], [...]]` | value 数组 |
| 多级 | `[{ label, value, children: [...] }]` | value 数组，列数随选中路径变化 |

字段名可用 `itemLabel` / `itemValue` / `itemChildren` 改。`disabled: true` 的项正常显示但不可选中，惯性落点会自动跳过。

**多级列数（`maxLevel`）**：列数默认取**数据的最大层级**，与当前选中路径无关，所以选择过程中列数不会变化。显式设置 `maxLevel` 则固定为该值——路径不足时补空列，超出时截断。空列对应的 value 为 `''`、selected 为 `undefined`，数组长度始终等于列数。

```vue
<!-- 数据最深 3 级，但强制只显示 2 列 -->
<Picker v-model="region" :options="regions" :max-level="2" />
```

`maxLevel` 只对多级数据生效；单列和多列的列数由数据本身决定。

### 公共 props

| 名称 | 类型 | 默认 | 说明 |
| --- | --- | --- | --- |
| `modelValue` | 见上表 / `string` | — | Picker 按列数输出标量或数组；Datetime 输出字符串 |
| `visible` | `boolean` | `false` | 支持 `v-model:visible` |
| `mode` | `'dialog' \| 'popup' \| 'block'` | `'dialog'` | 底部弹窗 / 浮层 / 内联卡片 |
| `anchor` | `string \| HTMLElement` | `document.activeElement` | popup 模式的定位元素 |
| `title` / `hint` / `foot` | `string` | `''` | hint、foot 为空则不渲染该行 |
| `confirmText` / `cancelText` | `string` | `'确定'` / `'取消'` | 工具栏文案 |
| `lineCount` | `number` | `5` | 可见行数，自动取奇数 |
| `itemHeight` | `number` | `44` | 行高 px |
| `rotate` | `number` | `20` | 3D 旋转角/行，`0` 为平面模式 |
| `closeOnClickOverlay` | `boolean` | `true` | 点遮罩关闭 |
| `teleport` | `boolean` | `true` | 弹层渲染到 body |
| `zIndex` | `number` | `2000` | 弹层层级 |

**事件**：`change`（落点变化即触发，实时）、`confirm`（点确定）、`cancel`、`update:modelValue`、`update:visible`。

**v-model 更新时机**：`dialog` / `popup` 点确定才更新，取消则回到打开前的值；`block` 没有工具栏，滚动即更新。需要实时值就监听 `change`。

**插槽**：`item`（`{ option, index, columnIndex, selected, disabled }`）、`title`、`hint`、`foot`、`toolbar`（`{ confirm, cancel }`）。

**暴露方法**：`open()`、`close()`、`getValues()`、`setValues()`、`getSelected()`、`getIndexes()`。

### Datetime 专有

| 名称 | 类型 | 默认 | 说明 |
| --- | --- | --- | --- |
| `type` | `'date' \| 'time' \| 'datetime'` | `'datetime'` | `time` 不显示历法 |
| `calendar` | `'solar' \| 'lunar'` | `'solar'` | 支持 `v-model:calendar` |
| `showCalendarSwitch` | `boolean` | `true` | 标题栏中间的公历/农历切换 |
| `precision` | `'minute' \| 'second'` | `'minute'` | 是否显示秒列 |
| `minDate` / `maxDate` | `string \| number \| Date` | 无 | 仅公历生效，可带时间 |
| `formatter` / `parser` | `function` | nongli | 自定义输出与解析 |

标题栏布局：`[取消] [公历|农历] [确定]`，下面依次是 hint、滚轮列、foot。`type="time"` 或关闭切换时，中间显示 `title`。

范围外的项**保留显示但禁用**（年列因跨度过大直接裁剪）。只给日期时，`maxDate` 补到当天 23:59:59，`minDate` 补到 00:00:00；超出 `precision` 的部分忽略。

输出字符串（公历、农历月日都补零）：

```
公历 2024-02-10
公历 2024-02-10 10:30
农历 2024-01-01 10:30 (闰月)
10:30:15
```

农历的月、日在滚轮上用中文显示（`正月`、`闰二月`、`初一`、`廿一`），value 仍是数字。公历日列的 option 带 `lunarText`，可在 `item` 插槽里显示农历小字：

```vue
<Datetime v-model="date" v-model:visible="visible" type="date">
  <template #item="{ option, unit, selected }">
    <span>{{ option.label }}</span>
    <small v-if="unit === 'day' && option.lunarText">{{ option.lunarText }}</small>
  </template>
</Datetime>
```

### Wheel

只接收一维数组的内联单列，没有弹窗和工具栏，滚动即更新 `v-model`。

```vue
<Wheel v-model="fruit" :options="fruits" :line-count="3" @change="(value, option) => {}" />
```

## React 组件

```tsx
import { useState } from 'react'
import { Picker, Datetime, Wheel } from 'pickology/react'
import 'pickology/style.css'

export default function Demo() {
  const [open, setOpen] = useState(false)
  const [city, setCity] = useState(['zj', 'hz', 'xh'])
  const [dateOpen, setDateOpen] = useState(false)
  const [date, setDate] = useState('公历 2024-02-10 10:30')

  return (
    <>
      <button onClick={() => setOpen(true)}>选择地区</button>
      <Picker
        options={regions}
        value={city}
        onValueChange={setCity}
        open={open}
        onOpenChange={setOpen}
        title="选择地区"
        hint="请选择常驻地区"
        maxLevel={3}
        onChange={(value, selected) => console.log('实时', value, selected)}
        onConfirm={(value, selected) => console.log('确定', value, selected)}
      />

      <button onClick={() => setDateOpen(true)}>{date}</button>
      <Datetime
        value={date}
        onValueChange={setDate}
        open={dateOpen}
        onOpenChange={setDateOpen}
        type="datetime"
        minDate="2024-03-15 08:30"
      />
    </>
  )
}
```

`options` 数据结构、`maxLevel`、`mode`、`lineCount`、`itemHeight`、`rotate`、`minDate` / `maxDate`、`type` / `calendar` / `precision` 等与 Vue 版完全一致，输出字符串格式也相同。差异只在框架惯例：

| Vue | React | 说明 |
| --- | --- | --- |
| `v-model` | `value` + `onValueChange` | 值提交：dialog/popup 点确定时触发，block 滚动即触发 |
| `v-model:visible` | `open` + `onOpenChange` | 显隐 |
| `v-model:calendar` | `calendar` + `onCalendarChange` | 历法 |
| `@change` | `onChange` | 滚动落点变化即触发（实时） |
| `@confirm` | `onConfirm` | 点确定 |
| `@cancel` | `onCancel` | 取消 |
| `#item` 插槽 | `renderItem(info)` | `info` 含 `option / index / columnIndex / selected / disabled`，Datetime 另有 `unit` |
| `#title` `#hint` `#foot` 插槽 | `title` / `hint` / `foot` 传 ReactNode | 直接传节点即可，无需区分 prop 与插槽 |
| `#toolbar` 插槽 | `toolbar` 传 ReactNode | 整条工具栏自定义 |

```tsx
<Datetime
  value={date}
  onValueChange={setDate}
  open={open}
  onOpenChange={setOpen}
  type="date"
  renderItem={({ option, unit, selected }) => (
    <span className={selected ? 'font-semibold' : ''}>
      {option.label}
      {unit === 'day' && option.lunarText ? (
        <small className="ml-1 text-xs opacity-60">{option.lunarText}</small>
      ) : null}
    </span>
  )}
/>
```

`Wheel` 同样只接收一维数组，滚动即提交标量：

```tsx
<Wheel options={fruits} value={fruit} onValueChange={setFruit} lineCount={3} />
```

> `options` 建议用 `useMemo` 或模块级常量保持稳定引用。传入内联字面量也能正常工作（内部做了引用与索引比对，不会引起重渲染循环），但每次渲染都会重算一遍列数据。

## 核心层（无框架）

```ts
import { Picker, Wheel, Scroller } from 'pickology'
import 'pickology/style.css'

const picker = new Picker({
  el: '#picker',
  options: [{ label: '苹果', value: 'apple' }],
  lineCount: 5,
  itemHeight: 44,
  rotate: 20,
  value: ['apple'],
  onChange(values, selected, instance) {},
})

picker.getValues()
picker.setValues(['banana'])
picker.destroy()
```

不传 `options` 时，直接采用容器里已有的 item DOM，读取 `data-label` / `data-value`：

```ts
const picker = new Picker({ el: '#root', columns: [{ el: '#col' }] })
```

`Scroller` 是基础滚动类，可独立使用。`max` 对应 index 0，每 `itemHeight` 一个索引：

```ts
const scroller = new Scroller(trackEl, {
  itemHeight: 44,
  min: -(count - 1) * 44,
  max: 0,
  snapTo: (index) => index,   // 在此跳过禁用项
  onSettle(index) {},         // 松手瞬间触发，早于动画结束
  onScroll(y, indexFloat) {},
  onScrollEnd(y, index) {},
})
```

`ColumnsModel`（列数据与级联规则）和 `WheelPainter`（每帧样式）也从核心层导出，Vue 组件与核心层共用同一套逻辑。

## 主题

组件内部一律用 `var(--color-xxx, var(--pk-xxx))` 取值：项目里定义了 Tailwind / shadcn 的 `--color-*` 就自动沿用，否则用插件默认值。

覆盖插件外观直接改 `--pk-*`：

```css
.my-picker {
  --pk-primary: #e11d48;
  --pk-radius: 4px;
  --pk-font-size: 15px;
}
```

深色模式同时支持 `.dark` 类、`[data-pk-theme="dark"]` 和系统 `prefers-color-scheme`。

## 本地开发

```bash
pnpm install
pnpm dev        # 启动 example，可配置参数、预览效果、复制代码
pnpm test       # 单元测试
pnpm typecheck  # 类型检查
pnpm build      # 构建库到 dist/
```

Example 覆盖 Picker、Datetime、Wheel、核心层用法和主题兼容五个页面。

## 农历数据

`src/lib/nongli.ts` 覆盖 1900–2100，提供公历农历互转、`parseDate`、`formatDate`。可通过 `import { nongli } from 'pickology/vue'` 使用，方便解析组件输出的字符串。

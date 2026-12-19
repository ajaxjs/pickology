# pickology 组件策划文档

> v1 · 2026-12-20 · 第 5 版 · 状态：已实现，Vue 3 + React 18+ 双框架（`pnpm dev` 可预览，116 项单测通过）

## 1. 项目概述

`pickology` 是一个模拟 iOS Wheel 体验的选择器组件库。

- **核心层（无框架）**：`Scroller` 基础滚动类 + `ColumnsModel` 列数据与级联 + `WheelPainter` 每帧样式 + `Wheel` / `Picker` 的 DOM 实现。纯 TS、零运行时依赖，可独立使用。
- **框架层**：Vue 3 与 React 18+ 各一套 `Picker`、`Datetime`、`Wheel`，复用同一份核心逻辑；item 由各自框架渲染以支持插槽 / `renderItem`。
- **体验目标**：跟手、惯性自然；**松手瞬间算出落点**并立即触发下一级联动；动画只改 `transform` + rAF。
- **主题目标**：默认样式自洽；在 Tailwind / shadcn-vue 项目中自动复用 `--color-*` 变量；支持 dark 模式。
- **交付物**：npm 包 + 可交互 Example（配置 → 预览 → 复制代码）。

### 1.1 v1 范围

| 做 | 不做（后续版本） |
|---|---|
| 单列 / 多列 / 多级联动 | 异步加载子级（`loadOptions`） |
| 日期、时间、日期时间（公历 + 农历），历法切换 | 循环滚动（首尾相接） |
| minDate / maxDate，精度到分或秒 | 超长列表虚拟化 |
| dialog / popup / block 三种模式 | 其他框架（Svelte / Solid 等） |
| Vue 3 与 React 18+ 两套组件 | |
| hint / foot 文案与插槽 | 多语言包（文案用 props 覆盖） |
| `option.disabled` 禁用项（显示但不可选中） | |
| 指针拖拽、鼠标滚轮、键盘操作 | |

## 2. 包结构与导出

单包 + 子路径导出，`example/` 作为 pnpm workspace 成员。

```jsonc
// package.json（要点）
{
  "name": "pickology",
  "type": "module",
  "exports": {
    ".":           { "types": "./dist/index.d.ts", "import": "./dist/index.js" },
    "./vue":       { "types": "./dist/vue/index.d.ts",   "import": "./dist/vue.js" },
    "./react":     { "types": "./dist/react/index.d.ts", "import": "./dist/react.js" },
    "./style.css": "./dist/pickology.css"
  },
  "files": ["dist", "src"],
  "peerDependencies": { "vue": "^3.3.0", "react": ">=18", "react-dom": ">=18" },
  "peerDependenciesMeta": { "vue": { "optional": true }, "react": { "optional": true }, "react-dom": { "optional": true } },
  "sideEffects": ["*.css"]
}
```

```ts
import { Picker, Wheel, Scroller } from 'pickology'     // 核心层，无框架依赖
import { Picker, Datetime, Wheel } from 'pickology/vue'   // Vue 组件
import { Picker, Datetime, Wheel } from 'pickology/react' // React 组件
import 'pickology/style.css'                             // 样式（三套共用同一份）
```

> npm 上 `pickology` 名称已确认可用。`files` 含 `src` 是为了让随包发布的 sourcemap 能解析到原始源码。

## 3. 目录结构

```
pickology/
├─ package.json / pnpm-workspace.yaml / vite.config.ts
├─ tsconfig.json / tsconfig.build.json / vitest.config.ts
├─ README.md / docs/PLAN.md
├─ src/
│  ├─ index.ts                  # 核心导出：Picker, Wheel, Scroller, ColumnsModel, WheelPainter, nongli
│  ├─ core/
│  │  ├─ scroller.ts            # 基础滚动：事件、速度采样、惯性预测、吸附、回弹、rAF 动画
│  │  ├─ wheel.ts               # 单列 DOM 实现（核心层独立使用）
│  │  ├─ picker.ts              # 多列 DOM 实现（核心层独立使用）
│  │  ├─ columns.ts             # ColumnsModel：列数据 + 选中索引 + 级联 + 禁用吸附（无 DOM）
│  │  ├─ paint.ts               # WheelPainter：每帧 transform / opacity（无 DOM 依赖）
│  │  ├─ cascade.ts             # 多级树 → 各列 options
│  │  └─ types.ts / utils.ts
│  ├─ vue/
│  │  ├─ index.ts               # 导出 Picker、Datetime、Wheel
│  │  ├─ Picker.vue             # ColumnsModel + WheelColumn × N
│  │  ├─ Datetime.vue           # 日期状态机 + 列生成
│  │  ├─ Wheel.vue              # 单列内联组件（v-model 标量）
│  │  ├─ WheelColumn.vue        # 共用单列：Scroller + WheelPainter + Vue 渲染 item（支持插槽）
│  │  ├─ PickerPanel.vue        # 工具栏 + hint + 列容器 + foot
│  │  └─ Popup.vue              # dialog/popup 外壳：遮罩、Transition、Teleport、anchor 定位
│  ├─ react/
│  │  ├─ index.ts               # 导出 Picker、Datetime、Wheel 及底层件
│  │  ├─ Picker.tsx             # ColumnsModel + WheelColumn × N
│  │  ├─ Datetime.tsx           # 日期状态机 + 列生成
│  │  ├─ Wheel.tsx              # 单列内联组件（value 标量）
│  │  ├─ WheelColumn.tsx        # 共用单列：Scroller + WheelPainter + React 渲染 item（renderItem）
│  │  ├─ PickerPanel.tsx        # 工具栏 + hint + 列容器 + foot
│  │  ├─ Popup.tsx              # dialog/popup 外壳：遮罩、Portal、anchor 定位
│  │  └─ usePresence.ts         # 进出场存在性管理（React 无内置 Transition）
│  ├─ datetime/columns.ts       # 公历/农历各列生成 + min/max 禁用标记（框架无关，两版共用）
│  ├─ shared.ts                 # PopupMode 类型 + 取值/归一化小工具（框架无关）
│  ├─ lib/nongli.ts             # 由 Nongli.js 转为 TS：公历农历互转、parseDate、formatDate
│  └─ styles/
│     ├─ index.css / variables.css / scroller.css / popup.css
├─ example/
│  ├─ package.json / vite.config.ts / tsconfig.json / index.html
│  └─ src/
│     ├─ main.ts / App.vue / data.ts   # App 顶部可切换 Vue / React
│     ├─ components/            # DemoShell / CodeBlock / Field / ReactHost（Vue 中挂载 React 根）
│     ├─ pages/                 # Vue: PickerDemo / DatetimeDemo / WheelDemo
│     │                         # React: PickerReactDemo / DatetimeReactDemo / WheelReactDemo
│     │                         # 共用: CoreDemo / ThemeDemo
│     ├─ composables/useCodeGen.ts   # 由当前配置生成 Vue SFC 或 React TSX 代码
│     └─ styles/tailwind.css    # Tailwind v4 + shadcn 风格变量，用于验证兼容
└─ tests/
   ├─ legacy/Nongli.js          # 原实现，作为对照基准保留
   ├─ helpers.ts
   ├─ nongli.test.ts            # 全区间逐日对照、往返、春节锚点、parse/format 互逆
   ├─ scroller.test.ts          # 速度采样、落点预测、禁用跳过、边界回弹、滚轮/键盘
   ├─ wheel.test.ts             # 渲染、DOM 取值、点击、setOptions、销毁
   ├─ picker.test.ts            # 单列/多列/级联、maxLevel 补空截断、columns 模式
   ├─ datetime-columns.test.ts  # 公历/农历列、闰月、min/max 禁用、状态归一化
   ├─ vue.test.ts               # Vue 三组件的 v-model、确定/取消、插槽、历法切换、popup 定位
   └─ react.test.tsx            # React 三组件的 value/open、确定/取消、renderItem、历法切换
```

**为什么这样分层**：框架组件要用插槽 / `renderItem` 渲染 item，所以 item 的 DOM 交给各自框架；而滚动手感（`Scroller`）、每帧样式（`WheelPainter`）、列数据与联动规则（`ColumnsModel`）、日期列生成（`datetime/columns`）都是无 DOM、无框架依赖的纯逻辑，核心层与 Vue / React 三处共用同一份实现，避免联动逻辑各自漂移。构建时这些共用部分被提取为共享 chunk（`dist/shared-*.js`、`dist/nongli-*.js`）。

## 4. 核心层设计

### 4.1 Scroller（基础滚动，共用类）

只管"一根轴上的滚动"，不知道 item 是什么；`Wheel` 基于 `Scroller` 实现按 item 吸附。

```ts
import { Scroller } from 'pickology'

const scroller = new Scroller(trackEl, {
  itemHeight: 44,        // 吸附步长（px）
  min: 0,
  max: -(count - 1) * 44,
  wheelStep: 1,          // 鼠标滚轮每格移动的 item 数
  bounce: true,          // 越界橡皮筋
  onScroll(y, indexFloat) {},     // 每帧；indexFloat = -y / itemHeight
  onSettle(index) {},             // 松手瞬间：预测落点（在动画结束之前）
  onScrollEnd(y, index) {},       // 吸附动画结束
})
scroller.scrollTo(indexOrPixel, { animate: true })
scroller.updateRange(min, max)    // item 数量变化后
scroller.destroy()
```

**滚动流程（丝滑的关键）**

1. `pointerdown` 记录起点并 `setPointerCapture`；`pointermove` 中 `preventDefault`（配合 `touch-action: none`），位移 1:1 跟手，不做节流。
2. 位移时记录采样点 `{ y, t }`，只保留最近约 120ms。
3. `pointerup` 时：
   - 用采样点算释放速度 `v`（px/ms）；
   - 按指数衰减模型预测滑行距离 `d = v / λ · (1 − e^(−λ·T))`，`λ ≈ 0.0006`，`T` 取 min(2.5s, 由速度决定)，并对单次滑行距离设上限；
   - **立即**得到 `targetIndex = clamp(round((y + d) / itemHeight))`，同步触发 `onSettle(targetIndex)`——级联更新和 `change` 都在此刻发生，不等待动画；
   - 用 easeOutCubic 动画到落点，时长随剩余距离在 150~600ms 之间；
4. 越界：拖拽位移乘 0.35 阻尼，松手弹回边界。
5. 点击 item：由 `Wheel` 监听并 `scrollTo(index)`。
6. 鼠标滚轮：每格一个 item，250ms 无操作后吸附。
7. 键盘：↑/↓ 移动一项，Home/End 到首尾（`Wheel` 容器可聚焦，`tabindex=0`）。

实现约束：位移只写 `transform: translate3d`，`will-change: transform`；监听器 `passive: false`；每帧只写一次样式。

### 4.2 Wheel（单列）

```ts
new Wheel(columnEl, {
  itemHeight: 44, lineCount: 5,
  rotate: 20,             // 3D 旋转角/行（iOS 圆柱感），0 = 平面模式
  perspective: 1000,
  options: PickerOption[],          // 不传则读取 columnEl 子元素的 data-* 作为数据
  itemLabel: 'label', itemValue: 'value',
  renderItem?: (option, index) => HTMLElement,   // 自定义 item DOM
  formatter?: (option, index) => string,         // 显示文本
  defaultIndex: 0, value: undefined,
  onChange(index, option, wheel) {},
})
wheel.getOption() / getValue() / getIndex()
wheel.setOptions(options, { keepValue?: boolean })  // 换数据：原值仍存在则保持，否则回到 0
wheel.scrollTo(indexOrValue, { animate?: boolean })
wheel.destroy()
```

- 容器高 = `lineCount × itemHeight`；`lineCount` 强制为奇数（`Math.max(3, n | 1)`），中间行为选中带。
- 渲染方式三选一：有 `options` 自动生成 `.pk-wheel__item`；有 `renderItem` 用其返回的 DOM；都没有则直接使用容器已有子元素，并读取 `data-label`、`data-value`（属性名随 `itemLabel/itemValue`，如 `itemLabel="text"` 读 `data-text`）。
- 每帧样式：`offset = itemIndex − indexFloat`，`rotateX(−offset × rotate deg)`，`opacity = 1 − min(|offset|, visible) × 0.12`；可见范围 ±1 行之外的 item `visibility: hidden`。

```html
<div class="pk-wheel" style="height:220px">
  <div class="pk-wheel__mask"></div>   <!-- 上下渐变遮罩 + 中间选中带 -->
  <div class="pk-wheel__track" style="transform:translate3d(0,-88px,0)">
    <div class="pk-wheel__item" data-label="A" data-value="a" style="height:44px">A</div>
  </div>
</div>
```

### 4.3 Picker（多列编排）

```ts
new Picker({
  el: '#picker',                 // 容器，内部生成 .pk-picker 与各列
  options: OptionsInput,         // 见第 5 节
  columns?: ColumnConfig[],      // 高级用法：逐列指定 options 或已有 item DOM（与 options 二选一）
  itemHeight: 44, lineCount: 5, rotate: 20,
  itemLabel: 'label', itemValue: 'value', itemChildren: 'children',
  value?: PickerValue[],         // 初始值；未命中时各列取 0
  onChange(values, selected, picker) {},
})
picker.getValues() / getIndexes() / getSelected()
picker.setValues(values, { animate?: boolean })
picker.setIndexes(indexes, { animate?: boolean })
picker.setOptions(options, { keepValue?: boolean })
picker.destroy()

interface ColumnConfig {
  options?: PickerOption[]
  el?: string | HTMLElement      // 已存在的 item 容器
  itemLabel?: string; itemValue?: string
  lineCount?: number; itemHeight?: number
}
```

- **核心层的值统一用数组**（单列也是 `[value]`），`Wheel` 单列类返回单个值；单列/多列的形态转换只在 Vue 层做，核心层 API 没有类型歧义。
- 多列：每列一个 `Wheel`，宽度均分；可通过 CSS 覆盖 `.pk-picker__column` 宽度。
- 多级：某列 `onSettle` 触发时立即按新路径重算后续列的 `options`；后续列原值仍存在则保持，否则落到第 0 项。**列数固定**——默认取数据的最大层级（`treeDepth`），显式设置 `maxLevel` 则以设置值为准，路径不足补空列、超出截断。这样选择过程中列数与列宽都不变，避免闪烁。
- `onChange`：任一列落点索引变化时触发；`setValues` 导致值变化时也触发。

### 4.4 事件时序（级联示例）

```
拖动"省"列并松手
 → Scroller 算速度、预测落点 index=3 → onSettle(3)（<1ms）
 → Wheel(省).onChange(3)
 → Picker 重算 市/区 两列 options → Wheel.setOptions(keepValue)
 → Picker.onChange(['zj','hz','xh'], [...])
 → Scroller 播放吸附动画 → onScrollEnd
```

Datetime 的"年月变化重算日列""min/max 范围裁剪"走的是同一套机制：前一列落点确定 → 后续列按新值重建。

**惯性保护（重要约束）**：落点确定后 Scroller 会播放吸附动画，而联动同步紧接着就会执行。同步时**只能重设索引真正发生变化的列**——对已经停在目标索引上的列再次调用 `scrollToIndex` 会 `stopAnimation()`，把正在播放的惯性动画掐断，表现为"没有惯性、直接跳到位"。同理 `updateRange` 只在当前位置或动画目标越界时才中断动画。核心层 `Picker.syncWheels` 与 Vue 层 `WheelColumn` 的 options watcher 都遵守这条规则，两处都有回归测试。

## 5. 数据结构

```ts
type PickerValue = string | number

interface PickerOption {
  label: string              // 字段名由 itemLabel 指定，默认 label
  value: PickerValue         // 字段名由 itemValue 指定，默认 value
  disabled?: boolean         // true 时显示但不可选中（惯性落点会跳过）
  children?: PickerOption[]  // 多级用，字段名由 itemChildren 指定
  [key: string]: unknown     // 其余字段原样保留，通过 selected 回传
}

// options 的三种形态
type OptionsInput =
  | PickerOption[]        // 单列
  | PickerOption[][]      // 多列，互不联动
  | PickerOption[]        // 多级：任一项含 children 即按树处理
```

判定规则：数组元素本身是数组 → 多列；否则存在带 `children` 的项 → 多级树；否则单列。

| 形态 | v-model（modelValue） | change / confirm 的 value | 列数 |
|---|---|---|---|
| 单列 | 单个 `PickerValue` | 单个 `PickerValue` | 1 |
| 多列 | `PickerValue[]` | `PickerValue[]` | `options.length` |
| 多级 | `PickerValue[]` | `PickerValue[]` | `maxLevel`，未设置则取数据最大层级 |

事件中的 `selected` 与 `value` 形态一致：单列为该 option 对象，多列/多级为 option 对象数组。

Datetime 内部同样使用 `PickerOption`，日列 option 额外带 `lunarText`（如"正月初一"，超出 1900–2100 为空）供插槽使用。

**disabled 行为**：禁用项正常渲染（`--pk-disabled` 颜色、`cursor: not-allowed`），但不参与落点计算——惯性预测出的索引若指向禁用项，自动吸附到最近的可用项（优先沿用运动方向）；点击禁用项无反应；整列都禁用时停在索引 0。

## 6. Vue 组件 API

三个组件共用的面板结构（从上到下，hint / foot 没有内容时不渲染对应行）：

```
[取消]        [标题 或 公历|农历]        [确定]      ← 工具栏（block 模式没有）
hint
[列] [列] [列]
foot
```

### 6.1 Picker.vue

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { Picker } from 'pickology/vue'
import 'pickology/style.css'

const visible = ref(false)
const city = ref('hz')
const cityOptions = [
  { label: '浙江省', value: 'zj', children: [
    { label: '杭州市', value: 'hz' },
    { label: '宁波市', value: 'nb' },
  ] },
  { label: '江苏省', value: 'js', children: [{ label: '南京市', value: 'nj' }] },
]
function onChange(value: (string | number)[], selected: object[]) { console.log(value, selected) }
function onConfirm(value: (string | number)[], selected: object[]) { console.log('confirm', value) }
</script>

<template>
  <button @click="visible = true">选择地区</button>
  <Picker v-model="city" v-model:visible="visible" :options="cityOptions" title="选择地区"
          hint="请选择常驻地区" @change="onChange" @confirm="onConfirm">
    <template #foot><button class="w-full" @click="visible = false">稍后再选</button></template>
  </Picker>
</template>
```

**Props**

| 名称 | 类型 | 默认 | 说明 |
|---|---|---|---|
| modelValue | `PickerValue \| PickerValue[]` | 单列 `''`，多列 `[]` | 值；形态随 `options` 自动判定 |
| visible | `boolean` | `false` | 显示/隐藏 |
| mode | `'dialog' \| 'popup' \| 'block'` | `'dialog'` | dialog：底部弹层带遮罩；popup：无遮罩轻浮层，出现在 `anchor` 下方，空间不足自动上翻；block：内联面板，无遮罩、无工具栏 |
| anchor | `string \| HTMLElement` | `document.activeElement` | popup 模式的定位元素，传选择器或 DOM |
| options | `OptionsInput` | `[]` | 单列 / 多列 / 多级 |
| itemLabel / itemValue / itemChildren | `string` | `'label' / 'value' / 'children'` | 字段名 |
| maxLevel | `number` | 数据最大层级 | 多级时固定列数，不足补空列、超出截断 |
| title | `string` | `''` | 工具栏中间标题 |
| hint | `string` | `''` | 工具栏下方提示，空则不渲染 |
| foot | `string` | `''` | 列下方内容，空则不渲染 |
| confirmText / cancelText | `string` | `'确定' / '取消'` | 工具栏文案 |
| lineCount | `number` | `5` | 可见行数，自动取奇数 |
| itemHeight | `number` | `44` | 行高 px |
| rotate | `number` | `20` | 3D 旋转角/行，0 为平面 |
| closeOnClickOverlay | `boolean` | `true` | 点遮罩关闭 |
| teleport | `boolean` | `true` | dialog/popup 渲染到 body |
| zIndex | `number` | `2000` | 弹层层级 |

**Events**：`update:modelValue`、`update:visible`、`change(value, selected)`（滚动落点变化即触发，实时）、`confirm(value, selected)`（点确定并关闭）、`cancel`（取消或点遮罩，值回退到打开前）。

**v-model 更新时机**：dialog/popup 在 `confirm` 时更新；block 模式没有工具栏，在 `change` 时更新。需要实时值的页面自行监听 `change`。

**Slots**：`item`（`{ option, index, columnIndex, selected }`）、`title`（替换中间标题）、`hint`、`foot`（替换同名 props 文本）、`toolbar`（`{ confirm, cancel }`，整条工具栏自定义）。

**Expose**：`open()`、`close()`、`getValues()`、`setValues()`、`getSelected()`、`getIndexes()`。

### 6.2 Datetime.vue

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { Datetime } from 'pickology/vue'

const visible = ref(false)
const date = ref('公历 2024-2-10 10:30')
</script>

<template>
  <button @click="visible = true">{{ date }}</button>
  <Datetime v-model="date" v-model:visible="visible" type="datetime" min-date="2024-03-15 08:30"
            hint="请选择上门时间" @change="onChange" @confirm="onConfirm" />
</template>
```

面板布局：

```
[取消]   [公历 | 农历]   [确定]     ← type=time 或关闭切换时，中间显示 title
hint
[年] [月] [日] [时] [分] ([秒])
foot
```

**Props**

| 名称 | 类型 | 默认 | 说明 |
|---|---|---|---|
| modelValue | `string` | `''` | 空值时默认当前时间；格式见下 |
| visible | `boolean` | `false` | 显示/隐藏 |
| mode | `'dialog' \| 'popup' \| 'block'` | `'dialog'` | 同 Picker |
| anchor | `string \| HTMLElement` | `document.activeElement` | 同 Picker |
| type | `'date' \| 'time' \| 'datetime'` | `'datetime'` | time 不显示历法切换 |
| calendar | `'solar' \| 'lunar'` | `'solar'` | 当前历法，支持 `v-model:calendar` |
| showCalendarSwitch | `boolean` | `true` | 工具栏中间是否显示公历/农历切换 |
| precision | `'minute' \| 'second'` | `'minute'` | 是否显示秒列 |
| minDate / maxDate | `string \| Date` | 无限制（公历 1900–2100） | 范围，可为日期或日期+时间，见下 |
| formatter | `(parts, { type, precision }) => string` | `nongli.formatDate` | 输出格式化 |
| parser | `(value: string) => parts \| null` | `nongli.parseDate` | 输入解析 |
| hint / foot | `string` | `''` | 同 Picker |
| 其余 | 同 Picker | | title、文案、行高、行数、rotate、teleport、zIndex 等透传 |

**列定义**（label 用于显示，value 始终是数字）

| 历法 | 年 | 月 | 日 |
|---|---|---|---|
| 公历 | `2024年` / value `2024` | `02月` / value `2` | `10日` / value `10` |
| 农历 | `2024年` / value `2024` | `正月`、`二月`…`腊月`，闰月为 `闰二月` / value 为月份数字 | `初一`、`廿一`、`三十` / value 为日期数字 |
| 时间 | `08时` / value `8` | `30分` / value `30` | `15秒` / value `15`（`precision="second"`） |

- 农历月、日用中文显示（`nongli.toChinaMonth` / `toChinaDay`），年保持阿拉伯数字。
- 农历闰月与非闰月的 `value` 相同（如闰二月和二月都是 `2`），是否闰月由 option 上的 `isLeap` 标记决定；Datetime 内部按索引而非按值定位，`getParts()` 输出的 `isLeap` 取自选中 option。
- 年/月变化 → 立即重算日列；日超出范围时取当月最后一天。
- 点击历法切换：用 `solar2lunar / lunar2solar` 把当前日期换算到另一历法并重建各列，触发 `update:calendar` 和 `change`；确定后才更新 v-model。
- 农历模式固定 1900–2100，不应用 min/max。

**minDate / maxDate（精度与 precision 对齐）**

- 接受 `Date` 或字符串：`2024-03-15`、`2024-03-15 08:30`、`08:30`（仅 type=time），解析用 `nongli.parseDate`。
- 精度对齐：`type=date` 只取日期部分；`type=time` 只取时间部分；超出 `precision` 的部分截断（`precision=minute` 时忽略秒）。
- **范围外的项显示为 disabled，不从列表里删掉**，只有年列因为跨度太大（1900–2100）例外，直接裁剪为 minYear..maxYear：

| 列 | 可选项 | disabled 规则 |
|---|---|---|
| 年 | minYear..maxYear | 无（已裁剪） |
| 月 | 1..12 全量 | 年 = 最小年时，早于 minMonth 的禁用；年 = 最大年时，晚于 maxMonth 的禁用 |
| 日 | 1..当月天数全量 | 年月等于最小/最大日期时，范围外的日禁用 |
| 时/分/秒 | 全量（0..23 / 0..59） | 前面各列拼出的日期（时间）等于最小/最大边界时，范围外的禁用 |

- 前面的列落点变化时后面的列立即重建，`disabled` 同步更新；惯性滚动不会停在禁用项上，会吸附到最近的可用项。
- 只对公历生效；min > max 时忽略范围；modelValue 超出范围时自动收进范围。

**Events**：`update:modelValue`、`update:visible`、`update:calendar`、`change(value, parts)`、`confirm(value, parts)`、`cancel`。`parts` 为 nongli 结构 `{ calendar, year, month, day, hour, minute, second, isLeap }`。

**输出格式**（默认 `nongli.formatDate`，解析用 `nongli.parseDate`）；公历、农历的月日均补零

| type | 示例 |
|---|---|
| date（公历） | `公历 2024-02-10` |
| datetime（公历） | `公历 2024-02-10 10:30` |
| datetime（农历闰月） | `农历 2024-02-10 10:30 (闰月)` |
| time | `10:30` / `10:30:15` |

**Slots**：`item`（`{ option, index, columnIndex, selected, unit: 'year' \| 'month' \| 'day' \| 'hour' \| 'minute' \| 'second' }`）、`title`、`hint`、`foot`、`toolbar`（`{ confirm, cancel, calendar, setCalendar }`）。

**v-model 更新时机**：同 Picker。

**Expose**：`open()`、`close()`、`getParts()`、`setParts()`、`getValues()`。

### 6.3 Wheel.vue（单列内联）

只接收一维数组，没有弹窗、工具栏、遮罩，直接嵌在页面里。

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { Wheel } from 'pickology/vue'

const fruit = ref('apple')
const fruits = [
  { label: '苹果', value: 'apple' },
  { label: '香蕉', value: 'banana' },
  { label: '樱桃', value: 'cherry' },
]
</script>

<template>
  <Wheel v-model="fruit" :options="fruits" :visible-count="3" @change="onChange" />
</template>
```

**Props**：`modelValue`（`PickerValue`）、`options`（`PickerOption[]`）、`itemLabel`、`itemValue`、`lineCount`、`itemHeight`、`rotate`。

**Events**：`update:modelValue`、`change(value, option)`。滚动落点变化即更新。

**Slots**：`item`（`{ option, index, selected }`）。

**Expose**：`getSelected()`、`getIndex()`、`scrollTo(indexOrValue, { animate })`。

### 6.4 自定义 item 插槽

```vue
<Picker v-model="value" v-model:visible="visible" :options="options">
  <template #item="{ option, selected }">
    <span :class="selected ? 'text-primary font-medium' : 'text-muted-foreground'">{{ option.label }}</span>
  </template>
</Picker>

<Datetime v-model="date" v-model:visible="visible" type="date">
  <template #item="{ option, unit, selected }">
    <span>{{ option.label }}</span>
    <small v-if="unit === 'day' && option.lunarText" class="ml-1 text-xs opacity-60">{{ option.lunarText }}</small>
  </template>
</Datetime>
```

### 6.5 弹窗定位与自适应

**popup 模式**（浮层，无遮罩）按触发元素定位，优先级：

1. 下方空间够 → 放在触发元素下方（间距 6px）
2. 下方不够、上方够 → 翻到上方
3. 上下都不够 → 盖住触发元素，以触发元素为中心并夹在视口内（边距 8px）

宽度取 `max(触发元素宽, 320px)`，并限制不超过视口宽减 16px；水平方向同样夹在视口内。窗口 resize / scroll 时重新定位，点击浮层与触发元素之外关闭。

**dialog 模式**按视口宽度自适应：

| 视口 | 位置 | 过渡 | 圆角 |
|---|---|---|---|
| `< 640px` | 底部弹出，左右贴边 | 上滑 `pk-slide` | 上方两角 |
| `≥ 640px` | 屏幕居中，宽 `min(420px, 100vw - 32px)` | 缩放淡入 `pk-zoom` | 四角 |

底部弹出时面板带 `padding-bottom: max(12px, env(safe-area-inset-bottom))`，避开手机底部手势条；宿主页面未设 `viewport-fit=cover` 时 `env()` 为 0，仍有 12px 兜底。居中形态不需要该内边距。

**block 模式**内联渲染，无遮罩、无确定/取消按钮；有 title 或历法切换时仍显示中间栏。

### 6.6 React 层

React 18+，与 Vue 版共用核心层、日期列生成与样式，数据结构、`maxLevel`、`mode`、`lineCount`、`itemHeight`、`rotate`、`minDate/maxDate`、`type/calendar/precision` 及输出字符串格式全部一致。差异只在框架惯例：

| Vue | React |
|---|---|
| `v-model` | `value` + `onValueChange` |
| `v-model:visible` | `open` + `onOpenChange` |
| `v-model:calendar` | `calendar` + `onCalendarChange` |
| `@change` / `@confirm` / `@cancel` | `onChange` / `onConfirm` / `onCancel` |
| `#item` 插槽 | `renderItem(info)` |
| `#title` / `#hint` / `#foot` / `#toolbar` 插槽 | 同名 prop 直接传 ReactNode |

实现要点：

- **item 由 React 渲染**，`WheelColumn.tsx` 只接管手势（`Scroller`）与每帧样式（`WheelPainter`），与 Vue 版同构。惯性保护约束同样适用：options 变化时索引未变就不重设位置。
- **进出场**：React 无内置 `Transition`，用 `usePresence(open, duration)` 管理"先切 closed 播放过渡、结束后卸载"，配合 CSS 的 `.pk-popup[data-state='closed']` 规则。Vue 版不带 `data-state`，两套过渡互不干扰。
- **防重渲染循环**：`sync()` 对 columns 做逐项引用比对、对 indexes 做逐项值比对，无变化时返回原 state。因此即使传入内联 `options` 字面量也不会陷入渲染循环（仍建议 `useMemo` 稳定引用以免每帧重算列数据）。
- **回调用 ref 转发**：`onSettle` 等回调存入 ref，避免 `Scroller` 闭包捕获过期 props。
- **SSR**：`open=false` 时 `Popup` 在 `createPortal` 之前返回 null，`mode="block"` 直接渲染子节点，因此 `renderToString` 可用（已验证）。

## 7. 样式与主题

全部样式以 `--pk-*` 变量定义，组件内按 `var(--color-xxx, var(--pk-xxx))` 取值：shadcn-vue / Tailwind 项目中已定义 `--color-*` 时自动沿用，否则使用插件默认值。

| 变量 | 默认值（亮色） | 用途 |
|---|---|---|
| `--pk-primary` | `#0a84ff` | 确定按钮、选中带文字、历法切换选中项 |
| `--pk-background` | `#ffffff` | 面板背景 |
| `--pk-foreground` | `#1f2937` | 选中项文字 |
| `--pk-muted` | `#6b7280` | 非选中项文字、hint |
| `--pk-border` | `#e5e7eb` | 选中带边线、工具栏分隔线 |
| `--pk-segment-bg` | `#f3f4f6` | 公历/农历切换底色 |
| `--pk-overlay` | `rgba(0,0,0,.45)` | 遮罩 |
| `--pk-radius` | `16px` | 弹层圆角 |
| `--pk-font-size` | `16px` | item 字号 |
| `--pk-toolbar-height` | `44px` | 工具栏高度 |

```css
.pk-picker__confirm { color: var(--color-primary, var(--pk-primary)); }
.pk-picker { background: var(--color-background, var(--pk-background)); color: var(--color-foreground, var(--pk-foreground)); }
.pk-segmented { background: var(--color-muted, var(--pk-segment-bg)); }

.dark, [data-pk-theme="dark"] { --pk-background:#1c1c1e; --pk-foreground:#f3f4f6; --pk-muted:#9ca3af; --pk-border:#374151; --pk-segment-bg:#2c2c2e; }
@media (prefers-color-scheme: dark) { :root:not(.dark):not([data-pk-theme="light"]) { /* 同上 */ } }
```

- 遮罩渐变用 `--pk-background` 的半透明色叠加，dark 下自然适配。
- Example 中安装 Tailwind v4，并提供"默认主题 / shadcn 主题 / 自定义 `--pk-*`"三种切换，验证兼容性。

## 8. Nongli.js 转 TS

原 `src/lib/Nongli.js` 已转为 `src/lib/nongli.ts`，原文件移到 [tests/legacy/Nongli.js](../tests/legacy/Nongli.js) 作为对照基准保留。**方法名、参数、返回结构保持不变**；只有 `formatDate` 的公历输出改为补零（`2024-2-10` → `2024-02-10`），其余输出格式不变。

- 补充类型：`DateParts`（parseDate 返回值）、`SolarLunarResult`、`FormatOptions`、`LunarMonth`；导出 `calendar` 对象，保留默认导出。
- 优化：`solar2lunar` / `lunar2solar` 现在从 1900 年逐年累加农历年天数，改为模块加载时一次性计算 1900–2100 的天数前缀表（201 个数），查找年份用二分；`solar2lunar` 在一年内定位月份仍按 `lunarMonths` 顺序查找。
- `parseDate` 对补零和不补零都兼容（正则本来就是 1~2 位），因此改动只影响输出。
- 验证（`tests/nongli.test.ts`，转换前后各跑一遍，除补零外结果必须一致）：
  1. 1900-01-31 ~ 2100-12-31 逐日 `solar2lunar → lunar2solar` 往返一致；
  2. 已知春节日期锚点：2000-02-05、2020-01-25、2021-02-12、2022-02-01、2023-01-22、2024-02-10、2025-01-29、2026-02-17；
  3. 闰月年份：2023 闰二月、2025 闰六月、2028 闰五月，及闰月天数；
  4. 文件头注明的 1933、1996、2060 大小月修正点；
  5. `parseDate` 与 `formatDate` 互逆（公历、农历、闰月、仅时间、带秒）。

## 9. Example（pnpm dev）

三栏布局，左侧预览、中间配置、右侧代码。

- **页面**：Picker（单列 / 多列 / 多级三个预设，可编辑 JSON）、Datetime（type、历法、precision、min/max、hint/foot）、Wheel、Core（无框架用法，`new Picker` / `new Scroller`）、Theme（主题切换、dark 切换）。
- **配置项**：mode、lineCount、itemHeight、rotate、title、hint、foot、文案、closeOnClickOverlay，以及 Picker 的 options 预设和 Datetime 的 type/precision/min/max。
- **代码生成**：按当前配置输出 `<script setup>` + 模板代码，带复制按钮；配置改动即时刷新。
- **技术栈**：Vite + Vue 3 + Tailwind v4（`@tailwindcss/vite`），不引入 UI 库。

## 10. 工程化与里程碑

**依赖**

| 包 | 用途 |
|---|---|
| `vue` ^3.5 | peerDependency；example 与测试中作为 devDependency |
| `typescript` ^5.6、`vue-tsc` ^3 | 类型检查 |
| `vite` ^7、`@vitejs/plugin-vue` ^6 | 库构建 + example |
| `vite-plugin-dts` ^4 | 生成 `.d.ts` |
| `vitest` ^3、`happy-dom`、`@vue/test-utils` | 单元测试 |
| `tailwindcss` ^4、`@tailwindcss/vite` ^4 | 仅 example |
| `eslint` ^9、`prettier` ^3 | 代码规范（可选） |

版本以安装时最新稳定版为准。Node ≥ 20.19，pnpm ≥ 9。

**脚本**：`pnpm dev`（example）、`pnpm build`（ESM + 类型 + CSS，vue 外部化）、`pnpm test`、`pnpm typecheck`、`pnpm lint`。

**里程碑**

| 阶段 | 内容 |
|---|---|
| M1 | 工程初始化；Nongli 转 TS + 全量验证 |
| M2 | Scroller：拖拽、速度采样、惯性预测、吸附、回弹、滚轮、键盘 + 单测 |
| M3 | Wheel + Picker：渲染、DOM 取值、多列、级联 + 单测 |
| M4 | Vue Picker / Wheel：三种 mode、v-model、hint/foot、插槽、样式变量、dark |
| M5 | Datetime：公历/农历列、历法切换、min/max 裁剪、格式化 + 单测 |
| M6 | Example：配置面板、代码生成、主题页 |
| M7 | 文档 README、发布准备 |

## 11. 已确认事项

1. 默认 3D 圆柱（`rotate=20`），可通过参数调整或设为 0 关闭。
2. Picker 的 v-model：单列输出单个 `value`，多列、多级输出数组。
3. 弹窗模式点"确定"才更新 v-model；需要实时值的页面自行监听 `change`。
4. popup 模式加 `anchor` 参数（DOM 或选择器），缺省用 `document.activeElement` 兜底。
5. 农历范围固定 1900–2100，min/max 只对公历生效。
6. `visibleCount` 更名为 `lineCount`（可见行数）。
7. 范围外的项显示为 disabled，不从列表移除；只有年列因跨度过大直接裁剪。
8. 农历的月、日用中文显示，value 仍是数字；公历、农历的月日在输出字符串中都补零。

## 12. 按建议执行的细节

1. **"单列输出 item"** 理解为该 item 的 `value`（标量）。
2. **Datetime 的 title** 只在 `type=time` 或 `showCalendarSwitch=false` 时显示在工具栏中间。
3. **hint / foot 插槽** 不带作用域参数；`toolbar` 插槽带 `{ confirm, cancel }`（Datetime 另带 `calendar, setCalendar`），需要在 foot 里放按钮时用它。
4. **建议追加（可延后，v1 不做）**：Datetime 的 foot 放一个"现在"快捷按钮；公历日列 item 默认显示农历小字（现在通过 `item` 插槽 + `option.lunarText` 自行实现）。

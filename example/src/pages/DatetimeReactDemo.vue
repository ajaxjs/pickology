<script setup lang="ts">
import { createElement } from 'react'
import { computed, ref } from 'vue'
import { Datetime as ReactDatetime } from 'pickology/react'
import type { CalendarType, DateType, Precision } from 'pickology/react'
import CodeBlock from '../components/CodeBlock.vue'
import DemoShell from '../components/DemoShell.vue'
import Field from '../components/Field.vue'
import ReactHost from '../components/ReactHost.vue'
import { buildReactCode, compact, jsxBind, jsxProp } from '../composables/useCodeGen'

const type = ref<DateType>('datetime')
const calendar = ref<CalendarType>('solar')
const precision = ref<Precision>('minute')
const showCalendarSwitch = ref(true)
const minDate = ref('')
const maxDate = ref('')
const mode = ref<'dialog' | 'popup' | 'block'>('dialog')
const lineCount = ref(5)
const itemHeight = ref(44)
const rotate = ref(20)
const hint = ref('')
const foot = ref('')
const showLunar = ref(false)
const open = ref(false)
const value = ref('公历 2024-02-10 10:30')
const lastEvent = ref('')

const reactProps = computed(() => ({
  value: value.value,
  open: mode.value === 'block' ? true : open.value,
  type: type.value,
  calendar: calendar.value,
  precision: precision.value,
  showCalendarSwitch: showCalendarSwitch.value,
  minDate: minDate.value || undefined,
  maxDate: maxDate.value || undefined,
  mode: mode.value,
  hint: hint.value,
  foot: foot.value,
  lineCount: lineCount.value,
  itemHeight: itemHeight.value,
  rotate: rotate.value,
  onOpenChange: (next: boolean) => {
    open.value = next
  },
  onCalendarChange: (next: CalendarType) => {
    calendar.value = next
  },
  onValueChange: (next: string) => {
    value.value = next
    lastEvent.value = `value ${next}`
  },
  onChange: (next: string) => {
    lastEvent.value = `change ${next}`
  },
  renderItem: showLunar.value
    ? ({ option, unit, selected }: { option: { label?: unknown; lunarText?: unknown }; unit: string; selected: boolean }) =>
        createElement(
          'span',
          { className: selected ? 'font-semibold' : '' },
          String(option.label),
          unit === 'day' && option.lunarText
            ? createElement('small', { className: 'ml-1 text-xs opacity-60' }, String(option.lunarText))
            : null,
        )
    : undefined,
}))

const code = computed(() => {
  const block = mode.value === 'block'
  const setup = compact([
    block ? null : 'const [open, setOpen] = useState(false)',
    `const [value, setValue] = useState('${value.value}')`,
  ])

  const attrs = compact([
    jsxBind('value', 'value'),
    jsxBind('onValueChange', 'setValue'),
    block ? null : jsxBind('open', 'open'),
    block ? null : jsxBind('onOpenChange', 'setOpen'),
    jsxProp('type', type.value, 'datetime'),
    jsxProp('calendar', calendar.value, 'solar'),
    jsxProp('precision', precision.value, 'minute'),
    showCalendarSwitch.value ? null : jsxProp('showCalendarSwitch', false),
    jsxProp('minDate', minDate.value),
    jsxProp('maxDate', maxDate.value),
    jsxProp('mode', mode.value, 'dialog'),
    jsxProp('hint', hint.value, ''),
    jsxProp('foot', foot.value, ''),
    jsxProp('lineCount', lineCount.value, 5),
    jsxProp('itemHeight', itemHeight.value, 44),
    jsxProp('rotate', rotate.value, 20),
    jsxBind('onChange', '(value, parts) => console.log(value, parts)'),
    block ? null : jsxBind('onConfirm', '(value, parts) => console.log(value, parts)'),
    showLunar.value
      ? jsxBind(
          'renderItem',
          '({ option, unit }) => (<span>{option.label}{unit === "day" && option.lunarText ? <small className="ml-1 text-xs opacity-60">{option.lunarText}</small> : null}</span>)',
        )
      : null,
  ])

  const jsx = compact([
    block ? null : '<button onClick={() => setOpen(true)}>{value}</button>',
    '<Datetime',
    ...attrs.map((attr) => `  ${attr}`),
    '/>',
  ])

  return buildReactCode({ component: 'Datetime', setup, jsx })
})
</script>

<template>
  <DemoShell
    title="Datetime · React"
    description="标题栏中间是公历 / 农历切换。范围外的项保留显示但禁用。农历月日用中文，值仍是数字。"
  >
    <template #preview>
      <div class="space-y-3">
        <button v-if="mode !== 'block'" type="button" class="btn btn-primary" @click="open = true">
          {{ value || '选择日期时间' }}
        </button>

        <ReactHost :component="ReactDatetime" :react-props="reactProps" />

        <p class="text-xs text-muted-foreground">
          当前值：<code class="text-foreground">{{ value || '—' }}</code>
        </p>
        <p class="text-xs text-muted-foreground">
          最近事件：<code class="text-foreground">{{ lastEvent || '—' }}</code>
        </p>
      </div>
    </template>

    <template #config>
      <Field label="type">
        <select v-model="type" class="ctl">
          <option value="date">date 日期</option>
          <option value="time">time 时间（无历法）</option>
          <option value="datetime">datetime 日期时间</option>
        </select>
      </Field>

      <div class="grid grid-cols-2 gap-2">
        <Field label="calendar">
          <select v-model="calendar" class="ctl">
            <option value="solar">公历</option>
            <option value="lunar">农历</option>
          </select>
        </Field>
        <Field label="precision">
          <select v-model="precision" class="ctl">
            <option value="minute">minute</option>
            <option value="second">second</option>
          </select>
        </Field>
      </div>

      <label class="flex items-center gap-2 text-sm">
        <input v-model="showCalendarSwitch" type="checkbox" />
        显示公历 / 农历切换
      </label>

      <div class="grid grid-cols-2 gap-2">
        <Field label="minDate">
          <input v-model="minDate" class="ctl" placeholder="2024-03-15 08:30" />
        </Field>
        <Field label="maxDate">
          <input v-model="maxDate" class="ctl" placeholder="2026-12-31" />
        </Field>
      </div>

      <Field label="mode">
        <select v-model="mode" class="ctl">
          <option value="dialog">dialog</option>
          <option value="popup">popup</option>
          <option value="block">block</option>
        </select>
      </Field>

      <div class="grid grid-cols-2 gap-2">
        <Field label="lineCount">
          <input v-model.number="lineCount" type="number" min="3" max="9" step="2" class="ctl" />
        </Field>
        <Field label="itemHeight">
          <input v-model.number="itemHeight" type="number" min="24" max="72" class="ctl" />
        </Field>
      </div>

      <Field :label="`rotate：${rotate}`">
        <input v-model.number="rotate" type="range" min="0" max="40" class="w-full" />
      </Field>

      <Field label="hint">
        <input v-model="hint" class="ctl" />
      </Field>
      <Field label="foot">
        <input v-model="foot" class="ctl" />
      </Field>

      <label class="flex items-center gap-2 text-sm">
        <input v-model="showLunar" type="checkbox" />
        renderItem 显示农历小字
      </label>
    </template>

    <template #code>
      <CodeBlock :code="code" />
    </template>
  </DemoShell>
</template>

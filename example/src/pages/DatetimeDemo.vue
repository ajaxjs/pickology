<script setup lang="ts">
import { computed, ref } from 'vue'
import { Datetime } from 'pickology/vue'
import type { CalendarType, DateParts, DateType, PopupMode, Precision } from 'pickology/vue'
import CodeBlock from '../components/CodeBlock.vue'
import DemoShell from '../components/DemoShell.vue'
import Field from '../components/Field.vue'
import { buildSfc, compact, prop } from '../composables/useCodeGen'

const type = ref<DateType>('datetime')
const calendar = ref<CalendarType>('solar')
const precision = ref<Precision>('minute')
const showCalendarSwitch = ref(true)
const minDate = ref('')
const maxDate = ref('')
const mode = ref<PopupMode>('dialog')
const lineCount = ref(5)
const itemHeight = ref(44)
const rotate = ref(20)
const title = ref('')
const hint = ref('')
const foot = ref('')
const showLunar = ref(false)
const visible = ref(false)
const value = ref('公历 2024-02-10 10:30')
const lastEvent = ref('')
const trigger = ref<HTMLElement>()

function onChange(next: string, parts: DateParts): void {
  lastEvent.value = `change ${next} · ${parts.calendar}${parts.isLeap ? ' 闰月' : ''}`
}

function onConfirm(next: string): void {
  lastEvent.value = `confirm ${next}`
}

const code = computed(() => {
  const block = mode.value === 'block'
  const setup = compact([
    block ? null : 'const visible = ref(false)',
    `const value = ref('${value.value}')`,
    '',
    'function onChange(value: string, parts: unknown) {',
    "  console.log('change', value, parts)",
    '}',
    '',
    block
      ? null
      : ['function onConfirm(value: string, parts: unknown) {', "  console.log('confirm', value, parts)", '}'].join('\n'),
  ])

  const attrs = compact([
    'v-model="value"',
    block ? null : 'v-model:visible="visible"',
    prop('type', type.value, 'datetime'),
    prop('calendar', calendar.value, 'solar'),
    prop('precision', precision.value, 'minute'),
    showCalendarSwitch.value ? null : ':show-calendar-switch="false"',
    prop('min-date', minDate.value),
    prop('max-date', maxDate.value),
    prop('mode', mode.value, 'dialog'),
    prop('title', title.value, ''),
    prop('hint', hint.value, ''),
    prop('foot', foot.value, ''),
    prop('line-count', lineCount.value, 5),
    prop('item-height', itemHeight.value, 44),
    prop('rotate', rotate.value, 20),
    '@change="onChange"',
    block ? null : '@confirm="onConfirm"',
  ])

  const template = compact([
    block ? null : '<button @click="visible = true">{{ value }}</button>',
    '<Datetime',
    ...attrs.map((attr) => `  ${attr}`),
    showLunar.value ? '>' : '/>',
    showLunar.value ? '  <template #item="{ option, unit, selected }">' : null,
    showLunar.value ? '    <span :class="selected ? \'font-semibold\' : \'\'">{{ option.label }}</span>' : null,
    showLunar.value
      ? '    <small v-if="unit === \'day\' && option.lunarText" class="ml-1 text-xs opacity-60">{{ option.lunarText }}</small>'
      : null,
    showLunar.value ? '  </template>' : null,
    showLunar.value ? '</Datetime>' : null,
  ])

  return buildSfc({ component: 'Datetime', setup, template })
})
</script>

<template>
  <DemoShell
    title="Datetime 日期时间"
    description="标题栏中间是公历 / 农历切换。范围外的项保留显示但禁用，无法选中。农历月日用中文，值仍是数字。"
  >
    <template #preview>
      <div class="space-y-3">
        <button v-if="mode !== 'block'" ref="trigger" type="button" class="btn btn-primary" @click="visible = true">
          {{ value || '选择日期时间' }}
        </button>

        <Datetime
          v-model="value"
          v-model:visible="visible"
          v-model:calendar="calendar"
          :type="type"
          :precision="precision"
          :show-calendar-switch="showCalendarSwitch"
          :min-date="minDate || undefined"
          :max-date="maxDate || undefined"
          :mode="mode"
          :anchor="trigger"
          :title="title"
          :hint="hint"
          :foot="foot"
          :line-count="lineCount"
          :item-height="itemHeight"
          :rotate="rotate"
          @change="onChange"
          @confirm="onConfirm"
        >
          <template v-if="showLunar" #item="{ option, unit, selected }">
            <span :class="selected ? 'font-semibold' : ''">{{ option.label }}</span>
            <small v-if="unit === 'day' && option.lunarText" class="ml-1 text-xs opacity-60">
              {{ option.lunarText }}
            </small>
          </template>
        </Datetime>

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

      <Field label="title" hint="仅在关闭历法切换或 type=time 时显示">
        <input v-model="title" class="ctl" />
      </Field>
      <Field label="hint">
        <input v-model="hint" class="ctl" placeholder="例如：请选择上门时间" />
      </Field>
      <Field label="foot">
        <input v-model="foot" class="ctl" />
      </Field>

      <label class="flex items-center gap-2 text-sm">
        <input v-model="showLunar" type="checkbox" />
        item 插槽显示农历小字
      </label>
    </template>

    <template #code>
      <CodeBlock :code="code" />
    </template>
  </DemoShell>
</template>

<script setup lang="ts">
import { computed, reactive, watch } from 'vue'
import type { CalendarType, DateParts, DateType, FormatParts, Precision } from '../lib/nongli'
import nongli from '../lib/nongli'
import {
  applyUnit,
  boundsInverted,
  buildColumns,
  indexOfColumn,
  normalizeState,
  parseBound,
  stateFromParts,
  todayState,
} from '../datetime/columns'
import type { DatetimeConfig, DatetimeState } from '../datetime/columns'
import PickerPanel from './PickerPanel.vue'
import Popup from './Popup.vue'
import type { PopupMode } from '../shared'
import WheelColumn from './WheelColumn.vue'

const props = withDefaults(
  defineProps<{
    modelValue?: string
    visible?: boolean
    mode?: PopupMode
    anchor?: string | HTMLElement
    type?: DateType
    calendar?: CalendarType
    showCalendarSwitch?: boolean
    precision?: Precision
    minDate?: string | number | Date
    maxDate?: string | number | Date
    formatter?: (parts: DateParts, options: { type: DateType; precision: Precision }) => string
    parser?: (value: string) => DateParts | null
    title?: string
    hint?: string
    foot?: string
    confirmText?: string
    cancelText?: string
    itemHeight?: number
    lineCount?: number
    rotate?: number
    perspective?: number
    closeOnClickOverlay?: boolean
    teleport?: boolean
    zIndex?: number
  }>(),
  {
    modelValue: '',
    visible: false,
    mode: 'dialog',
    anchor: undefined,
    type: 'datetime',
    calendar: 'solar',
    showCalendarSwitch: true,
    precision: 'minute',
    minDate: undefined,
    maxDate: undefined,
    formatter: undefined,
    parser: undefined,
    title: '',
    hint: '',
    foot: '',
    confirmText: '确定',
    cancelText: '取消',
    itemHeight: 44,
    lineCount: 5,
    rotate: 20,
    perspective: 1000,
    closeOnClickOverlay: true,
    teleport: true,
    zIndex: 2000,
  },
)

const emit = defineEmits<{
  'update:modelValue': [value: string]
  'update:visible': [visible: boolean]
  'update:calendar': [calendar: CalendarType]
  change: [value: string, parts: DateParts]
  confirm: [value: string, parts: DateParts]
  cancel: []
}>()

const state = reactive<DatetimeState>(todayState(props.calendar))

const config = computed<DatetimeConfig>(() => {
  const min = parseBound(props.minDate, false)
  const max = parseBound(props.maxDate, true)
  const inverted = boundsInverted(min, max, props.type)
  return {
    type: props.type,
    precision: props.precision,
    min: inverted ? null : min,
    max: inverted ? null : max,
  }
})

const columns = computed(() => buildColumns(state, config.value))
const indexes = computed(() => columns.value.map((column) => indexOfColumn(column, state)))
const showSwitch = computed(() => props.showCalendarSwitch && props.type !== 'time')

const parts = computed<DateParts>(() => ({
  calendar: state.calendar,
  hasDate: props.type !== 'time',
  hasTime: props.type !== 'date',
  year: state.year,
  month: state.month,
  day: state.day,
  hour: state.hour,
  minute: state.minute,
  second: state.second,
  isLeap: state.isLeap,
}))

const text = computed(() => {
  const options = { type: props.type, precision: props.precision }
  if (props.formatter) return props.formatter(parts.value, options)
  return nongli.formatDate(parts.value as FormatParts, options)
})

function applyModelValue(): void {
  const raw = props.modelValue
  if (!raw) {
    Object.assign(state, todayState(props.calendar))
    normalizeState(state, config.value)
    return
  }
  const parsed = (props.parser ?? nongli.parseDate)(raw)
  if (!parsed) return
  // 字符串没写历法前缀时，按 calendar 属性解释
  if (parsed.hasDate && !/^(公历|阳历|农历|阴历)/.test(raw.trim()) && props.calendar === 'lunar' && parsed.calendar === 'solar') {
    const lunar = nongli.solar2lunar(parsed.year!, parsed.month!, parsed.day!)
    if (lunar) {
      parsed.calendar = 'lunar'
      parsed.year = lunar.lunarYear
      parsed.month = lunar.lunarMonth
      parsed.day = lunar.lunarDay
      parsed.isLeap = lunar.isLeap
    }
  }
  Object.assign(state, stateFromParts(parsed, config.value))
}

function emitChange(): void {
  emit('change', text.value, parts.value)
  if (props.mode === 'block') emit('update:modelValue', text.value)
}

function onSettle(column: number, index: number): void {
  const target = columns.value[column]
  if (!target) return
  applyUnit(state, target.unit, target.options[index], config.value)
  emitChange()
}

function setCalendar(next: CalendarType): void {
  if (next === state.calendar) return
  if (next === 'lunar') {
    const lunar = nongli.solar2lunar(state.year, state.month, state.day)
    if (!lunar) return
    Object.assign(state, {
      calendar: 'lunar',
      year: lunar.lunarYear,
      month: lunar.lunarMonth,
      day: lunar.lunarDay,
      isLeap: lunar.isLeap,
    })
  } else {
    const solar = nongli.lunar2solar(state.year, state.month, state.day, state.isLeap)
    if (!solar) return
    Object.assign(state, {
      calendar: 'solar',
      year: solar.solarYear,
      month: solar.solarMonth,
      day: solar.solarDay,
      isLeap: false,
    })
  }
  normalizeState(state, config.value)
  emit('update:calendar', state.calendar)
  emitChange()
}

function onConfirm(): void {
  emit('update:modelValue', text.value)
  emit('confirm', text.value, parts.value)
  emit('update:visible', false)
}

function onCancel(): void {
  emit('cancel')
  emit('update:visible', false)
}

function setParts(next: DateParts): void {
  Object.assign(state, next)
  normalizeState(state, config.value)
  emit('update:modelValue', text.value)
}

applyModelValue()

watch(() => props.modelValue, applyModelValue)

watch(
  () => props.visible,
  (visible) => {
    if (visible) applyModelValue()
  },
)

watch(() => props.calendar, (next) => setCalendar(next))

watch(
  () => [props.type, props.precision, props.minDate, props.maxDate] as const,
  () => normalizeState(state, config.value),
)

defineExpose({
  open: () => emit('update:visible', true),
  close: () => emit('update:visible', false),
  getParts: () => parts.value,
  setParts,
  getValues: () => indexes.value.map((index, i) => columns.value[i]?.options[index]?.value ?? ''),
})
</script>

<template>
  <Popup
    :visible="mode === 'block' ? true : visible"
    :mode="mode"
    :anchor="anchor"
    :z-index="zIndex"
    :teleport="teleport"
    :close-on-click-overlay="closeOnClickOverlay"
    @close="onCancel"
  >
    <PickerPanel
      :mode="mode"
      :title="title"
      :hint="hint"
      :foot="foot"
      :confirm-text="confirmText"
      :cancel-text="cancelText"
      @confirm="onConfirm"
      @cancel="onCancel"
    >
      <template v-if="$slots.toolbar" #toolbar>
        <slot
          name="toolbar"
          :confirm="onConfirm"
          :cancel="onCancel"
          :calendar="state.calendar"
          :set-calendar="setCalendar"
        />
      </template>
      <template #center>
        <div v-if="showSwitch" class="pk-segmented">
          <button
            type="button"
            class="pk-segmented__item"
            :class="{ 'is-active': state.calendar === 'solar' }"
            @click="setCalendar('solar')"
          >
            公历
          </button>
          <button
            type="button"
            class="pk-segmented__item"
            :class="{ 'is-active': state.calendar === 'lunar' }"
            @click="setCalendar('lunar')"
          >
            农历
          </button>
        </div>
        <slot v-else name="title">{{ title }}</slot>
      </template>
      <template v-if="$slots.hint" #hint>
        <slot name="hint" />
      </template>
      <template v-if="$slots.foot" #foot>
        <slot name="foot" />
      </template>

      <WheelColumn
        v-for="(column, i) in columns"
        :key="column.unit"
        :index="indexes[i]"
        :options="column.options"
        :item-height="itemHeight"
        :line-count="lineCount"
        :rotate="rotate"
        :perspective="perspective"
        @settle="onSettle(i, $event)"
      >
        <template v-if="$slots.item" #item="scope">
          <slot name="item" v-bind="scope" :column-index="i" :unit="column.unit" />
        </template>
      </WheelColumn>
    </PickerPanel>
  </Popup>
</template>

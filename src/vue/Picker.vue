<script setup lang="ts">
import { computed, shallowRef, watch } from 'vue'
import { ColumnsModel } from '../core/columns'
import type { OptionsInput, PickerOption, PickerValue } from '../core/types'
import PickerPanel from './PickerPanel.vue'
import Popup from './Popup.vue'
import { normalizeValues, optionValue, sameValues } from '../shared'
import type { PopupMode } from '../shared'
import WheelColumn from './WheelColumn.vue'

const props = withDefaults(
  defineProps<{
    modelValue?: PickerValue | PickerValue[]
    visible?: boolean
    mode?: PopupMode
    anchor?: string | HTMLElement
    options?: OptionsInput
    itemLabel?: string
    itemValue?: string
    itemChildren?: string
    maxLevel?: number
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
    modelValue: undefined,
    visible: false,
    mode: 'dialog',
    anchor: undefined,
    options: () => [],
    itemLabel: 'label',
    itemValue: 'value',
    itemChildren: 'children',
    maxLevel: undefined,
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
  'update:modelValue': [value: PickerValue | PickerValue[]]
  'update:visible': [visible: boolean]
  change: [value: PickerValue | PickerValue[], selected: unknown]
  confirm: [value: PickerValue | PickerValue[], selected: unknown]
  cancel: []
}>()

const model = shallowRef(
  new ColumnsModel(props.options, {
    itemValue: props.itemValue,
    itemChildren: props.itemChildren,
    maxLevel: props.maxLevel,
  }),
)
const columns = shallowRef<PickerOption[][]>(model.value.columns.slice())
const indexes = shallowRef<number[]>(model.value.indexes.slice())
const cascade = shallowRef(model.value.cascade)

function sync(): void {
  const next = model.value.columns
  cascade.value = model.value.cascade
  if (next.length !== columns.value.length || next.some((list, i) => list !== columns.value[i])) {
    columns.value = next.slice()
  }
  indexes.value = model.value.indexes.slice()
}

const values = computed<PickerValue[]>(() =>
  columns.value.map((list, i) => optionValue(list[indexes.value[i]], props.itemLabel, props.itemValue) ?? ''),
)
const selected = computed(() => columns.value.map((list, i) => list[indexes.value[i]]))
const single = computed(() => !cascade.value && columns.value.length === 1)
const output = computed<PickerValue | PickerValue[]>(() => (single.value ? (values.value[0] ?? '') : values.value))
const selectedOutput = computed(() => (single.value ? selected.value[0] : selected.value))

function applyModelValue(): void {
  const next = normalizeValues(props.modelValue)
  if (next.length && !sameValues(next, values.value)) model.value.setValues(next)
  sync()
}

function onSettle(column: number, index: number): void {
  model.value.setIndex(column, index)
  sync()
  emit('change', output.value, selectedOutput.value)
  if (props.mode === 'block') emit('update:modelValue', output.value)
}

function onConfirm(): void {
  emit('update:modelValue', output.value)
  emit('confirm', output.value, selectedOutput.value)
  emit('update:visible', false)
}

function onCancel(): void {
  emit('cancel')
  emit('update:visible', false)
}

function setValues(next: PickerValue | PickerValue[]): void {
  model.value.setValues(next)
  sync()
  emit('update:modelValue', output.value)
}

applyModelValue()

watch(
  () => props.options,
  (next) => {
    model.value.setOptions(next, { keepValue: true })
    applyModelValue()
  },
)

watch(
  () => props.maxLevel,
  (next) => {
    model.value.setMaxLevel(next)
    sync()
  },
)

watch(() => props.modelValue, applyModelValue, { deep: true })

watch(
  () => props.visible,
  (visible) => {
    if (visible) applyModelValue()
  },
)

defineExpose({
  open: () => emit('update:visible', true),
  close: () => emit('update:visible', false),
  getValues: () => values.value,
  getSelected: () => selected.value,
  getIndexes: () => indexes.value,
  setValues,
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
        <slot name="toolbar" :confirm="onConfirm" :cancel="onCancel" />
      </template>
      <template v-if="$slots.title" #center>
        <slot name="title" />
      </template>
      <template v-if="$slots.hint" #hint>
        <slot name="hint" />
      </template>
      <template v-if="$slots.foot" #foot>
        <slot name="foot" />
      </template>

      <WheelColumn
        v-for="(list, i) in columns"
        :key="i"
        :index="indexes[i]"
        :options="list"
        :item-label="itemLabel"
        :item-value="itemValue"
        :item-height="itemHeight"
        :line-count="lineCount"
        :rotate="rotate"
        :perspective="perspective"
        @settle="onSettle(i, $event)"
      >
        <template v-if="$slots.item" #item="scope">
          <slot name="item" v-bind="scope" :column-index="i" />
        </template>
      </WheelColumn>
    </PickerPanel>
  </Popup>
</template>

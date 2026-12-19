<script setup lang="ts">
import { ref, watch } from 'vue'
import type { PickerOption, PickerValue } from '../core/types'
import { optionValue } from '../shared'
import WheelColumn from './WheelColumn.vue'

const props = withDefaults(
  defineProps<{
    modelValue?: PickerValue
    options: PickerOption[]
    itemLabel?: string
    itemValue?: string
    itemHeight?: number
    lineCount?: number
    rotate?: number
    perspective?: number
  }>(),
  {
    modelValue: undefined,
    itemLabel: 'label',
    itemValue: 'value',
    itemHeight: 44,
    lineCount: 5,
    rotate: 20,
    perspective: 1000,
  },
)

const emit = defineEmits<{
  'update:modelValue': [value: PickerValue | undefined]
  change: [value: PickerValue | undefined, option: PickerOption | undefined]
}>()

const columnRef = ref<InstanceType<typeof WheelColumn> | null>(null)

function findIndex(value: PickerValue | undefined): number {
  if (value === undefined) return 0
  const found = props.options.findIndex((option) => optionValue(option, props.itemLabel, props.itemValue) === value)
  return found >= 0 ? found : 0
}

const index = ref(findIndex(props.modelValue))

function onSettle(next: number): void {
  index.value = next
  const option = props.options[next]
  const value = optionValue(option, props.itemLabel, props.itemValue)
  emit('update:modelValue', value)
  emit('change', value, option)
}

watch(
  () => props.modelValue,
  (value) => {
    const next = findIndex(value)
    if (next !== index.value) index.value = next
  },
)

watch(
  () => props.options,
  () => {
    const next = findIndex(props.modelValue)
    if (next !== index.value) index.value = next
  },
)

defineExpose({
  getIndex: () => index.value,
  getSelected: () => props.options[index.value],
  getValue: () => optionValue(props.options[index.value], props.itemLabel, props.itemValue),
  scrollTo: (next: number, animate = false) => columnRef.value?.scrollTo(next, animate),
})
</script>

<template>
  <WheelColumn
    ref="columnRef"
    :index="index"
    :options="options"
    :item-label="itemLabel"
    :item-value="itemValue"
    :item-height="itemHeight"
    :line-count="lineCount"
    :rotate="rotate"
    :perspective="perspective"
    @settle="onSettle"
  >
    <template v-if="$slots.item" #item="scope">
      <slot name="item" v-bind="scope" />
    </template>
  </WheelColumn>
</template>

<script setup lang="ts">
import type { CSSProperties } from 'vue'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { WheelPainter } from '../core/paint'
import { Scroller } from '../core/scroller'
import type { PickerOption, PickerValue } from '../core/types'
import { nearestEnabled, toOddLineCount } from '../core/utils'

const props = withDefaults(
  defineProps<{
    index?: number
    options: PickerOption[]
    itemLabel?: string
    itemValue?: string
    itemHeight?: number
    lineCount?: number
    rotate?: number
    perspective?: number
    formatter?: (option: PickerOption, index: number) => string
  }>(),
  {
    index: 0,
    itemLabel: 'label',
    itemValue: 'value',
    itemHeight: 44,
    lineCount: 5,
    rotate: 20,
    perspective: 1000,
    formatter: undefined,
  },
)

const emit = defineEmits<{ settle: [index: number] }>()

const rootRef = ref<HTMLElement>()
const trackRef = ref<HTMLElement>()

let scroller: Scroller | null = null
let painter = new WheelPainter({ lineCount: toOddLineCount(props.lineCount), rotate: props.rotate })
let itemEls: HTMLElement[] = []

const currentIndex = ref(props.index)
const lines = computed(() => toOddLineCount(props.lineCount))
const baseOffset = computed(() => Math.floor(lines.value / 2) * props.itemHeight)
const minY = computed(() => baseOffset.value - Math.max(0, props.options.length - 1) * props.itemHeight)

const rootStyle = computed(() => {
  const style: Record<string, string> = {
    height: `${lines.value * props.itemHeight}px`,
    perspective: `${props.perspective}px`,
    '--pk-item-height': `${props.itemHeight}px`,
  }
  return style as CSSProperties
})

function labelOf(option: PickerOption, index: number): string {
  if (props.formatter) return props.formatter(option, index)
  const label = option[props.itemLabel]
  return label === undefined || label === null ? '' : String(label)
}

function valueOf(option: PickerOption | undefined): PickerValue | undefined {
  if (!option) return undefined
  const raw = option[props.itemValue]
  if (raw !== undefined && raw !== null) return raw as PickerValue
  return option[props.itemLabel] as PickerValue | undefined
}

function snap(index: number, dir: number): number {
  return nearestEnabled(props.options.length, (i) => !!props.options[i]?.disabled, index, dir)
}

function paint(): void {
  painter.paint(itemEls, scroller?.getIndexFloat() ?? 0)
}

function refreshItems(): void {
  itemEls = trackRef.value ? (Array.from(trackRef.value.children) as HTMLElement[]) : []
}

function applyIndex(index: number, animate: boolean): void {
  const target = snap(index, 1)
  scroller?.scrollToIndex(target, { animate, silent: true })
  currentIndex.value = target
  paint()
}

function setup(): void {
  if (!trackRef.value || !rootRef.value) return
  scroller?.destroy()
  painter = new WheelPainter({ lineCount: lines.value, rotate: props.rotate })
  scroller = new Scroller(trackRef.value, {
    itemHeight: props.itemHeight,
    min: minY.value,
    max: baseOffset.value,
    listenEl: rootRef.value,
    snapTo: (index) => snap(index, Math.sign(index - currentIndex.value) || 1),
    onScroll: () => paint(),
    onSettle: (index) => {
      currentIndex.value = index
      emit('settle', index)
    },
  })
  refreshItems()
  applyIndex(props.index, false)
}

function onClick(index: number): void {
  if (scroller?.hasMoved()) return
  if (props.options[index]?.disabled) return
  scroller?.scrollToIndex(index, { animate: true })
}

onMounted(setup)
onBeforeUnmount(() => {
  scroller?.destroy()
  scroller = null
})

watch(
  () => props.options,
  () => {
    refreshItems()
    painter.reset()
    scroller?.updateRange(minY.value, baseOffset.value)
    // 索引没变就不重设位置，否则会打断正在播放的惯性动画
    if (snap(props.index, 1) !== currentIndex.value) applyIndex(props.index, false)
    else paint()
  },
  { flush: 'post' },
)

watch(
  () => props.index,
  (index) => {
    if (index !== currentIndex.value) applyIndex(index, false)
  },
  { flush: 'post' },
)

watch([() => props.itemHeight, () => props.lineCount, () => props.rotate, () => props.perspective], setup, {
  flush: 'post',
})

defineExpose({
  scrollTo: (index: number, animate = false) => applyIndex(index, animate),
  getIndex: () => currentIndex.value,
  getValue: () => valueOf(props.options[currentIndex.value]),
  getOption: () => props.options[currentIndex.value],
  el: rootRef,
})
</script>

<template>
  <div ref="rootRef" class="pk-wheel pk-picker__column" :style="rootStyle" role="listbox" tabindex="0">
    <div class="pk-wheel__mask"></div>
    <div ref="trackRef" class="pk-wheel__track">
      <div
        v-for="(option, i) in options"
        :key="i"
        class="pk-wheel__item"
        :class="{
          'pk-wheel__item--selected': i === currentIndex,
          'pk-wheel__item--disabled': option.disabled,
        }"
        :style="{ height: `${itemHeight}px` }"
        :data-index="i"
        :data-label="String(option[itemLabel] ?? '')"
        :data-value="String(valueOf(option) ?? '')"
        role="option"
        :aria-selected="i === currentIndex"
        :aria-disabled="option.disabled || undefined"
        @click="onClick(i)"
      >
        <slot name="item" :option="option" :index="i" :selected="i === currentIndex" :disabled="!!option.disabled">
          {{ labelOf(option, i) }}
        </slot>
      </div>
    </div>
  </div>
</template>

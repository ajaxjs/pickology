<script setup lang="ts">
import type { CSSProperties } from 'vue'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { clamp, resolveEl } from '../core/utils'

const props = withDefaults(
  defineProps<{
    visible?: boolean
    mode?: 'dialog' | 'popup' | 'block'
    anchor?: string | HTMLElement
    closeOnClickOverlay?: boolean
    teleport?: boolean
    zIndex?: number
  }>(),
  {
    visible: false,
    mode: 'dialog',
    anchor: undefined,
    closeOnClickOverlay: true,
    teleport: true,
    zIndex: 2000,
  },
)

const emit = defineEmits<{ close: [] }>()

const rendered = ref(false)
const bodyRef = ref<HTMLElement>()
const floatStyle = ref<Record<string, string>>({})
const wide = ref(false)
const bodyTransition = computed(() => (props.mode === 'dialog' && !wide.value ? 'pk-slide' : 'pk-zoom'))

let media: MediaQueryList | null = null

function onMediaChange(event: MediaQueryListEvent): void {
  wide.value = event.matches
}

onMounted(() => {
  if (typeof window === 'undefined' || !window.matchMedia) return
  media = window.matchMedia('(min-width: 640px)')
  wide.value = media.matches
  media.addEventListener('change', onMediaChange)
})

function anchorEl(): HTMLElement | null {
  const resolved = resolveEl(props.anchor)
  if (resolved) return resolved
  const active = document.activeElement
  return active instanceof HTMLElement ? active : null
}

function updatePosition(): void {
  if (props.mode !== 'popup' || !props.visible) return
  const anchor = anchorEl()
  const body = bodyRef.value
  if (!anchor || !body) return

  const rect = anchor.getBoundingClientRect()
  const margin = 8
  const gap = 6
  const width = Math.min(Math.max(rect.width, 320), window.innerWidth - margin * 2)
  const height = body.offsetHeight || 220
  const spaceBelow = window.innerHeight - rect.bottom - gap - margin
  const spaceAbove = rect.top - gap - margin

  let top: number
  if (height <= spaceBelow) top = rect.bottom + gap
  else if (height <= spaceAbove) top = rect.top - height - gap
  // 上下都放不下：盖住触发元素，并保证整体留在视口内
  else {
    top = clamp(
      rect.top + rect.height / 2 - height / 2,
      margin,
      Math.max(margin, window.innerHeight - height - margin),
    )
  }

  const left = clamp(rect.left, margin, Math.max(margin, window.innerWidth - width - margin))
  floatStyle.value = { top: `${top}px`, left: `${left}px`, width: `${width}px` }
}

function onDocumentPointerDown(event: PointerEvent): void {
  if (!props.visible || props.mode !== 'popup') return
  const target = event.target as Node | null
  if (!target) return
  if (bodyRef.value?.contains(target)) return
  if (anchorEl()?.contains(target)) return
  emit('close')
}

function bindDocumentEvents(bind: boolean): void {
  if (typeof window === 'undefined') return
  const action = bind ? window.addEventListener : window.removeEventListener
  action('resize', updatePosition)
  action('scroll', updatePosition, true)
  action('pointerdown', onDocumentPointerDown, true)
}

watch(
  () => props.visible,
  (visible) => {
    if (props.mode === 'block') return
    if (visible) {
      rendered.value = true
      bindDocumentEvents(true)
      void nextTick(updatePosition)
      return
    }
    bindDocumentEvents(false)
  },
  { immediate: true },
)

onBeforeUnmount(() => {
  bindDocumentEvents(false)
  media?.removeEventListener('change', onMediaChange)
})

function onOverlayClick(): void {
  if (props.closeOnClickOverlay) emit('close')
}
</script>

<template>
  <slot v-if="mode === 'block'" />
  <Teleport v-else to="body" :disabled="!teleport">
    <div
      v-if="rendered"
      class="pk-popup"
      :class="`pk-popup--${mode}`"
      :style="
        {
          zIndex,
          pointerEvents: visible ? 'auto' : 'none',
          ...(mode === 'popup' ? floatStyle : {}),
        } as CSSProperties
      "
    >
      <Transition name="pk-fade">
        <div v-if="mode === 'dialog'" v-show="visible" class="pk-popup__overlay" @click="onOverlayClick"></div>
      </Transition>
      <Transition :name="bodyTransition" appear>
        <div v-show="visible" ref="bodyRef" class="pk-popup__body">
          <slot />
        </div>
      </Transition>
    </div>
  </Teleport>
</template>

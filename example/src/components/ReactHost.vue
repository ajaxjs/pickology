<script setup lang="ts">
import { createElement } from 'react'
import type { ComponentType } from 'react'
import { createRoot } from 'react-dom/client'
import type { Root } from 'react-dom/client'
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'

const props = defineProps<{
  component: ComponentType<any>
  reactProps: Record<string, unknown>
}>()

const host = ref<HTMLElement>()
let root: Root | null = null

function paint(): void {
  root?.render(createElement(props.component, props.reactProps))
}

onMounted(() => {
  if (!host.value) return
  root = createRoot(host.value)
  paint()
})

watch(() => [props.component, props.reactProps], paint, { deep: true })

onBeforeUnmount(() => {
  root?.unmount()
  root = null
})
</script>

<template>
  <div ref="host"></div>
</template>

<script setup lang="ts">
import { ref } from 'vue'

const props = defineProps<{ code: string }>()
const copied = ref(false)

async function copy(): Promise<void> {
  try {
    await navigator.clipboard.writeText(props.code)
  } catch {
    const area = document.createElement('textarea')
    area.value = props.code
    document.body.append(area)
    area.select()
    document.execCommand('copy')
    area.remove()
  }
  copied.value = true
  window.setTimeout(() => (copied.value = false), 1500)
}
</script>

<template>
  <div class="relative">
    <button type="button" class="btn absolute top-2 right-2 z-10 px-2 py-1 text-xs" @click="copy">
      {{ copied ? '已复制' : '复制代码' }}
    </button>
    <pre
      class="max-h-[560px] overflow-auto rounded-lg border border-border bg-muted/40 p-3 pt-11 text-xs leading-relaxed"
    ><code>{{ code }}</code></pre>
  </div>
</template>

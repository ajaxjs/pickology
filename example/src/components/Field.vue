<script setup lang="ts">
defineProps<{ label: string; hint?: string }>()
</script>

<template>
  <div>
    <span class="label">{{ label }}</span>
    <slot />
    <p v-if="hint" class="mt-1 text-[11px] leading-snug text-muted-foreground/80">{{ hint }}</p>
  </div>
</template>

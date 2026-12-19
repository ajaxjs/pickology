<script setup lang="ts">
defineProps<{ title: string; description?: string }>()
</script>

<template>
  <div class="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_300px_minmax(0,1.1fr)]">
    <section class="card">
      <h2 class="text-base font-semibold">{{ title }}</h2>
      <p v-if="description" class="mt-1 text-xs leading-relaxed text-muted-foreground">{{ description }}</p>
      <div class="mt-4">
        <slot name="preview" />
      </div>
    </section>

    <section class="card">
      <h3 class="mb-3 text-sm font-semibold">配置</h3>
      <div class="space-y-3">
        <slot name="config" />
      </div>
    </section>

    <section class="card">
      <h3 class="mb-3 text-sm font-semibold">代码</h3>
      <slot name="code" />
    </section>
  </div>
</template>

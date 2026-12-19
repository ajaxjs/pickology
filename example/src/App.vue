<script setup lang="ts">
import { computed, ref, watchEffect } from 'vue'
import CoreDemo from './pages/CoreDemo.vue'
import DatetimeDemo from './pages/DatetimeDemo.vue'
import PickerDemo from './pages/PickerDemo.vue'
import ThemeDemo from './pages/ThemeDemo.vue'
import WheelDemo from './pages/WheelDemo.vue'

const pages = [
  { key: 'picker', label: 'Picker', component: PickerDemo },
  { key: 'datetime', label: 'Datetime', component: DatetimeDemo },
  { key: 'wheel', label: 'Wheel', component: WheelDemo },
  { key: 'core', label: '核心层', component: CoreDemo },
  { key: 'theme', label: '主题', component: ThemeDemo },
]

const active = ref('picker')
const dark = ref(false)
const current = computed(() => pages.find((page) => page.key === active.value)?.component ?? PickerDemo)

watchEffect(() => {
  document.documentElement.classList.toggle('dark', dark.value)
})
</script>

<template>
  <div class="min-h-screen">
    <header class="sticky top-0 z-20 border-b border-border bg-background/90 backdrop-blur">
      <div class="mx-auto flex max-w-[1500px] flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
        <div class="flex items-baseline gap-2">
          <span class="text-lg font-bold tracking-tight">pickology</span>
          <span class="text-xs text-muted-foreground">iOS 风格滚轮选择器</span>
        </div>

        <nav class="flex flex-wrap gap-1">
          <button
            v-for="page in pages"
            :key="page.key"
            type="button"
            class="tab"
            :class="{ 'tab-active': active === page.key }"
            @click="active = page.key"
          >
            {{ page.label }}
          </button>
        </nav>

        <label class="ml-auto flex cursor-pointer items-center gap-2 text-sm text-muted-foreground">
          <input v-model="dark" type="checkbox" />
          深色模式
        </label>
      </div>
    </header>

    <main class="mx-auto max-w-[1500px] p-4">
      <component :is="current" />
    </main>

    <footer class="mx-auto max-w-[1500px] px-4 pb-8 text-xs text-muted-foreground">
      核心层零依赖，可脱离框架使用；Vue 组件基于同一套滚动与联动逻辑。农历数据覆盖 1900–2100。
    </footer>
  </div>
</template>

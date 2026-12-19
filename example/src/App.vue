<script setup lang="ts">
import { computed, ref, watchEffect } from 'vue'
import CoreDemo from './pages/CoreDemo.vue'
import DatetimeDemo from './pages/DatetimeDemo.vue'
import DatetimeReactDemo from './pages/DatetimeReactDemo.vue'
import PickerDemo from './pages/PickerDemo.vue'
import PickerReactDemo from './pages/PickerReactDemo.vue'
import ThemeDemo from './pages/ThemeDemo.vue'
import WheelDemo from './pages/WheelDemo.vue'
import WheelReactDemo from './pages/WheelReactDemo.vue'

const framework = ref<'vue' | 'react'>('vue')
const active = ref('picker')
const dark = ref(false)

const pages = computed(() => {
  const react = framework.value === 'react'
  return [
    { key: 'picker', label: 'Picker', component: react ? PickerReactDemo : PickerDemo },
    { key: 'datetime', label: 'Datetime', component: react ? DatetimeReactDemo : DatetimeDemo },
    { key: 'wheel', label: 'Wheel', component: react ? WheelReactDemo : WheelDemo },
    { key: 'core', label: '核心层', component: CoreDemo },
    { key: 'theme', label: '主题', component: ThemeDemo },
  ]
})

const current = computed(() => pages.value.find((page) => page.key === active.value)?.component ?? PickerDemo)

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

        <div class="flex rounded-md border border-border p-0.5">
          <button
            v-for="item in ['vue', 'react']"
            :key="item"
            type="button"
            class="cursor-pointer rounded px-2.5 py-1 text-xs font-medium transition"
            :class="framework === item ? 'bg-muted text-foreground' : 'text-muted-foreground hover:text-foreground'"
            @click="framework = item as 'vue' | 'react'"
          >
            {{ item === 'vue' ? 'Vue' : 'React' }}
          </button>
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
      核心层零依赖，可脱离框架使用；Vue 与 React 组件复用同一套滚动、级联与农历逻辑。农历数据覆盖 1900–2100。
    </footer>
  </div>
</template>

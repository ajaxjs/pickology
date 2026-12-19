<script setup lang="ts">
import { computed, ref } from 'vue'
import { Wheel } from 'pickology/vue'
import type { PickerValue } from 'pickology/vue'
import CodeBlock from '../components/CodeBlock.vue'
import DemoShell from '../components/DemoShell.vue'
import Field from '../components/Field.vue'
import { bind, buildSfc, compact, jsonLiteral, prop } from '../composables/useCodeGen'
import { fruitOptions } from '../data'

const lineCount = ref(3)
const itemHeight = ref(44)
const rotate = ref(20)
const value = ref<PickerValue>('cherry')
const lastEvent = ref('')

const code = computed(() =>
  buildSfc({
    component: 'Wheel',
    setup: [`const value = ref(${jsonLiteral(value.value)})`, `const options = ${jsonLiteral(fruitOptions)}`],
    template: compact([
      '<Wheel',
      '  v-model="value"',
      bind('options', 'options'),
      ...compact([
        prop('line-count', lineCount.value, 5),
        prop('item-height', itemHeight.value, 44),
        prop('rotate', rotate.value, 20),
      ]).map((attr) => `  ${attr}`),
      '  @change="(value, option) => console.log(value, option)"',
      '/>',
    ]),
  }),
)
</script>

<template>
  <DemoShell
    title="Wheel 单列"
    description="只接收一维数组的内联滚轮，没有弹窗和工具栏，滚动即更新 v-model。"
  >
    <template #preview>
      <div class="space-y-3">
        <div class="mx-auto max-w-[220px] rounded-xl border border-border">
          <Wheel
            v-model="value"
            :options="fruitOptions"
            :line-count="lineCount"
            :item-height="itemHeight"
            :rotate="rotate"
            @change="(next) => (lastEvent = `change ${String(next)}`)"
          />
        </div>
        <p class="text-xs text-muted-foreground">
          当前值：<code class="text-foreground">{{ value }}</code>
        </p>
        <p class="text-xs text-muted-foreground">
          最近事件：<code class="text-foreground">{{ lastEvent || '—' }}</code>
        </p>
      </div>
    </template>

    <template #config>
      <Field label="lineCount 行数">
        <input v-model.number="lineCount" type="number" min="3" max="9" step="2" class="ctl" />
      </Field>
      <Field label="itemHeight 行高">
        <input v-model.number="itemHeight" type="number" min="24" max="72" class="ctl" />
      </Field>
      <Field :label="`rotate：${rotate}`" hint="0 为平面模式">
        <input v-model.number="rotate" type="range" min="0" max="40" class="w-full" />
      </Field>
    </template>

    <template #code>
      <CodeBlock :code="code" />
    </template>
  </DemoShell>
</template>

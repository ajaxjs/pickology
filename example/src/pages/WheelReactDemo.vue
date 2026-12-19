<script setup lang="ts">
import { computed, ref } from 'vue'
import { Wheel as ReactWheel } from 'pickology/react'
import type { PickerValue } from 'pickology/react'
import CodeBlock from '../components/CodeBlock.vue'
import DemoShell from '../components/DemoShell.vue'
import Field from '../components/Field.vue'
import ReactHost from '../components/ReactHost.vue'
import { buildReactCode, compact, jsonLiteral, jsxProp } from '../composables/useCodeGen'
import { fruitOptions } from '../data'

const lineCount = ref(3)
const itemHeight = ref(44)
const rotate = ref(20)
const value = ref<PickerValue>('cherry')
const lastEvent = ref('')

const reactProps = computed(() => ({
  options: fruitOptions,
  value: value.value,
  lineCount: lineCount.value,
  itemHeight: itemHeight.value,
  rotate: rotate.value,
  onValueChange: (next: PickerValue | undefined) => {
    if (next !== undefined) value.value = next
  },
  onChange: (next: unknown) => {
    lastEvent.value = `change ${String(next)}`
  },
}))

const code = computed(() =>
  buildReactCode({
    component: 'Wheel',
    setup: [`const [value, setValue] = useState(${jsonLiteral(value.value)})`, `const options = ${jsonLiteral(fruitOptions)}`],
    jsx: compact([
      '<Wheel',
      '  options={options}',
      '  value={value}',
      '  onValueChange={setValue}',
      ...compact([
        jsxProp('lineCount', lineCount.value, 5),
        jsxProp('itemHeight', itemHeight.value, 44),
        jsxProp('rotate', rotate.value, 20),
      ]).map((attr) => `  ${attr}`),
      '  onChange={(value, option) => console.log(value, option)}',
      '/>',
    ]),
  }),
)
</script>

<template>
  <DemoShell
    title="Wheel · React"
    description="只接收一维数组的内联滚轮，没有弹窗和工具栏，滚动即提交值。"
  >
    <template #preview>
      <div class="space-y-3">
        <div class="mx-auto max-w-[220px] rounded-xl border border-border">
          <ReactHost :component="ReactWheel" :react-props="reactProps" />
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

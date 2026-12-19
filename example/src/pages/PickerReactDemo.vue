<script setup lang="ts">
import { createElement } from 'react'
import { computed, ref, watch } from 'vue'
import { Picker as ReactPicker } from 'pickology/react'
import type { OptionsInput, PickerValue } from 'pickology/react'
import CodeBlock from '../components/CodeBlock.vue'
import DemoShell from '../components/DemoShell.vue'
import Field from '../components/Field.vue'
import ReactHost from '../components/ReactHost.vue'
import { buildReactCode, compact, jsonLiteral, jsxBind, jsxProp } from '../composables/useCodeGen'
import { presets } from '../data'
import type { PresetName } from '../data'

const preset = ref<PresetName>('single')
const optionsText = ref(JSON.stringify(presets.single, null, 2))
const mode = ref<'dialog' | 'popup' | 'block'>('dialog')
const lineCount = ref(5)
const itemHeight = ref(44)
const rotate = ref(20)
const maxLevel = ref(0)
const title = ref('选择水果')
const hint = ref('')
const foot = ref('')
const customItem = ref(false)
const open = ref(false)
const value = ref<PickerValue | PickerValue[]>(presets.single[0].value)
const lastEvent = ref('')

const options = computed<OptionsInput>(() => {
  try {
    return JSON.parse(optionsText.value) as OptionsInput
  } catch {
    return []
  }
})

watch(preset, (name) => {
  optionsText.value = JSON.stringify(presets[name], null, 2)
  value.value = name === 'single' ? presets.single[0].value : []
  title.value = name === 'single' ? '选择水果' : name === 'multi' ? '选择时间' : '选择地区'
})

const reactProps = computed(() => ({
  options: options.value,
  value: value.value,
  open: mode.value === 'block' ? true : open.value,
  mode: mode.value,
  maxLevel: preset.value === 'cascade' ? maxLevel.value || undefined : undefined,
  title: title.value,
  hint: hint.value,
  foot: foot.value,
  lineCount: lineCount.value,
  itemHeight: itemHeight.value,
  rotate: rotate.value,
  onOpenChange: (next: boolean) => {
    open.value = next
  },
  onValueChange: (next: PickerValue | PickerValue[]) => {
    value.value = next
    lastEvent.value = `value ${JSON.stringify(next)}`
  },
  onChange: (next: unknown) => {
    lastEvent.value = `change ${JSON.stringify(next)}`
  },
  renderItem: customItem.value
    ? ({ option, selected }: { option: { label?: unknown }; selected: boolean }) =>
        createElement('span', { className: selected ? 'font-semibold text-primary' : '' }, String(option.label))
    : undefined,
}))

const code = computed(() => {
  const block = mode.value === 'block'
  const setup = compact([
    block ? null : 'const [open, setOpen] = useState(false)',
    `const [value, setValue] = useState(${jsonLiteral(value.value)})`,
    `const options = ${jsonLiteral(options.value)}`,
  ])

  const attrs = compact([
    jsxBind('options', 'options'),
    jsxBind('value', 'value'),
    jsxBind('onValueChange', 'setValue'),
    block ? null : jsxBind('open', 'open'),
    block ? null : jsxBind('onOpenChange', 'setOpen'),
    jsxProp('mode', mode.value, 'dialog'),
    preset.value === 'cascade' ? jsxProp('maxLevel', maxLevel.value || undefined) : null,
    jsxProp('title', title.value, ''),
    jsxProp('hint', hint.value, ''),
    jsxProp('foot', foot.value, ''),
    jsxProp('lineCount', lineCount.value, 5),
    jsxProp('itemHeight', itemHeight.value, 44),
    jsxProp('rotate', rotate.value, 20),
    jsxBind('onChange', '(value, selected) => console.log(value, selected)'),
    block ? null : jsxBind('onConfirm', '(value, selected) => console.log(value, selected)'),
    customItem.value
      ? jsxBind('renderItem', '({ option, selected }) => <span className={selected ? "font-semibold" : ""}>{option.label}</span>')
      : null,
  ])

  const jsx = compact([
    block ? null : '<button onClick={() => setOpen(true)}>打开选择器</button>',
    '<Picker',
    ...attrs.map((attr) => `  ${attr}`),
    '/>',
  ])

  return buildReactCode({ component: 'Picker', setup, jsx })
})
</script>

<template>
  <DemoShell
    title="Picker · React"
    description="与 Vue 版共用同一套核心层。React 用 open/onOpenChange 控制显隐，value/onValueChange 提交值，onChange 拿实时落点，renderItem 自定义行。"
  >
    <template #preview>
      <div class="space-y-3">
        <button v-if="mode !== 'block'" type="button" class="btn btn-primary" @click="open = true">
          打开选择器
        </button>

        <ReactHost :component="ReactPicker" :react-props="reactProps" />

        <p class="text-xs text-muted-foreground">
          当前值：<code class="text-foreground">{{ JSON.stringify(value) }}</code>
        </p>
        <p class="text-xs text-muted-foreground">
          最近事件：<code class="text-foreground">{{ lastEvent || '—' }}</code>
        </p>
      </div>
    </template>

    <template #config>
      <Field label="数据形态">
        <select v-model="preset" class="ctl">
          <option value="single">单列</option>
          <option value="multi">多列</option>
          <option value="cascade">多级联动</option>
        </select>
      </Field>

      <Field v-if="preset === 'cascade'" label="maxLevel 层级数" hint="0 = 自动取数据最大层级">
        <input v-model.number="maxLevel" type="number" min="0" max="6" class="ctl" />
      </Field>

      <Field label="mode">
        <select v-model="mode" class="ctl">
          <option value="dialog">dialog 底部弹窗</option>
          <option value="popup">popup 浮层</option>
          <option value="block">block 内联卡片</option>
        </select>
      </Field>

      <div class="grid grid-cols-2 gap-2">
        <Field label="lineCount 行数">
          <input v-model.number="lineCount" type="number" min="3" max="9" step="2" class="ctl" />
        </Field>
        <Field label="itemHeight 行高">
          <input v-model.number="itemHeight" type="number" min="24" max="72" class="ctl" />
        </Field>
      </div>

      <Field :label="`rotate 3D 角度：${rotate}`" hint="0 为平面模式">
        <input v-model.number="rotate" type="range" min="0" max="40" class="w-full" />
      </Field>

      <Field label="title">
        <input v-model="title" class="ctl" />
      </Field>
      <Field label="hint" hint="为空则不渲染">
        <input v-model="hint" class="ctl" />
      </Field>
      <Field label="foot" hint="为空则不渲染">
        <input v-model="foot" class="ctl" />
      </Field>

      <label class="flex items-center gap-2 text-sm">
        <input v-model="customItem" type="checkbox" />
        使用 renderItem 自定义
      </label>

      <Field label="options（JSON，可编辑）">
        <textarea v-model="optionsText" rows="10" class="ctl font-mono text-xs" spellcheck="false"></textarea>
      </Field>
    </template>

    <template #code>
      <CodeBlock :code="code" />
    </template>
  </DemoShell>
</template>

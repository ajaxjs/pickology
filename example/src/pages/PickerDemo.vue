<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { Picker } from 'pickology/vue'
import type { OptionsInput, PickerValue, PopupMode } from 'pickology/vue'
import CodeBlock from '../components/CodeBlock.vue'
import DemoShell from '../components/DemoShell.vue'
import Field from '../components/Field.vue'
import { bind, buildSfc, compact, jsonLiteral, prop } from '../composables/useCodeGen'
import { presets } from '../data'
import type { PresetName } from '../data'

const preset = ref<PresetName>('single')
const optionsText = ref(JSON.stringify(presets.single, null, 2))
const mode = ref<PopupMode>('dialog')
const lineCount = ref(5)
const itemHeight = ref(44)
const rotate = ref(20)
const maxLevel = ref(0)
const title = ref('选择水果')
const hint = ref('')
const foot = ref('')
const customItem = ref(false)
const visible = ref(false)
const value = ref<PickerValue | PickerValue[]>(presets.single[0].value)
const lastEvent = ref('')
const trigger = ref<HTMLElement>()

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

function onChange(next: unknown): void {
  lastEvent.value = `change ${JSON.stringify(next)}`
}

function onConfirm(next: unknown): void {
  lastEvent.value = `confirm ${JSON.stringify(next)}`
}

const code = computed(() => {
  const block = mode.value === 'block'
  const setup = compact([
    block ? null : 'const visible = ref(false)',
    `const value = ref(${jsonLiteral(value.value)})`,
    `const options = ${jsonLiteral(options.value)}`,
    '',
    'function onChange(value: unknown, selected: unknown) {',
    "  console.log('change', value, selected)",
    '}',
    '',
    block
      ? null
      : ['function onConfirm(value: unknown, selected: unknown) {', "  console.log('confirm', value, selected)", '}'].join(
          '\n',
        ),
  ])

  const attrs = compact([
    'v-model="value"',
    block ? null : 'v-model:visible="visible"',
    bind('options', 'options'),
    prop('max-level', preset.value === 'cascade' ? maxLevel.value || undefined : undefined),
    prop('mode', mode.value, 'dialog'),
    prop('title', title.value, ''),
    prop('hint', hint.value, ''),
    prop('foot', foot.value, ''),
    prop('line-count', lineCount.value, 5),
    prop('item-height', itemHeight.value, 44),
    prop('rotate', rotate.value, 20),
    '@change="onChange"',
    block ? null : '@confirm="onConfirm"',
  ])

  const template = compact([
    block ? null : '<button @click="visible = true">打开选择器</button>',
    '<Picker',
    ...attrs.map((attr) => `  ${attr}`),
    customItem.value ? '>' : '/>',
    customItem.value ? '  <template #item="{ option, selected }">' : null,
    customItem.value
      ? '    <span :class="selected ? \'font-semibold text-primary\' : \'\'">{{ option.label }}</span>'
      : null,
    customItem.value ? '  </template>' : null,
    customItem.value ? '</Picker>' : null,
  ])

  return buildSfc({ component: 'Picker', setup, template })
})
</script>

<template>
  <DemoShell
    title="Picker 选择器"
    description="单列 / 多列 / 多级联动。拖动滚轮松手后立即算出落点，多级数据在同一时刻更新。"
  >
    <template #preview>
      <div class="space-y-3">
        <button v-if="mode !== 'block'" ref="trigger" type="button" class="btn btn-primary" @click="visible = true">
          打开选择器
        </button>

        <Picker
          v-model="value"
          v-model:visible="visible"
          :options="options"
          :max-level="preset === 'cascade' ? maxLevel || undefined : undefined"
          :mode="mode"
          :anchor="trigger"
          :title="title"
          :hint="hint"
          :foot="foot"
          :line-count="lineCount"
          :item-height="itemHeight"
          :rotate="rotate"
          @change="onChange"
          @confirm="onConfirm"
        >
          <template v-if="customItem" #item="{ option, selected }">
            <span :class="selected ? 'font-semibold text-primary' : ''">{{ option.label }}</span>
          </template>
        </Picker>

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

      <Field v-if="preset === 'cascade'" label="maxLevel 层级数" hint="0 = 自动取数据最大层级。设置后列数固定，不足补空列、超出截断，选择时不抖动">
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
        <input v-model="hint" class="ctl" placeholder="例如：请选择常驻地区" />
      </Field>
      <Field label="foot" hint="为空则不渲染">
        <input v-model="foot" class="ctl" placeholder="例如：稍后再选" />
      </Field>

      <label class="flex items-center gap-2 text-sm">
        <input v-model="customItem" type="checkbox" />
        使用 item 插槽自定义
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

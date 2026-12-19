<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { Picker } from 'pickology'
import CodeBlock from '../components/CodeBlock.vue'
import Field from '../components/Field.vue'
import { fruitOptions } from '../data'

const autoRef = ref<HTMLElement>()
const adoptRootRef = ref<HTMLElement>()
const adoptColRef = ref<HTMLElement>()
const autoValues = ref<unknown[]>([])
const adoptValues = ref<unknown[]>([])
const rotate = ref(20)

let autoPicker: Picker | null = null
let adoptPicker: Picker | null = null

const ITEM_HTML = [
  '<div data-label="苹果" data-value="apple">🍎 苹果</div>',
  '<div data-label="香蕉" data-value="banana">🍌 香蕉</div>',
  '<div data-label="樱桃" data-value="cherry">🍒 樱桃</div>',
  '<div data-label="葡萄" data-value="grape">🍇 葡萄</div>',
  '<div data-label="橘子" data-value="orange">🍊 橘子</div>',
].join('')

function createPickers(): void {
  autoPicker?.destroy()
  adoptPicker?.destroy()

  autoPicker = new Picker({
    el: autoRef.value!,
    options: fruitOptions,
    lineCount: 5,
    itemHeight: 44,
    rotate: rotate.value,
    onChange: (values) => {
      autoValues.value = values
    },
  })

  adoptColRef.value!.innerHTML = ITEM_HTML
  adoptPicker = new Picker({
    el: adoptRootRef.value!,
    columns: [{ el: adoptColRef.value! }],
    lineCount: 5,
    itemHeight: 44,
    rotate: rotate.value,
    onChange: (values) => {
      adoptValues.value = values
    },
  })
}

onMounted(createPickers)
// rotate 是构造参数，改动后重建实例
watch(rotate, createPickers)

onBeforeUnmount(() => {
  autoPicker?.destroy()
  adoptPicker?.destroy()
})

const code = computed(() => `import { Picker, Wheel, Scroller } from 'pickology'
import 'pickology/style.css'

// 1. 传 options，自动渲染 item
const picker = new Picker({
  el: '#auto',
  options: [
    { label: '苹果', value: 'apple' },
    { label: '香蕉', value: 'banana' },
  ],
  lineCount: 5,      // 可见行数，自动取奇数
  itemHeight: 44,    // 行高 px
  rotate: ${rotate.value},        // 3D 旋转角/行，0 为平面
  value: ['apple'],
  onChange(values, selected, instance) {
    console.log(values, selected)
  },
})

picker.getValues()          // ['apple']
picker.setValues(['banana'])
picker.destroy()

// 2. 不传 options，直接采用已有的 item DOM
//    <div id="col">
//      <div data-label="苹果" data-value="apple">🍎 苹果</div>
//    </div>
const fromDom = new Picker({
  el: '#root',
  columns: [{ el: '#col' }],
})

// 3. 单列
const wheel = new Wheel('#col', { options, itemHeight: 44 })
wheel.scrollToValue('banana', { animate: true })

// 4. 基础滚动类，可脱离 item 概念单独使用
//    max 对应 index 0，每 itemHeight 一个索引
const scroller = new Scroller(trackEl, {
  itemHeight: 44,
  min: -(count - 1) * 44,
  max: 0,
  snapTo: (index) => index,        // 可在此跳过禁用项
  onSettle(index) {                // 松手瞬间触发，早于动画结束
    console.log('将停在', index)
  },
  onScroll(y, indexFloat) {},
  onScrollEnd(y, index) {},
})
scroller.scrollToIndex(3, { animate: true })
`)
</script>

<template>
  <div class="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
    <section class="card space-y-5">
      <div>
        <h2 class="text-base font-semibold">核心层（无框架）</h2>
        <p class="mt-1 text-xs leading-relaxed text-muted-foreground">
          纯 TypeScript，不依赖 Vue。下面两个实例都是直接 new 出来的。
        </p>
      </div>

      <Field :label="`rotate 3D 角度：${rotate}`" hint="0 为平面模式。rotate 是构造参数，改动后会重建实例">
        <input v-model.number="rotate" type="range" min="0" max="40" class="w-full" />
      </Field>

      <div>
        <h3 class="mb-2 text-sm font-semibold">① 传 options 自动渲染</h3>
        <div ref="autoRef" class="rounded-xl border border-border"></div>
        <p class="mt-2 text-xs text-muted-foreground">
          getValues()：<code class="text-foreground">{{ JSON.stringify(autoValues) }}</code>
        </p>
        <div class="mt-2 flex gap-2">
          <button type="button" class="btn" @click="autoPicker?.setValues(['grape'])">setValues(['grape'])</button>
          <button type="button" class="btn" @click="autoPicker?.setIndexes([0])">setIndexes([0])</button>
        </div>
      </div>

      <div>
        <h3 class="mb-2 text-sm font-semibold">② 采用已有 item DOM</h3>
        <p class="mb-2 text-xs text-muted-foreground">
          读取子元素的 data-label / data-value，保留原有内容（含 emoji）。
        </p>
        <div ref="adoptRootRef" class="rounded-xl border border-border">
          <div ref="adoptColRef"></div>
        </div>
        <p class="mt-2 text-xs text-muted-foreground">
          getValues()：<code class="text-foreground">{{ JSON.stringify(adoptValues) }}</code>
        </p>
      </div>
    </section>

    <section class="card">
      <h3 class="mb-3 text-sm font-semibold">代码</h3>
      <CodeBlock :code="code" />
    </section>
  </div>
</template>

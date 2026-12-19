<script setup lang="ts">
import { computed, ref } from 'vue'
import { Picker } from 'pickology/vue'
import CodeBlock from '../components/CodeBlock.vue'
import Field from '../components/Field.vue'
import { fruitOptions } from '../data'

const value = ref('cherry')
const primary = ref('#e11d48')
const radius = ref(4)
const fontSize = ref(15)
const opened = ref<string | null>(null)

const customVars = computed(() => ({
  '--pk-primary': primary.value,
  '--pk-radius': `${radius.value}px`,
  '--pk-font-size': `${fontSize.value}px`,
}))

const code = `/* 组件内部一律这样取值：优先用项目里的 Tailwind / shadcn 变量，
   没有定义时回落到插件自带的 --pk-* 默认值 */
.pk-toolbar__confirm {
  color: var(--color-primary, var(--pk-primary));
}
.pk-panel {
  background: var(--color-background, var(--pk-background));
  color: var(--color-foreground, var(--pk-foreground));
}
.pk-segmented {
  background: var(--color-muted, var(--pk-segment-bg));
}

/* 深色模式：同时支持 .dark 类与系统偏好 */
.dark,
[data-pk-theme='dark'] {
  --pk-background: #1c1c1e;
  --pk-foreground: #f3f4f6;
  --pk-border: #38383a;
}

/* 想覆盖插件默认外观，直接改 --pk-* 即可 */
.my-picker {
  --pk-primary: #e11d48;
  --pk-radius: 4px;
  --pk-font-size: 15px;
}`
</script>

<template>
  <div class="space-y-4">
    <section class="card">
      <h2 class="text-base font-semibold">主题兼容</h2>
      <p class="mt-1 text-xs leading-relaxed text-muted-foreground">
        三个实例用的是同一份组件代码。左边强制回落到插件默认变量，中间沿用本项目 Tailwind / shadcn 的
        <code>--color-*</code>，右边直接覆盖 <code>--pk-*</code>。点“打开弹窗”可以看到确定按钮、面板底色和圆角的差别；右上角切换深色三套都跟随。
      </p>
    </section>

    <div class="grid gap-4 lg:grid-cols-3">
      <section class="card">
        <h3 class="mb-3 text-sm font-semibold">① 插件默认主题</h3>
        <div class="theme-plugin">
          <Picker v-model="value" mode="block" :options="fruitOptions" :line-count="3" />
          <Picker
            v-model="value"
            :visible="opened === 'plugin'"
            :teleport="false"
            :options="fruitOptions"
            title="插件默认主题"
            @update:visible="opened = null"
          />
        </div>
        <button type="button" class="btn mt-3 w-full" @click="opened = 'plugin'">打开弹窗</button>
      </section>

      <section class="card">
        <h3 class="mb-3 text-sm font-semibold">② Tailwind / shadcn 变量</h3>
        <Picker v-model="value" mode="block" :options="fruitOptions" :line-count="3" />
        <button type="button" class="btn mt-3 w-full" @click="opened = 'tailwind'">打开弹窗</button>
        <Picker
          v-model="value"
          :visible="opened === 'tailwind'"
          :teleport="false"
          :options="fruitOptions"
          title="shadcn 变量"
          @update:visible="opened = null"
        />
      </section>

      <section class="card">
        <h3 class="mb-3 text-sm font-semibold">③ 自定义 --pk-*</h3>
        <div :style="customVars">
          <Picker v-model="value" mode="block" :options="fruitOptions" :line-count="3" />
          <button type="button" class="btn mt-3 w-full" @click="opened = 'custom'">打开弹窗</button>
          <Picker
            v-model="value"
            :visible="opened === 'custom'"
            :teleport="false"
            :options="fruitOptions"
            title="自定义变量"
            @update:visible="opened = null"
          />
        </div>
        <div class="mt-3 space-y-3">
          <Field label="--pk-primary">
            <input v-model="primary" type="color" class="ctl h-9" />
          </Field>
          <Field :label="`--pk-radius：${radius}px`">
            <input v-model.number="radius" type="range" min="0" max="24" class="w-full" />
          </Field>
          <Field :label="`--pk-font-size：${fontSize}px`">
            <input v-model.number="fontSize" type="range" min="12" max="22" class="w-full" />
          </Field>
        </div>
      </section>
    </div>

    <section class="card">
      <h3 class="mb-3 text-sm font-semibold">样式约定</h3>
      <CodeBlock :code="code" />
    </section>
  </div>
</template>

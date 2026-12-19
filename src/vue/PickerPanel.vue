<script setup lang="ts">
import { computed, useSlots } from 'vue'

const props = withDefaults(
  defineProps<{
    mode?: 'dialog' | 'popup' | 'block'
    title?: string
    hint?: string
    foot?: string
    confirmText?: string
    cancelText?: string
  }>(),
  {
    mode: 'dialog',
    title: '',
    hint: '',
    foot: '',
    confirmText: '确定',
    cancelText: '取消',
  },
)

const emit = defineEmits<{ confirm: []; cancel: [] }>()

const slots = useSlots()
const showSides = computed(() => props.mode !== 'block')
const showToolbar = computed(
  () => props.mode !== 'block' || !!props.title || !!slots.center || !!slots.title || !!slots.toolbar,
)
</script>

<template>
  <div class="pk-panel" :class="`pk-panel--${mode}`">
    <slot name="toolbar">
      <div v-if="showToolbar" class="pk-toolbar">
        <button v-if="showSides" type="button" class="pk-toolbar__side" @click="emit('cancel')">
          {{ cancelText }}
        </button>
        <span v-else class="pk-toolbar__side" aria-hidden="true"></span>
        <div class="pk-toolbar__center">
          <slot name="center">
            <slot name="title">{{ title }}</slot>
          </slot>
        </div>
        <button
          v-if="showSides"
          type="button"
          class="pk-toolbar__side pk-toolbar__confirm"
          @click="emit('confirm')"
        >
          {{ confirmText }}
        </button>
        <span v-else class="pk-toolbar__side" aria-hidden="true"></span>
      </div>
    </slot>

    <div v-if="hint || slots.hint" class="pk-hint">
      <slot name="hint">{{ hint }}</slot>
    </div>

    <div class="pk-picker">
      <slot />
    </div>

    <div v-if="foot || slots.foot" class="pk-foot">
      <slot name="foot">{{ foot }}</slot>
    </div>
  </div>
</template>

export type PropValue = string | number | boolean

/** 生成模板属性；与默认值相同或为空时省略 */
export function prop(name: string, value: PropValue | undefined, defaultValue?: PropValue): string | null {
  if (value === undefined || value === defaultValue) return null
  if (typeof value === 'string') return `${name}="${value}"`
  return `:${name}="${String(value)}"`
}

export function bind(name: string, expr: string): string {
  return `:${name}="${expr}"`
}

export function compact(lines: (string | null | undefined | false)[]): string[] {
  return lines.filter((line): line is string => typeof line === 'string' && line.length > 0)
}

export function buildSfc(options: {
  component: string
  setup: string[]
  template: string[]
  extraImports?: string[]
}): string {
  const lines = [
    '<script setup lang="ts">',
    "import { ref } from 'vue'",
    `import { ${options.component} } from 'pickology/vue'`,
    "import 'pickology/style.css'",
    ...(options.extraImports ?? []),
    '',
    ...options.setup,
    '</script>',
    '',
    '<template>',
    ...options.template.map((line) => (line ? `  ${line}` : '')),
    '</template>',
    '',
  ]
  return lines.join('\n')
}

/** JSX 属性：字符串用引号，数字/布尔用花括号 */
export function jsxProp(name: string, value: PropValue | undefined, defaultValue?: PropValue): string | null {
  if (value === undefined || value === defaultValue) return null
  if (typeof value === 'string') return `${name}="${value}"`
  return `${name}={${String(value)}}`
}

export function jsxBind(name: string, expr: string): string {
  return `${name}={${expr}}`
}

export function buildReactCode(options: {
  component: string
  setup: string[]
  jsx: string[]
  extraImports?: string[]
}): string {
  const lines = [
    "import { useState } from 'react'",
    `import { ${options.component} } from 'pickology/react'`,
    "import 'pickology/style.css'",
    ...(options.extraImports ?? []),
    '',
    'export default function Demo() {',
    ...options.setup.map((line) => (line ? `  ${line}` : '')),
    '',
    '  return (',
    ...options.jsx.map((line) => (line ? `    ${line}` : '')),
    '  )',
    '}',
    '',
  ]
  return lines.join('\n')
}

/** 把 JSON 文本格式化成可直接放进 script 的字面量 */
export function jsonLiteral(value: unknown, indent = 0): string {
  const pad = ' '.repeat(indent)
  if (Array.isArray(value)) {
    if (!value.length) return '[]'
    const items = value.map((item) => `${pad}  ${jsonLiteral(item, indent + 2)}`)
    return `[\n${items.join(',\n')}\n${pad}]`
  }
  if (value && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>)
    if (!entries.length) return '{}'
    const items = entries.map(([key, item]) => `${pad}  ${key}: ${jsonLiteral(item, indent + 2)}`)
    return `{\n${items.join(',\n')}\n${pad}}`
  }
  return JSON.stringify(value)
}

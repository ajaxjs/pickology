export function clamp(value: number, min: number, max: number): number {
  return value < min ? min : value > max ? max : value
}

/** 可见行数强制为不小于 3 的奇数 */
export function toOddLineCount(n: number): number {
  const v = Math.floor(n)
  if (!Number.isFinite(v) || v < 3) return 3
  return v % 2 === 0 ? v + 1 : v
}

export function easeOutCubic(t: number): number {
  const inv = 1 - t
  return 1 - inv * inv * inv
}

export function resolveEl(el: string | HTMLElement | null | undefined): HTMLElement | null {
  if (!el) return null
  if (typeof el === 'string') return document.querySelector<HTMLElement>(el)
  return el instanceof HTMLElement ? el : null
}

export function isPlainArray(value: unknown): value is unknown[] {
  return Array.isArray(value)
}

export function sameValue(a: unknown, b: unknown): boolean {
  return a === b || (a !== a && b !== b)
}

/** 沿 dir 方向找最近的可用项，找不到再反向找；全部禁用时返回原位置 */
export function nearestEnabled(
  count: number,
  isDisabled: (index: number) => boolean,
  index: number,
  dir: number,
): number {
  if (count <= 0) return 0
  const start = clamp(Math.round(index), 0, count - 1)
  if (!isDisabled(start)) return start
  const direction = dir >= 0 ? 1 : -1
  for (let step = 1; step < count; step++) {
    const next = start + step * direction
    if (next >= 0 && next < count && !isDisabled(next)) return next
  }
  for (let step = 1; step < count; step++) {
    const next = start - step * direction
    if (next >= 0 && next < count && !isDisabled(next)) return next
  }
  return start
}

export interface DragStep {
  y: number
  t: number
}

const PointerCtor: typeof MouseEvent =
  (globalThis as unknown as { PointerEvent?: typeof MouseEvent }).PointerEvent ?? MouseEvent

function makeEvent(type: string, clientY: number, timeStamp: number): Event {
  const event = new PointerCtor(type, { clientY, bubbles: true, cancelable: true })
  Object.defineProperty(event, 'timeStamp', { value: timeStamp })
  if (!('pointerId' in event)) Object.defineProperty(event, 'pointerId', { value: 1 })
  return event
}

/** 模拟一次完整的拖拽手势：down → 若干 move → up */
export function drag(target: HTMLElement, steps: DragStep[]): void {
  target.dispatchEvent(makeEvent('pointerdown', steps[0].y, steps[0].t))
  for (let i = 1; i < steps.length; i++) {
    target.dispatchEvent(makeEvent('pointermove', steps[i].y, steps[i].t))
  }
  const last = steps[steps.length - 1]
  target.dispatchEvent(makeEvent('pointerup', last.y, last.t))
}

export function mount(html = ''): HTMLElement {
  const host = document.createElement('div')
  host.innerHTML = html
  document.body.append(host)
  return host
}

export function range(count: number, prefix = 'item'): { label: string; value: string }[] {
  return Array.from({ length: count }, (_, i) => ({ label: `${prefix}${i}`, value: `${prefix}${i}` }))
}

export function flush(): Promise<void> {
  return new Promise((resolve) => requestAnimationFrame(() => resolve()))
}

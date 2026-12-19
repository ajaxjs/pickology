import type { ScrollerOptions, ScrollToOptions } from './types'
import { clamp, easeOutCubic } from './utils'

/** 指数衰减系数（每毫秒） */
const DECELERATION = 0.004
/** 预计滑行时长 */
const MOMENTUM_TIME = 800
/** 速度采样窗口 */
const SAMPLE_WINDOW = 120
/** 低于该速度不产生惯性（px/ms） */
const MIN_VELOCITY = 0.08
/** 限速（px/ms） */
const MAX_VELOCITY = 3
/** 越界拖拽阻尼 */
const BOUNCE_DAMPING = 0.35
/** 判定为拖拽的最小位移 */
const DRAG_THRESHOLD = 4
const SNAP_DURATION_MIN = 180
const SNAP_DURATION_MAX = 800

interface Sample {
  y: number
  t: number
}

/**
 * 单轴滚动。y 的上界 max 对应 index 0，每 itemHeight 一个索引。
 * 松手瞬间即算出落点并触发 onSettle，动画在其之后播放。
 */
export class Scroller {
  readonly el: HTMLElement
  readonly listenEl: HTMLElement

  private itemHeight: number
  private min: number
  private max: number
  private bounce: boolean
  private wheelStep: number
  private snapTo?: (index: number) => number
  private onScrollHandler?: ScrollerOptions['onScroll']
  private onSettleHandler?: ScrollerOptions['onSettle']
  private onScrollEndHandler?: ScrollerOptions['onScrollEnd']

  private currentY = 0
  private targetIndex = 0
  private rafId = 0
  private animTargetY: number | null = null
  private dragging = false
  private pointerId = -1
  private startClientY = 0
  private startScrollY = 0
  private movedFlag = false
  private samples: Sample[] = []
  private destroyed = false

  constructor(el: HTMLElement, options: ScrollerOptions = {}) {
    this.el = el
    this.listenEl = options.listenEl ?? el.parentElement ?? el
    this.itemHeight = options.itemHeight ?? 44
    this.max = options.max ?? 0
    this.min = options.min ?? 0
    this.bounce = options.bounce ?? true
    this.wheelStep = options.wheelStep ?? 1
    this.snapTo = options.snapTo
    this.onScrollHandler = options.onScroll
    this.onSettleHandler = options.onSettle
    this.onScrollEndHandler = options.onScrollEnd

    this.currentY = this.max
    if (!this.listenEl.style.touchAction) this.listenEl.style.touchAction = 'none'
    el.style.willChange = 'transform'

    this.listenEl.addEventListener('pointerdown', this.handlePointerDown)
    this.listenEl.addEventListener('pointermove', this.handlePointerMove, { passive: false })
    this.listenEl.addEventListener('pointerup', this.handlePointerUp)
    this.listenEl.addEventListener('pointercancel', this.handlePointerUp)
    this.listenEl.addEventListener('wheel', this.handleWheel, { passive: false })
    this.listenEl.addEventListener('keydown', this.handleKeyDown)

    this.applyY(this.currentY)
  }

  getY(): number {
    return this.currentY
  }

  getIndexFloat(): number {
    if (this.itemHeight <= 0) return 0
    return (this.max - this.currentY) / this.itemHeight
  }

  getIndex(): number {
    return this.clampIndex(Math.round(this.getIndexFloat()))
  }

  getMaxIndex(): number {
    if (this.itemHeight <= 0) return 0
    return Math.max(0, Math.round((this.max - this.min) / this.itemHeight))
  }

  /** 上一次手势是否产生了拖拽位移，用于抑制拖拽后的 click */
  hasMoved(): boolean {
    return this.movedFlag
  }

  scrollTo(y: number, options: ScrollToOptions = {}): void {
    this.stopAnimation()
    const target = clamp(y, this.min, this.max)
    const index = this.clampIndex(this.snapIndex(Math.round((this.max - target) / this.itemHeight)))
    this.targetIndex = index
    if (options.silent !== true) this.onSettleHandler?.(index)
    if (options.animate === false) {
      this.applyY(target)
      this.fireScrollEnd()
      return
    }
    this.animateTo(target, options.duration ?? this.durationFor(Math.abs(target - this.currentY)))
  }

  scrollToIndex(index: number, options: ScrollToOptions = {}): void {
    const target = this.clampIndex(this.snapIndex(index))
    this.targetIndex = target
    const y = this.yOfIndex(target)
    this.stopAnimation()
    if (options.silent === true) {
      this.applyY(y)
      return
    }
    this.onSettleHandler?.(target)
    if (options.animate === false) {
      this.applyY(y)
      this.fireScrollEnd()
      return
    }
    this.animateTo(y, options.duration ?? this.durationFor(Math.abs(y - this.currentY)))
  }

  updateRange(min: number, max: number): void {
    this.min = min
    this.max = max
    const targetOutOfRange =
      this.animTargetY !== null && (this.animTargetY < min || this.animTargetY > max)
    if (this.currentY < min || this.currentY > max || targetOutOfRange) {
      this.stopAnimation()
      this.applyY(clamp(this.currentY, min, max))
    }
  }

  destroy(): void {
    if (this.destroyed) return
    this.destroyed = true
    this.stopAnimation()
    this.listenEl.removeEventListener('pointerdown', this.handlePointerDown)
    this.listenEl.removeEventListener('pointermove', this.handlePointerMove)
    this.listenEl.removeEventListener('pointerup', this.handlePointerUp)
    this.listenEl.removeEventListener('pointercancel', this.handlePointerUp)
    this.listenEl.removeEventListener('wheel', this.handleWheel)
    this.listenEl.removeEventListener('keydown', this.handleKeyDown)
  }

  private yOfIndex(index: number): number {
    return this.max - index * this.itemHeight
  }

  private clampIndex(index: number): number {
    return clamp(Math.round(index), 0, this.getMaxIndex())
  }

  private snapIndex(index: number): number {
    return this.snapTo ? this.snapTo(index) : index
  }

  private durationFor(distance: number): number {
    if (distance < 0.5) return 0
    return clamp(Math.sqrt(distance) * 25, SNAP_DURATION_MIN, SNAP_DURATION_MAX)
  }

  private applyY(y: number): void {
    this.currentY = y
    this.el.style.transform = `translate3d(0, ${y}px, 0)`
    this.onScrollHandler?.(y, this.getIndexFloat())
  }

  private fireScrollEnd(): void {
    this.onScrollEndHandler?.(this.currentY, this.getIndex())
  }

  private stopAnimation(): void {
    this.animTargetY = null
    if (this.rafId) {
      cancelAnimationFrame(this.rafId)
      this.rafId = 0
    }
  }

  private animateTo(targetY: number, duration: number): void {
    this.stopAnimation()
    const from = this.currentY
    const distance = targetY - from
    if (duration <= 0 || Math.abs(distance) < 0.5) {
      this.applyY(targetY)
      this.fireScrollEnd()
      return
    }
    this.animTargetY = targetY
    const start = performance.now()
    const step = (now: number): void => {
      if (this.destroyed) return
      const t = Math.min(1, (now - start) / duration)
      this.applyY(from + distance * easeOutCubic(t))
      if (t < 1) this.rafId = requestAnimationFrame(step)
      else {
        this.rafId = 0
        this.animTargetY = null
        this.fireScrollEnd()
      }
    }
    this.rafId = requestAnimationFrame(step)
  }

  /** 落点确定 → 先通知外部，再播放动画 */
  private settle(rawIndex: number, duration?: number): void {
    const index = this.clampIndex(this.snapIndex(rawIndex))
    this.targetIndex = index
    const targetY = this.yOfIndex(index)
    this.onSettleHandler?.(index)
    this.animateTo(targetY, duration ?? this.durationFor(Math.abs(targetY - this.currentY)))
  }

  private velocity(now: number): number {
    const samples = this.samples
    if (samples.length < 2) return 0
    const last = samples[samples.length - 1]
    let first = samples[0]
    for (const sample of samples) {
      if (now - sample.t <= SAMPLE_WINDOW) {
        first = sample
        break
      }
    }
    const dt = last.t - first.t
    if (dt < 1) return 0
    return (last.y - first.y) / dt
  }

  private handlePointerDown = (e: PointerEvent): void => {
    if (this.destroyed) return
    if (e.pointerType === 'mouse' && e.button !== 0) return
    this.stopAnimation()
    this.dragging = true
    this.targetIndex = this.getIndex()
    this.pointerId = e.pointerId
    this.startClientY = e.clientY
    this.startScrollY = this.currentY
    this.movedFlag = false
    this.samples = [{ y: this.currentY, t: e.timeStamp }]
    if (this.listenEl.setPointerCapture && !this.listenEl.hasPointerCapture?.(e.pointerId)) {
      try {
        this.listenEl.setPointerCapture(e.pointerId)
      } catch {
        // 某些环境不支持指针捕获，忽略
      }
    }
  }

  private handlePointerMove = (e: PointerEvent): void => {
    if (!this.dragging || e.pointerId !== this.pointerId) return
    e.preventDefault()
    const dy = e.clientY - this.startClientY
    if (Math.abs(dy) > DRAG_THRESHOLD) this.movedFlag = true

    let target = this.startScrollY + dy
    if (this.bounce) {
      if (target > this.max) target = this.max + (target - this.max) * BOUNCE_DAMPING
      else if (target < this.min) target = this.min + (target - this.min) * BOUNCE_DAMPING
    } else {
      target = clamp(target, this.min, this.max)
    }
    this.applyY(target)
    // 速度用未阻尼的位移计算
    this.samples.push({ y: this.startScrollY + dy, t: e.timeStamp })
    while (this.samples.length > 2 && e.timeStamp - this.samples[0].t > SAMPLE_WINDOW) this.samples.shift()
  }

  private handlePointerUp = (e: PointerEvent): void => {
    if (!this.dragging || (e.pointerId !== this.pointerId && e.type !== 'pointercancel')) return
    this.dragging = false
    if (this.listenEl.hasPointerCapture?.(e.pointerId)) {
      try {
        this.listenEl.releasePointerCapture(e.pointerId)
      } catch {
        // 忽略
      }
    }
    this.samples.push({ y: this.startScrollY + (e.clientY - this.startClientY), t: e.timeStamp })

    if (this.bounce && (this.currentY > this.max || this.currentY < this.min)) {
      const edgeIndex = this.currentY > this.max ? 0 : this.getMaxIndex()
      this.settle(edgeIndex, 300)
      return
    }

    const v = clamp(this.velocity(e.timeStamp), -MAX_VELOCITY, MAX_VELOCITY)
    const distance = Math.abs(v) > MIN_VELOCITY
      ? (v / DECELERATION) * (1 - Math.exp(-DECELERATION * MOMENTUM_TIME))
      : 0
    this.settle(Math.round((this.max - (this.currentY + distance)) / this.itemHeight))
  }

  private handleWheel = (e: WheelEvent): void => {
    if (this.destroyed || this.itemHeight <= 0) return
    const dir = e.deltaY > 0 ? 1 : e.deltaY < 0 ? -1 : 0
    if (!dir) return
    e.preventDefault()
    this.stopAnimation()
    const next = this.targetIndex + dir * this.wheelStep
    this.settle(next, 220)
  }

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (this.destroyed || this.itemHeight <= 0) return
    let next: number | null = null
    switch (e.key) {
      case 'ArrowUp':
        next = this.targetIndex - this.wheelStep
        break
      case 'ArrowDown':
        next = this.targetIndex + this.wheelStep
        break
      case 'Home':
        next = 0
        break
      case 'End':
        next = this.getMaxIndex()
        break
      default:
        return
    }
    e.preventDefault()
    this.stopAnimation()
    this.settle(next, 220)
  }
}

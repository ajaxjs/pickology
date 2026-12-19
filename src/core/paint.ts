export interface WheelPaintOptions {
  lineCount: number
  /** 3D 旋转角/行，0 表示平面模式 */
  rotate: number
  /** 距离中心每行的透明度衰减 */
  fade?: number
  /** 最小透明度 */
  minOpacity?: number
}

/**
 * 按当前小数索引给各行写 transform / opacity。
 * 与数据来源无关，核心层 Wheel 与 Vue 组件共用。
 */
export class WheelPainter {
  private lineCount: number
  private rotate: number
  private fade: number
  private minOpacity: number
  private from = -1
  private to = -1

  constructor(options: WheelPaintOptions) {
    this.lineCount = options.lineCount
    this.rotate = options.rotate
    this.fade = options.fade ?? 0.2
    this.minOpacity = options.minOpacity ?? 0.2
  }

  /** item 列表变化后调用，清空可视区缓存 */
  reset(): void {
    this.from = -1
    this.to = -1
  }

  paint(items: ArrayLike<HTMLElement>, indexFloat: number): void {
    const count = items.length
    if (!count) return
    const half = Math.floor(this.lineCount / 2)
    const from = Math.max(0, Math.floor(indexFloat) - half - 1)
    const to = Math.min(count - 1, Math.ceil(indexFloat) + half + 1)

    if (from !== this.from || to !== this.to) {
      for (let i = 0; i < count; i++) {
        if (i >= from && i <= to) continue
        const item = items[i]
        if (item && item.style.visibility !== 'hidden') item.style.visibility = 'hidden'
      }
      this.from = from
      this.to = to
    }

    for (let i = from; i <= to; i++) {
      const item = items[i]
      if (!item) continue
      if (item.style.visibility) item.style.visibility = ''
      const offset = i - indexFloat
      if (this.rotate) item.style.transform = `rotateX(${-offset * this.rotate}deg)`
      item.style.opacity = String(Math.max(this.minOpacity, 1 - Math.abs(offset) * this.fade))
    }
  }
}

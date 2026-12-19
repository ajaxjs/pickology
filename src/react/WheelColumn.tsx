import { useEffect, useRef, useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import { WheelPainter } from '../core/paint'
import { Scroller } from '../core/scroller'
import type { PickerOption } from '../core/types'
import { nearestEnabled, toOddLineCount } from '../core/utils'

export interface WheelItemInfo {
  option: PickerOption
  index: number
  columnIndex: number
  selected: boolean
  disabled: boolean
}

export interface WheelColumnProps {
  index: number
  options: PickerOption[]
  onSettle: (index: number) => void
  itemLabel?: string
  itemHeight?: number
  lineCount?: number
  rotate?: number
  perspective?: number
  columnIndex?: number
  renderItem?: (info: WheelItemInfo) => ReactNode
}

/**
 * 单列滚轮。item 由 React 渲染（因此支持任意自定义内容），
 * 手势与惯性交给核心层 Scroller，每帧样式交给 WheelPainter。
 */
export function WheelColumn({
  index,
  options,
  onSettle,
  itemLabel = 'label',
  itemHeight = 44,
  lineCount = 5,
  rotate = 20,
  perspective = 1000,
  columnIndex = 0,
  renderItem,
}: WheelColumnProps) {
  const rootRef = useRef<HTMLDivElement>(null)
  const trackRef = useRef<HTMLDivElement>(null)
  const scrollerRef = useRef<Scroller | null>(null)
  const painterRef = useRef<WheelPainter | null>(null)
  const itemsRef = useRef<HTMLElement[]>([])
  const indexRef = useRef(index)
  const optionsRef = useRef(options)
  const settleRef = useRef(onSettle)
  const [selected, setSelected] = useState(index)

  optionsRef.current = options
  settleRef.current = onSettle

  const lines = toOddLineCount(lineCount)
  const baseOffset = Math.floor(lines / 2) * itemHeight
  const minY = baseOffset - Math.max(0, options.length - 1) * itemHeight

  const snap = (target: number, dir: number): number =>
    nearestEnabled(optionsRef.current.length, (i) => !!optionsRef.current[i]?.disabled, target, dir)

  const refreshItems = (): void => {
    itemsRef.current = trackRef.current ? (Array.from(trackRef.current.children) as HTMLElement[]) : []
  }

  const paint = (): void => {
    painterRef.current?.paint(itemsRef.current, scrollerRef.current?.getIndexFloat() ?? 0)
  }

  const applyIndex = (target: number, animate: boolean): void => {
    const snapped = snap(target, 1)
    scrollerRef.current?.scrollToIndex(snapped, { animate, silent: true })
    indexRef.current = snapped
    setSelected(snapped)
    paint()
  }

  useEffect(() => {
    const track = trackRef.current
    const root = rootRef.current
    if (!track || !root) return

    const painter = new WheelPainter({ lineCount: lines, rotate })
    painterRef.current = painter
    const scroller = new Scroller(track, {
      itemHeight,
      min: minY,
      max: baseOffset,
      listenEl: root,
      snapTo: (i) => snap(i, Math.sign(i - indexRef.current) || 1),
      onScroll: () => painter.paint(itemsRef.current, scrollerRef.current?.getIndexFloat() ?? 0),
      onSettle: (i) => {
        indexRef.current = i
        setSelected(i)
        settleRef.current(i)
      },
    })
    scrollerRef.current = scroller
    refreshItems()
    applyIndex(indexRef.current, false)

    return () => {
      scroller.destroy()
      scrollerRef.current = null
      painterRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [itemHeight, lines, rotate, perspective])

  useEffect(() => {
    refreshItems()
    painterRef.current?.reset()
    scrollerRef.current?.updateRange(minY, baseOffset)
    // 索引没变就不重设位置，否则会打断正在播放的惯性动画
    if (snap(index, 1) !== indexRef.current) applyIndex(index, false)
    else paint()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [options, minY, baseOffset])

  useEffect(() => {
    if (index !== indexRef.current) applyIndex(index, false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index])

  const handleClick = (i: number): void => {
    if (scrollerRef.current?.hasMoved()) return
    if (optionsRef.current[i]?.disabled) return
    scrollerRef.current?.scrollToIndex(i, { animate: true })
  }

  const rootStyle = {
    height: `${lines * itemHeight}px`,
    perspective: `${perspective}px`,
    '--pk-item-height': `${itemHeight}px`,
  } as CSSProperties

  return (
    <div ref={rootRef} className="pk-wheel pk-picker__column" style={rootStyle} role="listbox" tabIndex={0}>
      <div className="pk-wheel__mask" />
      <div ref={trackRef} className="pk-wheel__track">
        {options.map((option, i) => {
          const isSelected = i === selected
          const disabled = !!option.disabled
          const label = option[itemLabel]
          return (
            <div
              key={i}
              className={[
                'pk-wheel__item',
                isSelected ? 'pk-wheel__item--selected' : '',
                disabled ? 'pk-wheel__item--disabled' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              style={{ height: `${itemHeight}px` }}
              data-index={i}
              data-label={String(label ?? '')}
              role="option"
              aria-selected={isSelected}
              aria-disabled={disabled || undefined}
              onClick={() => handleClick(i)}
            >
              {renderItem
                ? renderItem({ option, index: i, columnIndex, selected: isSelected, disabled })
                : String(label ?? '')}
            </div>
          )
        })}
      </div>
    </div>
  )
}

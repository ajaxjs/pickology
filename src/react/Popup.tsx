import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { clamp, resolveEl } from '../core/utils'
import type { PopupMode } from '../shared'
import { usePresence } from './usePresence'

export interface PopupProps {
  open: boolean
  onClose: () => void
  children: ReactNode
  mode?: PopupMode
  anchor?: string | HTMLElement
  closeOnClickOverlay?: boolean
  teleport?: boolean
  zIndex?: number
}

function resolveAnchor(anchor?: string | HTMLElement): HTMLElement | null {
  const resolved = resolveEl(anchor)
  if (resolved) return resolved
  const active = document.activeElement
  return active instanceof HTMLElement ? active : null
}

/** dialog / popup 外壳：遮罩、进出场过渡、Portal、popup 的上下翻转定位 */
export function Popup({
  open,
  onClose,
  children,
  mode = 'dialog',
  anchor,
  closeOnClickOverlay = true,
  teleport = true,
  zIndex = 2000,
}: PopupProps) {
  const bodyRef = useRef<HTMLDivElement>(null)
  const [floatStyle, setFloatStyle] = useState<Record<string, string>>({})
  const [wide, setWide] = useState(false)
  const { present, state } = usePresence(open, mode === 'dialog' && !wide ? 300 : 200)

  const updatePosition = useCallback((): void => {
    if (mode !== 'popup' || !open) return
    const anchorEl = resolveAnchor(anchor)
    const body = bodyRef.current
    if (!anchorEl || !body) return

    const rect = anchorEl.getBoundingClientRect()
    const margin = 8
    const gap = 6
    const width = Math.min(Math.max(rect.width, 320), window.innerWidth - margin * 2)
    const height = body.offsetHeight || 220
    const spaceBelow = window.innerHeight - rect.bottom - gap - margin
    const spaceAbove = rect.top - gap - margin

    let top: number
    if (height <= spaceBelow) top = rect.bottom + gap
    else if (height <= spaceAbove) top = rect.top - height - gap
    // 上下都放不下：盖住触发元素，并保证整体留在视口内
    else {
      top = clamp(
        rect.top + rect.height / 2 - height / 2,
        margin,
        Math.max(margin, window.innerHeight - height - margin),
      )
    }

    const left = clamp(rect.left, margin, Math.max(margin, window.innerWidth - width - margin))
    setFloatStyle({ top: `${top}px`, left: `${left}px`, width: `${width}px` })
  }, [mode, open, anchor])

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return
    const media = window.matchMedia('(min-width: 640px)')
    setWide(media.matches)
    const onChange = (event: MediaQueryListEvent): void => setWide(event.matches)
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [])

  useLayoutEffect(() => {
    if (present) updatePosition()
  }, [present, updatePosition])

  useEffect(() => {
    if (!open || mode === 'block' || typeof window === 'undefined') return
    const onPointerDown = (event: PointerEvent): void => {
      if (mode !== 'popup') return
      const target = event.target as Node | null
      if (!target) return
      if (bodyRef.current?.contains(target)) return
      if (resolveAnchor(anchor)?.contains(target)) return
      onClose()
    }
    window.addEventListener('resize', updatePosition)
    window.addEventListener('scroll', updatePosition, true)
    window.addEventListener('pointerdown', onPointerDown, true)
    return () => {
      window.removeEventListener('resize', updatePosition)
      window.removeEventListener('scroll', updatePosition, true)
      window.removeEventListener('pointerdown', onPointerDown, true)
    }
  }, [open, mode, anchor, onClose, updatePosition])

  if (mode === 'block') return <>{children}</>
  if (!present || typeof document === 'undefined') return null

  const style = { zIndex, ...(mode === 'popup' ? floatStyle : {}) } as CSSProperties
  const node = (
    <div className={`pk-popup pk-popup--${mode}`} data-state={state} style={style}>
      {mode === 'dialog' ? (
        <div
          className="pk-popup__overlay"
          onClick={() => {
            if (closeOnClickOverlay) onClose()
          }}
        />
      ) : null}
      <div ref={bodyRef} className="pk-popup__body">
        {children}
      </div>
    </div>
  )

  return teleport ? createPortal(node, document.body) : node
}

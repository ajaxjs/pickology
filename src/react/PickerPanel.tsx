import type { ReactNode } from 'react'
import type { PopupMode } from '../shared'

export interface PickerPanelProps {
  onConfirm: () => void
  onCancel: () => void
  children: ReactNode
  mode?: PopupMode
  title?: ReactNode
  hint?: ReactNode
  foot?: ReactNode
  confirmText?: ReactNode
  cancelText?: ReactNode
  /** 工具栏中间区域，Datetime 用它放公历/农历切换 */
  center?: ReactNode
  /** 整条工具栏自定义 */
  toolbar?: ReactNode
}

function hasContent(node: ReactNode): boolean {
  return node !== undefined && node !== null && node !== false && node !== ''
}

/** 工具栏 + hint + 列容器 + foot，hint / foot 无内容时不渲染该行 */
export function PickerPanel({
  onConfirm,
  onCancel,
  children,
  mode = 'dialog',
  title,
  hint,
  foot,
  confirmText = '确定',
  cancelText = '取消',
  center,
  toolbar,
}: PickerPanelProps) {
  const showSides = mode !== 'block'
  const showToolbar = showSides || hasContent(title) || hasContent(center) || hasContent(toolbar)

  return (
    <div className={`pk-panel pk-panel--${mode}`}>
      {hasContent(toolbar) ? (
        toolbar
      ) : showToolbar ? (
        <div className="pk-toolbar">
          {showSides ? (
            <button type="button" className="pk-toolbar__side" onClick={onCancel}>
              {cancelText}
            </button>
          ) : (
            <span className="pk-toolbar__side" aria-hidden="true" />
          )}
          <div className="pk-toolbar__center">{hasContent(center) ? center : title}</div>
          {showSides ? (
            <button type="button" className="pk-toolbar__side pk-toolbar__confirm" onClick={onConfirm}>
              {confirmText}
            </button>
          ) : (
            <span className="pk-toolbar__side" aria-hidden="true" />
          )}
        </div>
      ) : null}

      {hasContent(hint) ? <div className="pk-hint">{hint}</div> : null}

      <div className="pk-picker">{children}</div>

      {hasContent(foot) ? <div className="pk-foot">{foot}</div> : null}
    </div>
  )
}

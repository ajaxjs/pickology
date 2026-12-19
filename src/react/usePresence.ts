import { useEffect, useState } from 'react'

export type PresenceState = 'open' | 'closed'

/**
 * 进出场存在性管理：关闭时先切到 closed 播放过渡，结束后再卸载。
 * React 没有内置 Transition，用 data-state + CSS 过渡等价实现。
 */
export function usePresence(open: boolean, duration = 300): { present: boolean; state: PresenceState } {
  const [present, setPresent] = useState(open)
  const [state, setState] = useState<PresenceState>('closed')

  useEffect(() => {
    if (open) {
      setPresent(true)
      const id = requestAnimationFrame(() => setState('open'))
      return () => cancelAnimationFrame(id)
    }
    setState('closed')
    const timer = setTimeout(() => setPresent(false), duration)
    return () => clearTimeout(timer)
  }, [open, duration])

  return { present, state }
}

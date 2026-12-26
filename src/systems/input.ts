/** Keyboard + mouse + touch input singleton. Listeners attached once by the Game scene. */
const keys: Record<string, boolean> = {}
const pressedOnce = new Set<string>()

export const Input = {
  touchSprint: false,
  mouseDX: 0,
  mouseDY: 0,
  isDown(code: string): boolean {
    return !!keys[code]
  },
  /** Returns true exactly once per physical keypress. */
  consumePress(code: string): boolean {
    if (pressedOnce.has(code)) {
      pressedOnce.delete(code)
      return true
    }
    return false
  },
  _press(code: string) {
    if (!keys[code]) pressedOnce.add(code)
    keys[code] = true
  },
  _release(code: string) {
    keys[code] = false
  },
  clear() {
    for (const k in keys) keys[k] = false
    pressedOnce.clear()
    Input.mouseDX = 0
    Input.mouseDY = 0
  },
}

export function isPointerLocked(): boolean {
  return !!document.pointerLockElement
}

export function requestPointerLock() {
  const canvas = document.querySelector('canvas') as HTMLCanvasElement | null
  if (canvas && !document.pointerLockElement) {
    const res = canvas.requestPointerLock() as unknown as Promise<void> | undefined
    if (res && typeof res.catch === 'function') res.catch(() => {})
  }
}

export function exitPointerLock() {
  if (document.pointerLockElement) document.exitPointerLock()
}

export function attachInput(): () => void {
  const kd = (e: KeyboardEvent) => {
    if (e.repeat) return
    if (e.code === 'Tab') e.preventDefault()
    Input._press(e.code)
  }
  const ku = (e: KeyboardEvent) => Input._release(e.code)
  const blur = () => Input.clear()
  const mm = (e: MouseEvent) => {
    if (!document.pointerLockElement) return
    Input.mouseDX += e.movementX || 0
    Input.mouseDY += e.movementY || 0
  }
  window.addEventListener('keydown', kd)
  window.addEventListener('keyup', ku)
  window.addEventListener('blur', blur)
  window.addEventListener('mousemove', mm)
  return () => {
    window.removeEventListener('keydown', kd)
    window.removeEventListener('keyup', ku)
    window.removeEventListener('blur', blur)
    window.removeEventListener('mousemove', mm)
    Input.clear()
  }
}

/** Keyboard + mouse + touch input singleton. Listeners attached once by the Game scene. */
const keys: Record<string, boolean> = {}
const pressedOnce = new Set<string>()

export const Input = {
  touchSprint: false,
  mouseDX: 0,
  mouseDY: 0,
  mouseLeft: false,
  mouseRight: false,
  fireQueued: false,
  touchFire: false,
  touchAim: false,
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
  const md = (e: MouseEvent) => {
    if (e.button === 0) {
      Input.mouseLeft = true
      Input.fireQueued = true
    }
    if (e.button === 2) Input.mouseRight = true
  }
  const mu = (e: MouseEvent) => {
    if (e.button === 0) Input.mouseLeft = false
    if (e.button === 2) Input.mouseRight = false
  }
  const ctx = (e: Event) => e.preventDefault()
  window.addEventListener('keydown', kd)
  window.addEventListener('keyup', ku)
  window.addEventListener('blur', blur)
  window.addEventListener('mousemove', mm)
  window.addEventListener('mousedown', md)
  window.addEventListener('mouseup', mu)
  window.addEventListener('contextmenu', ctx)
  return () => {
    window.removeEventListener('keydown', kd)
    window.removeEventListener('keyup', ku)
    window.removeEventListener('blur', blur)
    window.removeEventListener('mousemove', mm)
    window.removeEventListener('mousedown', md)
    window.removeEventListener('mouseup', mu)
    window.removeEventListener('contextmenu', ctx)
    Input.clear()
  }
}

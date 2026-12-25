/** Keyboard input singleton. Keydown/keyup listeners are attached once by the Game scene. */
const keys: Record<string, boolean> = {}
const pressedOnce = new Set<string>()

export const Input = {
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
  },
}

export function attachInput(): () => void {
  const kd = (e: KeyboardEvent) => {
    if (e.repeat) return
    if (e.code === 'Tab') e.preventDefault()
    Input._press(e.code)
  }
  const ku = (e: KeyboardEvent) => Input._release(e.code)
  const blur = () => Input.clear()
  window.addEventListener('keydown', kd)
  window.addEventListener('keyup', ku)
  window.addEventListener('blur', blur)
  return () => {
    window.removeEventListener('keydown', kd)
    window.removeEventListener('keyup', ku)
    window.removeEventListener('blur', blur)
    Input.clear()
  }
}

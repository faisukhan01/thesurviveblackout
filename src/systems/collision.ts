/** Axis-aligned box collider on the XZ plane (center + half extents). */
export interface AABB {
  x: number
  z: number
  hw: number
  hd: number
}

/**
 * Push a circle (player/watcher) out of every box it overlaps.
 * Two relaxation passes keep corner sliding stable.
 */
export function resolveCircle(pos: { x: number; z: number }, r: number, boxes: readonly AABB[]) {
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < boxes.length; i++) {
      const b = boxes[i]
      const dx = pos.x - b.x
      const dz = pos.z - b.z
      const px = b.hw + r - Math.abs(dx)
      const pz = b.hd + r - Math.abs(dz)
      if (px > 0 && pz > 0) {
        if (px < pz) pos.x = b.x + (dx >= 0 ? 1 : -1) * (b.hw + r)
        else pos.z = b.z + (dz >= 0 ? 1 : -1) * (b.hd + r)
      }
    }
  }
}

export function dist2(ax: number, az: number, bx: number, bz: number) {
  const dx = ax - bx
  const dz = az - bz
  return dx * dx + dz * dz
}

export function dist(ax: number, az: number, bx: number, bz: number) {
  return Math.sqrt(dist2(ax, az, bx, bz))
}

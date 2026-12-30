import * as k from './kit/iso-kit.mjs'
import { mix } from './tokens.mjs'
export { k }

// paint a kit solid with explicit colours: top, left (away from the light), right, edge
export function solid(s, { top, l, r, edge = 'none', w = 0.7, bevel, inner = '' }) {
  const tones = [r, mix(r, l, 0.33), mix(r, l, 0.66), l]
  return `<path d="${s.fill}" fill="${r}"/>` + s.shades.map((d, i) => (d ? `<path d="${d}" fill="${tones[i]}"/>` : '')).join('') + `<path d="${s.top}" fill="${top}"/>` +
    (bevel && s.bevel ? `<path d="${s.bevel}" fill="none" stroke="${bevel}" stroke-width="${w}"/>` : '') + inner +
    (edge !== 'none' ? `<path d="${s.outline}" fill="none" stroke="${edge}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>` : '')
}

export const poly = (pts) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${+x.toFixed(1)} ${+y.toFixed(1)}`).join('') + 'Z'
export const lid = (plan, z, P, steps = 5) => poly(k.roundedPlan(plan, steps).map(([x, y]) => k.iso([x, y, z], P)))

// a tapered rounded block, for keycaps
export function frustum(a, b, z0, z1, P, { l, r, top, rim, steps = 5 }) {
  const A = k.roundedPlan(a, steps), B = k.roundedPlan(b, steps), [vx, vy] = k.towardViewer(P)
  const lo = A.map(([x, y]) => k.iso([x, y, z0], P)), hi = B.map(([x, y]) => k.iso([x, y, z1], P))
  let out = ''
  A.forEach((p, i) => {
    const j = (i + 1) % A.length, dx = A[j][0] - p[0], dy = A[j][1] - p[1], len = Math.hypot(dx, dy)
    if (len < 1e-6) return
    const nx = dy / len, ny = -dx / len
    if (nx * vx + ny * vy < -0.05) return // faces away
    const c = mix(l, r, (nx * vy - ny * vx + 1) / 2)
    out += `<path d="${poly([lo[i], lo[j], hi[j], hi[i]])}" fill="${c}" stroke="${c}" stroke-width=".6"/>`
  })
  return `${out}<path d="${poly(hi)}" fill="${top}"/><path d="${poly(hi)}" fill="none" stroke="${rim}" stroke-width=".9"/>`
}

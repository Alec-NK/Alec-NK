import { readFileSync } from 'node:fs'
import { C, kf, n, frame } from './tokens.mjs'
import { k, solid, frustum, lid } from './iso.mjs'

// The stack as a 15-key macropad. Each key presses in turn while the screen, the knob and the list follow.
// To change a key, edit its row: icon file, name, and the two lines used when a name is too long for the small screen.
const KEYS = [
  ['react', 'React'], ['typescript', 'TypeScript'], ['javascript', 'JavaScript'], ['html5', 'HTML'], ['css', 'CSS'],
  ['storybook', 'Storybook'], ['antdesign', 'Ant Design'], ['styledcomponents', 'styled-components', ['styled-', 'components']], ['vitest', 'Vitest'], ['jest', 'Jest'],
  ['testinglibrary', 'Testing Library', ['Testing', 'Library']], ['nodedotjs', 'Node.js'], ['postgresql', 'PostgreSQL'], ['mysql', 'MySQL'], ['docker', 'Docker'],
]
const GROUPS = [['front-end', [[0, 1], [2, 3, 4]]], ['design systems', [[5, 6], [7]]], ['testing', [[8, 9], [10]]], ['back-end', [[11, 12], [13, 14]]]]
const icon = (slug) => readFileSync(new URL(`./icons/${slug}.svg`, import.meta.url), 'utf8').match(/ d="([^"]+)"/)[1]

const WIDE = {
  W: 840, H: 430, area: [560, 430], cols: 5, view: { pad: 20, azimuth: 61, elevation: 47 }, glow: [330, 205],
  screen: [16, 164], knob: [25, 17], ink: 14, cable: { port: 58, far: [150, -150], bend: [-150, -24, 24, -34] },
  list: { at: (g) => [598, 72 + g * 85], head: 15.5, size: 13.5, first: 23, line: 20, gap: 14 },
}
const NARROW = {
  W: 360, H: 566, area: [360, 400], cols: 3, view: { pad: 14, azimuth: 68, elevation: 50 }, glow: [200, 190],
  screen: [15, 98], knob: [19, 14], ink: 11.5, cable: { port: 46, far: [110, -120], bend: [-90, -14, 14, -22] },
  list: { at: (g) => [[22, 190][g % 2], 428 + Math.floor(g / 2) * 76], head: 14.5, size: 12.2, first: 20, line: 18, gap: 10 },
}

export function stack({ narrow = false } = {}) {
  const G = narrow ? NARROW : WIDE, { W, H, cols } = G
  const PITCH = 47, CAP = 43, TOP = 33, RISE = 17, M = 15, STRIP = 48
  const PW = PITCH * cols + M * 2, PD = PITCH * (KEYS.length / cols) + M * 2 + STRIP
  const body = { x: 0, y: 0, w: PW, d: PD, r: 13 }
  const P = k.fitProjection([...k.boxCorners(body, -22, 0), [PW / 2, 0, 34]], ...G.area, G.view), at = (p) => k.iso(p, P)
  const css = [], out = []
  const STEP = 0.66, T0 = 0.8, D = n(T0 + KEYS.length * STEP + 1.4), tEnd = T0 + KEYS.length * STEP
  const play = (cls, stops, extra = '') => css.push(`.${cls}{${extra}animation:${cls} ${D}s linear infinite}` + kf(cls, D, stops))

  // glow and cable
  const c = at([PW / 2, PD / 2, -22])
  out.push(`<ellipse cx="${n(c[0])}" cy="${n(c[1] + 6)}" rx="${G.glow[0]}" ry="${G.glow[1]}" fill="url(#glow)" class="ug"/>`)
  css.push('.ug{animation:ug 5s ease-in-out infinite alternate}@keyframes ug{from{opacity:.55}to{opacity:1}}')
  const { port, far: [fx, fy], bend } = G.cable, a0 = at([fx, fy, -14]), a1 = at([port, 0, -9]), q = at([port, -46, -14])
  const cable = `M${n(a0[0])} ${n(a0[1])}C${n(a0[0] + bend[0])} ${n(a0[1] + bend[1])} ${n(q[0] + bend[2])} ${n(q[1] + bend[3])} ${n(a1[0])} ${n(a1[1])}`
  out.push(`<g fill="none" stroke-linecap="round"><path d="${cable}" stroke="#0a0c0f" stroke-width="9"/><path d="${cable}" stroke="#2a3038" stroke-width="6"/><path d="${cable}" stroke="#3a424d" stroke-width="1.2"/><path class="pulse" d="${cable}" stroke="${C.A}" stroke-width="2.6" pathLength="100" stroke-dasharray="7 200" stroke-dashoffset="7"/></g>`)
  css.push(`.pulse{animation:pulse ${STEP}s linear ${T0}s infinite}@keyframes pulse{from{stroke-dashoffset:-100}to{stroke-dashoffset:7}}`)

  // case: feet, lower shell, lit seam, upper shell, screws
  for (const [x, y] of k.corners(body, 24)) out.push(solid(k.cylinder(x, y, 9, -27, 5, P, 20), { top: '#101317', l: '#15181d', r: '#0c0e11' }))
  out.push(solid(k.slabOf(body, -22, 9, P, 9), { top: '#191d23', l: '#20252c', r: '#111419', edge: '#2f3640' }))
  out.push(solid(k.slabOf(k.insetPlan(body, 1.6), -13, 2.4, P, 9), { top: '#101317', l: C.A1, r: C.A2 }))
  out.push(solid(k.slabOf(body, -10.6, 10.6, P, 9, 1.4), { top: 'url(#deck)', l: '#2a3039', r: '#171b21', edge: '#3c4550', bevel: '#4a5461' }))
  for (const [x, y] of k.corners(body, 9.5)) out.push(`<path d="${k.ring(x, y, 3.1, 0, P, 18)}" fill="#0e1115" stroke="#444d59" stroke-width=".7"/><path d="${k.lineOnTop([x - 1.7, y - 1], [x + 1.7, y + 1], 0, P)}" stroke="#5a6472"/>`)

  // screen
  const scr = { x: G.screen[0], y: 12, w: G.screen[1], d: 34, r: 5 }, glass = k.insetPlan(scr, 4)
  out.push(solid(k.slabOf(scr, 0, 8, P, 5, 0.8), { top: '#20262e', l: '#2a313a', r: '#14181d', edge: '#414b57', bevel: '#525d6b' }))
  out.push(`<path d="${k.planOutline(glass, 8, P, 4)}" fill="#07090b" stroke="#11151a"/>`)
  const say = (cls, lines) => { // one line in the middle of the glass, or two smaller ones
    const two = lines.length > 1, size = two ? G.ink * 0.86 : G.ink
    for (const [i, t] of lines.entries()) out.push(`<text class="m ${cls}" transform="${k.topMatrix([glass.x + (narrow ? 6 : 7), glass.y + (two ? [11, 21.6][i] : 13 + size * 0.36)], 8, P, 'x')}" font-size="${n(size)}" font-weight="500" fill="${C.A}">${t}</text>`)
  }
  KEYS.forEach(([, name, split], i) => {
    const t = T0 + i * STEP
    play(`o${i}`, [[0, 'opacity:0'], [t, 'opacity:0'], [t + 0.02, 'opacity:1'], [t + STEP - 0.02, 'opacity:1'], [t + STEP, 'opacity:0'], [D, 'opacity:0']], 'opacity:0;')
    say(`o${i}`, narrow && split ? split : [name])
  })
  play('oe', [[0, 'opacity:1'], [T0 - 0.02, 'opacity:1'], [T0, 'opacity:0'], [tEnd, 'opacity:0'], [tEnd + 0.02, 'opacity:1'], [D, 'opacity:1']])
  say('oe', narrow ? ['my daily', 'stack'] : ['my daily stack'])

  // knob, with a mark that steps round once per key
  const kr = G.knob[1], kx = PW - M - G.knob[0], ky = 29, count = KEYS.length
  out.push(`<path d="${k.ring(kx, ky, kr + 4.5, 0, P, 44)}" fill="#0c0e11" stroke="#39424d" stroke-width=".8"/>`)
  out.push(solid(k.cylinder(kx, ky, kr + 1.5, 0, 3, P, 44), { top: '#171b21', l: '#252b33', r: '#101317' }))
  out.push(solid(k.cylinder(kx, ky, kr, 3, 16, P, 44, 1.2), { top: 'url(#cap)', l: '#39424d', r: '#161a20', edge: '#4a5461', bevel: '#66727f', inner: `<path d="${k.knurl(kx, ky, kr, 4, 17, 60, P)}" stroke="#0d1013" stroke-width=".8"/>` }))
  const mark = Array.from({ length: count + 1 }, (_, i) => { const a = ((-135 + (i / count) * 270) * Math.PI) / 180, m = at([kx + Math.sin(a) * kr * 0.68, ky - Math.cos(a) * kr * 0.68, 19]); return `transform:translate(${n(m[0])}px,${n(m[1])}px)` })
  play('kn', [[0, mark[0]], ...mark.slice(0, -1).flatMap((m, i) => [[T0 + i * STEP, m, 'ease-out'], [T0 + i * STEP + 0.2, mark[i + 1]]]), [tEnd + 0.4, mark[count], 'ease-in-out'], [D - 0.1, mark[0]], [D, mark[0]]], mark[0] + ';')
  out.push(`<g class="kn"><circle r="${narrow ? 2.4 : 3}" fill="${C.A}"/></g>`)

  // wells first, then caps from far to near
  const cells = KEYS.map(([slug], i) => ({ slug, i, x: M + (i % cols) * PITCH, y: STRIP + M + Math.floor(i / cols) * PITCH, t: T0 + i * STEP }))
  for (const { i, x, y, t } of cells) {
    const well = k.planOutline({ x: x + 0.6, y: y + 0.6, w: PITCH - 1.2, d: PITCH - 1.2, r: 6 }, 0, P, 5)
    play(`w${i}`, [[0, 'opacity:0'], [t, 'opacity:0'], [t + 0.09, 'opacity:.95', 'ease-out'], [t + 1.1, 'opacity:0'], [D, 'opacity:0']], 'opacity:0;')
    out.push(`<path d="${well}" fill="#0a0c0f" stroke="#333b45" stroke-width=".7"/><path class="w${i}" d="${well}" fill="${C.A}"/>`)
  }
  const down = `transform:translateY(${n(k.screenRise(6.5, P))}px)`
  cells.sort((a, b) => k.depthOf([a.x, a.y, 0], P) - k.depthOf([b.x, b.y, 0], P))
  for (const { slug, i, x, y, t } of cells) {
    const g = (PITCH - CAP) / 2, off = (CAP - TOP) / 2, hot = i === 0, z0 = 3.5, z1 = z0 + RISE
    const foot = { x: x + g, y: y + g, w: CAP, d: CAP, r: 5 }, top = { x: x + g + off, y: y + g + off - 1.4, w: TOP, d: TOP, r: 6 }
    play(`y${i}`, [[0, 'transform:none'], [t - 0.03, 'transform:none', 'ease-out'], [t + 0.07, down, 'ease-in'], [t + 0.15, down, 'cubic-bezier(.3,1.8,.5,1)'], [t + 0.42, 'transform:none'], [D, 'transform:none']])
    if (!hot) play(`i${i}`, [[0, 'fill:#dfe2e6'], [t, 'fill:#dfe2e6'], [t + 0.06, `fill:${C.A}`, 'ease-out'], [t + 1.5, 'fill:#dfe2e6'], [D, 'fill:#dfe2e6']])
    out.push(`<g class="y${i}">` + frustum(foot, top, z0, z1, P, hot ? { l: '#c98056', r: '#8f5636', top: 'url(#hot)', rim: '#ffd3ba' } : { l: '#3a424e', r: '#1a1e25', top: 'url(#key)', rim: '#59636f' }) +
      `<path d="${lid(k.insetPlan(top, 2.6), z1, P)}" fill="url(#${hot ? 'hotd' : 'dish'})"/>` +
      `<g transform="${k.topMatrix([top.x + TOP / 2, top.y + TOP / 2], z1, P, 'x')}"><g transform="scale(.8) translate(-12 -12)"><path class="i${i}" d="${icon(slug)}" fill="${hot ? '#22140c' : '#dfe2e6'}"/></g></g></g>`)
  }

  // the same stack in words, lit in step with the keys
  const T = G.list
  GROUPS.forEach(([label, rows], g) => {
    const [x0, y0] = T.at(g)
    out.push(`<text x="${x0}" y="${y0}" font-size="${T.head}" font-weight="650" fill="${C.text}">${label}</text>`)
    rows.forEach((row, r) => {
      let x = x0
      for (const i of row) {
        const t = T0 + i * STEP, name = KEYS[i][1]
        play(`e${i}`, [[0, `fill:${C.muted}`], [t, `fill:${C.muted}`], [t + 0.05, `fill:${C.A}`], [t + STEP, `fill:${C.A}`, 'ease-out'], [t + STEP + 0.7, `fill:${C.muted}`], [D, `fill:${C.muted}`]])
        out.push(`<text class="m e${i}" x="${n(x)}" y="${y0 + T.first + r * T.line}" font-size="${T.size}" fill="${C.muted}">${name}</text>`)
        x += name.length * T.size * 0.6 + T.gap
      }
    })
  })

  const g = (id, a, b) => `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`
  return frame({
    w: W, h: H, title: 'A 15-key macropad whose keycaps are Alec’s daily stack: React, TypeScript, JavaScript, HTML, CSS, Storybook, Ant Design, styled-components, Vitest, Jest, Testing Library, Node.js, PostgreSQL, MySQL and Docker', css: css.join(''), body: out.join(''),
    defs: `<radialGradient id="glow"><stop stop-color="${C.A}" stop-opacity=".34"/><stop offset=".55" stop-color="${C.A}" stop-opacity=".1"/><stop offset="1" stop-color="${C.A}" stop-opacity="0"/></radialGradient>` +
      g('deck', '#232932', '#161a20') + g('key', '#434c59', '#2a3039') + g('dish', '#2a3039', '#3a434f') + g('cap', '#4c5663', '#262c35') + g('hot', C.AL, C.A) + g('hotd', C.A, C.AL),
  })
}

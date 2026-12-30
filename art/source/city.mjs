import { C, kf, n, mix, frame } from './tokens.mjs'
import { k, solid } from './iso.mjs'

// The last 12 months of contributions as a city at night. A block is a month, a lot is a day, and height is that day's count.
// Every building is drawn from its own date, so yesterday's city looks the same tomorrow and only what changed moves.
const WIDE = {
  W: 840, H: 470, area: [840, 470], cols: 4, view: { pad: 17, azimuth: 47, elevation: 38 }, sky: 190, stars: 46, glow: [410, 190],
  label: { size: 7.6, strip: 11 },
  title: { x: 28, y: 366, size: 22, line: 26 }, legend: { x: 28, y: 414, size: 12.5, line: 17.5 }, stats: { x: 812, y: 414, size: 12.5, line: 17.5, anchor: 'end' },
}
const NARROW = {
  W: 360, H: 470, area: [360, 306], cols: 3, view: { pad: 13, azimuth: 45, elevation: 47 }, sky: 130, stars: 26, glow: [190, 150],
  label: { size: 12.5, strip: 16 },
  title: { x: 20, y: 330, size: 20, line: 24 }, legend: { x: 20, y: 377, size: 12, line: 17 }, stats: { x: 20, y: 419, size: 12, line: 17 },
}
const NAMES = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC']

// repeatable random numbers from any text
const dice = (text) => {
  let s = 2166136261
  for (const c of text) s = Math.imul(s ^ c.charCodeAt(0), 16777619) >>> 0
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}

export function summary(days) {
  const today = days.at(-1).date, [y, m] = today.split('-').map(Number)
  const months = Array.from({ length: 12 }, (_, i) => new Date(Date.UTC(y, m - 12 + i, 1)).toISOString().slice(0, 7)).map((id) => ({ id, name: NAMES[+id.slice(5) - 1], days: days.filter((d) => d.date.startsWith(id)) }))
  const all = months.flatMap((x) => x.days), best = all.reduce((a, d) => (d.count > a.count ? d : a))
  // the totals cover GitHub's whole year, so they match the calendar on the profile. The blocks are full months, so its oldest days can fall outside the city.
  return { today, months, best: best.count ? best : null, total: days.reduce((a, d) => a + d.count, 0), active: days.filter((d) => d.count).length }
}

export function city(days, { narrow = false } = {}) {
  const G = narrow ? NARROW : WIDE, { W, H, cols: COLS } = G, ROWS = 12 / COLS
  const { today, months, best, total, active } = summary(days)
  const U = 10, F = 7.6, ST = 15, EDGE = 3.5, Z = 1.4, BW = 7 * U + EDGE + G.label.strip, BD = 6 * U + EDGE * 2
  const TX = COLS * BW + (COLS - 1) * ST, TY = ROWS * BD + (ROWS - 1) * ST, ground = { x: -13, y: -13, w: TX + 26, d: TY + 26, r: 12 }
  const grow = best ? Math.min(8.6, 66 / Math.sqrt(best.count)) : 0, height = (c) => 5 + grow * Math.sqrt(c)

  // where everything stands, before the camera is chosen, so the tallest tower always fits
  const blocks = months.map(({ name, days: list }, m) => {
    const x = (m % COLS) * (BW + ST), y = Math.floor(m / COLS) * (BD + ST), first = list.length ? new Date(list[0].date + 'T12:00:00Z').getUTCDay() : 0
    const lots = list.map((d) => {
      const slot = +d.date.slice(8) - 1 + first, px = x + EDGE + (slot % 7) * U + (U - F) / 2, py = y + EDGE + Math.floor(slot / 7) * U + (U - F) / 2
      return { ...d, px, py, h: d.count ? height(d.count) : 0, now: d.date === today, best: d.date === best?.date }
    })
    return { m, name, x, y, lots, order: (m % COLS) + Math.floor(m / COLS) }
  })
  const CRANE = 42, tops = blocks.flatMap((b) => b.lots).map((d) => [d.px, d.py, Z + (d.now ? Math.max(CRANE, d.h + 12) + 4 : d.h + (d.best ? 24 : 3))])
  const P = k.fitProjection([...k.boxCorners(ground, -9, 0), ...tops], ...G.area, G.view), at = (p) => k.iso(p, P), xy = (p) => at(p).map(n).join(' ')
  const css = [], out = [], sky = dice('sky')

  for (let i = 0; i < G.stars; i++) out.push(`<circle cx="${n(sky() * W)}" cy="${n(sky() * G.sky)}" r="${n(0.4 + sky() * 0.7)}" fill="#fff" opacity="${n(0.15 + sky() * 0.45)}"/>`)
  const mid = at([TX / 2, TY / 2, 0])
  out.push(`<ellipse cx="${n(mid[0])}" cy="${n(mid[1])}" rx="${G.glow[0]}" ry="${G.glow[1]}" fill="url(#gl)"/>`)
  out.push(solid(k.slabOf(ground, -9, 9, P, 8), { top: '#0f1216', l: '#1b2027', r: '#0c0e12', edge: '#2a313a' }))

  // roads, then blocks, then cars: everything that stands up is drawn over them
  const lanes = [], road = (a, b) => out.push(`<path d="${k.lineOnTop(a, b, 0, P)}" stroke="#39424e" stroke-width=".9" stroke-dasharray="4 5"/>`)
  for (let c = 1; c < COLS; c++) { const x = c * BW + (c - 0.5) * ST; road([x, -8], [x, TY + 8]); lanes.push([[x - 3, -8], [x - 3, TY + 8]], [[x + 3, TY + 8], [x + 3, -8]]) }
  for (let r = 1; r < ROWS; r++) { const y = r * BD + (r - 0.5) * ST; road([-8, y], [TX + 8, y]); lanes.push([[-8, y + 3], [TX + 8, y + 3]], [[TX + 8, y - 3], [-8, y - 3]]) }
  for (const { x, y } of blocks) out.push(solid(k.slabOf({ x, y, w: BW, d: BD, r: 3 }, 0, Z, P, 3), { top: '#171b21', l: '#262c35', r: '#12151a', edge: '#2c333d', w: 0.5 }))
  const traffic = dice('traffic')
  lanes.forEach(([a, b], i) => {
    const p = at([...a, 0.6]), q = at([...b, 0.6]), dur = n(9 + traffic() * 8), away = q[1] < p[1], go = ([x, y]) => `transform:translate(${n(x)}px,${n(y)}px)`, f = traffic()
    css.push(`.v${i}{${go([p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f])};animation:v${i} ${dur}s linear ${n(-f * dur)}s infinite}@keyframes v${i}{from{${go(p)}}to{${go(q)}}}`)
    out.push(`<g class="v${i}"><g transform="rotate(${n((Math.atan2(q[1] - p[1], q[0] - p[0]) * 180) / Math.PI)})"><rect x="-13" y="-1.1" width="13" height="2.2" rx="1.1" fill="url(#${away ? 'tail' : 'head'})"/><circle r="1.5" fill="${away ? '#ff6a5a' : '#fff3d6'}"/></g></g>`)
  })

  // month names run up the right-hand kerb. If a tower in front would hide one, it slides along to where it can be read.
  const hulls = blocks.flatMap((b) => b.lots.filter((d) => d.h || d.now).map((d) => { const x1 = d.px + F, y1 = d.py + F, z1 = Z + (d.h || 1); return { m: b.m, pts: [[d.px, y1, Z], [x1, y1, Z], [x1, d.py, Z], [x1, d.py, z1], [d.px, d.py, z1], [d.px, y1, z1]].map(at) } }))
  const inside = ([px, py], pts) => { let sign = 0; for (let i = 0; i < pts.length; i++) { const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length], s = Math.sign((bx - ax) * (py - ay) - (by - ay) * (px - ax)); if (s && sign && s !== sign) return false; sign = s || sign } return true }
  const cap = G.label.size * 0.7, wordy = G.label.size * 0.6 * 3 + 2
  const labels = blocks.map(({ m, name, x, y }) => {
    const base = x + BW - (G.label.strip - cap) / 2, front = hulls.filter((h) => h.m !== m)
    const hidden = (s) => { let c = 0; for (let i = 0; i <= 12; i++) for (let j = 0; j <= 3; j++) if (front.some((h) => inside(at([base - (cap * j) / 3, y + BD - s - (wordy * i) / 12, Z]), h.pts))) c++; return c / 52 }
    const spots = Array.from({ length: Math.floor(BD - wordy - 6) }, (_, i) => 4 + i), shift = spots.find((s) => hidden(s) === 0) ?? spots.reduce((a, s) => (hidden(s) < hidden(a) ? s : a))
    out.push(`<text class="m" transform="${k.topMatrix([base, y + BD - shift], Z, P, 'y')}" font-size="${G.label.size}" font-weight="500" letter-spacing="1" fill="#99a0aa">${name}</text>`)
    return { name, shift, hidden: hidden(shift) }
  })

  // buildings, from the far corner to the near one
  const VH = n(k.screenRise(2.8, P)), VW = n(Math.hypot(...k.axisVector(P, [2, 0, 0])) * 0.92), TWINKLE = 7
  const box = (plan, z, h, c) => { const s = k.slabOf(plan, z, h, P, 0); return `<path d="${s.shades.findLast((d) => d)}" fill="${c.l}"/><path d="${s.shades.find((d) => d)}" fill="${c.r}"/><path d="${s.top}" fill="${c.top}"/>` }
  for (const { m, lots } of [...blocks].sort((a, b) => a.order - b.order)) {
    let g = ''
    for (const d of [...lots].sort((a, b) => k.depthOf([a.px, a.py, 0], P) - k.depthOf([b.px, b.py, 0], P))) {
      const { px, py, h } = d, roll = dice(d.date), plan = { x: px, y: py, w: F, d: F, r: 0 }
      if (!h && !d.now) { // a quiet day is a park
        g += `<path d="${k.planOutline({ x: px - 0.7, y: py - 0.7, w: F + 1.4, d: F + 1.4, r: 1 }, Z, P, 2)}" fill="#16231d"/>`
        if (roll() < 0.55) { const [bx, by] = at([px + 2 + roll() * 4, py + 2 + roll() * 4, Z]), s = (2 + roll() * 1.5) * (P.scale / 1.35); g += `<path d="M${n(bx)} ${n(by)}v${n(-s * 1.5)}" stroke="#2b3a31" stroke-width="1"/><circle cx="${n(bx)}" cy="${n(by - s * 2)}" r="${n(s)}" fill="${roll() < 0.5 ? '#2f4d3d' : '#26402f'}"/><circle cx="${n(bx - s * 0.3)}" cy="${n(by - s * 2.3)}" r="${n(s * 0.5)}" fill="#47705a"/>` }
      }
      if (h) {
        const t = Math.min(1, h / 55)
        g += box(plan, Z, h, d.best ? { top: C.AL, l: C.A, r: C.A1 } : { top: mix('#39424f', '#7b8796', t), l: mix('#222934', '#46505f', t), r: mix('#12161c', '#1d232b', t) })
        if (h > 27 && !d.best) g += box(k.insetPlan(plan, 2.2), Z + h, 2.4, { top: '#8a95a3', l: '#515c6b', r: '#262d37' })
        const lit = {}, tenants = [roll(), roll(), roll()].map((r) => Math.floor(r * TWINKLE)) // each floor belongs to one of three tenants
        for (const [corner, dir] of [[[px, py + F], [1, 0]], [[px + F, py + F], [0, -1]]]) for (let r = 0; r < Math.floor((h - 5) / 5); r++) for (const c of [0.25, 0.75]) {
          if (roll() < 0.3) continue
          ;(lit[tenants[Math.floor(roll() * 3)]] ??= []).push(`M${xy([corner[0] + dir[0] * F * c, corner[1] + dir[1] * F * c, Z + 3.4 + r * 5])}v-${VH}`)
        }
        for (const [i, w] of Object.entries(lit)) g += `<path class="g${i}" d="${w.join('')}" stroke="${d.best ? '#3a1d0e' : i % 3 ? C.A : '#ffe2b0'}"/>`
      }
      if (d.best) { const a = at([px + F / 2, py + F / 2, Z + h]), b = at([px + F / 2, py + F / 2, Z + h + 17]); g += `<path d="M${a.map(n).join(' ')}L${b.map(n).join(' ')}" stroke="${C.AL}" stroke-width="1.4"/><circle class="bk" cx="${n(b[0])}" cy="${n(b[1])}" r="2.6" fill="#fff"/><circle class="hb" cx="${n(b[0])}" cy="${n(b[1])}" r="9" fill="none" stroke="${C.A}"/>` }
      if (d.now) { // today is a building site
        const z = Math.max(CRANE, h + 12), cx = h ? px - 1 : px + F / 2, cy = h ? py - 1 : py + F / 2, p = (dx, dz) => xy([cx + dx, cy, Z + dz])
        g += h ? '' : `<path d="${k.planOutline({ x: px, y: py, w: F, d: F, r: 0.6 }, Z, P, 2)}" fill="#0f1216" stroke="${C.ochre}" stroke-width=".8" stroke-dasharray="2 1.5"/>`
        g += `<g stroke="${C.ochre}"><path d="M${p(0, 0)}L${p(0, z + 2)}M${p(-9, z)}L${p(22, z)}M${p(0, z + 2)}L${p(22, z)}M${p(0, z + 2)}L${p(-9, z)}" stroke-width="1.3"/><path d="M${p(15, z)}L${p(15, h ? h + 6 : z - 22)}" stroke-width=".7"/></g><circle class="bk" cx="${n(at([cx, cy, Z + z + 2])[0])}" cy="${n(at([cx, cy, Z + z + 2])[1])}" r="1.9" fill="#ff5a4d"/>`
      }
    }
    css.push(`.b${m}{animation:rise 30s linear ${n(m * 0.13 - 15)}s infinite}`)
    out.push(`<g class="b${m}" fill="none" stroke-width="${VW}">${g}</g>`)
  }
  // the picture opens on the finished city; 14 seconds later, and then every 30, it is torn down and rebuilt month by month
  css.push('@keyframes rise{0%{opacity:0;transform:translateY(26px);animation-timing-function:cubic-bezier(.2,.9,.3,1)}3%{opacity:1;transform:none}96%{opacity:1;transform:none;animation-timing-function:ease-in}98.3%,to{opacity:0;transform:translateY(14px)}}')
  for (let i = 0; i < TWINKLE; i++) css.push(`.g${i}{animation:tw ${n(7 + i * 2.3)}s steps(1) ${n(-i * 3.1)}s infinite}`)
  css.push('@keyframes tw{0%{opacity:.95}38%{opacity:.18}52%{opacity:.95}81%{opacity:.4}88%{opacity:.95}}.bk{animation:bk 1.6s ease-in-out infinite}@keyframes bk{50%{opacity:.15}}.hb{transform-box:fill-box;transform-origin:50% 50%;animation:hb 3.2s ease-out infinite}@keyframes hb{from{transform:scale(.2);opacity:.9}to{transform:scale(1.6);opacity:0}}')

  // words sit under the city, where no building can ever reach
  const write = (T, lines, extra = '') => lines.forEach(([text, fill], i) => out.push(`<text ${extra} x="${T.x}" y="${n(T.y + i * T.line)}" font-size="${T.size}"${T.anchor ? ` text-anchor="${T.anchor}"` : ''} fill="${fill}">${text}</text>`))
  write(G.title, [['My year,', C.text], ['built one day at a time', C.text]], 'font-weight="650"')
  write(G.legend, narrow ? [['height = contributions that day', C.muted], [`<tspan fill="#7ea58f">parks = quiet days</tspan><tspan dx="14" fill="${C.ochre}">crane = today</tspan>`, C.muted]] : [['height = contributions that day', C.muted], ['parks = quiet days', '#7ea58f'], ['crane = today', C.ochre]], 'class="m"')
  const month = best && NAMES[+best.date.slice(5, 7) - 1], day = best && `${+best.date.slice(8)} ${month[0]}${month.slice(1).toLowerCase()}`
  const count = `${total.toLocaleString('en-US')} contribution${total === 1 ? '' : 's'}`
  write(G.stats, [[count, C.text], [`${active} active day${active === 1 ? '' : 's'} in 12 months`, C.muted], ...(best ? [[`tallest: ${day}, ${best.count}`, C.A]] : [])], 'class="m"')

  const lg = (id, col, o) => `<linearGradient id="${id}"><stop stop-color="${col}" stop-opacity="0"/><stop offset="1" stop-color="${col}" stop-opacity="${o}"/></linearGradient>`
  const svg = frame({ w: W, h: H, title: `The last 12 months as a city at night: ${count} on ${active} days, and each building is one day`, css: css.join(''), body: out.join(''), fill: 'url(#sky)',
    defs: `<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#07090d"/><stop offset="1" stop-color="#131823"/></linearGradient><radialGradient id="gl"><stop stop-color="${C.A}" stop-opacity=".2"/><stop offset="1" stop-color="${C.A}" stop-opacity="0"/></radialGradient>${lg('head', '#fff3d6', 0.7)}${lg('tail', '#ff5a4d', 0.7)}` })
  return Object.assign(new String(svg), { labels, hulls, project: at, ground, layout: G })
}

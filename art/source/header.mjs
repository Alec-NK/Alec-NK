import { C, mix, n, frame } from './tokens.mjs'

// The name, set in one variable font. Each letter gains weight as the pointer comes near and thins out after it leaves.
// The spacing gives way to the heavier letters, so both ends of the name stay on the line below.

// Letter widths at weights 100, 200 ... 1000, in thousandths of the font size. A different name needs its own rows,
// and its letters in fonts/dm-sans-name.woff2.
const WIDTH = {
  A: [596, 625, 653, 664, 678, 695, 709, 713, 722, 740], l: [161, 187, 212, 223, 237, 254, 267, 271, 280, 298],
  e: [526, 543, 560, 568, 579, 592, 602, 605, 612, 626], c: [528, 546, 563, 572, 583, 597, 607, 611, 618, 632],
  N: [630, 657, 684, 691, 703, 719, 730, 734, 742, 758], a: [480, 506, 531, 544, 557, 573, 586, 590, 598, 615],
  k: [405, 445, 485, 504, 527, 556, 578, 585, 600, 630], m: [824, 852, 879, 891, 907, 926, 941, 946, 955, 976],
  u: [513, 538, 563, 573, 587, 604, 616, 621, 629, 647], r: [316, 339, 361, 370, 382, 398, 409, 413, 421, 437],
  ' ': [226, 251, 275, 266, 256, 244, 236, 233, 227, 214],
}
// the empty space the font keeps before the first letter and after the last one
const BEFORE = { A: [33, 33, 33, 30, 28, 25, 22, 22, 20, 17], N: [77, 78, 78, 75, 73, 71, 69, 69, 67, 65] }
const AFTER = { a: [58, 60, 61, 60, 60, 60, 60, 60, 60, 60] }
const TIGHT = -45, PAIRS = { 'c ': -50, Al: 6, ka: 23, ra: 14 } // spacing of all letters, and of pairs that need more or less
const THIN = 170, HEAVY = 1000
const at = (row, weight) => { const i = Math.min(8, Math.floor(weight / 100) - 1); return row[i] + (row[i + 1] - row[i]) * (weight / 100 - 1 - i) }

const D = 11, FPS = 60, TAU = Math.PI * 2 // one loop, in seconds
const ROLE = 'Full-stack developer with a front-end focus', TOOLS = 'React, TypeScript, Node.js'
const WIDE = {
  W: 840, H: 270, L: 42, size: 128, lines: [{ text: 'Alec Nakamura', y: 140, full: true }], reach: 96, flat: 0.7, open: 2.35, cursor: 1.35,
  path: (a) => [406 - Math.cos(a) * 346, 106 + Math.sin(a * 2 + 0.4) * 34], // back and forth, bobbing up and down
  rule: 190, small: (L, R) => [[L, 229, 20.5, ROLE], [R, 229, 20.5, TOOLS, 'end']],
}
const NARROW = {
  W: 360, H: 258, L: 20, size: 78, lines: [{ text: 'Alec', y: 82 }, { text: 'Nakamura', y: 156, full: true }], reach: 56, flat: 1, open: 1.6, cursor: 1.1,
  path: (a) => [180 - Math.cos(a) * 148, 93 - Math.sin(a + 0.5) * 40], // out over the first line, home over the second
  rule: 184, small: (L) => [[L, 212, 15.5, ROLE], [L, 235, 15.5, TOOLS]],
}

// fewest straight pieces that stay close to every sample
const thin = (s) => {
  if (s.length < 3) return s
  const [t0, x0, w0] = s[0], [t1, x1, w1] = s.at(-1); let worst = 0, cut = 0
  s.forEach(([t, x, w], i) => { const f = (t - t0) / (t1 - t0), off = Math.max(Math.abs(x - x0 - (x1 - x0) * f), Math.abs(w - w0 - (w1 - w0) * f) / 14); if (off > worst) { worst = off; cut = i } })
  return worst < 0.35 ? [s[0], s.at(-1)] : [...thin(s.slice(0, cut + 1)).slice(0, -1), ...thin(s.slice(cut))]
}

export function header({ narrow = false } = {}) {
  const { W, H, L, size, lines, reach, flat, open, cursor, path, rule, small } = narrow ? NARROW : WIDE, R = W - L, em = size / 1000
  const css = ['text{text-rendering:geometricPrecision}'], body = [], shifts = []
  const play = (name, stops) => css.push(`.${name}{animation:${name} ${D}s linear -${open}s infinite}@keyframes ${name}{${stops.map(([t, v]) => `${+((t / D) * 100).toFixed(3)}%{${v}}`).join('')}}`)

  const letters = lines.flatMap(({ text }, line) => [...text].map((ch) => ({ ch, line, weight: THIN, track: [] })))
  const place = () => lines.forEach(({ text, full }, line) => {
    const row = letters.filter((l) => l.line === line), first = row[0], last = row.at(-1)
    row.forEach((l, i) => { l.w = (at(WIDTH[l.ch], l.weight) + (l === last ? 0 : TIGHT + (PAIRS[l.ch + text[i + 1]] ?? 0))) * em })
    let x = L - at(BEFORE[first.ch], first.weight) * em
    const give = full ? (R + at(AFTER[last.ch], last.weight) * em - x - row.reduce((s, l) => s + l.w, 0)) / (row.length - 1) : 0
    if (full) shifts.push(give)
    for (const l of row) { l.x = x; x += l.w + give }
  })
  place()
  // the first loop only warms up, so the start already carries the wake of the end
  for (let f = 0; f <= 2 * D * FPS; f++) {
    const [px, py] = path(((f / FPS / D) % 1) * TAU)
    for (const l of letters) {
      const dx = px - l.x - l.w / 2, dy = (py - lines[l.line].y + size * 0.33) * flat, near = Math.exp(-(dx * dx + dy * dy) / (1.24 * reach * reach))
      l.weight += (THIN + (HEAVY - THIN) * near - l.weight) * (1 - Math.exp(-7.5 / FPS))
    }
    place()
    if (f >= D * FPS) for (const l of letters) l.track.push([f / FPS - D, l.x, l.weight])
  }
  if (Math.max(...shifts.map(Math.abs)) > size * 0.035) throw new Error(`The name does not fit: letters move ${n(Math.min(...shifts))} to ${n(Math.max(...shifts))}px from their natural spacing. Change size.`)

  const look = (x, weight) => `transform:translateX(${n(x)}px);font-weight:${Math.round(weight)};fill:${mix('#e9eaec', C.A, Math.min(1, ((weight - THIN) / (HEAVY - THIN)) * 1.15))}`
  letters.forEach(({ ch, line, track }, i) => {
    if (ch === ' ') return
    play(`n${i}`, thin(track).map(([t, x, weight]) => [t, look(x, weight)]))
    body.push(`<text class="n${i}" y="${lines[line].y}" font-size="${size}" style="${look(...track[Math.round(open * FPS)].slice(1))}">${ch}</text>`)
  })
  body.push(`<path d="M${L} ${rule}H${R}" stroke="${C.line}"/>`, ...small(L, R).map(([x, y, s, text, end]) => `<text x="${x}" y="${y}" font-size="${s}" fill="${C.muted}"${end ? ' text-anchor="end"' : ''}>${text}</text>`))

  const spot = (t) => { const [x, y] = path((t / D) * TAU); return `transform:translate(${n(x)}px,${n(y)}px)` }
  play('pt', Array.from({ length: 89 }, (_, i) => [(i / 88) * D, spot((i / 88) * D)]))
  body.push(`<g class="pt" style="${spot(open)}"><path transform="scale(${cursor})" d="M0 0v16.6l3.9-3.5 2.7 6.2 3-1.3-2.7-6.1h5.5z" fill="#fff" stroke="${C.bg}" stroke-width="1.3" stroke-linejoin="round"/></g>`)
  return frame({ w: W, h: H, title: `Alec Nakamura. ${ROLE}. ${TOOLS}.`, css: css.join(''), body: body.join(''), sans: 'dm-sans-name.woff2' })
}

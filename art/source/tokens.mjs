// Shared colours and helpers. Change ACCENT and rebuild to recolour every picture.
import { readFileSync } from 'node:fs'

export const ACCENT = '#ffa675'
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
export const mix = (a, b, t) => { const x = rgb(a), y = rgb(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('') }

const bg = '#0b0d10'
export const C = {
  bg, panel: '#0f1216', line: '#242a32', text: '#f5f5f5', muted: '#b9b8ba', dim: '#7e828a',
  sage: '#97bfae', ochre: '#e8b65c', slate: '#7fa3c9',
  A: ACCENT, A1: mix(bg, ACCENT, 0.66), A2: mix(bg, ACCENT, 0.24), AL: mix('#ffffff', ACCENT, 0.62),
}

export const n = (v) => +(+v).toFixed(1)
export const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

// keyframes from [seconds, css, easing to the next stop?]
export const kf = (name, dur, stops) =>
  `@keyframes ${name}{${stops.map(([t, css, ease]) => `${+((t / dur) * 100).toFixed(3)}%{${css}${ease ? `;animation-timing-function:${ease}` : ''}}`).join('')}}`

// Fonts travel inside each picture (GitHub blocks outside files). They hold only the letters used here:
// for new letters, subset DM Sans and IBM Plex Mono again. The header has its own DM Sans, with every weight from 100 to 1000.
const face = (family, weight, file) => `@font-face{font-family:${family};font-weight:${weight};src:url(data:font/woff2;base64,${readFileSync(new URL(`./fonts/${file}`, import.meta.url)).toString('base64')}) format("woff2")}`
const fontCss = (svg, sans = 'dm-sans-latin.woff2') => {
  const tags = [...svg.matchAll(/<text([^>]*)>/g)].map((m) => m[1]), mono = tags.filter((t) => /class="m/.test(t))
  return (tags.length > mono.length ? face('D', '100 1000', sans) : '') +
    (mono.some((t) => !/font-weight="500"/.test(t)) ? face('M', 400, 'ibm-plex-mono-latin.woff2') : '') +
    (mono.some((t) => /font-weight="500"/.test(t)) ? face('M', 500, 'ibm-plex-mono-medium-latin.woff2') : '')
}

// the rounded dark card every picture sits on
export const frame = ({ w, h, title, css = '', defs = '', body, fill = C.bg, sans }) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${title}"><title>${title}</title>` +
  `<style>${fontCss(body, sans)}text{font-family:D,system-ui,sans-serif}.m{font-family:M,ui-monospace,monospace}${css}@media (prefers-reduced-motion:reduce){*{animation:none!important}}</style>` +
  `<defs>${defs}<clipPath id="card"><rect width="${w}" height="${h}" rx="14"/></clipPath></defs>` +
  `<g clip-path="url(#card)"><rect width="${w}" height="${h}" fill="${fill}"/>${body}</g>` +
  `<rect x=".5" y=".5" width="${w - 1}" height="${h - 1}" rx="13.5" fill="none" stroke="#1f242b"/></svg>`

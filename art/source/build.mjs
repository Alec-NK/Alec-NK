// Draws the profile pictures into art/, each in a wide version and a narrow one for phones and tablets.
//   node build.mjs          every picture
//   node build.mjs city     only the city, which is what the daily Action runs
import { readFileSync, writeFileSync } from 'node:fs'
import { header } from './header.mjs'
import { stack } from './stack.mjs'
import { city } from './city.mjs'
import { contributions } from './contributions.mjs'

const { DAYS, LOGIN, GITHUB_TOKEN } = process.env, only = process.argv[2]
const pictures = { header, stack, city }
if (only && !pictures[only]) throw new Error(`Unknown picture "${only}". Choose from: ${Object.keys(pictures).join(', ')}`)

const files = []
for (const name of only ? [only] : Object.keys(pictures)) {
  const args = name === 'city' ? [DAYS ? JSON.parse(readFileSync(DAYS, 'utf8')) : await contributions(LOGIN, GITHUB_TOKEN)] : []
  for (const narrow of [false, true]) files.push([`${name}${narrow ? '-narrow' : ''}.svg`, `${pictures[name](...args, { narrow })}`])
}
// written only once everything is drawn, so a failed run leaves the old pictures in place
for (const [file, svg] of files) { writeFileSync(new URL(`../${file}`, import.meta.url), svg); console.log(file, `${(svg.length / 1024).toFixed(0)} KB`) }

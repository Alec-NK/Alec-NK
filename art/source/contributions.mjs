// The contribution calendar that visitors see on the profile: [{ date: '2026-12-29', count: 3 }, ...]
// It is read from the public page, because GitHub's API counts some days differently and the city stands right above that page's total.
// The API is the backup, for example after a redesign of the page. Its numbers are slightly different, but the city keeps growing.
const QUERY = 'query ($login: String!) { user(login: $login) { contributionsCollection { contributionCalendar { weeks { contributionDays { date contributionCount } } } } } }'
const TRIES = 3, PAUSE = 5000

const read = async (url, options) => {
  const res = await fetch(url, { signal: AbortSignal.timeout(20000), ...options })
  if (!res.ok) throw new Error(`GitHub answered ${res.status} ${res.statusText}`)
  return res
}
const wholeYear = (days) => { if (days.length < 360) throw new Error(`GitHub returned only ${days.length} days`); return days }

async function fromPage(login) {
  const html = await (await read(`https://github.com/users/${login}/contributions`)).text(), number = (text) => (text === 'No' ? 0 : +text.replaceAll(',', ''))
  const labels = new Map([...html.matchAll(/<tool-tip[^>]* for="([^"]+)"[^>]*>\s*(No|[\d,]+) contribution/g)].map(([, id, count]) => [id, number(count)]))
  const days = [...html.matchAll(/<td[^>]* data-date="([\d-]+)"[^>]*>/g)].map(([cell, date]) => ({ date, count: labels.get(cell.match(/ id="([^"]+)"/)?.[1]) })).sort((a, b) => (a.date < b.date ? -1 : 1))
  const total = number(html.match(/([\d,]+)\s+contributions?\s+in the last year/)?.[1] ?? ''), sum = days.reduce((a, d) => a + d.count, 0)
  if (sum !== total) throw new Error(`its days add up to ${sum}, but it says ${total}`)
  return wholeYear(days)
}

async function fromApi(login, token) {
  if (!token) throw new Error('GITHUB_TOKEN is needed to read contributions from the API')
  const { data, errors } = await (await read('https://api.github.com/graphql', { method: 'POST', headers: { authorization: `bearer ${token}`, 'content-type': 'application/json' }, body: JSON.stringify({ query: QUERY, variables: { login } }) })).json()
  if (errors?.length) throw new Error(errors[0].message)
  return wholeYear(data.user.contributionsCollection.contributionCalendar.weeks.flatMap((w) => w.contributionDays).map((d) => ({ date: d.date, count: d.contributionCount })))
}

export async function contributions(login, token) {
  if (!login) throw new Error('LOGIN is needed to read contributions. To draw from a saved file instead, set DAYS=days.json')
  for (let i = 1; i <= TRIES; i++) {
    try { return await fromPage(login) } catch (e) { console.log(`Reading the public calendar, try ${i} of ${TRIES}: ${e.message}`) }
    if (i < TRIES) await new Promise((done) => setTimeout(done, PAUSE))
  }
  console.log('Using the API instead')
  return fromApi(login, token)
}

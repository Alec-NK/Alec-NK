// The public contribution calendar, the same one GitHub shows on the profile: [{ date: '2026-12-29', count: 3 }, ...]
const QUERY = 'query ($login: String!) { user(login: $login) { contributionsCollection { contributionCalendar { weeks { contributionDays { date contributionCount } } } } } }'

export async function contributions(login, token) {
  if (!login || !token) throw new Error('LOGIN and GITHUB_TOKEN are needed to read contributions. To draw from a saved file instead, set DAYS=days.json')
  const res = await fetch('https://api.github.com/graphql', { method: 'POST', headers: { authorization: `bearer ${token}`, 'content-type': 'application/json' }, body: JSON.stringify({ query: QUERY, variables: { login } }) })
  if (!res.ok) throw new Error(`GitHub answered ${res.status} ${res.statusText}`)
  const { data, errors } = await res.json()
  if (errors?.length) throw new Error(errors[0].message)
  const days = data.user.contributionsCollection.contributionCalendar.weeks.flatMap((w) => w.contributionDays).map((d) => ({ date: d.date, count: d.contributionCount }))
  if (days.length < 360) throw new Error(`GitHub returned only ${days.length} days, so the old picture stays`)
  return days
}

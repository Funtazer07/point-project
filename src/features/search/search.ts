import citiesData from '../../data/cities.json'

export type City = { name: string; code: string; country: string }

export type Trip = { from: City; to: City }

export type Resolution =
  { status: 'found'; city: City } | { status: 'unknown' } | { status: 'ambiguous' }

const MAX_SUGGESTIONS = 8

export const allCities: City[] = citiesData

export function cityLabel(city: City): string {
  return `${city.name}, ${city.country}`
}

/** Lower case, no accents, single spaces: "Málaga " and "malaga" are the same. */
export function normalise(text: string): string {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim().replace(/\s+/g, ' ')
}

function matchRank(query: string, city: City): number | null {
  const name = normalise(city.name)
  if (query.length === 3 && city.code.toLowerCase() === query) return 0
  if (name.startsWith(query)) return 1
  if (name.split(/[\s-]/).some((word) => word.startsWith(query))) return 2
  // Assumption: a match in the middle of a name only helps from 3 letters on.
  if (query.length >= 3 && name.includes(query)) return 3
  return null
}

export function searchCities(text: string, cities: City[] = allCities): City[] {
  const query = normalise(text)
  if (!query) return []

  const ranked: { city: City; rank: number }[] = []
  for (const city of cities) {
    const rank = matchRank(query, city)
    if (rank !== null) ranked.push({ city, rank })
  }
  // The list is sorted by name, and a stable sort keeps that order inside a rank.
  ranked.sort((a, b) => a.rank - b.rank)
  return ranked.slice(0, MAX_SUGGESTIONS).map((item) => item.city)
}

/** Turns typed text into one city, for people who type a whole name and do not pick from the list. */
export function resolveCity(text: string, cities: City[] = allCities): Resolution {
  const query = normalise(text)
  if (!query) return { status: 'unknown' }

  const byLabel = cities.filter((city) => normalise(cityLabel(city)) === query)
  if (byLabel.length === 1) return { status: 'found', city: byLabel[0] }

  const matches = cities.filter(
    (city) => normalise(city.name) === query || city.code.toLowerCase() === query,
  )
  if (matches.length === 1) return { status: 'found', city: matches[0] }
  return { status: matches.length > 1 ? 'ambiguous' : 'unknown' }
}

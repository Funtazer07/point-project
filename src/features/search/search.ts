import citiesData from '../../data/cities.json'
import type { Dates } from './dates.ts'

export type City = { name: string; code: string; country: string }

export type Airport = { name: string; code: string; cityCode: string; lat: number; lon: number }

/** A person's start: the home city and the airports they are willing to fly from. */
export type Person = { city: City; airports: Airport[] }

export type Trip = { from: Person; to: Person; dates: Dates }

export type Resolution<T> =
  { status: 'found'; item: T } | { status: 'unknown' } | { status: 'ambiguous' }

type Place = { name: string; code: string }

const MAX_SUGGESTIONS = 8

export const allCities: City[] = citiesData

export function cityLabel(city: City): string {
  return `${city.name}, ${city.country}`
}

/** Lower case, no accents, single spaces: "Málaga " and "malaga" are the same. */
export function normalise(text: string): string {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim().replace(/\s+/g, ' ')
}

function matchRank(query: string, place: Place): number | null {
  const name = normalise(place.name)
  if (query.length === 3 && place.code.toLowerCase() === query) return 0
  if (name.startsWith(query)) return 1
  if (name.split(/[\s-]/).some((word) => word.startsWith(query))) return 2
  // Assumption: a match in the middle of a name only helps from 3 letters on.
  if (query.length >= 3 && name.includes(query)) return 3
  return null
}

/** Cities and airports are both found by name or by their 3-letter code. */
export function searchPlaces<T extends Place>(text: string, places: T[]): T[] {
  const query = normalise(text)
  if (!query) return []

  const ranked: { place: T; rank: number }[] = []
  for (const place of places) {
    const rank = matchRank(query, place)
    if (rank !== null) ranked.push({ place, rank })
  }
  // The lists are sorted by name, and a stable sort keeps that order inside a rank.
  ranked.sort((a, b) => a.rank - b.rank)
  return ranked.slice(0, MAX_SUGGESTIONS).map((item) => item.place)
}

/** Turns typed text into one place, for people who type a whole name and do not pick from the list. */
export function resolvePlace<T extends Place>(
  text: string,
  places: T[],
  label: (place: T) => string,
): Resolution<T> {
  const query = normalise(text)
  if (!query) return { status: 'unknown' }

  const byLabel = places.filter((place) => normalise(label(place)) === query)
  if (byLabel.length === 1) return { status: 'found', item: byLabel[0] }

  const matches = places.filter(
    (place) => normalise(place.name) === query || place.code.toLowerCase() === query,
  )
  if (matches.length === 1) return { status: 'found', item: matches[0] }
  return { status: matches.length > 1 ? 'ambiguous' : 'unknown' }
}

export function searchCities(text: string, cities: City[] = allCities): City[] {
  return searchPlaces(text, cities)
}

export function resolveCity(text: string, cities: City[] = allCities): Resolution<City> {
  return resolvePlace(text, cities, cityLabel)
}

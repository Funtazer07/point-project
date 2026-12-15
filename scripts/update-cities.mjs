// Rebuilds src/data/cities.json from the public Travelpayouts reference data.
// Keeps only cities with an airport you can book, and only the fields the app shows.
import { writeFile } from 'node:fs/promises'

const BASE = 'https://api.travelpayouts.com/data/en'
const OUTPUT = new URL('../src/data/cities.json', import.meta.url)

async function load(name) {
  const response = await fetch(`${BASE}/${name}.json`)
  if (!response.ok) throw new Error(`${name}.json answered ${response.status}`)
  return response.json()
}

const [cities, countries] = await Promise.all([load('cities'), load('countries')])
const countryNames = new Map(countries.map((country) => [country.code, country.name]))

const kept = cities
  .filter((city) => city.has_flightable_airport && city.name)
  .map((city) => ({
    name: city.name,
    code: city.code,
    country: countryNames.get(city.country_code) ?? city.country_code,
  }))
  .sort((a, b) => a.name.localeCompare(b.name) || a.code.localeCompare(b.code))

await writeFile(OUTPUT, JSON.stringify(kept))
console.log(`Wrote ${kept.length} cities`)

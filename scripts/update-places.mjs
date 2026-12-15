// Rebuilds src/data/cities.json and src/data/airports.json from the public Travelpayouts reference data.
// Keeps only places you can fly from or to, and only the fields the app shows.
import { writeFile } from 'node:fs/promises'

const BASE = 'https://api.travelpayouts.com/data/en'

async function load(name) {
  const response = await fetch(`${BASE}/${name}.json`)
  if (!response.ok) throw new Error(`${name}.json answered ${response.status}`)
  return response.json()
}

async function save(name, rows) {
  await writeFile(new URL(`../src/data/${name}.json`, import.meta.url), JSON.stringify(rows))
  console.log(`Wrote ${rows.length} rows to ${name}.json`)
}

const [cities, countries, airports] = await Promise.all([
  load('cities'),
  load('countries'),
  load('airports'),
])
const countryNames = new Map(countries.map((country) => [country.code, country.name]))
const byName = (a, b) => a.name.localeCompare(b.name) || a.code.localeCompare(b.code)

await save(
  'cities',
  cities
    .filter((city) => city.has_flightable_airport && city.name)
    .map((city) => ({
      name: city.name,
      code: city.code,
      country: countryNames.get(city.country_code) ?? city.country_code,
    }))
    .sort(byName),
)

// The airport list also holds railway and bus stations, harbours and heliports. Only airports stay.
await save(
  'airports',
  airports
    .filter(
      (airport) => airport.iata_type === 'airport' && airport.flightable && airport.coordinates,
    )
    .map((airport) => ({
      name: airport.name,
      code: airport.code,
      cityCode: airport.city_code,
      lat: Math.round(airport.coordinates.lat * 100) / 100,
      lon: Math.round(airport.coordinates.lon * 100) / 100,
    }))
    .sort(byName),
)

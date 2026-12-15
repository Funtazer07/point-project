import airportData from '../../data/airports.json'
import { resolvePlace, searchPlaces, type Airport, type City, type Resolution } from './search.ts'

export const allAirports: Airport[] = airportData

export type NearbyAirport = { airport: Airport; distanceKm: number }

// Assumption: an airport within 150 km of the home airport is worth suggesting.
export const NEARBY_KM = 150

export function airportLabel(airport: Airport): string {
  return `${airport.name} (${airport.code})`
}

/** "Warsaw-Modlin Airport (WMI)", or the bare code when the airport is not in the list. */
export function airportLabelByCode(code: string): string {
  const airport = allAirports.find((item) => item.code === code)
  return airport ? airportLabel(airport) : code
}

export function distanceKm(a: Airport, b: Airport): number {
  const radius = 6371
  const toRadians = (degrees: number) => (degrees * Math.PI) / 180
  const dLat = toRadians(b.lat - a.lat)
  const dLon = toRadians(b.lon - a.lon)
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(a.lat)) * Math.cos(toRadians(b.lat)) * Math.sin(dLon / 2) ** 2
  return 2 * radius * Math.asin(Math.sqrt(h))
}

/** The airports of the city itself, for example LHR, LGW and STN for London. */
export function airportsOfCity(city: City, airports: Airport[]): Airport[] {
  return airports.filter((airport) => airport.cityCode === city.code)
}

/** Airports of other cities near the home airports, nearest first. Nothing is ticked for them. */
export function nearbyAirports(home: Airport[], airports: Airport[]): NearbyAirport[] {
  const homeCodes = new Set(home.map((airport) => airport.code))
  const nearby: NearbyAirport[] = []
  for (const airport of airports) {
    if (homeCodes.has(airport.code)) continue
    const distance = Math.min(...home.map((homeAirport) => distanceKm(homeAirport, airport)))
    if (distance <= NEARBY_KM) nearby.push({ airport, distanceKm: Math.round(distance) })
  }
  return nearby.sort((a, b) => a.distanceKm - b.distanceKm)
}

export function searchAirports(text: string, airports: Airport[]): Airport[] {
  return searchPlaces(text, airports)
}

export function resolveAirport(text: string, airports: Airport[]): Resolution<Airport> {
  return resolvePlace(text, airports, airportLabel)
}

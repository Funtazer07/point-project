import { useState } from 'react'
import type { Trip } from '../search/search.ts'
import CityRow from './CityRow.tsx'
import { MAX_CITIES } from './results.ts'
import { useResults } from './useResults.ts'
import './results.css'

type ResultsScreenProps = { trip: Trip; today?: Date }

export default function ResultsScreen({ trip, today }: ResultsScreenProps) {
  const [now] = useState(() => today ?? new Date())
  const { cities, isLoading, error } = useResults(trip)
  const names: [string, string] = [trip.from.city.name, trip.to.city.name]

  return (
    <section aria-labelledby="results-heading">
      <h2 id="results-heading">Cities where you can meet</h2>
      {isLoading && <p role="status">Looking for prices…</p>}
      {error && <p role="alert">{error}</p>}
      {!isLoading && !error && cities.length === 0 && (
        <p role="status">We found no recent prices for these dates. Try another month.</p>
      )}
      {cities.length > 0 && (
        <>
          <p>
            Up to {MAX_CITIES} cities. The fairest trips come first: the smallest difference in
            travel time, then the lowest total price.
          </p>
          <ol className="results-list">
            {cities.map((city) => (
              <CityRow key={city.code} city={city} names={names} today={now} />
            ))}
          </ol>
          <p className="note">
            These are fares other people found in the last days, not live prices. The booking site
            shows the real price.
          </p>
        </>
      )}
    </section>
  )
}

import { useRef, useState } from 'react'
import type { Trip } from '../search/search.ts'
import CityRow from './CityRow.tsx'
import { EURO_PER_HOUR, MAX_CITIES } from './results.ts'
import TripScreen from './TripScreen.tsx'
import { useResults } from './useResults.ts'
import './results.css'

type ResultsScreenProps = {
  trip: Trip
  today?: Date
  isDemo?: boolean
  onUseDemo?: () => void
}

export default function ResultsScreen({ trip, today, isDemo, onUseDemo }: ResultsScreenProps) {
  const [now] = useState(() => today ?? new Date())
  const { cities, isLoading, error } = useResults(trip, isDemo)
  const [openCode, setOpenCode] = useState<string | null>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const names: [string, string] = [trip.from.city.name, trip.to.city.name]
  const openCity = cities.find((city) => city.code === openCode)

  if (openCity) {
    return (
      <TripScreen
        city={openCity}
        names={names}
        today={now}
        onBack={() => {
          setOpenCode(null)
          setTimeout(() => heading.current?.focus())
        }}
      />
    )
  }

  return (
    <section aria-labelledby="results-heading">
      <h2 id="results-heading" ref={heading} tabIndex={-1}>
        Cities where you can meet
      </h2>
      {isLoading && <p role="status">Looking for prices…</p>}
      {error && (
        <>
          <p role="alert">{error}</p>
          {onUseDemo && (
            <button type="button" onClick={onUseDemo}>
              Use the saved demo prices
            </button>
          )}
        </>
      )}
      {!isLoading && !error && cities.length === 0 && (
        <p role="status">
          {isDemo
            ? 'The demo has no saved prices for these airports and months. Try Eindhoven in January 2027.'
            : 'We found no recent prices for these dates. Try another month.'}
        </p>
      )}
      {cities.length > 0 && (
        <>
          <p>
            Up to {MAX_CITIES} cities. Each trip costs its fare plus €{EURO_PER_HOUR} for every hour
            of travel. The best trips come first: the lowest cost for both of you, where a big
            difference between you counts against the city.
          </p>
          <ol className="results-list">
            {cities.map((city) => (
              <CityRow
                key={city.code}
                city={city}
                names={names}
                today={now}
                onOpen={() => setOpenCode(city.code)}
              />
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

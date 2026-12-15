import { useEffect, useRef, useState } from 'react'
import DemoBanner from './features/results/DemoBanner.tsx'
import { isDemoRequested } from './features/results/demo.ts'
import ResultsScreen from './features/results/ResultsScreen.tsx'
import SearchScreen from './features/search/SearchScreen.tsx'
import { describeDates } from './features/search/dates.ts'
import type { Person, Trip } from './features/search/search.ts'

function AirportList({ person }: { person: Person }) {
  const codes = person.airports.map((airport) => airport.code).join(', ')
  return (
    <li>
      {person.city.name}: {codes}
    </li>
  )
}

function App() {
  const [trip, setTrip] = useState<Trip | null>(null)
  const [lastTrip, setLastTrip] = useState<Trip | undefined>(undefined)
  const [isDemo, setIsDemo] = useState(() => isDemoRequested(window.location.search))
  const summary = useRef<HTMLParagraphElement>(null)

  useEffect(() => {
    if (trip) summary.current?.focus()
  }, [trip])

  function search(next: Trip) {
    setTrip(next)
    setLastTrip(next)
  }

  return (
    <main className="page">
      <h1>Point</h1>
      <p>Find a fair city and dates to meet, when you live in different cities.</p>
      {isDemo && <DemoBanner onLeave={() => setIsDemo(false)} />}
      {trip ? (
        <>
          <p ref={summary} tabIndex={-1}>
            Starting from {trip.from.city.name} and {trip.to.city.name}. Flying from these airports:
          </p>
          <ul>
            <AirportList person={trip.from} />
            <AirportList person={trip.to} />
          </ul>
          <p>When: {describeDates(trip.dates)}.</p>
          <button type="button" onClick={() => setTrip(null)}>
            Change the search
          </button>
          <ResultsScreen trip={trip} isDemo={isDemo} onUseDemo={() => setIsDemo(true)} />
        </>
      ) : (
        <SearchScreen
          onSearch={search}
          hasFocusOnStart={lastTrip !== undefined}
          initial={lastTrip}
        />
      )}
    </main>
  )
}

export default App

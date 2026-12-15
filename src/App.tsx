import { useEffect, useRef, useState } from 'react'
import SearchScreen from './features/search/SearchScreen.tsx'
import type { Trip } from './features/search/search.ts'

function App() {
  const [trip, setTrip] = useState<Trip | null>(null)
  const [hasSearched, setHasSearched] = useState(false)
  const summary = useRef<HTMLParagraphElement>(null)

  useEffect(() => {
    if (trip) summary.current?.focus()
  }, [trip])

  function search(next: Trip) {
    setTrip(next)
    setHasSearched(true)
  }

  return (
    <main className="page">
      <h1>Point</h1>
      <p>Find a fair city and dates to meet, when you live in different cities.</p>
      {trip ? (
        <>
          <p ref={summary} tabIndex={-1}>
            Starting from {trip.from.name} ({trip.from.code}) and {trip.to.name} ({trip.to.code}).
          </p>
          <p className="note">The dates and the cities to meet come next.</p>
          <button type="button" onClick={() => setTrip(null)}>
            Change cities
          </button>
        </>
      ) : (
        <SearchScreen onSearch={search} hasFocusOnStart={hasSearched} />
      )}
    </main>
  )
}

export default App

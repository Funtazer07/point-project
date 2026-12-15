import { useImperativeHandle, useRef, useState, type Ref } from 'react'
import AirportPicker from './AirportPicker.tsx'
import { airportsOfCity, allAirports } from './airports.ts'
import CityField from './CityField.tsx'
import type { Airport, City, Person } from './search.ts'

export type HomeCityHandle = { focus: () => void }

type HomeCityProps = {
  label: string
  isSubmitted: boolean
  onChange: (person: Person | null) => void
  handle?: Ref<HomeCityHandle>
  hasFocusOnStart?: boolean
}

export default function HomeCity({
  label,
  isSubmitted,
  onChange,
  handle,
  hasFocusOnStart,
}: HomeCityProps) {
  const [city, setCity] = useState<City | null>(null)
  const cityInput = useRef<HTMLInputElement>(null)
  const airportSummary = useRef<HTMLElement>(null)

  // Send the focus to the part of this person that needs fixing.
  useImperativeHandle(handle, () => ({
    focus: () =>
      (city && airportSummary.current ? airportSummary.current : cityInput.current)?.focus(),
  }))

  function report(nextCity: City | null, airports: Airport[]) {
    onChange(nextCity && airports.length > 0 ? { city: nextCity, airports } : null)
  }

  function handleCity(next: City | null) {
    setCity(next)
    // The city's own airports are ticked from the start, so Enter can submit straight away.
    report(next, next ? airportsOfCity(next, allAirports) : [])
  }

  return (
    <div className="search-person">
      <CityField
        label={label}
        isSubmitted={isSubmitted}
        onChange={handleCity}
        inputRef={cityInput}
        hasFocusOnStart={hasFocusOnStart}
      />
      {city && (
        <AirportPicker
          key={city.code}
          city={city}
          onChange={(airports) => report(city, airports)}
          summaryRef={airportSummary}
        />
      )}
    </div>
  )
}

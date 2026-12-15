import { useState, type Ref } from 'react'
import {
  airportLabel,
  airportsOfCity,
  allAirports,
  nearbyAirports,
  resolveAirport,
  searchAirports,
} from './airports.ts'
import ComboField from './ComboField.tsx'
import type { Airport, City } from './search.ts'

type AirportPickerProps = {
  city: City
  onChange: (airports: Airport[]) => void
  summaryRef?: Ref<HTMLElement>
  /** The airports ticked earlier, when the person comes back to change them. */
  initialAirports?: Airport[]
}

type Row = { airport: Airport; note: string }

/** Starts with the city's own airports ticked. Suggestions and added airports start unticked or are ticked on adding. */
export default function AirportPicker({
  city,
  onChange,
  summaryRef,
  initialAirports,
}: AirportPickerProps) {
  const [home] = useState(() => airportsOfCity(city, allAirports))
  const [suggested] = useState(() => nearbyAirports(home, allAirports))
  const [added, setAdded] = useState<Airport[]>(() => {
    const listed = new Set([...home, ...suggested.map((item) => item.airport)].map((a) => a.code))
    return (initialAirports ?? []).filter((airport) => !listed.has(airport.code))
  })
  const [ticked, setTicked] = useState<string[]>(() =>
    (initialAirports ?? home).map((airport) => airport.code),
  )
  const [isOpen, setIsOpen] = useState(home.length === 0 || initialAirports !== undefined)

  const rows: Row[] = [
    ...home.map((airport) => ({ airport, note: '' })),
    ...added.map((airport) => ({ airport, note: ', added by you' })),
    ...suggested.map((item) => ({
      airport: item.airport,
      note: `, suggested, ${item.distanceKm} km away`,
    })),
  ]
  const codes = rows
    .filter((row) => ticked.includes(row.airport.code))
    .map((row) => row.airport.code)

  function update(nextTicked: string[], nextAdded: Airport[]) {
    setTicked(nextTicked)
    setAdded(nextAdded)
    const all = [...home, ...nextAdded, ...suggested.map((item) => item.airport)]
    onChange(all.filter((airport) => nextTicked.includes(airport.code)))
  }

  function toggle(code: string) {
    update(
      ticked.includes(code) ? ticked.filter((item) => item !== code) : [...ticked, code],
      added,
    )
  }

  function add(airport: Airport | null) {
    if (!airport) return
    const isListed = rows.some((row) => row.airport.code === airport.code)
    const nextTicked = ticked.includes(airport.code) ? ticked : [...ticked, airport.code]
    update(nextTicked, isListed ? added : [...added, airport])
  }

  return (
    <div>
      <details
        className="search-airports"
        open={isOpen}
        onToggle={(event) => setIsOpen(event.currentTarget.open)}
      >
        <summary ref={summaryRef}>
          Airports for {city.name}: {codes.length > 0 ? codes.join(', ') : 'none'} (change)
        </summary>
        <fieldset className="search-choices">
          <legend className="search-hidden">Choose airports for {city.name}</legend>
          {rows.map(({ airport, note }) => (
            <label className="search-check" key={airport.code}>
              <input
                type="checkbox"
                checked={ticked.includes(airport.code)}
                onChange={() => toggle(airport.code)}
              />
              <span>
                {airportLabel(airport)}
                {note}
              </span>
            </label>
          ))}
          <ComboField
            label={`Add another airport for ${city.name}`}
            noun="airport"
            isSubmitted={false}
            isClearedOnChoice
            search={(text) => searchAirports(text, allAirports)}
            resolve={(text) => resolveAirport(text, allAirports)}
            itemKey={(airport) => airport.code}
            itemText={airportLabel}
            optionText={airportLabel}
            onChange={add}
          />
        </fieldset>
      </details>
      {ticked.length === 0 && (
        <p className="search-error" role="alert">
          Pick at least one airport for {city.name}.
        </p>
      )}
    </div>
  )
}

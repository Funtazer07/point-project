import { useEffect, useRef } from 'react'
import { nightsLabel } from '../search/dates.ts'
import TripLeg from './TripLeg.tsx'
import type { CityResult } from './results.ts'

type TripScreenProps = {
  city: CityResult
  names: [string, string]
  today: Date
  onBack: () => void
}

export default function TripScreen({ city, names, today, onBack }: TripScreenProps) {
  const heading = useRef<HTMLHeadingElement>(null)
  const title = city.country ? `${city.name}, ${city.country}` : city.name

  useEffect(() => {
    heading.current?.focus()
  }, [])

  return (
    <section aria-labelledby="trip-heading">
      <button type="button" className="trip-back" onClick={onBack}>
        Back to the cities
      </button>
      <h2 id="trip-heading" ref={heading} tabIndex={-1}>
        Your trips to {title}
      </h2>
      {city.togetherNights !== null && (
        <p>You are together for {nightsLabel(city.togetherNights)}.</p>
      )}
      <TripLeg leg={city.first} name={names[0]} today={today} />
      <TripLeg leg={city.second} name={names[1]} today={today} />
      <p className="note">
        These prices are not live. The real price is shown on the booking site and can be different.
      </p>
    </section>
  )
}

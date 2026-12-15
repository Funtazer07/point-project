import { airportLabelByCode } from '../search/airports.ts'
import { nightsLabel } from '../search/dates.ts'
import {
  describeAge,
  describeDay,
  describeTransfers,
  formatMinutes,
  stayNights,
  type CityResult,
  type FlightPrice,
} from './results.ts'

type CityRowProps = {
  city: CityResult
  names: [string, string]
  today: Date
  onOpen: () => void
}

function Leg({ leg, name, today }: { leg: FlightPrice | null; name: string; today: Date }) {
  if (!leg) return <li>{name}: no recent price</li>
  const nights = stayNights(leg)
  const trip = leg.returnAt
    ? `Round trip ${describeDay(leg.departureAt)} to ${describeDay(leg.returnAt)}${nights === null ? '' : ` (${nightsLabel(nights)})`}. `
    : ''
  const time =
    leg.durationMinutes === null
      ? ''
      : `, ${formatMinutes(leg.durationMinutes)} of travel time in total (${describeTransfers(leg)})`
  return (
    <li>
      {name}: about €{leg.price} for the round trip, {describeAge(leg.foundOn, today)}. {trip}
      {airportLabelByCode(leg.originAirport)} to {airportLabelByCode(leg.destinationAirport)} and
      back{time}
    </li>
  )
}

export default function CityRow({ city, names, today, onOpen }: CityRowProps) {
  const title = city.country ? `${city.name}, ${city.country}` : city.name
  return (
    <li className="results-city">
      <h3>{title}</h3>
      <ul className="results-legs">
        <Leg leg={city.first} name={names[0]} today={today} />
        <Leg leg={city.second} name={names[1]} today={today} />
      </ul>
      {city.togetherNights !== null && (
        <p>You are together for {nightsLabel(city.togetherNights)}.</p>
      )}
      {city.first && city.second && city.togetherNights === null && (
        <p>These trips do not overlap, so you would not meet on these dates.</p>
      )}
      {city.total !== null && <p>About €{city.total} together.</p>}
      {city.gapMinutes !== null && (
        <p>
          {city.gapMinutes < 5
            ? 'Both of you travel about the same time.'
            : `One of you travels ${formatMinutes(city.gapMinutes)} longer.`}
        </p>
      )}
      <button type="button" onClick={onOpen}>
        See the trips and booking links for {city.name}
      </button>
    </li>
  )
}

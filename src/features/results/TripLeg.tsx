import { airportLabelByCode } from '../search/airports.ts'
import {
  describeAge,
  describeDay,
  describeTime,
  formatMinutes,
  isBookingLink,
  transfersLabel,
  type FlightPrice,
} from './results.ts'

type TripLegProps = { leg: FlightPrice | null; name: string; today: Date }

export default function TripLeg({ leg, name, today }: TripLegProps) {
  if (!leg) {
    return (
      <section className="trip-leg">
        <h3>{name}</h3>
        <p>No recent price for this city. The booking site may still have flights.</p>
      </section>
    )
  }
  const from = airportLabelByCode(leg.originAirport)
  const to = airportLabelByCode(leg.destinationAirport)
  return (
    <section className="trip-leg">
      <h3>{name}</h3>
      <p>
        About €{leg.price} for the round trip, {describeAge(leg.foundOn, today)}.
      </p>
      <ul>
        <li>
          Outbound: {describeDay(leg.departureAt)}, {describeTime(leg.departureAt)}, {from} to {to},{' '}
          {transfersLabel(leg.transfers)}.
        </li>
        {leg.returnAt && (
          <li>
            Return: {describeDay(leg.returnAt)}, {describeTime(leg.returnAt)}, {to} to {from},{' '}
            {transfersLabel(leg.returnTransfers ?? leg.transfers)}.
          </li>
        )}
      </ul>
      {leg.durationMinutes !== null && (
        <p>{formatMinutes(leg.durationMinutes)} of travel time in total, waits included.</p>
      )}
      {isBookingLink(leg.link) ? (
        <p>
          <a href={leg.link} target="_blank" rel="noopener noreferrer">
            Check the real price and book {name}’s trip on Aviasales (opens in a new tab)
          </a>
        </p>
      ) : (
        <p>We could not build a booking link for this trip.</p>
      )}
    </section>
  )
}

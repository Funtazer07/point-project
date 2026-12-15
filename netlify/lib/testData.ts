import type { TravelpayoutsItem } from './prices.ts'

export const sampleItem: TravelpayoutsItem = {
  origin: 'EIN',
  destination: 'WAW',
  origin_airport: 'EIN',
  destination_airport: 'WMI',
  departure_at: '2027-01-08T19:55:00+01:00',
  price: 16,
  airline: 'FR',
  flight_number: 4021,
  transfers: 0,
  duration: 110,
  link: '/search/EIN0801WAW1?t=FR&search_date=09122026&expected_price_currency=eur',
}

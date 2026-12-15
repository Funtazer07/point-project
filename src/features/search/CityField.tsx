import type { Ref } from 'react'
import ComboField from './ComboField.tsx'
import { cityLabel, resolveCity, searchCities, type City } from './search.ts'

type CityFieldProps = {
  label: string
  isSubmitted: boolean
  onChange: (city: City | null) => void
  initialCity?: City | null
  inputRef?: Ref<HTMLInputElement>
  hasFocusOnStart?: boolean
}

export default function CityField({ initialCity, ...props }: CityFieldProps) {
  return (
    <ComboField
      {...props}
      initialItem={initialCity}
      noun="city"
      isRequired
      search={searchCities}
      resolve={resolveCity}
      itemKey={(city) => city.code}
      itemText={cityLabel}
      optionText={(city) => `${cityLabel(city)} (${city.code})`}
    />
  )
}

import type { Ref } from 'react'
import ComboField from './ComboField.tsx'
import { cityLabel, resolveCity, searchCities, type City } from './search.ts'

type CityFieldProps = {
  label: string
  isSubmitted: boolean
  onChange: (city: City | null) => void
  inputRef?: Ref<HTMLInputElement>
  hasFocusOnStart?: boolean
}

export default function CityField(props: CityFieldProps) {
  return (
    <ComboField
      {...props}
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

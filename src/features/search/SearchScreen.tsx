import { useRef, useState, type FormEvent } from 'react'
import CityField from './CityField.tsx'
import type { City, Trip } from './search.ts'
import './search.css'

type SearchScreenProps = {
  onSearch: (trip: Trip) => void
  hasFocusOnStart?: boolean
}

export default function SearchScreen({ onSearch, hasFocusOnStart }: SearchScreenProps) {
  const [from, setFrom] = useState<City | null>(null)
  const [to, setTo] = useState<City | null>(null)
  const [isSubmitted, setIsSubmitted] = useState(false)
  const fromInput = useRef<HTMLInputElement>(null)
  const toInput = useRef<HTMLInputElement>(null)

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setIsSubmitted(true)
    if (from && to) {
      onSearch({ from, to })
      return
    }
    // Move to the first problem so a keyboard user does not have to search for it.
    ;(from ? toInput : fromInput).current?.focus()
  }

  return (
    <form className="search-form" onSubmit={handleSubmit} noValidate>
      <CityField
        label="Your home city"
        isSubmitted={isSubmitted}
        onChange={setFrom}
        inputRef={fromInput}
        hasFocusOnStart={hasFocusOnStart}
      />
      <CityField
        label="The other person’s home city"
        isSubmitted={isSubmitted}
        onChange={setTo}
        inputRef={toInput}
      />
      <button type="submit" className="search-button">
        Continue
      </button>
    </form>
  )
}

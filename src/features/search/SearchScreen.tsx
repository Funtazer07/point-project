import { useRef, useState, type FormEvent } from 'react'
import HomeCity, { type HomeCityHandle } from './HomeCity.tsx'
import type { Person, Trip } from './search.ts'
import './search.css'

type SearchScreenProps = {
  onSearch: (trip: Trip) => void
  hasFocusOnStart?: boolean
}

export default function SearchScreen({ onSearch, hasFocusOnStart }: SearchScreenProps) {
  const [from, setFrom] = useState<Person | null>(null)
  const [to, setTo] = useState<Person | null>(null)
  const [isSubmitted, setIsSubmitted] = useState(false)
  const fromHandle = useRef<HomeCityHandle>(null)
  const toHandle = useRef<HomeCityHandle>(null)

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setIsSubmitted(true)
    if (from && to) {
      onSearch({ from, to })
      return
    }
    // Move to the first problem so a keyboard user does not have to search for it.
    ;(from ? toHandle : fromHandle).current?.focus()
  }

  return (
    <form className="search-form" onSubmit={handleSubmit} noValidate>
      <HomeCity
        label="Your home city"
        isSubmitted={isSubmitted}
        onChange={setFrom}
        handle={fromHandle}
        hasFocusOnStart={hasFocusOnStart}
      />
      <HomeCity
        label="The other person’s home city"
        isSubmitted={isSubmitted}
        onChange={setTo}
        handle={toHandle}
      />
      <button type="submit" className="search-button">
        Continue
      </button>
    </form>
  )
}

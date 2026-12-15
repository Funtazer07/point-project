import { useRef, useState, type FormEvent } from 'react'
import DatesField, { type DatesFieldHandle } from './DatesField.tsx'
import { initialInput, toDates, toInput } from './dates.ts'
import HomeCity, { type HomeCityHandle } from './HomeCity.tsx'
import type { Person, Trip } from './search.ts'
import './search.css'

type SearchScreenProps = {
  onSearch: (trip: Trip) => void
  hasFocusOnStart?: boolean
  today?: Date
  /** The last search, so the form starts with its cities, airports and dates. */
  initial?: Trip
}

export default function SearchScreen({
  onSearch,
  hasFocusOnStart,
  today,
  initial,
}: SearchScreenProps) {
  const [now] = useState(() => today ?? new Date())
  const [from, setFrom] = useState<Person | null>(initial?.from ?? null)
  const [to, setTo] = useState<Person | null>(initial?.to ?? null)
  const [input, setInput] = useState(() =>
    initial ? toInput(initial.dates, now) : initialInput(now),
  )
  const [isSubmitted, setIsSubmitted] = useState(false)
  const fromHandle = useRef<HomeCityHandle>(null)
  const toHandle = useRef<HomeCityHandle>(null)
  const datesHandle = useRef<DatesFieldHandle>(null)

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setIsSubmitted(true)
    const dates = toDates(input, now)
    if (from && to && dates) {
      onSearch({ from, to, dates })
      return
    }
    // Move to the first problem so a keyboard user does not have to search for it.
    const first = !from ? fromHandle : !to ? toHandle : datesHandle
    first.current?.focus()
  }

  return (
    <form className="search-form" onSubmit={handleSubmit} noValidate>
      <HomeCity
        label="Your home city"
        isSubmitted={isSubmitted}
        onChange={setFrom}
        handle={fromHandle}
        hasFocusOnStart={hasFocusOnStart}
        initial={initial?.from}
      />
      <HomeCity
        label="The other person’s home city"
        isSubmitted={isSubmitted}
        onChange={setTo}
        handle={toHandle}
        initial={initial?.to}
      />
      <DatesField
        input={input}
        today={now}
        isSubmitted={isSubmitted}
        onChange={setInput}
        handle={datesHandle}
      />
      <button type="submit" className="search-button">
        Continue
      </button>
    </form>
  )
}

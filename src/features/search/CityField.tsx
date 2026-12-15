import { useId, useState, type KeyboardEvent, type Ref } from 'react'
import { cityLabel, resolveCity, searchCities, type City } from './search.ts'

type CityFieldProps = {
  label: string
  isSubmitted: boolean
  onChange: (city: City | null) => void
  inputRef?: Ref<HTMLInputElement>
  hasFocusOnStart?: boolean
}

export default function CityField({
  label,
  isSubmitted,
  onChange,
  inputRef,
  hasFocusOnStart,
}: CityFieldProps) {
  const id = useId()
  const [text, setText] = useState('')
  const [city, setCity] = useState<City | null>(null)
  const [isOpen, setIsOpen] = useState(false)
  const [isTouched, setIsTouched] = useState(false)
  const [activeIndex, setActiveIndex] = useState(-1)

  const results = searchCities(text)
  const isListShown = isOpen && results.length > 0
  const error = findError()

  function findError(): string | null {
    if (city || !(isTouched || isSubmitted)) return null
    if (!text.trim()) return isSubmitted ? 'Enter a city.' : null
    const resolution = resolveCity(text)
    if (resolution.status === 'found') return null
    if (resolution.status === 'ambiguous') {
      return `Several cities are called “${text.trim()}”. Pick one from the list.`
    }
    return `We could not find “${text.trim()}”. Check the spelling or pick a city from the list.`
  }

  function select(next: City) {
    setCity(next)
    setText(cityLabel(next))
    setIsOpen(false)
    setActiveIndex(-1)
    onChange(next)
  }

  function commitText() {
    if (city) return
    const resolution = resolveCity(text)
    if (resolution.status === 'found') select(resolution.city)
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setIsOpen(true)
      setActiveIndex((index) => Math.min(index + 1, results.length - 1))
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActiveIndex((index) => Math.max(index - 1, 0))
    } else if (event.key === 'Enter') {
      if (isListShown && activeIndex >= 0) {
        event.preventDefault()
        select(results[activeIndex])
      } else {
        commitText()
      }
    } else if (event.key === 'Escape' && isListShown) {
      event.preventDefault()
      setIsOpen(false)
    }
  }

  return (
    <div className="search-field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        ref={inputRef}
        autoFocus={hasFocusOnStart}
        className={error ? 'search-input search-input-error' : 'search-input'}
        type="text"
        role="combobox"
        autoComplete="off"
        aria-autocomplete="list"
        aria-expanded={isListShown}
        aria-controls={isListShown ? `${id}-list` : undefined}
        aria-activedescendant={isListShown && activeIndex >= 0 ? `${id}-${activeIndex}` : undefined}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        value={text}
        onChange={(event) => {
          setText(event.target.value)
          setIsOpen(true)
          setActiveIndex(-1)
          if (city) {
            setCity(null)
            onChange(null)
          }
        }}
        onKeyDown={handleKeyDown}
        onBlur={() => {
          setIsOpen(false)
          setIsTouched(true)
          commitText()
        }}
      />
      <p className="search-hidden" role="status">
        {isOpen && text.trim()
          ? results.length > 0
            ? `${results.length} suggestions. Use the up and down arrow keys, then Enter.`
            : 'No suggestions.'
          : ''}
      </p>
      {isListShown && (
        <ul
          className="search-list"
          role="listbox"
          id={`${id}-list`}
          aria-label={`${label} suggestions`}
        >
          {results.map((result, index) => (
            <li
              key={result.code}
              id={`${id}-${index}`}
              role="option"
              aria-selected={index === activeIndex}
              className={
                index === activeIndex ? 'search-option search-option-active' : 'search-option'
              }
              onMouseDown={(event) => {
                event.preventDefault()
                select(result)
              }}
            >
              {cityLabel(result)} ({result.code})
            </li>
          ))}
        </ul>
      )}
      {error && (
        <p className="search-error" id={`${id}-error`} role="alert">
          {error}
        </p>
      )}
    </div>
  )
}

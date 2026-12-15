import { useId, useState, type KeyboardEvent, type Ref } from 'react'
import { flushSync } from 'react-dom'
import type { Resolution } from './search.ts'
import SuggestionList from './SuggestionList.tsx'

export type ComboFieldProps<T> = {
  label: string
  /** What the field finds, used in the messages: "city" or "airport". */
  noun: string
  isSubmitted: boolean
  isRequired?: boolean
  /** Empty the field after a choice, for a field that adds items to a list. */
  isClearedOnChoice?: boolean
  search: (text: string) => T[]
  resolve: (text: string) => Resolution<T>
  itemKey: (item: T) => string
  /** What the field shows after a choice. */
  itemText: (item: T) => string
  /** What a suggestion shows, usually with the 3-letter code. */
  optionText: (item: T) => string
  onChange: (item: T | null) => void
  /** A choice made earlier, shown when the field starts. */
  initialItem?: T | null
  inputRef?: Ref<HTMLInputElement>
  hasFocusOnStart?: boolean
}

export default function ComboField<T>(props: ComboFieldProps<T>) {
  const { label, noun, isSubmitted, isRequired, isClearedOnChoice, search, resolve } = props
  const { itemKey, itemText, optionText, onChange, inputRef, hasFocusOnStart } = props
  const { initialItem } = props
  const id = useId()
  const [text, setText] = useState(() => (initialItem ? itemText(initialItem) : ''))
  const [chosen, setChosen] = useState<T | null>(initialItem ?? null)
  const [isOpen, setIsOpen] = useState(false)
  const [isTouched, setIsTouched] = useState(false)
  const [activeIndex, setActiveIndex] = useState(-1)

  const results = search(text)
  const isListShown = isOpen && results.length > 0
  const error = findError()

  function findError(): string | null {
    if (chosen || !(isTouched || isSubmitted)) return null
    const typed = text.trim()
    if (!typed) return isRequired && isSubmitted ? `Enter a ${noun}.` : null
    const resolution = resolve(text)
    if (resolution.status === 'found') return null
    if (resolution.status === 'ambiguous') {
      return `Several ${noun}s are called “${typed}”. Pick one from the list.`
    }
    return `We could not find “${typed}”. Check the spelling or pick a ${noun} from the list.`
  }

  function choose(item: T) {
    setIsOpen(false)
    setActiveIndex(-1)
    onChange(item)
    if (isClearedOnChoice) {
      setText('')
      return
    }
    setChosen(item)
    setText(itemText(item))
  }

  function commitText() {
    if (chosen) return
    const resolution = resolve(text)
    if (resolution.status === 'found') choose(resolution.item)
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
        choose(results[activeIndex])
      } else {
        commitText()
      }
    } else if (event.key === 'Tab') {
      // Render what the choice adds before the focus moves, so Tab does not skip past it.
      flushSync(commitText)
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
          if (chosen) {
            setChosen(null)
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
        <SuggestionList
          id={id}
          label={`${label} suggestions`}
          items={results.map((item) => ({ key: itemKey(item), text: optionText(item) }))}
          activeIndex={activeIndex}
          onPick={(index) => choose(results[index])}
        />
      )}
      {error && (
        <p className="search-error" id={`${id}-error`} role="alert">
          {error}
        </p>
      )}
    </div>
  )
}

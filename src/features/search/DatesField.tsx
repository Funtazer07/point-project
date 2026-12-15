import { useImperativeHandle, useRef, type Ref } from 'react'
import {
  checkRange,
  MAX_NIGHTS,
  MIN_NIGHTS,
  monthOptions,
  nightsLabel,
  toIsoDate,
  type DatesInput,
} from './dates.ts'

export type DatesFieldHandle = { focus: () => void }

type DatesFieldProps = {
  input: DatesInput
  today: Date
  isSubmitted: boolean
  onChange: (input: DatesInput) => void
  handle?: Ref<DatesFieldHandle>
}

const nightChoices = Array.from({ length: MAX_NIGHTS - MIN_NIGHTS + 1 }, (_, i) => MIN_NIGHTS + i)

export default function DatesField({
  input,
  today,
  isSubmitted,
  onChange,
  handle,
}: DatesFieldProps) {
  const fromInput = useRef<HTMLInputElement>(null)
  const untilInput = useRef<HTMLInputElement>(null)
  const isRange = input.kind === 'range'
  const problem = isRange ? checkRange(input.from, input.until, input.nights, today) : null
  const hasError = problem !== null && (isSubmitted || (input.from !== '' && input.until !== ''))
  const isFromWrong = input.from === '' || input.from < toIsoDate(today)

  // Send the focus to the first day that needs fixing.
  useImperativeHandle(handle, () => ({
    focus: () => (input.from === '' || !input.until ? fromInput : untilInput).current?.focus(),
  }))

  function change(patch: Partial<DatesInput>) {
    onChange({ ...input, ...patch })
  }

  return (
    <fieldset className="search-group">
      <legend>When do you want to travel?</legend>
      <label className="search-check">
        <input
          type="radio"
          name="when"
          checked={!isRange}
          onChange={() => change({ kind: 'month' })}
        />
        <span>Any time in a month</span>
      </label>
      <label className="search-check">
        <input
          type="radio"
          name="when"
          checked={isRange}
          onChange={() => change({ kind: 'range' })}
        />
        <span>Between two dates</span>
      </label>

      {isRange ? (
        <div className="search-dates">
          <div className="search-field">
            <label htmlFor="search-from">Earliest day to leave</label>
            <input
              id="search-from"
              ref={fromInput}
              className="search-input"
              type="date"
              min={toIsoDate(today)}
              value={input.from}
              aria-invalid={hasError && isFromWrong}
              onChange={(event) => change({ from: event.target.value })}
            />
          </div>
          <div className="search-field">
            <label htmlFor="search-until">Latest day to come back</label>
            <input
              id="search-until"
              ref={untilInput}
              className="search-input"
              type="date"
              min={input.from || toIsoDate(today)}
              value={input.until}
              aria-invalid={hasError && !isFromWrong}
              onChange={(event) => change({ until: event.target.value })}
            />
          </div>
        </div>
      ) : (
        <div className="search-field">
          <label htmlFor="search-month">Month</label>
          <select
            id="search-month"
            className="search-input"
            value={input.month}
            onChange={(event) => change({ month: event.target.value })}
          >
            {monthOptions(today).map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      )}
      {hasError && (
        <p className="search-error" role="alert">
          {problem}
        </p>
      )}

      <div className="search-field">
        <label htmlFor="search-nights">How long is the trip?</label>
        <select
          id="search-nights"
          className="search-input"
          value={input.nights}
          onChange={(event) => change({ nights: Number(event.target.value) })}
        >
          {nightChoices.map((nights) => (
            <option key={nights} value={nights}>
              {nightsLabel(nights)}
            </option>
          ))}
        </select>
      </div>
    </fieldset>
  )
}

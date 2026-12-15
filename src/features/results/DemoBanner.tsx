import { useEffect, useState } from 'react'
import { demoRecordedOn } from './demo.ts'

/** "15 Dec 2026" from "2026-12-15". */
function describeRecordedDay(isoDate: string): string {
  return new Date(`${isoDate}T12:00:00`).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

type DemoBannerProps = { onLeave: () => void }

export default function DemoBanner({ onLeave }: DemoBannerProps) {
  const [recordedOn, setRecordedOn] = useState<string | null>(null)

  useEffect(() => {
    void demoRecordedOn().then(setRecordedOn)
  }, [])

  return (
    <div className="demo-banner" role="status">
      <p>
        <strong>Demo mode.</strong> These are saved prices
        {recordedOn ? ` from ${describeRecordedDay(recordedOn)}` : ''}, not live prices. Only some
        airports and months were saved.
      </p>
      <button type="button" onClick={onLeave}>
        Use live prices
      </button>
    </div>
  )
}

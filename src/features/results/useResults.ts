import { useEffect, useState } from 'react'
import type { Trip } from '../search/search.ts'
import { loadCities } from './prices.ts'
import type { CityResult } from './results.ts'

type ResultsState = { cities: CityResult[]; isLoading: boolean; error: string | null }

/** Starts loading when the component mounts; give the component a key per trip. */
export function useResults(trip: Trip, isDemo = false): ResultsState {
  const [state, setState] = useState<ResultsState>({ cities: [], isLoading: true, error: null })

  useEffect(() => {
    const controller = new AbortController()
    loadCities(trip, controller.signal, isDemo)
      .then((cities) => setState({ cities, isLoading: false, error: null }))
      .catch(() => {
        if (controller.signal.aborted) return
        setState({
          cities: [],
          isLoading: false,
          error: 'We could not load prices right now. Try again in a moment.',
        })
      })
    return () => controller.abort()
  }, [trip, isDemo])

  return state
}

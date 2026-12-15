import type { FlightPrice } from './results.ts'

type DemoFile = { recordedOn: string; responses: Record<string, FlightPrice[]> }

/** Demo mode starts from a link such as `/?demo`. */
export function isDemoRequested(search: string): boolean {
  return new URLSearchParams(search).has('demo')
}

/** The saved file is loaded only in demo mode, as its own chunk. */
async function loadDemoFile(): Promise<DemoFile> {
  return (await import('../../data/demo-prices.json')).default as DemoFile
}

export async function demoRecordedOn(): Promise<string> {
  return (await loadDemoFile()).recordedOn
}

/** The saved answer for one airport and month, empty when nothing was saved for it. */
export async function demoPrices(origin: string, month: string): Promise<FlightPrice[]> {
  return (await loadDemoFile()).responses[`${origin}|${month}`] ?? []
}

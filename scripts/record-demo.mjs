// Saves real answers of the running price function into src/data/demo-prices.json for demo mode.
// Start `npx netlify dev` first, with the token in .env. Usage:
//   npm run record:demo -- EIN,RIX 2027-01,2027-02
import { readFile, writeFile } from 'node:fs/promises'

const BASE = process.env.PRICE_URL ?? 'http://localhost:8888/api/prices'
const FILE = new URL('../src/data/demo-prices.json', import.meta.url)

const origins = (process.argv[2] ?? 'EIN,RIX').split(',')
const months = (process.argv[3] ?? '2027-01,2027-02').split(',')

let saved = { recordedOn: '', responses: {} }
try {
  saved = JSON.parse(await readFile(FILE, 'utf8'))
} catch {
  // No file yet: start a new one.
}

for (const origin of origins) {
  for (const month of months) {
    const params = new URLSearchParams({ origin, departure: month, return: month })
    const response = await fetch(`${BASE}?${params}`)
    if (!response.ok) throw new Error(`${origin} ${month} answered ${response.status}`)
    const { prices } = await response.json()
    saved.responses[`${origin}|${month}`] = prices
    console.log(`${origin} ${month}: ${prices.length} prices`)
  }
}

saved.recordedOn = new Date().toISOString().slice(0, 10)
await writeFile(FILE, JSON.stringify(saved))
console.log(`Saved to src/data/demo-prices.json (recorded ${saved.recordedOn})`)

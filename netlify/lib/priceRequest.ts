import {
  buildUpstreamUrl,
  CACHE_SECONDS,
  InputError,
  parseQuery,
  toPrice,
  type TravelpayoutsItem,
} from './prices.ts'

// Netlify's CDN keeps a good answer for a day. This map also skips the API call
// while the same function instance is still warm.
const memoryCache = new Map<string, { expires: number; body: string }>()

export function clearMemoryCache() {
  memoryCache.clear()
}

function jsonResponse(status: number, body: unknown, isCacheable = false): Response {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  if (isCacheable) {
    headers['Cache-Control'] = 'public, max-age=0, must-revalidate'
    headers['Netlify-CDN-Cache-Control'] = `public, durable, s-maxage=${CACHE_SECONDS}`
  }
  const text = typeof body === 'string' ? body : JSON.stringify(body)
  return new Response(text, { status, headers })
}

export async function handlePriceRequest(request: Request): Promise<Response> {
  const token = process.env.TRAVELPAYOUTS_TOKEN
  if (!token) {
    console.error('TRAVELPAYOUTS_TOKEN is not set')
    return jsonResponse(500, { error: 'Prices are not available right now.' })
  }

  let upstreamUrl: string
  try {
    upstreamUrl = buildUpstreamUrl(parseQuery(new URL(request.url).searchParams))
  } catch (error) {
    if (error instanceof InputError) return jsonResponse(400, { error: error.message })
    throw error
  }

  const cached = memoryCache.get(upstreamUrl)
  if (cached && cached.expires > Date.now()) return jsonResponse(200, cached.body, true)

  let upstream: Response
  try {
    upstream = await fetch(upstreamUrl, { headers: { 'X-Access-Token': token } })
  } catch {
    return jsonResponse(502, { error: 'Could not reach the price service.' })
  }

  if (!upstream.ok) {
    console.error(`Travelpayouts answered ${upstream.status}`)
    return jsonResponse(502, { error: 'The price service did not answer correctly.' })
  }

  // A 200 can still carry an HTML error page, so reading it as JSON may fail.
  const data = (await upstream.json().catch(() => null)) as {
    success?: boolean
    data?: TravelpayoutsItem[]
  } | null
  if (!data?.success || !Array.isArray(data.data)) {
    return jsonResponse(502, { error: 'The price service did not answer correctly.' })
  }

  const body = JSON.stringify({ currency: 'eur', prices: data.data.map(toPrice) })
  memoryCache.set(upstreamUrl, { expires: Date.now() + CACHE_SECONDS * 1000, body })
  return jsonResponse(200, body, true)
}

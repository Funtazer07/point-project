import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { clearMemoryCache, handlePriceRequest } from './priceRequest.ts'
import { sampleItem } from './testData.ts'

const FAKE_TOKEN = 'test-token-not-real'
const searchUrl =
  'https://point-project.netlify.app/api/prices?origin=EIN&departure=2027-01&oneWay=true'

function mockFetch(answer: Response | Error) {
  const fetchMock = vi.fn(async () => {
    if (answer instanceof Error) throw answer
    return answer.clone()
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

function goodAnswer() {
  return Response.json({ success: true, data: [sampleItem] })
}

beforeEach(() => {
  vi.stubEnv('TRAVELPAYOUTS_TOKEN', FAKE_TOKEN)
  clearMemoryCache()
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

test('prices come back and the token is only sent in a header', async () => {
  const fetchMock = mockFetch(goodAnswer())

  const response = await handlePriceRequest(new Request(searchUrl))
  const body = await response.json()

  expect(response.status).toBe(200)
  expect(body.currency).toBe('eur')
  expect(body.prices).toHaveLength(1)
  expect(body.prices[0].foundOn).toBe('2026-12-09')
  const [calledUrl, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit]
  expect(calledUrl).not.toContain(FAKE_TOKEN)
  expect((init.headers as Record<string, string>)['X-Access-Token']).toBe(FAKE_TOKEN)
  expect(JSON.stringify(body)).not.toContain(FAKE_TOKEN)
})

test('a good answer is cached on the CDN for 24 hours', async () => {
  mockFetch(goodAnswer())

  const response = await handlePriceRequest(new Request(searchUrl))

  expect(response.headers.get('Netlify-CDN-Cache-Control')).toContain('s-maxage=86400')
})

test('the same search a second time does not call the API again', async () => {
  const fetchMock = mockFetch(goodAnswer())

  await handlePriceRequest(new Request(searchUrl))
  await handlePriceRequest(new Request(searchUrl))

  expect(fetchMock).toHaveBeenCalledTimes(1)
})

test('a search with no prices gives an empty list', async () => {
  mockFetch(Response.json({ success: true, data: [] }))

  const response = await handlePriceRequest(new Request(searchUrl))

  expect(response.status).toBe(200)
  expect((await response.json()).prices).toEqual([])
})

test('a wrong search is refused before the API is called', async () => {
  const fetchMock = mockFetch(goodAnswer())

  const response = await handlePriceRequest(
    new Request(searchUrl.replace('origin=EIN', 'origin=X')),
  )

  expect(response.status).toBe(400)
  expect(fetchMock).not.toHaveBeenCalled()
})

test('an error from the API becomes a 502', async () => {
  mockFetch(new Response('Unauthorized', { status: 401 }))

  const response = await handlePriceRequest(new Request(searchUrl))

  expect(response.status).toBe(502)
})

test('an answer that is not JSON becomes a 502', async () => {
  mockFetch(new Response('<html>Maintenance</html>', { status: 200 }))

  const response = await handlePriceRequest(new Request(searchUrl))

  expect(response.status).toBe(502)
})

test('an unreachable API becomes a 502', async () => {
  mockFetch(new Error('network down'))

  const response = await handlePriceRequest(new Request(searchUrl))

  expect(response.status).toBe(502)
})

test('an error answer is not cached', async () => {
  mockFetch(new Response('Server error', { status: 500 }))

  const response = await handlePriceRequest(new Request(searchUrl))

  expect(response.headers.get('Netlify-CDN-Cache-Control')).toBeNull()
})

test('a missing token gives a 500 without saying which setting is missing', async () => {
  vi.stubEnv('TRAVELPAYOUTS_TOKEN', '')

  const response = await handlePriceRequest(new Request(searchUrl))

  expect(response.status).toBe(500)
  expect(await response.text()).not.toContain('TRAVELPAYOUTS')
})

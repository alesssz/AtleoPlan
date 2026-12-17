import { describe, expect, it } from 'vitest'
import i18n from '@/i18n'
import { fakeApi } from '@/test/auth-helpers'
import { ApiError, isServerReachable, nextPageOf, request, requestData, spanParams } from './http'

/** @param index which call, from 0 */
function headersOf(fake: ReturnType<typeof fakeApi>, index: number) {
  return fake.mock.calls[index]?.[1]?.headers as Record<string, string>
}

describe('request', () => {
  it('asks for JSON in the current language', async () => {
    await i18n.changeLanguage('it')
    const fake = fakeApi({ 'GET /api/thing': { status: 200, body: { ok: true } } })

    const answer = await request<{ ok: boolean }>('/api/thing')

    expect(answer).toEqual({ ok: true })
    expect(headersOf(fake, 0)).toMatchObject({ 'Accept': 'application/json', 'Accept-Language': 'it' })
  })

  it('gets a CSRF cookie before the first change, and sends it back', async () => {
    // The fake server sets the cookie, as Laravel does on this path
    const fake = fakeApi({
      'GET /sanctum/csrf-cookie': () => {
        document.cookie = 'XSRF-TOKEN=abc%3D'
        return { status: 204 }
      },
    })

    await request('/api/thing', { method: 'POST', body: {} })

    // The first call fetched the cookie, the second is the request itself.
    // The value is decoded: %3D becomes =
    expect(fake.mock.calls[0]?.[0]).toBe('/sanctum/csrf-cookie')
    expect(headersOf(fake, 1)).toMatchObject({ 'X-XSRF-TOKEN': 'abc=' })
  })

  it('turns a validation failure into an ApiError with the field messages', async () => {
    fakeApi({ 'POST /api/thing': { status: 422, body: { message: 'Invalid', errors: { email: ['Wrong'] } } } })

    await expect(request('/api/thing', { method: 'POST' })).rejects.toMatchObject({
      status: 422,
      fieldErrors: { email: ['Wrong'] },
    })
  })

  it('reports no connection as status 0', async () => {
    fakeApi({ 'GET /api/thing': 'network' })

    const error = await request('/api/thing').catch((failure: unknown) => failure)

    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ status: 0 })
  })

  it('tries again once on an expired token, with a fresh one', async () => {
    let calls = 0
    const fake = fakeApi({
      'POST /api/thing': () => {
        calls += 1
        return calls === 1 ? { status: 419, body: { message: 'expired' } } : { status: 200, body: { ok: true } }
      },
      'GET /sanctum/csrf-cookie': () => {
        document.cookie = 'XSRF-TOKEN=fresh'
        return { status: 204 }
      },
    })
    document.cookie = 'XSRF-TOKEN=old'

    await expect(request('/api/thing', { method: 'POST' })).resolves.toEqual({ ok: true })

    expect(headersOf(fake, 0)).toMatchObject({ 'X-XSRF-TOKEN': 'old' })
    expect(fake.mock.calls[1]?.[0]).toBe('/sanctum/csrf-cookie')
    expect(headersOf(fake, 2)).toMatchObject({ 'X-XSRF-TOKEN': 'fresh' })
  })

  it('gives up after a second expired token', async () => {
    const fake = fakeApi({ 'POST /api/thing': { status: 419, body: { message: 'expired' } } })
    document.cookie = 'XSRF-TOKEN=old'

    await expect(request('/api/thing', { method: 'POST' })).rejects.toMatchObject({ status: 419 })

    expect(fake.mock.calls.filter(([path]) => path === '/api/thing')).toHaveLength(2)
  })

  it('marks the server unreachable with no answer or a gateway error, reachable again with any other', async () => {
    fakeApi({
      'GET /api/down': 'network',
      'GET /api/gateway': { status: 502 },
      // A 404 is an answer: the server is there
      'GET /api/missing': { status: 404, body: { message: 'Not Found' } },
    })

    await request('/api/down').catch(() => {})
    expect(isServerReachable()).toBe(false)
    await request('/api/missing').catch(() => {})
    expect(isServerReachable()).toBe(true)
    await request('/api/gateway').catch(() => {})
    expect(isServerReachable()).toBe(false)
  })
})

describe('requestData', () => {
  it('answers what is in data', async () => {
    fakeApi({ 'GET /api/things': { status: 200, body: { data: [1, 2], meta: { total: 2 } } } })

    expect(await requestData<number[]>('/api/things')).toEqual([1, 2])
  })
})

describe('spanParams', () => {
  it('sends the ends given, in UTC, and leaves an open end out', () => {
    const from = new Date('2026-11-30T23:00:00Z')
    const to = new Date('2026-12-31T23:00:00Z')

    expect(spanParams({ from, to }).toString()).toBe('from=2026-11-30T23%3A00%3A00.000Z&to=2026-12-31T23%3A00%3A00.000Z')
    expect(spanParams({ from, to: null }).toString()).toBe('from=2026-11-30T23%3A00%3A00.000Z')
    expect(spanParams({ from: null }).toString()).toBe('')
  })
})

describe('nextPageOf', () => {
  it('answers the next page, none after the last', () => {
    expect(nextPageOf({ data: [], meta: { current_page: 1, last_page: 2, total: 60 } })).toBe(2)
    expect(nextPageOf({ data: [], meta: { current_page: 2, last_page: 2, total: 60 } })).toBeUndefined()
  })
})

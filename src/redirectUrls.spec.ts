import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { startPayment, startRecurringPayment, startTokenPayment } from './index'
import { generateSignature, toISO8601DateString } from './utils'

const urls = {
    success: 'https://shop.example/success',
    fail: 'https://shop.example/fail',
    cancel: 'https://shop.example/cancel',
    timeout: 'https://shop.example/timeout',
}

const paymentData = { orderRef: 'ORDER-1', customerEmail: 'buyer@example.com', total: 1000 }
const recurringData = {
    ...paymentData,
    customer: 'Buyer',
    recurring: { times: 3, until: toISO8601DateString(new Date(Date.now() + 86_400_000)), maxAmount: 5000 },
}
const tokenData = { ...paymentData, method: 'CARD' as const, customer: 'Buyer', token: 'TOKEN-1' }

const mockFetch = (body: object = { transactionId: 501 }, signature?: string) => {
    const responseText = JSON.stringify(body)
    const fetchMock = vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        headers: { get: vi.fn().mockReturnValue(signature ?? generateSignature(responseText, 'testKey')) },
        text: vi.fn().mockResolvedValue(responseText),
    })
    global.fetch = fetchMock as unknown as typeof fetch
    return fetchMock
}

const sentBody = (fetchMock: ReturnType<typeof vi.fn>) => {
    const init = fetchMock.mock.calls[0][1]
    expect(init.headers.Signature).toBe(generateSignature(init.body, 'testKey'))
    return JSON.parse(init.body)
}

describe('redirect url control', () => {
    beforeEach(() => {
        process.env.SIMPLEPAY_MERCHANT_ID_HUF = 'testId'
        process.env.SIMPLEPAY_MERCHANT_KEY_HUF = 'testKey'
    })

    afterEach(() => {
        delete process.env.SIMPLEPAY_MERCHANT_ID_HUF
        delete process.env.SIMPLEPAY_MERCHANT_KEY_HUF
        delete process.env.SIMPLEPAY_PRODUCTION
        delete process.env.SIMPLEPAY_REDIRECT_URL
    })

    it('sends the urls object instead of url on a one-time start', async () => {
        const fetchMock = mockFetch()

        await startPayment(paymentData, { urls })

        const body = sentBody(fetchMock)
        expect(body.urls).toEqual(urls)
        expect(body).not.toHaveProperty('url')
    })

    it('sends the urls object on a recurring start', async () => {
        const fetchMock = mockFetch({ transactionId: 501, tokens: ['T1'] })

        await startRecurringPayment(recurringData, { urls })

        const body = sentBody(fetchMock)
        expect(body.urls).toEqual(urls)
        expect(body).not.toHaveProperty('url')
    })

    it('does not need SIMPLEPAY_REDIRECT_URL in production when urls is given', async () => {
        process.env.SIMPLEPAY_PRODUCTION = 'true'
        const fetchMock = mockFetch()

        await startPayment(paymentData, { urls })

        expect(sentBody(fetchMock).urls).toEqual(urls)
    })

    it('rejects a non-https urls entry in production before sending', async () => {
        process.env.SIMPLEPAY_PRODUCTION = 'true'
        process.env.SIMPLEPAY_REDIRECT_URL = 'https://shop.example/default'
        const fetchMock = mockFetch()

        await expect(startPayment(paymentData, { urls: { ...urls, fail: 'http://shop.example/fail' } }))
            .rejects.toThrow('absolute https')
        expect(fetchMock).not.toHaveBeenCalled()
    })

    it('honours a per-call redirectUrl on recurring and token starts', async () => {
        process.env.SIMPLEPAY_REDIRECT_URL = 'https://shop.example/default'

        let fetchMock = mockFetch({ transactionId: 501, tokens: ['T1'] })
        await startRecurringPayment(recurringData, { redirectUrl: 'https://shop.example/recurring-back' })
        expect(sentBody(fetchMock).url).toBe('https://shop.example/recurring-back')

        fetchMock = mockFetch()
        await startTokenPayment(tokenData, { redirectUrl: 'https://shop.example/token-back' })
        expect(sentBody(fetchMock).url).toBe('https://shop.example/token-back')
    })

    it('still rejects a forged response and signed errorCodes', async () => {
        mockFetch({ transactionId: 501 }, 'forged')
        await expect(startPayment(paymentData, { urls })).rejects.toThrow('Invalid response signature')

        mockFetch({ errorCodes: [5309] })
        await expect(startRecurringPayment(recurringData, { urls })).rejects.toThrow('SimplePay API error: 5309')
    })
})

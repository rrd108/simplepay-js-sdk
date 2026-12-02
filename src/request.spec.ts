import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ENDPOINTS, Endpoint, generateSignature, getApiUrl, simplePayRequest } from './utils'

const mockFetch = ({ body, ok = true, status = ok ? 200 : 500, signature }: { body: object, ok?: boolean, status?: number, signature?: string | null }) => {
    const responseText = JSON.stringify(body)
    const header = signature === undefined ? generateSignature(responseText, 'testKey') : signature
    global.fetch = vi.fn().mockResolvedValue({
        ok,
        status,
        headers: { get: vi.fn().mockReturnValue(header) },
        text: vi.fn().mockResolvedValue(responseText),
    }) as unknown as typeof fetch
}

describe('simplePayRequest', () => {
    beforeEach(() => {
        process.env.SIMPLEPAY_MERCHANT_ID_HUF = 'testId'
        process.env.SIMPLEPAY_MERCHANT_KEY_HUF = 'testKey'
        delete process.env.SIMPLEPAY_PRODUCTION
    })

    afterEach(() => {
        delete process.env.SIMPLEPAY_MERCHANT_ID_HUF
        delete process.env.SIMPLEPAY_MERCHANT_KEY_HUF
    })

    it('builds every endpoint url from the one endpoint map', () => {
        expect(getApiUrl('start')).toBe('https://sandbox.simplepay.hu/payment/v2/start')
        process.env.SIMPLEPAY_PRODUCTION = 'true'
        expect(getApiUrl('dogooglepay')).toBe('https://secure.simplepay.hu/payment/v2/dogooglepay')
        delete process.env.SIMPLEPAY_PRODUCTION
        expect(Object.keys(ENDPOINTS)).toContain('cardcancel')
    })

    it('signs the body with the merchant key of the currency and returns the verified response', async () => {
        mockFetch({ body: { transactionId: 1 } })

        await expect(simplePayRequest('start', 'HUF', { orderRef: 'A1' })).resolves.toEqual({ transactionId: 1 })

        const [url, init] = (global.fetch as ReturnType<typeof vi.fn>).mock.calls[0]
        expect(url).toBe('https://sandbox.simplepay.hu/payment/v2/start')
        expect(init.headers.Signature).toBe(generateSignature(init.body, 'testKey'))
    })

    it('throws before sending when the currency has no credentials', async () => {
        delete process.env.SIMPLEPAY_MERCHANT_KEY_HUF
        global.fetch = vi.fn() as unknown as typeof fetch

        await expect(simplePayRequest('start', 'HUF', {})).rejects.toThrow('Missing SimplePay configuration for HUF')
        expect(global.fetch).not.toHaveBeenCalled()
    })

    it('rejects a missing or invalid response signature', async () => {
        mockFetch({ body: {}, signature: null })
        await expect(simplePayRequest('start', 'HUF', {})).rejects.toThrow('Missing response signature')

        mockFetch({ body: {}, signature: 'forged' })
        await expect(simplePayRequest('start', 'HUF', {})).rejects.toThrow('Invalid response signature')
    })

    it('reports the HTTP status for an unsigned failed response', async () => {
        mockFetch({ body: { errorCodes: [5000] }, ok: false, status: 502, signature: null })
        await expect(simplePayRequest('start', 'HUF', {})).rejects.toThrow('SimplePay API error: 502')
    })

    it('throws on signed errorCodes unless the caller accepts the response', async () => {
        mockFetch({ body: { errorCodes: [3004], redirectUrl: 'https://3ds.example' } })
        await expect(simplePayRequest('dogooglepay', 'HUF', {})).rejects.toThrow('SimplePay API error: 3004')

        mockFetch({ body: { errorCodes: [3004], redirectUrl: 'https://3ds.example' } })
        await expect(simplePayRequest('dogooglepay', 'HUF', {}, { acceptErrorResponse: () => true }))
            .resolves.toMatchObject({ redirectUrl: 'https://3ds.example' })
    })
})

describe('simplePayRequest merchant fields', () => {
    beforeEach(() => {
        process.env.SIMPLEPAY_MERCHANT_ID_HUF_SZEP = 'szepId'
        process.env.SIMPLEPAY_MERCHANT_KEY_HUF_SZEP = 'testKey'
        delete process.env.SIMPLEPAY_PRODUCTION
    })

    afterEach(() => {
        delete process.env.SIMPLEPAY_MERCHANT_ID_HUF_SZEP
        delete process.env.SIMPLEPAY_MERCHANT_KEY_HUF_SZEP
    })

    const sentBody = (call = 0) => JSON.parse((global.fetch as ReturnType<typeof vi.fn>).mock.calls[call][1].body)

    it.each(Object.entries(ENDPOINTS))('/%s gets the merchant fields of the merchant account', async (endpoint, { currency }) => {
        mockFetch({ body: {} })

        await simplePayRequest(endpoint as Endpoint, 'HUF_SZEP', { own: 'field' })

        const body = sentBody()
        expect(body).toMatchObject({ merchant: 'szepId', sdkVersion: expect.stringMatching(/^SimplePay_Rrd_/), own: 'field' })
        expect(body.salt).toMatch(/^[0-9a-f]{32}$/)
        if (currency) {
            // the SZÉP card account charges in HUF
            expect(body.currency).toBe('HUF')
        } else {
            expect(body).not.toHaveProperty('currency')
        }
    })

    it('sends a fresh salt on every call', async () => {
        mockFetch({ body: {} })

        await simplePayRequest('status', 'HUF_SZEP', {})
        await simplePayRequest('status', 'HUF_SZEP', {})

        expect(sentBody(0).salt).not.toBe(sentBody(1).salt)
    })
})

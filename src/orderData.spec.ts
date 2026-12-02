import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { startPayment, startRecurringPayment, startTokenPayment } from './index'
import { generateSignature, toISO8601DateString } from './utils'

const basePayment = { orderRef: 'ORDER-1', customerEmail: 'buyer@example.com', total: 1000 }

const orderData = {
    items: [
        { ref: 'SKU-1', title: 'Book', desc: 'Hardcover', amount: 2, price: 400, tax: 27 },
        { title: 'Bookmark', amount: 1, price: 100 },
    ],
    shippingCost: 500,
    discount: 200,
    delivery: { name: 'Buyer', country: 'HU', state: 'Pest', city: 'Budapest', zip: '1111', address: 'Fő utca 1.' },
    invoice: { company: 'Buyer Kft.', fiscalCode: '12345678-1-42', country: 'HU', state: 'Pest', city: 'Budapest', zip: '1111', address: 'Fő utca 1.' },
    customer: 'Buyer',
    extra: { campaign: 'xmas' },
    maySelectEmail: true,
    maySelectInvoice: true,
    maySelectDelivery: ['HU', 'AT'],
}

const recurring = { times: 3, until: toISO8601DateString(new Date(Date.now() + 86_400_000)), maxAmount: 5000 }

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

describe('order data on payment start', () => {
    beforeEach(() => {
        process.env.SIMPLEPAY_MERCHANT_ID_HUF = 'testId'
        process.env.SIMPLEPAY_MERCHANT_KEY_HUF = 'testKey'
    })

    afterEach(() => {
        delete process.env.SIMPLEPAY_MERCHANT_ID_HUF
        delete process.env.SIMPLEPAY_MERCHANT_KEY_HUF
    })

    it('passes every optional order field through on a one-time start', async () => {
        const fetchMock = mockFetch()

        await startPayment({ ...basePayment, ...orderData })

        expect(sentBody(fetchMock)).toMatchObject(orderData)
    })

    it('passes the order fields through on a recurring start', async () => {
        const fetchMock = mockFetch({ transactionId: 501, tokens: ['T1'] })

        await startRecurringPayment({ ...basePayment, ...orderData, customer: 'Buyer', recurring })

        expect(sentBody(fetchMock)).toMatchObject({ items: orderData.items, delivery: orderData.delivery, maySelectDelivery: ['HU', 'AT'] })
    })

    it('leaves the optional fields out when they are not given', async () => {
        const fetchMock = mockFetch()

        await startPayment(basePayment)

        const body = sentBody(fetchMock)
        for (const field of ['items', 'shippingCost', 'discount', 'delivery', 'customer', 'extra', 'maySelectEmail', 'maySelectInvoice', 'maySelectDelivery', 'threeDSReqAuthMethod']) {
            expect(body).not.toHaveProperty(field)
        }
    })

    it('keeps the 30 minute default timeout and accepts a caller timeout', async () => {
        let fetchMock = mockFetch()
        const before = Date.now()
        await startPayment(basePayment)
        const defaultTimeout = Date.parse(sentBody(fetchMock).timeout)
        expect(defaultTimeout).toBeGreaterThanOrEqual(before + 30 * 60 * 1000 - 1000)
        expect(defaultTimeout).toBeLessThanOrEqual(Date.now() + 30 * 60 * 1000)

        fetchMock = mockFetch()
        await startPayment({ ...basePayment, timeout: new Date('2027-01-15T10:00:00Z') })
        expect(sentBody(fetchMock).timeout).toBe('2027-01-15T10:00:00+00:00')

        fetchMock = mockFetch()
        await startPayment({ ...basePayment, timeout: '2027-01-15T12:00:00+02:00' })
        expect(sentBody(fetchMock).timeout).toBe('2027-01-15T12:00:00+02:00')
    })

    it('sends threeDSReqAuthMethod on one-time, recurring and token starts', async () => {
        let fetchMock = mockFetch()
        await startPayment({ ...basePayment, threeDSReqAuthMethod: '01' })
        expect(sentBody(fetchMock).threeDSReqAuthMethod).toBe('01')

        fetchMock = mockFetch({ transactionId: 501, tokens: ['T1'] })
        await startRecurringPayment({ ...basePayment, customer: 'Buyer', recurring, threeDSReqAuthMethod: '05' })
        expect(sentBody(fetchMock).threeDSReqAuthMethod).toBe('05')

        fetchMock = mockFetch()
        await startTokenPayment({ ...basePayment, method: 'CARD', customer: 'Buyer', token: 'T1', threeDSReqAuthMethod: '01' })
        expect(sentBody(fetchMock).threeDSReqAuthMethod).toBe('01')
    })

    it('keeps 02 as the recurring and token default', async () => {
        let fetchMock = mockFetch({ transactionId: 501, tokens: ['T1'] })
        await startRecurringPayment({ ...basePayment, customer: 'Buyer', recurring })
        expect(sentBody(fetchMock).threeDSReqAuthMethod).toBe('02')

        fetchMock = mockFetch()
        await startTokenPayment({ ...basePayment, method: 'CARD', customer: 'Buyer', token: 'T1' })
        expect(sentBody(fetchMock).threeDSReqAuthMethod).toBe('02')
    })

    it('still rejects a forged response and signed errorCodes', async () => {
        mockFetch({ transactionId: 501 }, 'forged')
        await expect(startPayment({ ...basePayment, ...orderData })).rejects.toThrow('Invalid response signature')

        mockFetch({ errorCodes: [5321] })
        await expect(startPayment({ ...basePayment, ...orderData })).rejects.toThrow('SimplePay API error: 5321')
    })
})

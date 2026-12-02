import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { startApplePay, startGooglePay, startPayment, startRecurringPayment, startTokenPayment } from './index'
import { generateSignature } from './utils'

const NOW = new Date('2026-12-02T10:00:00Z')
const IN_30_MINUTES = '2026-12-02T10:30:00+00:00'

const invoice = {
    name: 'Customer Name',
    country: 'HU',
    state: 'Budapest',
    city: 'Budapest',
    zip: '1234',
    address: 'Street 1',
}

const base = {
    orderRef: 'TEST123',
    customerEmail: 'test@example.com',
    total: 1212,
}

const recurring = { times: 3, until: '2027-06-01T00:00:00+00:00', maxAmount: 12000 }

// The fields simplePayRequest adds to every body; the start variants only decide the rest.
const merchantFields = { salt: expect.any(String), merchant: 'testId', sdkVersion: expect.any(String), currency: 'HUF' }

const mockFetch = () => {
    const responseText = JSON.stringify({
        transactionId: '123456',
        orderRef: 'TEST123',
        merchant: 'testId',
        total: '1212',
        applePaySession: { merchantSessionIdentifier: 'SSH1' },
    })
    global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        headers: { get: vi.fn().mockReturnValue(generateSignature(responseText, 'testKey')) },
        text: vi.fn().mockResolvedValue(responseText),
    }) as unknown as typeof fetch
}

const sentRequest = () => {
    const [url, init] = (global.fetch as ReturnType<typeof vi.fn>).mock.calls[0]
    return { path: new URL(url).pathname.replace('/payment/v2', ''), body: JSON.parse(init.body) }
}

describe('payment start variants', () => {
    beforeEach(() => {
        process.env.SIMPLEPAY_MERCHANT_ID_HUF = 'testId'
        process.env.SIMPLEPAY_MERCHANT_KEY_HUF = 'testKey'
        delete process.env.SIMPLEPAY_PRODUCTION
        process.env.SIMPLEPAY_REDIRECT_URL = 'https://shop.example.com/back'
        vi.useFakeTimers({ toFake: ['Date'] })
        vi.setSystemTime(NOW)
        mockFetch()
    })

    afterEach(() => {
        vi.useRealTimers()
        delete process.env.SIMPLEPAY_REDIRECT_URL
    })

    const variants = [
        {
            name: 'one-time',
            start: (extra = {}) => startPayment({ ...base, ...extra, invoice, items: [{ title: 'Book', amount: 1, price: 1212 }] }),
            path: '/start',
            body: {
                orderRef: 'TEST123',
                customerEmail: 'test@example.com',
                language: 'HU',
                methods: ['CARD'],
                total: '1212',
                timeout: IN_30_MINUTES,
                url: 'https://shop.example.com/back',
                invoice,
                items: [{ title: 'Book', amount: 1, price: 1212 }],
            },
        },
        {
            name: 'recurring',
            start: (extra = {}) => startRecurringPayment({ ...base, ...extra, customer: 'Radharadhya Dasa', recurring, invoice }),
            path: '/start',
            body: {
                orderRef: 'TEST123',
                customer: 'Radharadhya Dasa',
                customerEmail: 'test@example.com',
                language: 'HU',
                methods: ['CARD'],
                recurring,
                total: '1212',
                timeout: IN_30_MINUTES,
                url: 'https://shop.example.com/back',
                invoice,
                threeDSReqAuthMethod: '02',
            },
        },
        {
            name: 'token',
            start: (extra = {}) => startTokenPayment({ ...base, ...extra, method: 'CARD', customer: 'Radharadhya Dasa', token: 'TOKEN1', invoice }),
            path: '/dorecurring',
            body: {
                orderRef: 'TEST123',
                customer: 'Radharadhya Dasa',
                customerEmail: 'test@example.com',
                language: 'HU',
                methods: ['CARD'],
                token: 'TOKEN1',
                type: 'MIT',
                threeDSReqAuthMethod: '02',
                total: '1212',
                timeout: IN_30_MINUTES,
                url: 'https://shop.example.com/back',
                invoice,
            },
        },
        {
            name: 'Google Pay',
            start: (extra = {}) => startGooglePay({ ...base, ...extra, googlePayToken: 'GTOKEN', invoice }),
            path: '/dogooglepay',
            body: {
                googlePayToken: 'GTOKEN',
                total: '1212',
                type: 'CIT',
                orderRef: 'TEST123',
                url: 'https://shop.example.com/back',
                customerEmail: 'test@example.com',
                language: 'HU',
                timeout: IN_30_MINUTES,
                invoice,
            },
        },
        {
            name: 'Apple Pay',
            start: (extra = {}) => startApplePay({ ...base, ...extra, domain: 'shop.example.com', invoice }),
            path: '/startapplepay',
            body: {
                orderRef: 'TEST123',
                domain: 'shop.example.com',
                total: '1212',
                customerEmail: 'test@example.com',
                language: 'HU',
                timeout: IN_30_MINUTES,
                invoice,
            },
        },
    ]

    it.each(variants)('$name posts its start body to $path', async ({ start, path, body }) => {
        await start()

        const sent = sentRequest()
        expect(sent.path).toBe(path)
        expect(sent.body).toEqual({ ...merchantFields, ...body })
    })

    it.each(variants)('$name sends the caller\'s timeout date', async ({ start }) => {
        await start({ timeout: new Date('2026-12-02T12:00:00Z') })

        expect(sentRequest().body.timeout).toBe('2026-12-02T12:00:00+00:00')
    })

    it.each(variants)('$name sends the caller\'s timeout string as given', async ({ start }) => {
        await start({ timeout: '2026-12-03T08:00:00+01:00' })

        expect(sentRequest().body.timeout).toBe('2026-12-03T08:00:00+01:00')
    })

    it('recurring defaults until to six months from the start, not from import', async () => {
        vi.setSystemTime(new Date('2027-03-01T00:00:00Z'))

        await startRecurringPayment({
            ...base,
            customer: 'Radharadhya Dasa',
            recurring: { times: 3, maxAmount: 12000 } as typeof recurring,
        })

        expect(sentRequest().body.recurring).toEqual({ times: 3, until: '2027-08-28T00:00:00+00:00', maxAmount: 12000 })
    })
})

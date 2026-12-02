import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { getTransactionStatus } from './index'
import { generateSignature } from './utils'

const KEYS: Record<string, string> = { testId: 'testKey', testIdSzep: 'testKeySzep' }

const mockFetch = (body: object, { signature, key = 'testKey' }: { signature?: string, key?: string } = {}) => {
    const responseText = JSON.stringify(body)
    const header = signature ?? generateSignature(responseText, key)
    const fetchMock = vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        headers: { get: vi.fn().mockReturnValue(header) },
        text: vi.fn().mockResolvedValue(responseText),
    })
    global.fetch = fetchMock as unknown as typeof fetch
    return fetchMock
}

const sentRequest = (fetchMock: ReturnType<typeof vi.fn>) => {
    const [url, init] = fetchMock.mock.calls[0]
    const body = JSON.parse(init.body)
    expect(init.headers.Signature).toBe(generateSignature(init.body, KEYS[body.merchant]))
    return { url, body }
}

describe('transactions', () => {
    beforeEach(() => {
        process.env.SIMPLEPAY_MERCHANT_ID_HUF = 'testId'
        process.env.SIMPLEPAY_MERCHANT_KEY_HUF = 'testKey'
        process.env.SIMPLEPAY_MERCHANT_ID_HUF_SZEP = 'testIdSzep'
        process.env.SIMPLEPAY_MERCHANT_KEY_HUF_SZEP = 'testKeySzep'
    })

    afterEach(() => {
        delete process.env.SIMPLEPAY_MERCHANT_ID_HUF
        delete process.env.SIMPLEPAY_MERCHANT_KEY_HUF
        delete process.env.SIMPLEPAY_MERCHANT_ID_HUF_SZEP
        delete process.env.SIMPLEPAY_MERCHANT_KEY_HUF_SZEP
    })

    describe('getTransactionStatus', () => {
        const statusResponse = { salt: 's', merchant: 'testId', orderRef: 'ORDER-1', transactionId: 501234567, status: 'FINISHED', endState: true }

        it('looks up a transaction by transactionId and returns its status and end state', async () => {
            const fetchMock = mockFetch(statusResponse)

            await expect(getTransactionStatus({ transactionId: '501234567' })).resolves.toMatchObject({ status: 'FINISHED', endState: true })

            const { url, body } = sentRequest(fetchMock)
            expect(url).toBe('https://sandbox.simplepay.hu/payment/v2/status')
            expect(body).toMatchObject({ merchant: 'testId', transactionId: 501234567 })
            expect(body).not.toHaveProperty('orderRef')
            expect(body.salt).toMatch(/^[0-9a-f]{32}$/)
            expect(body.sdkVersion).toBeDefined()
        })

        it('looks up a transaction by orderRef with the merchant account of the currency', async () => {
            const fetchMock = mockFetch({ ...statusResponse, merchant: 'testIdSzep', status: 'INPAYMENT', endState: false }, { key: 'testKeySzep' })

            await expect(getTransactionStatus({ orderRef: 'ORDER-1', currency: 'HUF_SZEP' })).resolves.toMatchObject({ status: 'INPAYMENT', endState: false })

            const { body } = sentRequest(fetchMock)
            expect(body).toMatchObject({ merchant: 'testIdSzep', orderRef: 'ORDER-1' })
            expect(body).not.toHaveProperty('transactionId')
        })

        it('requires exactly one of transactionId and orderRef', async () => {
            const fetchMock = mockFetch(statusResponse)

            await expect(getTransactionStatus({} as any)).rejects.toThrow('exactly one of transactionId or orderRef')
            await expect(getTransactionStatus({ transactionId: 1, orderRef: 'ORDER-1' } as any)).rejects.toThrow('exactly one of transactionId or orderRef')
            expect(fetchMock).not.toHaveBeenCalled()
        })

        it('rejects an invalid transactionId before sending', async () => {
            const fetchMock = mockFetch(statusResponse)

            await expect(getTransactionStatus({ transactionId: 'abc' })).rejects.toThrow('Invalid transaction id')
            expect(fetchMock).not.toHaveBeenCalled()
        })

        it('rejects a response with an invalid signature', async () => {
            mockFetch(statusResponse, { signature: 'forged' })

            await expect(getTransactionStatus({ orderRef: 'ORDER-1' })).rejects.toThrow('Invalid response signature')
        })

        it('throws on signed errorCodes', async () => {
            mockFetch({ salt: 's', errorCodes: [5017] })

            await expect(getTransactionStatus({ orderRef: 'ORDER-1' })).rejects.toThrow('SimplePay API error: 5017')
        })
    })
})

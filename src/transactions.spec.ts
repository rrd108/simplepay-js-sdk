import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { getTransactionStatus, queryTransactions, refund } from './index'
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

    describe('queryTransactions', () => {
        const queryResponse = {
            salt: 's',
            merchant: 'testId',
            totalCount: 2,
            transactions: [
                { salt: 's', merchant: 'testId', orderRef: 'ORDER-1', transactionId: 501, status: 'FINISHED', total: 1000, remainingTotal: 400, method: 'CARD', paymentDate: '2026-12-01T10:00:00+01:00', finishDate: '2026-12-01T10:01:00+01:00' },
                { salt: 's', merchant: 'testId', orderRef: 'ORDER-2', transactionId: 502, status: 'INIT', total: 500, remainingTotal: 500, method: 'CARD', paymentDate: '2026-12-01T11:00:00+01:00' },
            ],
        }

        it('looks up transactions by ids and order refs and returns them', async () => {
            const fetchMock = mockFetch(queryResponse)

            const result = await queryTransactions({ transactionIds: [501, '502'], orderRefs: ['ORDER-1'] })

            expect(result.totalCount).toBe(2)
            expect(result.transactions.map(t => t.status)).toEqual(['FINISHED', 'INIT'])
            const { url, body } = sentRequest(fetchMock)
            expect(url).toBe('https://sandbox.simplepay.hu/payment/v2/query')
            expect(body).toMatchObject({ merchant: 'testId', transactionIds: ['501', '502'], orderRefs: ['ORDER-1'] })
            expect(body).not.toHaveProperty('detailed')
            expect(body).not.toHaveProperty('refunds')
        })

        it('sends the detailed and refunds options and returns their fields', async () => {
            const refunded = {
                ...queryResponse.transactions[0],
                currency: 'HUF',
                customerEmail: 'buyer@example.com',
                refundStatus: 'PARTIAL',
                refunds: [{ transactionId: 601, refundTotal: 600, refundDate: '2026-12-02T09:00:00+01:00', status: 'FINISHED' }],
            }
            const fetchMock = mockFetch({ ...queryResponse, totalCount: 1, transactions: [refunded] })

            const result = await queryTransactions({ orderRefs: ['ORDER-1'], detailed: true, refunds: true })

            const [transaction] = result.transactions
            expect(transaction.customerEmail).toBe('buyer@example.com')
            expect(transaction.refundStatus).toBe('PARTIAL')
            expect(transaction.refunds[0].refundTotal).toBe(600)
            expect(sentRequest(fetchMock).body).toMatchObject({ orderRefs: ['ORDER-1'], detailed: true, refunds: true })
        })

        it('requires at least one transaction id or order ref', async () => {
            const fetchMock = mockFetch(queryResponse)

            await expect(queryTransactions({})).rejects.toThrow('at least one transactionId or orderRef')
            await expect(queryTransactions({ transactionIds: [], orderRefs: [] })).rejects.toThrow('at least one transactionId or orderRef')
            await expect(queryTransactions({ transactionIds: ['abc'] })).rejects.toThrow('Invalid transaction id')
            expect(fetchMock).not.toHaveBeenCalled()
        })

        it('rejects a response with an invalid signature', async () => {
            mockFetch(queryResponse, { signature: 'forged' })

            await expect(queryTransactions({ orderRefs: ['ORDER-1'] })).rejects.toThrow('Invalid response signature')
        })

        it('throws on signed errorCodes', async () => {
            mockFetch({ salt: 's', errorCodes: [5018] })

            await expect(queryTransactions({ orderRefs: ['ORDER-1'] })).rejects.toThrow('SimplePay API error: 5018')
        })
    })

    describe('refund', () => {
        const refundResponse = { salt: 's', merchant: 'testId', orderRef: 'ORDER-1', currency: 'HUF', transactionId: 501, refundTransactionId: 601, refundTotal: 400, remainingTotal: 600 }

        it('refunds part of a transaction by orderRef and returns the remaining total', async () => {
            const fetchMock = mockFetch(refundResponse)

            await expect(refund({ orderRef: 'ORDER-1', refundTotal: 400 }))
                .resolves.toMatchObject({ refundTransactionId: 601, refundTotal: 400, remainingTotal: 600 })

            const { url, body } = sentRequest(fetchMock)
            expect(url).toBe('https://sandbox.simplepay.hu/payment/v2/refund')
            expect(body).toMatchObject({ merchant: 'testId', orderRef: 'ORDER-1', currency: 'HUF', refundTotal: 400 })
            expect(body).not.toHaveProperty('transactionId')
        })

        it('refunds by transactionId with the merchant account of the currency', async () => {
            const fetchMock = mockFetch({ ...refundResponse, merchant: 'testIdSzep', remainingTotal: 0 }, { key: 'testKeySzep' })

            await expect(refund({ transactionId: '501', refundTotal: '1000', currency: 'HUF_SZEP' })).resolves.toMatchObject({ remainingTotal: 0 })

            const { body } = sentRequest(fetchMock)
            expect(body).toMatchObject({ merchant: 'testIdSzep', transactionId: 501, currency: 'HUF', refundTotal: 1000 })
            expect(body).not.toHaveProperty('orderRef')
        })

        it('validates the identifier and the amount before sending', async () => {
            const fetchMock = mockFetch(refundResponse)

            await expect(refund({ refundTotal: 100 } as any)).rejects.toThrow('exactly one of transactionId or orderRef')
            await expect(refund({ orderRef: 'ORDER-1', transactionId: 501, refundTotal: 100 } as any)).rejects.toThrow('exactly one of transactionId or orderRef')
            await expect(refund({ orderRef: 'ORDER-1', refundTotal: 0 })).rejects.toThrow('Invalid refund total')
            await expect(refund({ orderRef: 'ORDER-1', refundTotal: 'abc' })).rejects.toThrow('Invalid refund total')
            expect(fetchMock).not.toHaveBeenCalled()
        })

        it('rejects a response with an invalid signature', async () => {
            mockFetch(refundResponse, { signature: 'forged' })

            await expect(refund({ orderRef: 'ORDER-1', refundTotal: 400 })).rejects.toThrow('Invalid response signature')
        })

        it('throws on signed errorCodes', async () => {
            mockFetch({ salt: 's', errorCodes: [5321] })

            await expect(refund({ orderRef: 'ORDER-1', refundTotal: 400 })).rejects.toThrow('SimplePay API error: 5321')
        })
    })
})

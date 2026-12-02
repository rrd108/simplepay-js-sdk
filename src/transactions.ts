import crypto from 'crypto'
import { Currency, RefundData, SimplePayQueryRequestBody, SimplePayQueryResponse, SimplePayRefundRequestBody, SimplePayRefundResponse, SimplePayStatusRequestBody, SimplePayTransactionStatusResponse, TransactionIdentifier, TransactionQuery, TransactionStatusQuery } from './types'
import { getSimplePayCredentials, simplePayRequest, simplepayLogger, toTransactionId } from './utils'

// The one identifier the caller passed, as SimplePay expects it in the request body.
const toIdentifierBody = (identifier: TransactionIdentifier) => {
    const { transactionId, orderRef } = identifier as { transactionId?: string | number, orderRef?: string }
    const hasTransactionId = transactionId !== undefined && transactionId !== ''
    const hasOrderRef = orderRef !== undefined && orderRef !== ''
    if (hasTransactionId === hasOrderRef) {
        throw new Error('Pass exactly one of transactionId or orderRef')
    }

    return hasTransactionId ? { transactionId: toTransactionId(transactionId!) } : { orderRef }
}

/**
 * Lightweight status lookup of one transaction (`POST /status`).
 * Pass exactly one of `transactionId` or `orderRef`; `currency` picks the merchant account (default HUF).
 */
const getTransactionStatus = async (query: TransactionStatusQuery) => {
    const identifier = toIdentifierBody(query)
    const currency = query.currency || 'HUF'
    const { merchantId, sdkVersion } = getSimplePayCredentials(currency)
    simplepayLogger({ function: 'SimplePay/getTransactionStatus', ...identifier })

    const requestBody: SimplePayStatusRequestBody = {
        salt: crypto.randomBytes(16).toString('hex'),
        merchant: merchantId,
        sdkVersion,
        ...identifier,
    }

    return simplePayRequest<SimplePayTransactionStatusResponse>('status', currency, requestBody)
}

/**
 * Looks up one or more transactions (`POST /query`) by `transactionIds` and/or `orderRefs`.
 * `detailed` adds the order data, `refunds` adds the refund status and refunds; the response type follows these flags.
 */
const queryTransactions = async <Q extends TransactionQuery>(query: Q): Promise<SimplePayQueryResponse<Q>> => {
    const transactionIds = query.transactionIds?.map(id => String(toTransactionId(id))) ?? []
    const orderRefs = query.orderRefs ?? []
    if (transactionIds.length === 0 && orderRefs.length === 0) {
        throw new Error('Pass at least one transactionId or orderRef')
    }

    const currency = query.currency || 'HUF'
    const { merchantId, sdkVersion } = getSimplePayCredentials(currency)
    simplepayLogger({ function: 'SimplePay/queryTransactions', transactionIds, orderRefs })

    const requestBody: SimplePayQueryRequestBody = {
        salt: crypto.randomBytes(16).toString('hex'),
        merchant: merchantId,
        sdkVersion,
    }
    if (transactionIds.length) {
        requestBody.transactionIds = transactionIds
    }
    if (orderRefs.length) {
        requestBody.orderRefs = orderRefs
    }
    if (query.detailed) {
        requestBody.detailed = true
    }
    if (query.refunds) {
        requestBody.refunds = true
    }

    return simplePayRequest<SimplePayQueryResponse<Q>>('query', currency, requestBody)
}

/**
 * Refunds a FINISHED transaction fully or partially (`POST /refund`), by exactly one of `transactionId` or `orderRef`.
 * `currency` must be the transaction's currency; it also picks the merchant account (default HUF).
 * Partial refunds can be repeated until the original amount is used up.
 */
const refund = async (refundData: RefundData) => {
    const identifier = toIdentifierBody(refundData)
    const refundTotal = Number(refundData.refundTotal)
    if (!Number.isFinite(refundTotal) || refundTotal <= 0) {
        throw new Error(`Invalid refund total: ${refundData.refundTotal}`)
    }

    const currency = refundData.currency || 'HUF'
    const { merchantId, sdkVersion } = getSimplePayCredentials(currency)
    simplepayLogger({ function: 'SimplePay/refund', ...identifier, refundTotal })

    const requestBody: SimplePayRefundRequestBody = {
        salt: crypto.randomBytes(16).toString('hex'),
        merchant: merchantId,
        sdkVersion,
        ...identifier,
        currency: currency.replace('_SZEP', '') as Currency,
        refundTotal,
    }

    return simplePayRequest<SimplePayRefundResponse>('refund', currency, requestBody)
}

export { getTransactionStatus, queryTransactions, refund }

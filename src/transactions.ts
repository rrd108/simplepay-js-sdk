import crypto from 'crypto'
import { SimplePayQueryRequestBody, SimplePayQueryResponse, SimplePayStatusRequestBody, SimplePayTransactionStatusResponse, TransactionQuery, TransactionStatusQuery } from './types'
import { getSimplePayCredentials, simplePayRequest, simplepayLogger, toTransactionId } from './utils'

/**
 * Lightweight status lookup of one transaction (`POST /status`).
 * Pass exactly one of `transactionId` or `orderRef`; `currency` picks the merchant account (default HUF).
 */
const getTransactionStatus = async (query: TransactionStatusQuery) => {
    const { transactionId, orderRef } = query as { transactionId?: string | number, orderRef?: string }
    const hasTransactionId = transactionId !== undefined && transactionId !== ''
    const hasOrderRef = orderRef !== undefined && orderRef !== ''
    if (hasTransactionId === hasOrderRef) {
        throw new Error('Pass exactly one of transactionId or orderRef')
    }

    const currency = query.currency || 'HUF'
    const { merchantId, sdkVersion } = getSimplePayCredentials(currency)
    simplepayLogger({ function: 'SimplePay/getTransactionStatus', transactionId, orderRef })

    const requestBody: SimplePayStatusRequestBody = {
        salt: crypto.randomBytes(16).toString('hex'),
        merchant: merchantId,
        sdkVersion,
        ...(hasTransactionId ? { transactionId: toTransactionId(transactionId!) } : { orderRef }),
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

export { getTransactionStatus, queryTransactions }

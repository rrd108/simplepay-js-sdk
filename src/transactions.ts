import crypto from 'crypto'
import { SimplePayStatusRequestBody, SimplePayTransactionStatusResponse, TransactionStatusQuery } from './types'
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

export { getTransactionStatus }

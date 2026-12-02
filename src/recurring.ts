import crypto from 'crypto'
import { PaymentConfig, StartPaymentConfig, SimplePayRecurringRequestBody, RecurringPaymentData, TokenPaymentData, SimplePayTokenRequestBody, SimplePayCancelCardRequestBody, Currency, SimplePayRecurringResponse, SimplePayTokenResponse, SimplePayCancelCardResponse } from './types'
import { getSimplePayCredentials, simplepayLogger, toISO8601DateString, simplePayRequest, resolveRedirectUrl, resolveReturnUrls, resolveTimeout, pickOrderData } from './utils'

const INTERVAL_IN_MONTHS = 6
const DEFAULT_UNTIL = new Date(Date.now() + INTERVAL_IN_MONTHS * 30 * 24 * 60 * 60 * 1000)
const DEFAULT_MAX_AMOUNT = 12000
const DEFAULT_TIMES = 3

const startRecurringPayment = async (paymentData: RecurringPaymentData, config: StartPaymentConfig = {}) => {
    simplepayLogger({ function: 'SimplePay/startRecurringPayment', orderRef: paymentData.orderRef })
    const currency = paymentData.currency || 'HUF'
    const { merchantId, sdkVersion } = getSimplePayCredentials(currency)
    simplepayLogger({ function: 'SimplePay/startRecurringPayment', merchantId })

    const requestBody: SimplePayRecurringRequestBody = {
        salt: crypto.randomBytes(16).toString('hex'),
        merchant: merchantId,
        orderRef: paymentData.orderRef,
        currency: currency.replace('_SZEP', '') as Currency,
        customer: paymentData.customer,
        customerEmail: paymentData.customerEmail,
        language: paymentData.language || 'HU',
        sdkVersion,
        methods: ['CARD'],
        recurring: {
            times: paymentData.recurring.times || DEFAULT_TIMES,
            until: paymentData.recurring.until || toISO8601DateString(DEFAULT_UNTIL),
            maxAmount: paymentData.recurring.maxAmount || DEFAULT_MAX_AMOUNT
        },
        total: String(paymentData.total),
        timeout: resolveTimeout(paymentData.timeout),
        ...resolveReturnUrls(config),
        invoice: paymentData.invoice,
        ...pickOrderData(paymentData),
        threeDSReqAuthMethod: paymentData.threeDSReqAuthMethod || '02',
    }

    return simplePayRequest<SimplePayRecurringResponse>('start', currency, requestBody)
}

const startTokenPayment = async (paymentData: TokenPaymentData, config: PaymentConfig = {}) => {
    simplepayLogger({ function: 'SimplePay/startTokenPayment', orderRef: paymentData.orderRef })
    const currency = paymentData.currency || 'HUF'
    const { merchantId, sdkVersion } = getSimplePayCredentials(currency)
    simplepayLogger({ function: 'SimplePay/startTokenPayment', merchantId })

    const requestBody: SimplePayTokenRequestBody = {
        salt: crypto.randomBytes(16).toString('hex'),
        merchant: merchantId,
        orderRef: paymentData.orderRef,
        currency: currency.replace('_SZEP', '') as Currency,
        customer: paymentData.customer,
        customerEmail: paymentData.customerEmail,
        language: paymentData.language || 'HU',
        sdkVersion,
        methods: ['CARD'],
        token: paymentData.token,
        type: 'MIT',
        threeDSReqAuthMethod: paymentData.threeDSReqAuthMethod || '02',
        total: String(paymentData.total),
        timeout: resolveTimeout(),
        url: resolveRedirectUrl(config.redirectUrl),
        invoice: paymentData.invoice,
    }

    return simplePayRequest<SimplePayTokenResponse>('dorecurring', currency, requestBody)
}

// currency picks the merchant account the card was registered on
const cancelCard = async (cardId: string, currency: Currency = 'HUF') => {
    simplepayLogger({ function: 'SimplePay/cancelCard', cardId })
    const { merchantId, sdkVersion } = getSimplePayCredentials(currency)

    const requestBody: SimplePayCancelCardRequestBody = {
        salt: crypto.randomBytes(16).toString('hex'),
        cardId,
        merchant: merchantId,
        sdkVersion,
    }
    return simplePayRequest<SimplePayCancelCardResponse>('cardcancel', currency, requestBody)
}

export { startRecurringPayment, startTokenPayment, cancelCard }

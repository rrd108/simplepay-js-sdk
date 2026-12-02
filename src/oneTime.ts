import crypto from 'crypto'
import { Currency, PaymentConfig, PaymentData, SimplePayRequestBody, SimplePayResponse } from './types'
import { simplepayLogger, getSimplePayCredentials, toISO8601DateString, simplePayRequest, resolveRedirectUrl } from './utils'

const startPayment = async (paymentData: PaymentData, config: PaymentConfig = {}) => {
    simplepayLogger({ function: 'SimplePay/startPayment', orderRef: paymentData.orderRef })
    const currency = paymentData.currency || 'HUF'
    const { merchantId, sdkVersion } = getSimplePayCredentials(currency)
    simplepayLogger({ function: 'SimplePay/startPayment', merchantId })

    const requestBody: SimplePayRequestBody = {
        salt: crypto.randomBytes(16).toString('hex'),
        merchant: merchantId,
        orderRef: paymentData.orderRef,
        currency: currency.replace('_SZEP', '') as Currency,
        customerEmail: paymentData.customerEmail,
        language: paymentData.language || 'HU',
        sdkVersion,
        methods: [paymentData.method || 'CARD'],
        total: String(paymentData.total),
        timeout: toISO8601DateString(new Date(Date.now() + 30 * 60 * 1000)),
        url: resolveRedirectUrl(config.redirectUrl),
        invoice: paymentData.invoice,
    }

    return simplePayRequest<SimplePayResponse>('start', currency, requestBody)
}

export { startPayment }

import crypto from 'crypto'
import { Currency, StartPaymentConfig, PaymentData, SimplePayRequestBody, SimplePayResponse } from './types'
import { simplepayLogger, getSimplePayCredentials, simplePayRequest, resolveReturnUrls, resolveTimeout, pickOrderData } from './utils'

const startPayment = async (paymentData: PaymentData, config: StartPaymentConfig = {}) => {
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
        timeout: resolveTimeout(paymentData.timeout),
        ...resolveReturnUrls(config),
        invoice: paymentData.invoice,
        ...pickOrderData(paymentData),
    }

    // one-time payments send it only when the caller sets it
    if (paymentData.threeDSReqAuthMethod) {
        requestBody.threeDSReqAuthMethod = paymentData.threeDSReqAuthMethod
    }

    return simplePayRequest<SimplePayResponse>('start', currency, requestBody)
}

export { startPayment }

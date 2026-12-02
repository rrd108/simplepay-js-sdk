import { StartPaymentConfig, PaymentData, SimplePayRequestBody, SimplePayResponse } from './types'
import { simplepayLogger, simplePayRequest, resolveReturnUrls, resolveTimeout, pickOrderData } from './utils'

const startPayment = async (paymentData: PaymentData, config: StartPaymentConfig = {}) => {
    simplepayLogger({ function: 'SimplePay/startPayment', orderRef: paymentData.orderRef })
    const currency = paymentData.currency || 'HUF'

    const requestBody: SimplePayRequestBody = {
        orderRef: paymentData.orderRef,
        customerEmail: paymentData.customerEmail,
        language: paymentData.language || 'HU',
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

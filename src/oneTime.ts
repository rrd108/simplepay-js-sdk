import { StartPaymentConfig, PaymentData, SimplePayRequestBody, SimplePayResponse } from './types'
import { simplepayLogger, simplePayRequest } from './utils'
import { pageStartFields } from './paymentStart'

const startPayment = async (paymentData: PaymentData, config: StartPaymentConfig = {}) => {
    simplepayLogger({ function: 'SimplePay/startPayment', orderRef: paymentData.orderRef })
    const currency = paymentData.currency || 'HUF'

    const requestBody: SimplePayRequestBody = {
        ...pageStartFields(paymentData, config),
        methods: [paymentData.method || 'CARD'],
        // one-time payments send it only when the caller sets it
        ...(paymentData.threeDSReqAuthMethod ? { threeDSReqAuthMethod: paymentData.threeDSReqAuthMethod } : {}),
    }

    return simplePayRequest<SimplePayResponse>('start', currency, requestBody)
}

export { startPayment }

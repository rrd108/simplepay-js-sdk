import { GooglePayPaymentData, PaymentConfig, SimplePayGooglePayRequestBody, SimplePayGooglePayResponse } from './types'
import { simplePayRequest, simplepayLogger } from './utils'
import { urlStartFields } from './paymentStart'

const THREE_DS_CHALLENGE_CODE = '3004'

const isGooglePayThreeDsChallenge = (response: SimplePayGooglePayResponse) => {
    if (typeof response.redirectUrl !== 'string' || response.redirectUrl.length === 0) {
        return false
    }

    if (!Array.isArray(response.errorCodes)) {
        return false
    }

    return response.errorCodes.some((code) => String(code) === THREE_DS_CHALLENGE_CODE)
}

const startGooglePay = async (paymentData: GooglePayPaymentData, config: PaymentConfig = {}) => {
    simplepayLogger({ function: 'SimplePay/startGooglePay', orderRef: paymentData.orderRef })

    if (!paymentData.googlePayToken) {
        throw new Error('Missing Google Pay token')
    }

    const currency = paymentData.currency || 'HUF'
    if (currency === 'HUF_SZEP') {
        throw new Error('Google Pay does not support HUF_SZEP')
    }

    const requestBody: SimplePayGooglePayRequestBody = {
        ...urlStartFields(paymentData, config),
        googlePayToken: paymentData.googlePayToken,
        type: 'CIT',
        // no threeDSReqAuthMethod: the wallet start has never sent one
    }

    // 3004 asks the browser to open the 3DS challenge. It is a signed handoff, not a failed charge.
    return simplePayRequest<SimplePayGooglePayResponse>('dogooglepay', currency, requestBody, {
        acceptErrorResponse: isGooglePayThreeDsChallenge,
    })
}

export { startGooglePay }

import crypto from 'crypto'
import { GooglePayPaymentData, PaymentConfig, SimplePayGooglePayRequestBody, SimplePayGooglePayResponse } from './types'
import { getSimplePayCredentials, resolveRedirectUrl, simplePayRequest, simplepayLogger, toISO8601DateString } from './utils'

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

    const { merchantId, sdkVersion } = getSimplePayCredentials(currency)

    const url = resolveRedirectUrl(config.redirectUrl)

    const requestBody: SimplePayGooglePayRequestBody = {
        salt: crypto.randomBytes(16).toString('hex'),
        merchant: merchantId,
        googlePayToken: paymentData.googlePayToken,
        sdkVersion,
        currency,
        total: String(paymentData.total),
        type: 'CIT',
        orderRef: paymentData.orderRef,
        url,
        customerEmail: paymentData.customerEmail,
        language: paymentData.language || 'HU',
        timeout: toISO8601DateString(new Date(Date.now() + 30 * 60 * 1000)),
    }

    if (paymentData.invoice) {
        requestBody.invoice = paymentData.invoice
    }

    // 3004 asks the browser to open the 3DS challenge. It is a signed handoff, not a failed charge.
    return simplePayRequest<SimplePayGooglePayResponse>('dogooglepay', currency, requestBody, {
        acceptErrorResponse: isGooglePayThreeDsChallenge,
    })
}

export { startGooglePay }

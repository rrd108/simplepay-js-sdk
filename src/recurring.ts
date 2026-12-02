import { PaymentConfig, StartPaymentConfig, SimplePayRecurringRequestBody, RecurringPaymentData, TokenPaymentData, SimplePayTokenRequestBody, SimplePayCancelCardRequestBody, Currency, SimplePayRecurringResponse, SimplePayTokenResponse, SimplePayCancelCardResponse } from './types'
import { simplepayLogger, toISO8601DateString, simplePayRequest } from './utils'
import { pageStartFields, urlStartFields } from './paymentStart'

const INTERVAL_IN_MONTHS = 6
const DEFAULT_MAX_AMOUNT = 12000
const DEFAULT_TIMES = 3

// Computed per call, so a long-running server does not send a date frozen at import.
const defaultUntil = () => toISO8601DateString(new Date(Date.now() + INTERVAL_IN_MONTHS * 30 * 24 * 60 * 60 * 1000))

const startRecurringPayment = async (paymentData: RecurringPaymentData, config: StartPaymentConfig = {}) => {
    simplepayLogger({ function: 'SimplePay/startRecurringPayment', orderRef: paymentData.orderRef })
    const currency = paymentData.currency || 'HUF'

    const requestBody: SimplePayRecurringRequestBody = {
        ...pageStartFields(paymentData, config),
        // required for card registration, so stated even though order data carries it too
        customer: paymentData.customer,
        methods: ['CARD'],
        recurring: {
            times: paymentData.recurring.times || DEFAULT_TIMES,
            until: paymentData.recurring.until || defaultUntil(),
            maxAmount: paymentData.recurring.maxAmount || DEFAULT_MAX_AMOUNT
        },
        threeDSReqAuthMethod: paymentData.threeDSReqAuthMethod || '02',
    }

    return simplePayRequest<SimplePayRecurringResponse>('start', currency, requestBody)
}

const startTokenPayment = async (paymentData: TokenPaymentData, config: PaymentConfig = {}) => {
    simplepayLogger({ function: 'SimplePay/startTokenPayment', orderRef: paymentData.orderRef })
    const currency = paymentData.currency || 'HUF'

    const requestBody: SimplePayTokenRequestBody = {
        ...urlStartFields(paymentData, config),
        customer: paymentData.customer,
        methods: ['CARD'],
        token: paymentData.token,
        type: 'MIT',
        threeDSReqAuthMethod: paymentData.threeDSReqAuthMethod || '02',
    }

    return simplePayRequest<SimplePayTokenResponse>('dorecurring', currency, requestBody)
}

// currency picks the merchant account the card was registered on
const cancelCard = async (cardId: string, currency: Currency = 'HUF') => {
    simplepayLogger({ function: 'SimplePay/cancelCard', cardId })

    const requestBody: SimplePayCancelCardRequestBody = { cardId }
    return simplePayRequest<SimplePayCancelCardResponse>('cardcancel', currency, requestBody)
}

export { startRecurringPayment, startTokenPayment, cancelCard }

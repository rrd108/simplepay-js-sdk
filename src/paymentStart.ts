import { ISO8601DateString, InvoiceAddress, Language, PaymentConfig, PaymentData, SimplePayUrls, StartData, StartPaymentConfig } from './types'
import { toISO8601DateString } from './utils'

// Decides the start fields once; each payment start variant adds only its own fields and 3DS default.

const DEFAULT_TIMEOUT_MS = 30 * 60 * 1000

// The payment deadline: the caller's date, or 30 minutes from now.
const resolveTimeout = (timeout?: Date | ISO8601DateString): ISO8601DateString => {
    if (timeout === undefined) {
        return toISO8601DateString(new Date(Date.now() + DEFAULT_TIMEOUT_MS))
    }

    return timeout instanceof Date ? toISO8601DateString(timeout) : timeout
}

const SANDBOX_REDIRECT_URL = 'http://url.to.redirect'

const isAbsoluteHttpsUrl = (url: string) => {
    try {
        return new URL(url).protocol === 'https:'
    } catch {
        return false
    }
}

// In production the return url must be set and absolute https; the sandbox keeps a placeholder fallback.
const resolveRedirectUrl = (redirectUrl?: string) => {
    const url = redirectUrl || process.env.SIMPLEPAY_REDIRECT_URL
    if (process.env.SIMPLEPAY_PRODUCTION !== 'true') {
        return url || SANDBOX_REDIRECT_URL
    }

    if (!url || !isAbsoluteHttpsUrl(url)) {
        throw new Error('SimplePay return url must be absolute https in production')
    }

    return url
}

// The urls object when given, otherwise the single url.
const resolveReturnUrls = (config: StartPaymentConfig): { url: string } | { urls: SimplePayUrls } => {
    if (!config.urls) {
        return { url: resolveRedirectUrl(config.redirectUrl) }
    }

    const { success, fail, cancel, timeout } = config.urls
    const urls = { success, fail, cancel, timeout }
    if (process.env.SIMPLEPAY_PRODUCTION === 'true' && !Object.values(urls).every(url => typeof url === 'string' && isAbsoluteHttpsUrl(url))) {
        throw new Error('SimplePay return urls must be absolute https in production')
    }

    return { urls }
}

const ORDER_DATA_FIELDS = ['items', 'shippingCost', 'discount', 'delivery', 'customer', 'extra', 'maySelectEmail', 'maySelectInvoice', 'maySelectDelivery'] as const

// The optional order fields the caller set, so unset ones stay out of the request body.
const pickOrderData = (paymentData: PaymentData) =>
    Object.fromEntries(
        ORDER_DATA_FIELDS
            .filter(field => paymentData[field] !== undefined)
            .map(field => [field, paymentData[field]]),
    ) as Pick<PaymentData, typeof ORDER_DATA_FIELDS[number]>

export interface StartFields {
    orderRef: string
    customerEmail: string
    language: Language
    total: string
    timeout: ISO8601DateString
    invoice?: InvoiceAddress
}

// The fields every start sends: Apple Pay's /startapplepay takes only these.
export const startFields = (data: StartData): StartFields => ({
    orderRef: data.orderRef,
    customerEmail: data.customerEmail,
    language: data.language || 'HU',
    total: String(data.total),
    timeout: resolveTimeout(data.timeout),
    ...(data.invoice ? { invoice: data.invoice } : {}),
})

// /dorecurring and /dogooglepay get the single return url only; the urls object and order data are confirmed for /start alone.
export const urlStartFields = (data: StartData, config: PaymentConfig) => ({
    ...startFields(data),
    url: resolveRedirectUrl(config.redirectUrl),
})

// /start (one-time and recurring) also takes the urls object and the order data, customer included.
export const pageStartFields = (data: PaymentData, config: StartPaymentConfig) => ({
    ...startFields(data),
    ...resolveReturnUrls(config),
    ...pickOrderData(data),
})

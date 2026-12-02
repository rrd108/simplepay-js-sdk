export type PaymentMethod = 'CARD' | 'WIRE'

export const CURRENCIES = ['HUF', 'HUF_SZEP', 'EUR', 'USD'] as const
export type Currency = typeof CURRENCIES[number]

export const LANGUAGES = [
    'AR', // Arabic
    'BG', // Bulgarian
    'CS', // Czech
    'DE', // German
    'EN', // English
    'ES', // Spanish
    'FR', // French
    'IT', // Italian
    'HR', // Croatian
    'HU', // Hungarian
    'PL', // Polish
    'RO', // Romanian
    'RU', // Russian
    'SK', // Slovak
    'TR', // Turkish
    'ZH', // Chinese
] as const
export type Language = typeof LANGUAGES[number]

// SCA: '01' guest, '02' registered with the merchant, '05' registered with a third-party identifier
export type ThreeDSReqAuthMethod = '01' | '02' | '05'

export interface PaymentItem {
    ref?: string
    title?: string
    desc?: string
    amount: number
    price: number
    // VAT percent, e.g. 27
    tax?: number
}

export interface DeliveryAddress {
    name?: string
    company?: string
    country: string
    state: string
    city: string
    zip: string
    address: string
    address2?: string
    phone?: string
}

export interface InvoiceAddress extends DeliveryAddress {
    // tax number
    fiscalCode?: string
}

export interface PaymentData {
    orderRef: string
    // ignored by SimplePay when items is sent
    total: number | string
    customerEmail: string
    currency?: Currency
    language?: Language
    method?: PaymentMethod
    // name or company should be set
    invoice?: InvoiceAddress
    items?: PaymentItem[]
    shippingCost?: number
    discount?: number
    delivery?: DeliveryAddress
    // customer name, if it differs from invoice.name
    customer?: string
    extra?: Record<string, unknown>
    maySelectEmail?: boolean
    maySelectInvoice?: boolean
    // country codes the customer may pick a delivery address in, e.g. ['HU', 'AT']
    maySelectDelivery?: string[]
    // payment deadline; default: 30 minutes from now
    timeout?: Date | ISO8601DateString
    threeDSReqAuthMethod?: ThreeDSReqAuthMethod
}

export interface PaymentConfig {
    redirectUrl?: string
}

// Separate return urls per outcome; SimplePay uses these instead of the single url.
export interface SimplePayUrls {
    success: string
    fail: string
    cancel: string
    timeout: string
}

export interface StartPaymentConfig extends PaymentConfig {
    // When given, it is sent instead of url, and redirectUrl / SIMPLEPAY_REDIRECT_URL are not needed.
    urls?: SimplePayUrls
}

export type ISO8601DateString = string
export interface Recurring {
    times: number,
    until: ISO8601DateString,
    maxAmount: number
}
export interface RecurringPaymentData extends PaymentData {
    customer: string,
    recurring: Recurring
}

// Fields only the /start call takes; /dorecurring does not.
type StartOnlyFields = 'items' | 'shippingCost' | 'discount' | 'delivery' | 'extra' | 'maySelectEmail' | 'maySelectInvoice' | 'maySelectDelivery' | 'timeout'

export interface TokenPaymentData extends Omit<PaymentData, 'method' | StartOnlyFields> {
    method: 'CARD',
    customer: string,
    token: string
}

export interface SimplePayRequestBody extends Omit<PaymentData, 'total' | 'timeout'> {
    total: string
    salt: string
    merchant: string
    sdkVersion: string
    methods: PaymentMethod[]
    timeout: string
    url?: string
    urls?: SimplePayUrls
}

export interface SimplePayRecurringRequestBody extends SimplePayRequestBody {
    customer: string
    recurring: Recurring
    threeDSReqAuthMethod: ThreeDSReqAuthMethod
}

export interface SimplePayTokenRequestBody extends SimplePayRequestBody {
    customer: string
    token: string
    threeDSReqAuthMethod: ThreeDSReqAuthMethod
    type: 'MIT' // Merchant Initiated Transaction
}

export interface SimplePayCancelCardRequestBody {
    salt: string
    cardId: string
    merchant: string
    sdkVersion: string
}

export interface GooglePayPaymentData {
    orderRef: string
    total: number | string
    customerEmail: string
    googlePayToken: string
    currency?: Currency
    language?: Language
    invoice?: PaymentData['invoice']
}

export interface SimplePayGooglePayRequestBody {
    salt: string
    merchant: string
    googlePayToken: string
    sdkVersion: string
    currency: Currency
    total: string
    type: 'CIT'
    orderRef: string
    url: string
    customerEmail: string
    language: Language
    timeout: ISO8601DateString
    invoice?: PaymentData['invoice']
}

export interface SimplePayResponse {
    salt: string
    merchant: string
    orderRef: string
    currency: Currency
    transactionId: string
    timeout: ISO8601DateString
    total: string
    paymentUrl: string
    errorCodes?: string[]
}

export interface SimplePayGooglePayResponse {
    salt?: string
    merchant: string
    orderRef: string
    currency: Currency
    transactionId: string | number
    total: string | number
    timeout?: ISO8601DateString
    paymentUrl?: string
    redirectUrl?: string
    errorCodes?: Array<string | number>
}

export interface ApplePayStartData {
    orderRef: string
    total: number | string
    customerEmail: string
    domain: string
    currency?: Currency
    language?: Language
    invoice?: PaymentData['invoice']
}

export interface ApplePayChargeData {
    transactionId: string | number
    applePayToken: string
    currency?: Currency
}

export interface ApplePayMerchantSession {
    epochTimestamp?: number
    expiresAt?: number
    merchantSessionIdentifier: string
    nonce?: string
    merchantIdentifier?: string
    domainName?: string
    displayName?: string
    signature?: string
    operationalAnalyticsIdentifier?: string
    retries?: number
    pspId?: string
}

export interface SimplePayApplePayStartRequestBody {
    salt: string
    merchant: string
    orderRef: string
    currency: Currency
    domain: string
    sdkVersion: string
    total: string
    customerEmail: string
    language: Language
    timeout: ISO8601DateString
    invoice?: PaymentData['invoice']
}

export interface SimplePayApplePayStartResponse {
    salt?: string
    merchant: string
    orderRef?: string
    currency?: Currency
    transactionId: string | number
    total?: string | number
    timeout?: ISO8601DateString
    applePaySession?: ApplePayMerchantSession
    errorCodes?: Array<string | number>
}

export interface SimplePayApplePayChargeRequestBody {
    salt: string
    merchant: string
    transactionId: number
    applePayToken: string
    sdkVersion: string
    currency: Currency
}

export interface SimplePayApplePayChargeResponse {
    salt?: string
    merchant: string
    orderRef?: string
    currency?: Currency
    transactionId: string | number
    total?: string | number
    applePayStatus?: string
    errorCodes?: Array<string | number>
}

export interface SimplePayRecurringResponse extends SimplePayResponse {
    tokens: string[]
}

export interface SimplePayTokenResponse extends Omit<SimplePayResponse, 'paymentUrl' | 'timeout'> { }

export interface SimplePayCancelCardResponse {
    salt: string
    merchant: string
    cardId: string
    status: 'DISABLED'
    expiry: string
}

export type SimplePayEvents = 'SUCCESS' | 'FAIL' | 'TIMEOUT' | 'CANCEL'

export interface SimplePayAPIResult {
    r: number   // response code
    t: string   // transaction id
    e: SimplePayEvents   // event
    m: string   // merchant id
    o: string   // order id
}

export interface SimplePayResult {
    responseCode: number,
    transactionId: string,
    event: SimplePayEvents,
    merchantId: string,
    orderRef: string,
    tokens?: string[],
}

// Every status a SimplePay transaction can be in.
export type TransactionStatus =
    | 'INIT'
    | 'TIMEOUT'
    | 'CANCELLED'
    | 'NOTAUTHORIZED'
    | 'INPAYMENT'
    | 'INFRAUD'
    | 'AUTHORIZED'
    | 'REVERSED'
    | 'FINISHED'

export type TransactionId = string | number

// Exactly one of transactionId or orderRef identifies the transaction.
export type TransactionIdentifier =
    | { transactionId: TransactionId, orderRef?: never }
    | { orderRef: string, transactionId?: never }

export type TransactionStatusQuery = {
    currency?: Currency
} & TransactionIdentifier

export interface SimplePayStatusRequestBody {
    salt: string
    merchant: string
    sdkVersion: string
    transactionId?: number
    orderRef?: string
}

export interface SimplePayTransactionStatusResponse {
    salt: string
    merchant: string
    orderRef: string
    transactionId: number
    status: TransactionStatus
    // true when the status is final: FINISHED, CANCELLED, NOTAUTHORIZED, TIMEOUT or REVERSED
    endState: boolean
}

export interface TransactionQuery {
    transactionIds?: TransactionId[]
    orderRefs?: string[]
    // also return the order data (customer, invoice, delivery, ...)
    detailed?: boolean
    // also return the refund status and the list of refunds
    refunds?: boolean
    currency?: Currency
}

export interface SimplePayQueryRequestBody {
    salt: string
    merchant: string
    sdkVersion: string
    transactionIds?: string[]
    orderRefs?: string[]
    detailed?: boolean
    refunds?: boolean
}

export interface QueriedTransaction {
    salt: string
    merchant: string
    orderRef: string
    transactionId: number
    status: TransactionStatus
    resultCode?: string
    total: number
    remainingTotal: number
    method: string
    paymentDate: ISO8601DateString
    finishDate?: ISO8601DateString
}

export interface QueriedAddress {
    name?: string
    lname?: string
    company?: string
    country?: string
    state?: string
    city?: string
    zip?: string
    address?: string
    address2?: string
    phone?: string
    fiscalCode?: string
}

// Returned with `detailed: true`.
export interface QueriedTransactionDetails {
    currency: Currency
    customer?: string
    customerEmail: string
    language: Language
    twoStep?: boolean
    shippingCost?: number
    discount?: number
    invoice?: QueriedAddress
    delivery?: QueriedAddress
}

export interface TransactionRefund {
    transactionId: number
    refundTotal: number
    refundDate: ISO8601DateString
    status: TransactionStatus
}

// Returned with `refunds: true`.
export interface QueriedTransactionRefunds {
    refundStatus: string
    refunds: TransactionRefund[]
}

// One queried transaction, with the detailed and refund fields when the query asked for them.
export type QueriedTransactionOf<Q extends TransactionQuery> = QueriedTransaction
    & (Q['detailed'] extends true ? QueriedTransactionDetails : Partial<QueriedTransactionDetails>)
    & (Q['refunds'] extends true ? QueriedTransactionRefunds : Partial<QueriedTransactionRefunds>)

export interface SimplePayQueryResponse<Q extends TransactionQuery = TransactionQuery> {
    salt: string
    merchant: string
    transactions: QueriedTransactionOf<Q>[]
    totalCount: number
}

// Refund of a FINISHED transaction, in the transaction's currency.
export type RefundData = {
    refundTotal: number | string
    currency?: Currency
} & TransactionIdentifier

export interface SimplePayRefundRequestBody {
    salt: string
    merchant: string
    sdkVersion: string
    currency: Currency
    refundTotal: number
    transactionId?: number
    orderRef?: string
}

export interface SimplePayRefundResponse {
    salt: string
    merchant: string
    orderRef: string
    currency: Currency
    // the refunded (original) transaction
    transactionId: number
    // the refund's own transaction
    refundTransactionId: number
    refundTotal: number
    // what can still be refunded from the original transaction
    remainingTotal: number
}

export interface SimplePayIPNResponse {
    salt: string
    orderRef: string
    method: string
    merchant: string
    finishDate: string
    paymentDate: string
    transactionId: number
    status: 'FINISHED' | 'AUTHORIZED' | 'NOTAUTHORIZED' | 'REVERSED' | 'CANCELLED' | 'TIMEOUT'
    receiveDate: string
    expiry?: string
    cardMask?: string
}

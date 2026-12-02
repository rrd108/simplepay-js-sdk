---
title: 'Típusok – simplepay-js-sdk TypeScript típusai'
description: 'A simplepay-js-sdk TypeScript típusai a forráskód alapján: PaymentData, RecurringPaymentData, TokenPaymentData, SimplePayResponse, SimplePayResult, SimplePayIPNResponse, TransactionStatus, Google Pay és Apple Pay típusok.'
---

# Típusok

A `simplepay-js-sdk` ezeket a típusokat exportálja:

```ts
import type {
  Currency, Language, PaymentMethod, PaymentConfig, StartPaymentConfig, SimplePayUrls,
  PaymentData, RecurringPaymentData, TokenPaymentData, PaymentItem, DeliveryAddress, InvoiceAddress, ThreeDSReqAuthMethod,
  GooglePayPaymentData, SimplePayGooglePayResponse,
  ApplePayStartData, ApplePayChargeData, SimplePayApplePayStartResponse, SimplePayApplePayChargeResponse,
  SimplePayResponse, SimplePayRecurringResponse, SimplePayTokenResponse, SimplePayCancelCardResponse,
  SimplePayResult, SimplePayIPNResponse,
  TransactionStatus, TransactionId, TransactionStatusQuery, SimplePayTransactionStatusResponse,
  TransactionQuery, SimplePayQueryResponse, QueriedTransaction, QueriedTransactionDetails, QueriedTransactionRefunds, TransactionRefund,
  RefundData, SimplePayRefundResponse,
} from 'simplepay-js-sdk'
```

## Alaptípusok

```ts
type Currency = 'HUF' | 'HUF_SZEP' | 'EUR' | 'USD'
type PaymentMethod = 'CARD' | 'WIRE'
type Language = 'AR' | 'BG' | 'CS' | 'DE' | 'EN' | 'ES' | 'FR' | 'IT' | 'HR' | 'HU' | 'PL' | 'RO' | 'RU' | 'SK' | 'TR' | 'ZH'
type TransactionStatus = 'INIT' | 'INPAYMENT' | 'INFRAUD' | 'AUTHORIZED' | 'FINISHED' | 'CANCELLED' | 'NOTAUTHORIZED' | 'TIMEOUT' | 'REVERSED'
```

## Bemenet

### PaymentData

```ts
interface PaymentData {
  orderRef: string
  total: number | string
  customerEmail: string
  currency?: Currency        // alapértelmezett: 'HUF'
  language?: Language        // alapértelmezett: 'HU'
  method?: PaymentMethod     // alapértelmezett: 'CARD'
  invoice?: InvoiceAddress
  items?: PaymentItem[]      // ha megadod, a SimplePay a total-t figyelmen kívül hagyja
  shippingCost?: number
  discount?: number
  delivery?: DeliveryAddress
  customer?: string          // ha eltér az invoice.name-től
  extra?: Record<string, unknown>
  maySelectEmail?: boolean
  maySelectInvoice?: boolean
  maySelectDelivery?: string[]   // országkódok, ['HU', 'AT']
  timeout?: Date | string    // alapértelmezett: most + 30 perc
  threeDSReqAuthMethod?: ThreeDSReqAuthMethod
}

type ThreeDSReqAuthMethod = '01' | '02' | '05'   // vendég, regisztrált, külső azonosítóval regisztrált

interface PaymentItem {
  ref?: string
  title?: string
  desc?: string
  amount: number   // darab
  price: number    // egységár
  tax?: number     // ÁFA %, pl. 27
}

interface DeliveryAddress {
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

interface InvoiceAddress extends DeliveryAddress {
  fiscalCode?: string   // adószám
}
```

### PaymentConfig

```ts
interface PaymentConfig {
  redirectUrl?: string
}
```

### StartPaymentConfig

A `startPayment` és a `startRecurringPayment` második paramétere. Ha az `urls` meg van adva, a `url` helyett ez megy el.

```ts
interface StartPaymentConfig extends PaymentConfig {
  urls?: SimplePayUrls
}

interface SimplePayUrls {
  success: string
  fail: string
  cancel: string
  timeout: string
}
```

### RecurringPaymentData

```ts
interface RecurringPaymentData extends PaymentData {
  customer: string
  recurring: {
    times: number
    until: string      // ISO 8601, lásd toISO8601DateString
    maxAmount: number
  }
}
```

### TokenPaymentData

```ts
interface TokenPaymentData extends Omit<PaymentData, 'method' | 'items' | 'shippingCost' | 'discount' | 'delivery' | 'extra' | 'maySelectEmail' | 'maySelectInvoice' | 'maySelectDelivery'> {
  method: 'CARD'
  customer: string
  token: string
}
```

### GooglePayPaymentData

```ts
interface GooglePayPaymentData {
  orderRef: string
  total: number | string
  customerEmail: string
  googlePayToken: string     // Base64, a böngészőből változatlanul
  currency?: Currency        // HUF_SZEP nem
  language?: Language
  invoice?: PaymentData['invoice']
  timeout?: Date | string    // alapértelmezett: most + 30 perc
}
```

### ApplePayStartData

```ts
interface ApplePayStartData {
  orderRef: string
  total: number | string
  customerEmail: string
  domain: string             // a regisztrált FQDN
  currency?: Currency        // HUF_SZEP nem
  language?: Language
  invoice?: PaymentData['invoice']
  timeout?: Date | string    // alapértelmezett: most + 30 perc
}
```

### ApplePayChargeData

```ts
interface ApplePayChargeData {
  transactionId: string | number
  applePayToken: string      // Base64
  currency?: Currency
}
```

### TransactionStatusQuery

A `getTransactionStatus` paramétere. Pontosan egy azonosító kell.

```ts
type TransactionId = string | number

type TransactionStatusQuery = { currency?: Currency } & (
  | { transactionId: TransactionId }
  | { orderRef: string }
)
```

### TransactionQuery

A `queryTransactions` paramétere. Legalább egy azonosító kell.

```ts
interface TransactionQuery {
  transactionIds?: TransactionId[]
  orderRefs?: string[]
  detailed?: boolean
  refunds?: boolean
  currency?: Currency
}
```

### RefundData

A `refund` paramétere. Pontosan egy azonosító kell.

```ts
type RefundData = {
  refundTotal: number | string
  currency?: Currency
} & (
  | { transactionId: TransactionId }
  | { orderRef: string }
)
```

## Válaszok

### SimplePayResponse

A `startPayment` válasza.

```ts
interface SimplePayResponse {
  salt: string
  merchant: string
  orderRef: string
  currency: Currency
  transactionId: string
  timeout: string
  total: string
  paymentUrl: string
  errorCodes?: string[]
}
```

### SimplePayRecurringResponse

```ts
interface SimplePayRecurringResponse extends SimplePayResponse {
  tokens: string[]
}
```

### SimplePayTokenResponse

```ts
type SimplePayTokenResponse = Omit<SimplePayResponse, 'paymentUrl' | 'timeout'>
```

### SimplePayCancelCardResponse

```ts
interface SimplePayCancelCardResponse {
  salt: string
  merchant: string
  cardId: string
  status: 'DISABLED'
  expiry: string
}
```

### SimplePayResult

A `getPaymentResponse` eredménye.

```ts
interface SimplePayResult {
  responseCode: number
  transactionId: string
  event: 'SUCCESS' | 'FAIL' | 'TIMEOUT' | 'CANCEL'
  merchantId: string
  orderRef: string
  tokens?: string[]
}
```

### SimplePayIPNResponse

Egy IPN törzsének alakja (a `receiveDate`-et a `handleIpnRequest` adja hozzá).

```ts
interface SimplePayIPNResponse {
  salt: string
  orderRef: string
  method: string
  merchant: string
  finishDate: string
  paymentDate: string
  transactionId: number
  status: 'FINISHED' | 'AUTHORIZED' | 'NOTAUTHORIZED' | 'REVERSED' | 'CANCELLED' | 'TIMEOUT'
  receiveDate: string
  expiry?: string      // kártyaregisztrációnál
  cardMask?: string    // kártyaregisztrációnál
}
```

### SimplePayTransactionStatusResponse

A `getTransactionStatus` válasza.

```ts
interface SimplePayTransactionStatusResponse {
  salt: string
  merchant: string
  orderRef: string
  transactionId: number
  status: TransactionStatus
  endState: boolean    // true: FINISHED, CANCELLED, NOTAUTHORIZED, TIMEOUT, REVERSED
}
```

### SimplePayQueryResponse

A `queryTransactions` válasza. A `transactions` elemeinek típusa a `detailed` és `refunds` kapcsolót követi.

```ts
interface SimplePayQueryResponse<Q extends TransactionQuery> {
  salt: string
  merchant: string
  transactions: QueriedTransactionOf<Q>[]
  totalCount: number
}

interface QueriedTransaction {
  salt: string
  merchant: string
  orderRef: string
  transactionId: number
  status: TransactionStatus
  resultCode?: string
  total: number
  remainingTotal: number
  method: string
  paymentDate: string
  finishDate?: string
}

// detailed: true
interface QueriedTransactionDetails {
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

// refunds: true
interface QueriedTransactionRefunds {
  refundStatus: string
  refunds: TransactionRefund[]
}

interface TransactionRefund {
  transactionId: number
  refundTotal: number
  refundDate: string
  status: TransactionStatus
}
```

### SimplePayRefundResponse

A `refund` válasza.

```ts
interface SimplePayRefundResponse {
  salt: string
  merchant: string
  orderRef: string
  currency: Currency
  transactionId: number         // az eredeti tranzakció
  refundTransactionId: number   // a visszatérítés tranzakciója
  refundTotal: number
  remainingTotal: number        // még visszatéríthető
}
```

### SimplePayGooglePayResponse

```ts
interface SimplePayGooglePayResponse {
  salt?: string
  merchant: string
  orderRef: string
  currency: Currency
  transactionId: string | number
  total: string | number
  timeout?: string
  paymentUrl?: string
  redirectUrl?: string                 // 3DS esetén
  errorCodes?: Array<string | number>  // 3DS esetén ['3004']
}
```

### SimplePayApplePayStartResponse

```ts
interface SimplePayApplePayStartResponse {
  salt?: string
  merchant: string
  orderRef?: string
  currency?: Currency
  transactionId: string | number
  total?: string | number
  timeout?: string
  applePaySession?: ApplePayMerchantSession  // merchantSessionIdentifier, nonce, signature …
  errorCodes?: Array<string | number>
}
```

### SimplePayApplePayChargeResponse

```ts
interface SimplePayApplePayChargeResponse {
  salt?: string
  merchant: string
  orderRef?: string
  currency?: Currency
  transactionId: string | number
  total?: string | number
  applePayStatus?: string   // 'STATUS_SUCCESS'
  errorCodes?: Array<string | number>
}
```

## Böngészős konfiguráció

### GooglePayButtonConfig

`simplepay-js-sdk/google-pay`

| Mező | Típus | Kötelező | Leírás |
|---|---|---|---|
| `container` | `HTMLElement \| string` | igen | Ebbe kerül a gomb |
| `merchantId` | `string` | igen | Google merchant ID |
| `merchantName` | `string` | igen | Megjelenő név |
| `environment` | `'TEST' \| 'PRODUCTION'` | igen | Google Pay környezet |
| `gatewayMerchantId` | `string` | igen | SimplePay merchant ID |
| `authorizationEndpoint` | `string` | igen | A szervered végpontja |
| `currency` | `string` | igen | Deviza |
| `total` | `string` | igen | Megjelenő összeg |
| `orderRef` | `string` | igen | Rendelésazonosító |
| `countryCode` | `string` | nem | Alapértelmezett: `HU` |
| `allowedCardNetworks` | `('VISA' \| 'MASTERCARD' \| 'AMEX')[]` | nem | Alapértelmezett: mind |
| `onResult` | `(response: unknown) => void` | nem | A szerver válasza |
| `onError` | `(error: unknown) => void` | nem | Hiba |

### ApplePayButtonConfig

`simplepay-js-sdk/apple-pay`

| Mező | Típus | Kötelező | Leírás |
|---|---|---|---|
| `container` | `HTMLElement \| string` | igen | Ebbe kerül a gomb |
| `merchantIdentifier` | `string` | igen | Apple Pay merchant azonosító |
| `merchantName` | `string` | igen | Megjelenő név |
| `validationEndpoint` | `string` | igen | `startApplePay`-t hívó végpont |
| `authorizationEndpoint` | `string` | igen | `doApplePay`-t hívó végpont |
| `currency` | `string` | igen | 3 betűs devizakód |
| `total` | `string` | igen | Pozitív összeg, legfeljebb 2 tizedes |
| `orderRef` | `string` | igen | Rendelésazonosító |
| `countryCode` | `string` | nem | Alapértelmezett: `HU` |
| `locale` | `string` | nem | Alapértelmezett: `hu-HU` |
| `buttonStyle` | `'black' \| 'white' \| 'white-outline'` | nem | Alapértelmezett: `black` |
| `buttonType` | `'plain' \| 'buy' \| 'pay' \| 'check-out' \| 'book' \| 'donate' \| 'subscribe'` | nem | Alapértelmezett: `plain` |
| `supportedNetworks` | `('visa' \| 'masterCard' \| 'amex' \| 'discover')[]` | nem | Alapértelmezett: mind |
| `onResult` | `(response: unknown) => void` | nem | Sikeres terhelés |
| `onError` | `(error: unknown) => void` | nem | Hiba |

---
name: simplepay-js-sdk
description: Best practices and integration guide for SimplePay payment processing in Node.js/TypeScript applications. Use this skill when implementing SimplePay payments, handling IPN callbacks, setting up recurring payments, or integrating Hungary's SimplePay gateway.
license: MIT
metadata:
  author: rrd108
  version: "1.1.0"
  organization: SimplePay JS SDK
  date: December 2026
  abstract: Complete integration guide for the simplepay-js-sdk npm package. Covers one-time payments, Google Pay, Apple Pay, recurring payments, token-based payments, IPN handling, card cancellation, and security best practices for Hungary's SimplePay payment gateway.
---

# SimplePay JS SDK - Integration Guide

A lightweight TypeScript utility for integrating Hungary's SimplePay payments in Node.js applications. This skill provides procedural knowledge for AI agents to correctly implement SimplePay payment flows.

## When to Use This Skill

- Integrating SimplePay payment gateway in a Node.js or TypeScript project
- Implementing one-time card payments with SimplePay
- Adding a merchant-hosted Google Pay button
- Adding a merchant-hosted Apple Pay button
- Setting up recurring/subscription payments
- Handling IPN (Instant Payment Notification) callbacks
- Processing token-based merchant-initiated payments
- Managing card registration and cancellation
- Working with Hungarian payment systems

## Installation

```bash
npm install simplepay-js-sdk
```

## Required Environment Variables

Set these in your `.env` file. **Never hardcode secrets in source code.**

```env
# Required
SIMPLEPAY_MERCHANT_KEY_HUF=your-secret-merchant-key
SIMPLEPAY_MERCHANT_ID_HUF=your-merchant-id
SIMPLEPAY_REDIRECT_URL=https://yoursite.com/payment/callback

# Optional - additional currencies
SIMPLEPAY_MERCHANT_KEY_EUR=your-eur-key
SIMPLEPAY_MERCHANT_ID_EUR=your-eur-id
SIMPLEPAY_MERCHANT_KEY_USD=your-usd-key
SIMPLEPAY_MERCHANT_ID_USD=your-usd-id

# Optional - SZEP card payments
SIMPLEPAY_MERCHANT_KEY_HUF_SZEP=your-szep-key
SIMPLEPAY_MERCHANT_ID_HUF_SZEP=your-szep-id

# Optional - environment
SIMPLEPAY_PRODUCTION=true  # omit or set to false for sandbox
SIMPLEPAY_LOGGER=true      # enable debug logging (development only)
```

## Architecture Overview

A SimplePay integration requires **three endpoints**:

1. **Start Payment Endpoint** - Initiates payment and redirects user to SimplePay
2. **Payment Response Endpoint** - Handles redirect back from SimplePay (at `SIMPLEPAY_REDIRECT_URL`)
3. **IPN Endpoint** - Receives server-to-server payment confirmations from SimplePay

## One-Time Payment Flow

### Step 1: Start a Payment

```typescript
import { startPayment } from 'simplepay-js-sdk'

const initiatePayment = async () => {
  try {
    const response = await startPayment({
      orderRef: 'order-12',
      total: 1212,
      currency: 'HUF',
      customerEmail: 'customer@example.com',
      language: 'HU',
      method: 'CARD',
      invoice: {
        name: 'Customer Name',
        country: 'HU',
        state: 'Budapest',
        city: 'Budapest',
        zip: '1234',
        address: 'Street 1',
      },
    }, {
      redirectUrl: 'https://yoursite.com/payment/callback',
    })
    // Redirect the user to response.paymentUrl
    return response
  } catch (error) {
    console.error('Payment initiation failed:', error)
    throw error
  }
}
```

**Parameters:**
- `orderRef` (required): Unique order reference string
- `total` (required): Payment amount (number or string). Load it from the order stored on your server, never from the browser's request
- `customerEmail` (required): Customer's email address
- `currency` (optional): `'HUF'` | `'HUF_SZEP'` | `'EUR'` | `'USD'` (defaults to `'HUF'`)
- `language` (optional): `'HU'` | `'EN'` | `'DE'` | `'RO'` | etc. (defaults to `'HU'`)
- `method` (optional): `'CARD'` | `'WIRE'` (defaults to `'CARD'`)
- `invoice` (optional): Billing address object (`name` or `company`, `fiscalCode`, `country`, `state`, `city`, `zip`, `address`, ...)
- `items` (optional): `{ ref?, title?, desc?, amount, price, tax? }[]`; when sent, SimplePay ignores `total`
- `shippingCost`, `discount` (optional): numbers
- `delivery` (optional): Delivery address object
- `customer`, `extra`, `maySelectEmail`, `maySelectInvoice`, `maySelectDelivery` (country codes array) (optional)
- `timeout` (optional): `Date` or ISO 8601 string, defaults to now + 30 minutes
- `threeDSReqAuthMethod` (optional): `'01'` guest, `'02'` registered, `'05'` third-party registered (recurring and token default to `'02'`)
- `redirectUrl` (optional): Override the `SIMPLEPAY_REDIRECT_URL` env variable
- `urls` (optional): `{ success, fail, cancel, timeout }` return URLs per outcome, sent instead of `url` (then `SIMPLEPAY_REDIRECT_URL` is not needed; all `https` in production)

**Response:** Contains `paymentUrl` to redirect the customer to.

### Step 2: Handle Payment Response

When the customer returns from SimplePay, your redirect URL receives `r` and `s` query parameters.

```typescript
import { getPaymentResponse } from 'simplepay-js-sdk'

const handlePaymentReturn = (r: string, s: string) => {
  const response = getPaymentResponse(r, s)
  // response.event: 'SUCCESS' | 'FAIL' | 'TIMEOUT' | 'CANCEL'
  // response.responseCode: 0 on success
  // response.transactionId: SimplePay transaction ID
  // response.orderRef: your original order reference
  return response
}
```

### Step 3: Handle IPN (Instant Payment Notification)

SimplePay sends a POST request to your IPN endpoint. This is the **authoritative** payment confirmation, but only when its `status` is `FINISHED`: a valid signature proves who sent the IPN, not that the payment succeeded.

```typescript
import { handleIpnRequest } from 'simplepay-js-sdk'

const handleIpn = async (request: Request) => {
  const ipnBody = await request.text() // IMPORTANT: use .text(), NOT .json()
  const incomingSignature = request.headers.get('Signature') ?? ''
  // getSimplePayConfig is internal and NOT exported - read the key from the environment
  const merchantKey = process.env.SIMPLEPAY_MERCHANT_KEY_HUF!

  // throws on an invalid signature: answer 400 and do not touch the order
  const { responseBody, signature } = handleIpnRequest(
    ipnBody,
    incomingSignature,
    merchantKey
  )

  // a valid signature is not a payment: only FINISHED means paid
  const ipn = JSON.parse(ipnBody) as { orderRef: string, transactionId: number, status: string }
  if (ipn.status === 'FINISHED') {
    await markOrderPaid(ipn.orderRef, ipn.transactionId) // your function, make it idempotent
  }

  // CRITICAL: Send responseBody exactly as returned - do NOT modify it
  return new Response(responseBody, {
    status: 200,
    headers: {
      'Content-Type': 'application/json',
      'Signature': signature,
    },
  })
}
```

**Critical IPN rules:**
- Fulfil the order only when `status === 'FINISHED'`; `handleIpnRequest` checks the signature, not the status. Other values: `AUTHORIZED`, `NOTAUTHORIZED`, `CANCELLED`, `TIMEOUT`, `REVERSED`
- Make the fulfilment idempotent: SimplePay may send the same IPN more than once
- Always read the request body as raw text with `.text()`, never `.json()`
- Never re-format, pretty-print, or re-stringify the response body
- Any modification to `responseBody` invalidates the signature
- Always return HTTP 200 with the exact `responseBody` and `Signature` header
- `getSimplePayConfig` is internal and not exported; use `process.env.SIMPLEPAY_MERCHANT_KEY_<CURRENCY>`
- Full guide: https://simplepay.webmania.cc/en/guide/ipn.html

## Google Pay

Merchant-hosted Google Pay is a browser button plus `startGooglePay`, which calls `/payment/v2/dogooglepay`. It is separate from `startPayment` with `method: 'CARD'`. Fulfil the order from the IPN. A browser return with `r` and `s` happens only after a 3DS challenge.

The charged amount, currency, email, and return URL come from the merchant server. The Google Pay sheet amount is display-only.

Before production:

- Create a profile in the Google Pay & Wallet Console and copy the Google merchant id
- Approve the checkout domain with Google
- Send that Google merchant id to SimplePay
- Pass the SimplePay merchant id as `gatewayMerchantId`
- Use Google Pay environment `TEST` against the SimplePay sandbox

### Browser button

```typescript
import { renderGooglePayButton } from 'simplepay-js-sdk/google-pay'

await renderGooglePayButton({
  container: '#google-pay',
  merchantId: 'YOUR_GOOGLE_MERCHANT_ID',
  merchantName: 'Shop Name',
  environment: 'TEST',
  gatewayMerchantId: 'YOUR_SIMPLEPAY_MERCHANT_ID',
  authorizationEndpoint: '/api/google-pay',
  currency: 'HUF',
  total: '1212',
  orderRef: 'order-12',
  onResult: (result) => {
    console.log(result)
  },
  onError: (error) => {
    console.error(error)
  },
})
```

The helper posts `{ googlePayToken, orderRef }` to the merchant endpoint. `googlePayToken` is already `btoa(token)`. Do not encode it again. The helper does not send the merchant key.

### Server call

```typescript
import { startGooglePay } from 'simplepay-js-sdk'

const order = await loadOrder(orderRef)
const response = await startGooglePay({
  orderRef: order.orderRef,
  total: order.total,
  currency: 'HUF',
  customerEmail: order.email,
  language: 'HU',
  googlePayToken,
}, {
  redirectUrl: 'https://yoursite.com/payment/callback',
})
return response
```

Return this JSON to the browser. When `errorCodes` contains `3004` and `redirectUrl` is present, the helper redirects the customer to the 3DS challenge. Any other `errorCodes` value throws. In production, `redirectUrl` must be absolute `https`. `HUF_SZEP` is rejected. The optional `timeout` (`Date` or ISO 8601 string) defaults to now + 30 minutes.

After 3DS, SimplePay redirects to the `url` sent in this request. Verify `r` and `s` with `getPaymentResponse`. Confirm payment with the existing IPN handler.

## Apple Pay

Merchant-hosted Apple Pay is a browser button plus two server calls. `startApplePay` calls `/payment/v2/startapplepay` and returns an `applePaySession` for `completeMerchantValidation`. `doApplePay` calls `/payment/v2/doapplepay` with the base64 payment token. It is separate from `startPayment` with `method: 'CARD'`. Fulfil the order from the IPN. There is no 3DS browser return.

The charged amount, currency, email, and registered domain come from the merchant server. The Apple Pay sheet amount is display-only.

Before production:

- Register the checkout FQDN on the Apple Pay tab in the SimplePay admin
- Host the association file at `https://<domain>/.well-known/apple-developer-merchantid-domain-association`
- Copy the Apple Pay merchant identifier from that admin page into `merchantIdentifier`
- The button renders in Safari when Apple Pay is available

### Browser button

```typescript
import { renderApplePayButton } from 'simplepay-js-sdk/apple-pay'

await renderApplePayButton({
  container: '#apple-pay',
  merchantIdentifier: 'YOUR_APPLE_PAY_MERCHANT_IDENTIFIER',
  merchantName: 'Shop Name',
  validationEndpoint: '/api/apple-pay/validate',
  authorizationEndpoint: '/api/apple-pay/authorize',
  currency: 'HUF',
  total: '1212',
  orderRef: 'order-12',
  onResult: (result) => {
    console.log(result)
  },
  onError: (error) => {
    console.error(error)
  },
})
```

The helper posts `{ orderRef, domain }` to the validation endpoint. `domain` is `location.hostname`. Compare it with the FQDN registered at SimplePay, then call `startApplePay` with that registered domain and the order loaded on the server. Return the SimplePay JSON, including `transactionId` and `applePaySession`, unchanged.

The helper then posts `{ orderRef, transactionId, applePayToken }` to the authorization endpoint. `applePayToken` is already base64 of the Apple payment token. Do not encode it again. The helper does not send the merchant key. Confirm `transactionId` belongs to this order before calling `doApplePay`.

### Server calls

```typescript
import { doApplePay, startApplePay } from 'simplepay-js-sdk'

const order = await loadOrder(orderRef)
const session = await startApplePay({
  orderRef: order.orderRef,
  total: order.total,
  currency: 'HUF',
  customerEmail: order.email,
  language: 'HU',
  domain: 'shop.example.com',
})
return session

const payment = await doApplePay({
  transactionId,
  applePayToken,
  currency: 'HUF',
})
return payment
```

`startApplePay` takes an optional `timeout` (`Date` or ISO 8601 string, default now + 30 minutes). It throws when `domain` is not an FQDN, when `errorCodes` is present, or when `applePaySession.merchantSessionIdentifier` is missing. `doApplePay` accepts only a base64 `applePayToken` and a positive integer `transactionId`. It throws unless `applePayStatus` is `STATUS_SUCCESS`. `HUF_SZEP` is rejected. Confirm payment with the existing IPN handler.

## Recurring Payment Flow

### Step 1: Register a Card with Recurring Payment

```typescript
import { startRecurringPayment } from 'simplepay-js-sdk'

const initiateRecurring = async () => {
  try {
    const response = await startRecurringPayment({
      orderRef: 'order-recurring-1',
      total: 1212,
      currency: 'HUF',
      customerEmail: 'customer@example.com',
      language: 'HU',
      customer: 'Customer Name',
      recurring: {
        times: 3,
        until: '2025-12-31T18:00:00+02:00',
        maxAmount: 100000,
      },
      invoice: {
        name: 'Customer Name',
        country: 'HU',
        state: 'Budapest',
        city: 'Budapest',
        zip: '1234',
        address: 'Street 1',
      },
    })
    // response.tokens contains the card tokens - save these to your database
    return response
  } catch (error) {
    console.error('Recurring payment initiation failed:', error)
    throw error
  }
}
```

**Additional parameters:**
- `customer` (required): Customer name string
- `recurring.times` (required): Number of tokens/payment occurrences
- `recurring.until` (required): End date in ISO 8601 format
- `recurring.maxAmount` (required): Maximum recurring payment amount

The optional second argument takes `redirectUrl` or `urls`, like `startPayment`. `startTokenPayment` takes an optional `{ redirectUrl }` second argument.

**Important:** Save the returned `tokens` array to your database for later token payments.

### Step 2: Make Token Payments

After card registration, use tokens for merchant-initiated payments (e.g., via cron job):

```typescript
import { startTokenPayment } from 'simplepay-js-sdk'
import type { Currency } from 'simplepay-js-sdk'

const processTokenPayment = async () => {
  try {
    const response = await startTokenPayment({
      orderRef: Date.now().toString(),
      token: '1234567890123456', // from your database
      total: 1212,
      currency: 'HUF' as Currency,
      customer: 'Customer Name',
      customerEmail: 'customer@example.com',
      language: 'HU',
      method: 'CARD',
      invoice: {
        name: 'Customer Name',
        country: 'HU',
        state: 'Budapest',
        city: 'Budapest',
        zip: '1234',
        address: 'Street 1',
      },
    })
    return response
  } catch (error) {
    console.error('Token payment failed:', error)
    throw error
  }
}
```

`startTokenPayment` also takes an optional `timeout` (`Date` or ISO 8601 string, default now + 30 minutes) and `threeDSReqAuthMethod` (default `'02'`).

### Step 3: Cancel a Registered Card

Allow customers to remove their registered card. `cancelCard` does not know who the customer is: use the card ID stored for the logged-in customer, never one taken from the request without an ownership check.

```typescript
import { cancelCard } from 'simplepay-js-sdk'

const handleCardCancellation = async (customerId: string) => { // from the session
  const cardId = await getCardIdOfCustomer(customerId) // your function
  try {
    const response = await cancelCard(cardId)
    if (response.status === 'DISABLED') {
      // Card successfully disabled - delete tokens from your database
    }
    return response
  } catch (error) {
    console.error('Card cancellation failed:', error)
    throw error
  }
}
```

Use the SimplePay transaction ID from the card registration as `cardId`. For a card registered on another merchant account, pass its currency as the second argument, e.g. `cancelCard(cardId, 'EUR')` (default `'HUF'`).

## Recurring IPN Response

The IPN response for recurring payments includes two additional fields:
- `cardMask`: Masked card number (e.g., `xxxx-xxxx-xxxx-1234`)
- `expiry`: Card expiry date in ISO 8601 format

## Transaction Status

Look up one transaction by exactly one of `transactionId` or `orderRef` (`POST /status`):

```typescript
import { getTransactionStatus } from 'simplepay-js-sdk'

const { status, endState } = await getTransactionStatus({ orderRef: 'order-123' })
// status: 'INIT' | 'INPAYMENT' | 'INFRAUD' | 'AUTHORIZED' | 'FINISHED' | 'CANCELLED' | 'NOTAUTHORIZED' | 'TIMEOUT' | 'REVERSED'
// endState: true when the status is final
```

Pass `currency` (default `'HUF'`) to use another merchant account, e.g. `currency: 'HUF_SZEP'`.

## Transaction Query

Look up one or more transactions by `transactionIds` and/or `orderRefs` (`POST /query`):

```typescript
import { queryTransactions } from 'simplepay-js-sdk'

const { transactions, totalCount } = await queryTransactions({
  orderRefs: ['order-123'],
  detailed: true,  // adds currency, customerEmail, invoice, delivery, ...
  refunds: true,   // adds refundStatus and refunds[]
})
```

The response type follows the `detailed` and `refunds` flags when they are passed as literal `true`; with a `boolean` variable the extra fields stay optional.

## Refunds

Refund a FINISHED transaction fully or partially by exactly one of `transactionId` or `orderRef` (`POST /refund`):

```typescript
import { refund } from 'simplepay-js-sdk'

const { refundTransactionId, refundTotal, remainingTotal } = await refund({
  orderRef: 'order-123',
  refundTotal: 2500,
  currency: 'HUF', // the transaction's currency; picks the merchant account
})
```

Partial refunds can be repeated until `remainingTotal` reaches 0.

## Available Types

```typescript
import type {
  Currency,         // 'HUF' | 'HUF_SZEP' | 'EUR' | 'USD'
  Language,         // 'HU' | 'EN' | 'DE' | ... (16 languages)
  PaymentMethod,    // 'CARD' | 'WIRE'
  GooglePayPaymentData,
  SimplePayGooglePayResponse,
  SimplePayResponse,
  SimplePayRecurringResponse,
  SimplePayTokenResponse,
  SimplePayCancelCardResponse,
  SimplePayResult,
  SimplePayIPNResponse,
  TransactionStatus,
  TransactionStatusQuery,
  SimplePayTransactionStatusResponse,
  TransactionQuery,
  SimplePayQueryResponse,
  RefundData,
  SimplePayRefundResponse,
} from 'simplepay-js-sdk'
```

## Utility Functions

```typescript
import {
  checkSignature,       // Verify HMAC-SHA384 signature
  generateSignature,    // Generate HMAC-SHA384 signature
  getPaymentResponse,   // Decode payment redirect response
  handleIpnRequest,     // Handle full IPN flow
  toISO8601DateString,  // Convert Date to SimplePay-compatible ISO 8601 string
} from 'simplepay-js-sdk'
```

### Manual Signature Operations

For advanced use cases:

```typescript
// Verify a signature
const isValid = checkSignature(bodyString, signatureHeader, merchantKey)

// Generate a signature
const signature = generateSignature(bodyString, merchantKey)

// Convert date to ISO 8601 format compatible with SimplePay
const dateStr = toISO8601DateString(new Date())
// Output: "2025-10-06T07:00:34+00:00"
```

## Security Best Practices

1. **Never expose merchant keys** - Keep `SIMPLEPAY_MERCHANT_KEY_*` in environment variables only
2. **Always validate signatures** - The SDK validates all response signatures automatically
3. **Use HTTPS** - All redirect and IPN URLs must use HTTPS in production
4. **Validate IPN server-side** - Never trust client-side redirect responses alone; always confirm via IPN
5. **Set `SIMPLEPAY_PRODUCTION=true`** only in production - Use sandbox for development and testing
6. **Disable logging in production** - Never set `SIMPLEPAY_LOGGER=true` in production environments
7. **Use unique `orderRef` values** - Prevent duplicate payment processing
8. **Never take the amount from the client** - Accept only an order ID, check that the order belongs to the caller, and load `total`, `items` and `currency` from the stored order
9. **Fulfil only on `FINISHED`** - Check the IPN's `status` after the signature, and handle repeated IPNs idempotently

## Common Mistakes to Avoid

- **Parsing IPN body as JSON before passing to `handleIpnRequest`** - Always use `.text()` to get the raw string
- **Modifying `responseBody` from `handleIpnRequest`** - Any change invalidates the HMAC signature
- **Treating every valid IPN as a payment** - Only `status === 'FINISHED'` means paid
- **Charging the `total` sent by the browser** - The shopper can change it; use the stored order
- **Forgetting the `Signature` header in IPN response** - SimplePay requires it
- **Using `CARD` method for WIRE payments** - Ensure `method` matches the payment type
- **Not saving recurring tokens** - Tokens from `startRecurringPayment` must be persisted
- **Using sandbox credentials in production** - Double-check `SIMPLEPAY_PRODUCTION` flag

## Framework Integration Examples

### Express.js

```typescript
import express from 'express'
import { startPayment, getPaymentResponse, handleIpnRequest } from 'simplepay-js-sdk'

const app = express()

app.post('/api/payment/start', express.json(), async (req, res) => {
  try {
    // your function: loads the stored order and checks that it belongs to the caller
    const order = await getOrderOfCaller(req, req.body.orderId)
    const response = await startPayment({
      orderRef: order.ref,
      total: order.total, // from the stored order, never from the request
      customerEmail: order.email,
      invoice: order.invoice,
    })
    res.json({ paymentUrl: response.paymentUrl })
  } catch (error) {
    res.status(500).json({ error: 'Payment failed' })
  }
})

app.get('/api/payment/callback', (req, res) => {
  const { r, s } = req.query
  const result = getPaymentResponse(r as string, s as string)
  // Handle result based on result.event
  res.redirect(`/payment/${result.event.toLowerCase()}`)
})

app.post('/api/payment/ipn', express.text({ type: '*/*' }), async (req, res) => {
  const signature = req.get('Signature') ?? ''
  let result
  try {
    result = handleIpnRequest(req.body, signature, process.env.SIMPLEPAY_MERCHANT_KEY_HUF!)
  } catch {
    res.status(400).send('Invalid signature') // do not touch the order
    return
  }
  const ipn = JSON.parse(req.body) as { orderRef: string, transactionId: number, status: string }
  if (ipn.status === 'FINISHED') {
    await markOrderPaid(ipn.orderRef, ipn.transactionId) // make it idempotent
  }
  res.set('Signature', result.signature).type('json').send(result.responseBody)
})
```

### Next.js App Router

```typescript
import { startPayment, handleIpnRequest } from 'simplepay-js-sdk'
import { NextRequest, NextResponse } from 'next/server'

// app/api/payment/start/route.ts
export const POST = async (request: NextRequest) => {
  const { orderId } = await request.json()
  try {
    // your function: loads the stored order and checks that it belongs to the caller
    const order = await getOrderOfCaller(request, orderId)
    const response = await startPayment({
      orderRef: order.ref,
      total: order.total, // from the stored order, never from the request
      customerEmail: order.email,
      invoice: order.invoice,
    })
    return NextResponse.json({ paymentUrl: response.paymentUrl })
  } catch (error) {
    return NextResponse.json({ error: 'Payment failed' }, { status: 500 })
  }
}

// app/api/payment/ipn/route.ts
export const POST = async (request: NextRequest) => {
  const ipnBody = await request.text()
  const signature = request.headers.get('Signature') ?? ''
  let result
  try {
    result = handleIpnRequest(ipnBody, signature, process.env.SIMPLEPAY_MERCHANT_KEY_HUF!)
  } catch {
    return new Response('Invalid signature', { status: 400 }) // do not touch the order
  }
  const ipn = JSON.parse(ipnBody) as { orderRef: string, transactionId: number, status: string }
  if (ipn.status === 'FINISHED') {
    await markOrderPaid(ipn.orderRef, ipn.transactionId) // make it idempotent
  }
  return new Response(result.responseBody, {
    status: 200,
    headers: { 'Content-Type': 'application/json', 'Signature': result.signature },
  })
}
```

## References

- [simplepay-js-sdk documentation (unofficial SDK)](https://simplepay.webmania.cc/en/)
- [SimplePay Developer Documentation](https://docs.simplepay.hu/)
- [simplepay-js-sdk on npm](https://www.npmjs.com/package/simplepay-js-sdk)
- [GitHub Repository](https://github.com/rrd108/simplepay-js-sdk)

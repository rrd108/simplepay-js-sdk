# SimplePay JS SDK

[![npm](https://img.shields.io/npm/v/simplepay-js-sdk)](https://www.npmjs.com/package/simplepay-js-sdk)
[![Context7](https://img.shields.io/badge/Context7-Indexed-blue)](https://context7.com/rrd108/simplepay-js-sdk)

[Magyar README](README.md)

Unofficial Node.js / TypeScript SDK for SimplePay, the Hungarian payment gateway: one-time and recurring payments, IPN, Google Pay, Apple Pay. SimplePay's official samples are PHP; this package is for JavaScript developers.

> ⚠️ This is an **unofficial** community SDK. It is not a SimplePay Zrt. product and is not affiliated with it. SimplePay's official documentation: [docs.simplepay.hu](https://docs.simplepay.hu/).

## 📖 Documentation

**[simplepay.webmania.cc/en](https://simplepay.webmania.cc/en/)**

- [Getting started](https://simplepay.webmania.cc/en/guide/getting-started.html) and [configuration](https://simplepay.webmania.cc/en/guide/configuration.html)
- [One-time payment](https://simplepay.webmania.cc/en/guide/one-time-payment.html), [back URL](https://simplepay.webmania.cc/en/guide/back-url.html), [IPN](https://simplepay.webmania.cc/en/guide/ipn.html)
- [Recurring payments](https://simplepay.webmania.cc/en/guide/recurring-payments.html), [Google Pay](https://simplepay.webmania.cc/en/guide/google-pay.html), [Apple Pay](https://simplepay.webmania.cc/en/guide/apple-pay.html)
- Recipes: [Nuxt / Nitro](https://simplepay.webmania.cc/en/recipes/nuxt.html), [Express](https://simplepay.webmania.cc/en/recipes/express.html), [Next.js](https://simplepay.webmania.cc/en/recipes/nextjs.html)
- [API reference](https://simplepay.webmania.cc/en/reference/api.html), [error codes](https://simplepay.webmania.cc/en/reference/errors.html), [test cards](https://simplepay.webmania.cc/en/guide/testing.html)

## Installation

```bash
npm install simplepay-js-sdk
```

## Quick example

```bash
# .env
SIMPLEPAY_MERCHANT_ID_HUF=P123456
SIMPLEPAY_MERCHANT_KEY_HUF=secret-key
SIMPLEPAY_REDIRECT_URL=https://example.com/payment/back
# SIMPLEPAY_PRODUCTION=true   # live only
```

```ts
import { startPayment, getPaymentResponse, handleIpnRequest } from 'simplepay-js-sdk'

// 1. start a payment
const { paymentUrl } = await startPayment({
  orderRef: 'order-12',
  total: 1212,
  customerEmail: 'customer@example.com',
})
// redirect the customer to paymentUrl

// 2. back URL: ?r=...&s=...
const result = getPaymentResponse(r, s) // result.event: SUCCESS | FAIL | TIMEOUT | CANCEL

// 3. IPN: read the raw body, send the response back unchanged
const ipnBody = await request.text()
const { responseBody, signature } = handleIpnRequest(
  ipnBody,
  request.headers.get('Signature') ?? '',
  process.env.SIMPLEPAY_MERCHANT_KEY_HUF!,
)
const ipn = JSON.parse(ipnBody)
if (ipn.status === 'FINISHED') { // only FINISHED means paid
  await markOrderPaid(ipn.orderRef, ipn.transactionId) // make it idempotent
}
return new Response(responseBody, {
  status: 200,
  headers: { 'Content-Type': 'application/json', 'Signature': signature },
})
```

Details, error handling and framework versions are in the [documentation](https://simplepay.webmania.cc/en/).

## For AI agents

- [Agent Skill](https://simplepay.webmania.cc/en/ai/agent-skill.html): `npx skills add rrd108/simplepay-js-sdk`
- [llms.txt](https://simplepay.webmania.cc/llms.txt) and [llms-full.txt](https://simplepay.webmania.cc/llms-full.txt)

## Development

```bash
yarn test         # tests
yarn build        # build the package
yarn docs:dev     # docs locally
```

> 🫵 If this package is useful to you, please star it on GitHub.

## License

MIT

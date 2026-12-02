---
title: 'SimplePay refunds and transaction queries'
description: 'Look up a transaction status with the simplepay-js-sdk getTransactionStatus function. Refunds and detailed queries are not supported yet.'
---

# Refunds and transaction queries

## Transaction status

`getTransactionStatus` looks up one transaction on SimplePay's lightweight `/status` endpoint. Pass exactly one identifier: the SimplePay `transactionId` or your own `orderRef`. Passing both or neither throws before any request is sent.

```ts
import { getTransactionStatus } from 'simplepay-js-sdk'

const { status, endState } = await getTransactionStatus({ orderRef: 'ORDER-1001' })
// or: await getTransactionStatus({ transactionId: 501234567 })

if (endState) {
  // final status: FINISHED, CANCELLED, NOTAUTHORIZED, TIMEOUT or REVERSED
}
```

- `currency` picks the merchant account (default: `HUF`). For a SZÉP card transaction pass `currency: 'HUF_SZEP'`.
- `transactionId` can be a number or a numeric string.
- Possible `status` values: `INIT`, `INPAYMENT`, `INFRAUD`, `AUTHORIZED`, `FINISHED`, `CANCELLED`, `NOTAUTHORIZED`, `TIMEOUT`, `REVERSED`.
- `endState` is `true` when the status will not change any more.

The [IPN](./ipn) also reports the final result. The status lookup helps when an IPN did not arrive, or when you want the status right away as the customer returns.

## Not supported yet

::: warning Not supported yet
The SDK **does not export** refund or detailed transaction query functions yet.
:::

- **Refunds**: start them by hand in the SimplePay merchant admin.
- **Your own implementation**: the API is described in the [official SimplePay documentation](https://docs.simplepay.hu/). The SDK's exported `generateSignature` and `checkSignature` can sign and verify.

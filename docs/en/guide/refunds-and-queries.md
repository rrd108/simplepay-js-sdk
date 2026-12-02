---
title: 'SimplePay refunds and transaction queries'
description: 'Transaction status and queries with the simplepay-js-sdk getTransactionStatus and queryTransactions functions. Refunds are not supported yet.'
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

## Transaction query

`queryTransactions` looks up one or more transactions on the `/query` endpoint by `transactionIds` and/or `orderRefs`. At least one identifier is required.

```ts
import { queryTransactions } from 'simplepay-js-sdk'

const { transactions, totalCount } = await queryTransactions({
  orderRefs: ['ORDER-1001', 'ORDER-1002'],
  transactionIds: [501234567],
  detailed: true,   // order data: customer, invoice and delivery address, ...
  refunds: true,    // refund status and the list of refunds
})

for (const t of transactions) {
  console.log(t.orderRef, t.status, t.remainingTotal, t.customerEmail, t.refundStatus, t.refunds)
}
```

- Every transaction has: `orderRef`, `transactionId`, `status`, `total`, `remainingTotal`, `method`, `paymentDate`, `finishDate`.
- With `detailed: true`: `currency`, `customer`, `customerEmail`, `language`, `twoStep`, `shippingCost`, `discount`, `invoice`, `delivery`.
- With `refunds: true`: `refundStatus` and `refunds` (`transactionId`, `refundTotal`, `refundDate`, `status`).
- The response type follows the flags: with `detailed: true`, for example, `customerEmail` is not optional.
- `currency` picks the merchant account here too (default: `HUF`).

## Not supported yet

::: warning Not supported yet
The SDK **does not export** a refund function yet.
:::

- **Refunds**: start them by hand in the SimplePay merchant admin.
- **Your own implementation**: the API is described in the [official SimplePay documentation](https://docs.simplepay.hu/). The SDK's exported `generateSignature` and `checkSignature` can sign and verify.

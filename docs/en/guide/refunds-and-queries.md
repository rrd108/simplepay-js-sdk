---
title: 'SimplePay refunds and transaction queries'
description: 'simplepay-js-sdk does not include refund or transaction query functions yet. What you can do in the meantime.'
---

# Refunds and transaction queries

::: warning Not supported yet
The SDK **does not export** refund or transaction query functions. SimplePay's API supports them, but this package does not implement them yet.
:::

## What you can do meanwhile

- **Refunds**: start them by hand in the SimplePay merchant admin.
- **Status**: the [IPN](./ipn) reliably reports the final result. Store the IPN `status` and `transactionId` with the order so you don't need to query later.
- **Your own implementation**: the API is described in the [official SimplePay documentation](https://docs.simplepay.hu/). The SDK's exported `generateSignature` and `checkSignature` can sign and verify; build the request body and endpoint according to SimplePay's documentation.

## Want it in the SDK?

Say so in the [GitHub issues](https://github.com/rrd108/simplepay-js-sdk/issues), or send a pull request.

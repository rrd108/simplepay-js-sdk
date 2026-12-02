---
layout: home
title: 'SimplePay Node.js integration – unofficial JS/TypeScript SDK'
description: 'SimplePay integration for Node.js, Nuxt, Next.js and Express. Unofficial TypeScript SDK for one-time and recurring payments, IPN, Google Pay and Apple Pay with the Hungarian SimplePay gateway.'

hero:
  name: SimplePay JS SDK
  text: 'SimplePay integration for Node.js'
  tagline: 'Unofficial, open-source TypeScript SDK for SimplePay, the Hungarian payment gateway. SimplePay''s official samples are PHP; this package is for JavaScript developers.'
  image:
    src: /logo.png
    alt: SimplePay JS SDK
  actions:
    - theme: brand
      text: Get started
      link: /en/guide/getting-started
    - theme: alt
      text: IPN guide
      link: /en/guide/ipn
    - theme: alt
      text: GitHub
      link: https://github.com/rrd108/simplepay-js-sdk

features:
  - title: One-time payments
    details: 'Card and wire transfer payments, SZÉP card, HUF / EUR / USD, signed back-URL verification.'
    link: /en/guide/one-time-payment
  - title: IPN with signature checks
    details: 'handleIpnRequest verifies the incoming signature, adds receiveDate and signs the response byte for byte.'
    link: /en/guide/ipn
  - title: Recurring payments
    details: 'Card registration, token (MIT) charges without customer interaction, card cancellation.'
    link: /en/guide/recurring-payments
  - title: Google Pay and Apple Pay
    details: 'Merchant-hosted payment buttons with a browser client and server-side calls.'
    link: /en/guide/google-pay
  - title: Nuxt, Next.js, Express
    details: 'Ready-made endpoint recipes for popular Node.js frameworks, with correct raw IPN body handling.'
    link: /en/recipes/nuxt
  - title: For AI agents
    details: 'llms.txt, Markdown pages, Context7 and an installable Agent Skill (npx skills add rrd108/simplepay-js-sdk).'
    link: /en/ai/agent-skill
---

<span id="morphBlur"></span>

::: warning Unofficial SDK
`simplepay-js-sdk` is a community project. It is not a product of SimplePay Zrt. (OTP Mobil), is not affiliated with it, and is not endorsed by it. SimplePay's official documentation: [docs.simplepay.hu](https://docs.simplepay.hu/).
:::

```bash
npm install simplepay-js-sdk
```

```ts
import { startPayment } from 'simplepay-js-sdk'

const { paymentUrl } = await startPayment({
  orderRef: 'order-12',
  total: 1212,
  customerEmail: 'customer@example.com',
})
// redirect the customer to paymentUrl
```

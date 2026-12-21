# SimplePay JS SDK

[![npm](https://img.shields.io/npm/v/simplepay-js-sdk)](https://www.npmjs.com/package/simplepay-js-sdk)
[![Context7](https://img.shields.io/badge/Context7-Indexed-blue)](https://context7.com/rrd108/simplepay-js-sdk)

[English README](README-ENG.md)

Nem hivatalos Node.js / TypeScript SDK a magyar SimplePay fizetési rendszerhez: egyszeri és ismétlődő fizetés, IPN, Google Pay, Apple Pay. A SimplePay hivatalos mintái PHP-ban vannak, ez a csomag JavaScript fejlesztőknek készült.

> ⚠️ Ez egy **nem hivatalos**, közösségi SDK. Nem a SimplePay Zrt. terméke, és nem áll kapcsolatban vele. A SimplePay hivatalos dokumentációja: [docs.simplepay.hu](https://docs.simplepay.hu/).

## 📖 Dokumentáció

**[simplepay.webmania.cc](https://simplepay.webmania.cc/)**

- [Első lépések](https://simplepay.webmania.cc/guide/getting-started.html) és [konfiguráció](https://simplepay.webmania.cc/guide/configuration.html)
- [Egyszeri fizetés](https://simplepay.webmania.cc/guide/one-time-payment.html), [visszairányítás](https://simplepay.webmania.cc/guide/back-url.html), [IPN](https://simplepay.webmania.cc/guide/ipn.html)
- [Ismétlődő fizetés](https://simplepay.webmania.cc/guide/recurring-payments.html), [Google Pay](https://simplepay.webmania.cc/guide/google-pay.html), [Apple Pay](https://simplepay.webmania.cc/guide/apple-pay.html)
- Receptek: [Nuxt / Nitro](https://simplepay.webmania.cc/recipes/nuxt.html), [Express](https://simplepay.webmania.cc/recipes/express.html), [Next.js](https://simplepay.webmania.cc/recipes/nextjs.html)
- [API referencia](https://simplepay.webmania.cc/reference/api.html), [hibakódok](https://simplepay.webmania.cc/reference/errors.html), [tesztkártyák](https://simplepay.webmania.cc/guide/testing.html)

## Telepítés

```bash
npm install simplepay-js-sdk
```

## Gyors példa

```bash
# .env
SIMPLEPAY_MERCHANT_ID_HUF=P123456
SIMPLEPAY_MERCHANT_KEY_HUF=titkos-kulcs
SIMPLEPAY_REDIRECT_URL=https://pelda.hu/fizetes/vissza
# SIMPLEPAY_PRODUCTION=true   # csak élesben
```

```ts
import { startPayment, getPaymentResponse, handleIpnRequest } from 'simplepay-js-sdk'

// 1. fizetés indítása
const { paymentUrl } = await startPayment({
  orderRef: 'order-12',
  total: 1212,
  customerEmail: 'vevo@example.com',
})
// irányítsd át a vásárlót a paymentUrl címre

// 2. visszairányítás: ?r=...&s=...
const result = getPaymentResponse(r, s) // result.event: SUCCESS | FAIL | TIMEOUT | CANCEL

// 3. IPN: a nyers body kell, a választ változatlanul küldd vissza
const ipnBody = await request.text()
const { responseBody, signature } = handleIpnRequest(
  ipnBody,
  request.headers.get('Signature') ?? '',
  process.env.SIMPLEPAY_MERCHANT_KEY_HUF!,
)
const ipn = JSON.parse(ipnBody)
if (ipn.status === 'FINISHED') { // csak a FINISHED jelent sikeres fizetést
  await markOrderPaid(ipn.orderRef, ipn.transactionId) // legyen idempotens
}
return new Response(responseBody, {
  status: 200,
  headers: { 'Content-Type': 'application/json', 'Signature': signature },
})
```

A részletek, a hibakezelés és a keretrendszer-specifikus változatok a [dokumentációban](https://simplepay.webmania.cc/) vannak.

## AI ügynököknek

- [Agent Skill](https://simplepay.webmania.cc/ai/agent-skill.html): `npx skills add rrd108/simplepay-js-sdk`
- [llms.txt](https://simplepay.webmania.cc/llms.txt) és [llms-full.txt](https://simplepay.webmania.cc/llms-full.txt)

## Fejlesztés

```bash
yarn test         # tesztek
yarn build        # csomag build
yarn docs:dev     # dokumentáció helyben
```

> 🫵 Ha a csomag hasznos számodra, nyomj rá a star-ra GitHubon.

## Licenc

MIT

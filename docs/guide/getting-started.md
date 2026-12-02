---
title: 'Első lépések – SimplePay integráció Node.js-ben'
description: 'SimplePay integráció Node.js-ben lépésről lépésre: telepítés npm, yarn vagy pnpm segítségével, kulcsok beállítása, első sandbox fizetés a simplepay-js-sdk csomaggal.'
schema: howto
steps:
  - Telepítsd a simplepay-js-sdk csomagot
  - Állítsd be a kereskedői azonosítót és a titkos kulcsot környezeti változókban
  - Indíts fizetést a startPayment függvénnyel
  - Irányítsd át a vásárlót a paymentUrl címre
  - Dolgozd fel a visszairányítást és az IPN-t
---

# Első lépések

A `simplepay-js-sdk` egy kis, függőség nélküli TypeScript csomag, amellyel Node.js alkalmazásból indíthatsz SimplePay fizetést, feldolgozhatod a visszairányítást és az IPN értesítést.

::: warning Nem hivatalos SDK
Ez a csomag közösségi fejlesztés, nem a SimplePay Zrt. terméke. A SimplePay szabályai és az API viselkedése a [hivatalos dokumentációban](https://docs.simplepay.hu/) találhatók.
:::

## Követelmények

- Node.js 20 vagy újabb (a csomag a beépített `fetch`-et és `AbortSignal.timeout`-ot használja)
- SimplePay kereskedői fiók. Teszteléshez sandbox fiók is elég.
- ESM projekt (`import`). A csomag csak ES modulként érhető el.

## 1. Telepítés

::: code-group

```bash [npm]
npm install simplepay-js-sdk
```

```bash [yarn]
yarn add simplepay-js-sdk
```

```bash [pnpm]
pnpm add simplepay-js-sdk
```

:::

## 2. Kulcsok beállítása

A SimplePay kereskedői felületén minden fiókhoz (devizánként) kapsz egy **kereskedői azonosítót** (merchant ID) és egy **titkos kulcsot** (secret key). Az SDK ezeket környezeti változókból olvassa, a deviza neve szerint:

```bash [.env]
SIMPLEPAY_MERCHANT_ID_HUF=P123456
SIMPLEPAY_MERCHANT_KEY_HUF=a-titkos-kulcsod
SIMPLEPAY_REDIRECT_URL=https://pelda.hu/fizetes/vissza
# SIMPLEPAY_PRODUCTION=true   # csak élesben!
```

Amíg a `SIMPLEPAY_PRODUCTION` nem `true`, minden hívás a sandboxba (`https://sandbox.simplepay.hu/payment/v2`) megy. Az összes változó leírása: [Konfiguráció](./configuration).

::: danger A titkos kulcs csak a szerveren lehet
A `SIMPLEPAY_MERCHANT_KEY_*` értékekkel bárki aláírt kéréseket küldhet a nevedben. Ne kerüljenek a böngészőbe, a git-be vagy a logokba.
:::

## 3. Első sandbox fizetés

```ts
import { startPayment } from 'simplepay-js-sdk'

const response = await startPayment({
  orderRef: `order-${Date.now()}`, // egyedi rendelésazonosító
  total: 1212,
  customerEmail: 'vevo@example.com',
  invoice: {
    name: 'Teszt Elek',
    country: 'HU',
    state: 'Budapest',
    city: 'Budapest',
    zip: '1111',
    address: 'Fő utca 1.',
  },
})

console.log(response.paymentUrl)
```

Nyisd meg a `paymentUrl` címet, és fizess egy [sandbox tesztkártyával](./testing), például `4908 3660 9990 0425`, lejárat `12/28`, CVC `123`.

## 4. A három végpont

Egy teljes SimplePay integrációhoz három szerveroldali végpont kell:

| Végpont | Mit csinál | Útmutató |
|---|---|---|
| Fizetés indítása | `startPayment()`, majd átirányítás a `paymentUrl`-re | [Egyszeri fizetés](./one-time-payment) |
| Visszairányítás (back URL) | `getPaymentResponse(r, s)` a vásárló visszaérkezésekor | [Visszairányítás](./back-url) |
| IPN | `handleIpnRequest()` a SimplePay szerver-szerver értesítésére | [IPN](./ipn) |

A rendelést **az IPN alapján** tekintsd fizetettnek, ne a visszairányítás alapján: a vásárló bezárhatja a böngészőt, mielőtt visszaérne.

## Tovább

- [Keretrendszer-receptek](../recipes/nuxt): Nuxt / Nitro, Express, Next.js
- [API referencia](../reference/api)
- [Élesítési ellenőrzőlista](./go-live)

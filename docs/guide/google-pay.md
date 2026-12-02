---
title: 'Google Pay SimplePay-jel – kereskedői oldali gomb Node.js-ben'
description: 'Google Pay gomb a saját oldaladon SimplePay-jel: renderGooglePayButton a böngészőben, startGooglePay a szerveren, 3DS (3004) kezelése, beállítások a Google Pay & Wallet Console-ban.'
schema: howto
steps:
  - Regisztrálj a Google Pay & Wallet Console-ban és küldd el a Google merchant ID-t a SimplePay-nek
  - Jelenítsd meg a gombot a renderGooglePayButton függvénnyel
  - A szerveren hívd meg a startGooglePay függvényt a kapott tokennel
  - Add vissza a választ a böngészőnek, 3004 esetén a gomb átirányít a 3DS oldalra
  - Teljesítsd a rendelést az IPN alapján
---

# Google Pay

A kereskedői oldali Google Pay-nél a vásárló nem megy át a SimplePay fizetési oldalára: a Google Pay gomb a te oldaladon jelenik meg, a fizetés a SimplePay `doGooglePay` végpontján megy át.

Két rész kell hozzá:

- **böngésző**: `renderGooglePayButton` a `simplepay-js-sdk/google-pay` csomagrészből
- **szerver**: `startGooglePay` a `simplepay-js-sdk` csomagból

A rendelést itt is az [IPN](./ipn) alapján teljesítsd.

## Előkészítés

1. Hozz létre kereskedői profilt a [Google Pay & Wallet Console](https://pay.google.com/business/console)-ban, és hagyasd jóvá a fizetési oldalad domainjét.
2. Küldd el a Google merchant ID-t a SimplePay-nek.
3. `gatewayMerchantId`-ként a **SimplePay** merchant ID-dat használd.
4. Sandboxban a Google Pay `TEST` környezetét használd.

A Google Pay nem támogatja a `HUF_SZEP` devizát.

## Böngésző: a gomb

```ts
import { renderGooglePayButton } from 'simplepay-js-sdk/google-pay'

await renderGooglePayButton({
  container: '#google-pay',              // CSS szelektor vagy HTMLElement
  merchantId: 'GOOGLE_MERCHANT_ID',
  merchantName: 'Webshop Kft.',
  environment: 'TEST',                   // TEST | PRODUCTION
  gatewayMerchantId: 'SIMPLEPAY_MERCHANT_ID',
  authorizationEndpoint: '/api/google-pay',
  currency: 'HUF',
  total: '1212',                         // a Google Pay ablakban megjelenő összeg
  orderRef: 'order-12',
  countryCode: 'HU',                     // opcionális, alapértelmezett: HU
  allowedCardNetworks: ['VISA', 'MASTERCARD'], // opcionális, alapértelmezett: VISA, MASTERCARD, AMEX
  onResult: (result) => { /* sikeres válasz a szerveredtől */ },
  onError: (error) => { /* hiba */ },
})
```

Mit csinál:

1. Betölti a `https://pay.google.com/gp/p/js/pay.js` szkriptet (ha még nincs betöltve).
2. Megkérdezi a Google Pay-t (`isReadyToPay`), hogy a böngésző tud-e fizetni. Ha nem, **nem jelenít meg gombot** és hiba nélkül visszatér.
3. Kattintásra megnyitja a Google Pay ablakot, majd `POST`-tal elküldi az `authorizationEndpoint`-ra: `{ googlePayToken, orderRef }`. A `googlePayToken` már Base64 kódolt.
4. A szerver válaszát az `onResult` kapja meg. Ha a válasz `3004`-es hibakódot és `redirectUrl`-t tartalmaz, a gomb a 3DS oldalra irányítja a vásárlót (csak `https` címre).

Ha nincs `onError`, a hiba kivételként jelenik meg.

## Szerver: a terhelés

```ts
import { startGooglePay } from 'simplepay-js-sdk'

// POST /api/google-pay  body: { googlePayToken, orderRef }
const order = await loadOrder(orderRef)       // az összeget a szerveren olvasd!

const response = await startGooglePay({
  orderRef: order.orderRef,
  total: order.total,
  currency: 'HUF',
  customerEmail: order.email,
  language: 'HU',
  googlePayToken,                               // változatlanul
  invoice: order.invoice,                       // opcionális
}, {
  redirectUrl: 'https://pelda.hu/fizetes/vissza', // 3DS után ide tér vissza
})

return response // add vissza a böngészőnek
```

::: warning A terhelt összeg a szerveré
A SimplePay azt az összeget terheli, amit a szerver a `startGooglePay`-nek ad. A gombnál megadott `total` csak a Google Pay ablakban jelenik meg. A kettőnek egyeznie kell, de mindig a szerveroldali rendelésből számolj.
:::

### 3DS

Ha a kártyakibocsátó erős ügyfél-hitelesítést kér, a SimplePay `3004`-es hibakódot és `redirectUrl`-t küld. A `startGooglePay` ilyenkor **nem dob kivételt**, hanem visszaadja a választ, a gomb pedig átirányít. A 3DS után a vásárló a `redirectUrl`-re érkezik vissza `r` és `s` paraméterrel, amit a [`getPaymentResponse`](./back-url) ellenőriz. Ha nincs szükség 3DS-re, a vásárló az oldalon marad.

### Hibák

A `startGooglePay` kivételt dob, ha:

- hiányzik a token: `Missing Google Pay token`
- a deviza `HUF_SZEP`: `Google Pay does not support HUF_SZEP`
- élesben nem `https` a visszairányítási cím
- hibás vagy hiányzó a válasz aláírása
- a SimplePay a `3004`-en (`redirectUrl`-lel) kívül más hibakódot küld, vagy `3004`-et `redirectUrl` nélkül: `SimplePay API error: …`

---
title: 'Apple Pay SimplePay-jel – kereskedői oldali gomb Node.js-ben'
description: 'Apple Pay gomb a saját oldaladon SimplePay-jel: domain regisztráció, renderApplePayButton a böngészőben, startApplePay és doApplePay a szerveren.'
schema: howto
steps:
  - Regisztráld a domaint a SimplePay felület Apple Pay fülén, és tedd ki az association fájlt
  - Jelenítsd meg a gombot a renderApplePayButton függvénnyel
  - A validációs végponton hívd meg a startApplePay függvényt
  - Az engedélyezési végponton hívd meg a doApplePay függvényt
  - Teljesítsd a rendelést az IPN alapján
---

# Apple Pay

A kereskedői oldali Apple Pay két SimplePay hívásból áll: `startapplepay` (munkamenet a kereskedő validálásához), majd `doapplepay` (terhelés). A fizetés az Apple Pay ablakban fejeződik be, a vásárló nem hagyja el az oldalt.

- **böngésző**: `renderApplePayButton` a `simplepay-js-sdk/apple-pay` csomagrészből
- **szerver**: `startApplePay` és `doApplePay` a `simplepay-js-sdk` csomagból

A rendelést itt is az [IPN](./ipn) alapján teljesítsd. Az Apple Pay nem támogatja a `HUF_SZEP` devizát.

## Előkészítés

1. A SimplePay kereskedői felületének Apple Pay fülén regisztráld a fizetési oldal domainjét (FQDN, például `shop.pelda.hu`).
2. A letöltött association fájlt tedd ki ide: `https://<domain>/.well-known/apple-developer-merchantid-domain-association`
3. A `merchantIdentifier` az Apple Pay merchant azonosító, amelyet a SimplePay felülete mutat.
4. A gomb Safariban (és Apple Pay-t támogató böngészőkben) jelenik meg.

## Böngésző: a gomb

```ts
import { renderApplePayButton } from 'simplepay-js-sdk/apple-pay'

await renderApplePayButton({
  container: '#apple-pay',
  merchantIdentifier: 'APPLE_PAY_MERCHANT_IDENTIFIER',
  merchantName: 'Webshop Kft.',                 // ez jelenik meg az összeg mellett
  validationEndpoint: '/api/apple-pay/validate',
  authorizationEndpoint: '/api/apple-pay/authorize',
  currency: 'HUF',                              // 3 betűs kód
  total: '1212',                                // pozitív, legfeljebb 2 tizedes
  orderRef: 'order-12',
  countryCode: 'HU',                            // opcionális, alapértelmezett: HU
  locale: 'hu-HU',                              // opcionális, alapértelmezett: hu-HU
  buttonStyle: 'black',                         // opcionális: black | white | white-outline
  buttonType: 'plain',                          // opcionális: plain | buy | pay | check-out | book | donate | subscribe
  supportedNetworks: ['visa', 'masterCard'],    // opcionális, alapértelmezett: visa, masterCard, amex, discover
  onResult: (result) => { /* sikeres terhelés */ },
  onError: (error) => { /* hiba */ },
})
```

Mit csinál:

1. Ha a böngésző nem tud Apple Pay-jel fizetni, **nem jelenít meg gombot**.
2. Betölti az Apple Pay JS SDK-t, és egy `<apple-pay-button>` elemet tesz a konténerbe.
3. Kattintásra Apple Pay munkamenetet nyit. A kereskedő validálásához `POST`-ot küld a `validationEndpoint`-ra: `{ orderRef, domain }`, ahol a `domain` a böngésző hostneve. A választól `transactionId`-t és `applePaySession`-t vár.
4. Amikor a vásárló jóváhagyja a fizetést, `POST`-ot küld az `authorizationEndpoint`-ra: `{ orderRef, transactionId, applePayToken }`. Az `applePayToken` már Base64 kódolt.
5. Ha a válaszban `applePayStatus: 'STATUS_SUCCESS'` van hibakódok nélkül, sikeresen zárja az Apple Pay ablakot és meghívja az `onResult`-ot; egyébként sikertelenként zárja.

## Szerver: validálás

```ts
import { startApplePay } from 'simplepay-js-sdk'

// POST /api/apple-pay/validate  body: { orderRef, domain }
const REGISTERED_DOMAIN = 'shop.pelda.hu'

if (domain !== REGISTERED_DOMAIN) {
  throw new Error('Nem regisztrált Apple Pay domain')
}

const order = await loadOrder(orderRef)
const session = await startApplePay({
  orderRef: order.orderRef,
  total: order.total,
  currency: 'HUF',
  customerEmail: order.email,
  language: 'HU',
  domain: REGISTERED_DOMAIN,  // a saját, regisztrált FQDN-ed – ne a böngészőtől kapott érték
})

await saveApplePayTransaction(order.orderRef, session.transactionId)
return session // tartalmazza: transactionId, applePaySession
```

A `startApplePay` kivételt dob, ha a `domain` nem érvényes FQDN (`Apple Pay domain must be the registered FQDN`), ha a SimplePay hibakódot küld, vagy ha a válaszban nincs `applePaySession` (`Missing Apple Pay session`).

## Szerver: terhelés

```ts
import { doApplePay } from 'simplepay-js-sdk'

// POST /api/apple-pay/authorize  body: { orderRef, transactionId, applePayToken }
const expected = await loadApplePayTransaction(orderRef)
if (String(expected) !== String(transactionId)) {
  throw new Error('A transactionId nem ehhez a rendeléshez tartozik')
}

const payment = await doApplePay({
  transactionId,
  applePayToken,   // változatlanul
  currency: 'HUF',
})

return payment // applePayStatus: 'STATUS_SUCCESS'
```

A `doApplePay` kivételt dob, ha:

- a `transactionId` nem pozitív egész: `Invalid Apple Pay transaction id`
- a token nem érvényes Base64 vagy túl hosszú: `Missing Apple Pay token`
- a SimplePay hibakódot küld
- az `applePayStatus` nem `STATUS_SUCCESS`: `Apple Pay authorization failed`

::: warning A terhelt összeg a szerveré
A SimplePay a `startApplePay`-nek átadott `total` összeget terheli. A gombnál megadott `total` csak az Apple Pay ablakban jelenik meg.
:::

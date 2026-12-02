---
title: 'Egyszeri fizetés SimplePay-jel Node.js-ben'
description: 'SimplePay egyszeri kártyás vagy átutalásos fizetés indítása Node.js-ből a startPayment függvénnyel. Paraméterek, SZÉP kártya, deviza, nyelv, számlázási adatok, válasz és hibakezelés.'
schema: howto
steps:
  - Hozz létre egy rendelést egyedi orderRef azonosítóval
  - Hívd meg a startPayment függvényt a szerveren
  - Irányítsd át a vásárlót a válaszban kapott paymentUrl címre
  - Dolgozd fel a visszairányítást és az IPN-t
---

# Egyszeri fizetés

## A folyamat

1. A vásárló a te oldaladon a „Fizetés” gombra kattint.
2. A szervered meghívja a `startPayment()` függvényt. Az SDK aláírt kérést küld a SimplePay `/start` végpontjára.
3. A válaszban kapott `paymentUrl` címre átirányítod a vásárlót.
4. A vásárló a SimplePay oldalán fizet.
5. A SimplePay visszairányítja a vásárlót a [back URL](./back-url)-re, és külön [IPN](./ipn) értesítést küld a szerverednek.

## Fizetés indítása

```ts
import { startPayment } from 'simplepay-js-sdk'

const response = await startPayment({
  orderRef: 'order-12',          // kötelező, egyedi
  total: 1212,                   // kötelező, szám vagy szöveg
  customerEmail: 'vevo@example.com', // kötelező
  currency: 'HUF',               // opcionális: HUF | HUF_SZEP | EUR | USD, alapértelmezett: HUF
  language: 'HU',                // opcionális, alapértelmezett: HU
  method: 'CARD',                // opcionális: CARD | WIRE, alapértelmezett: CARD
  invoice: {                     // opcionális
    name: 'Teszt Elek',
    country: 'HU',
    state: 'Budapest',
    city: 'Budapest',
    zip: '1111',
    address: 'Fő utca 1.',
    address2: '2. emelet',       // opcionális
    phone: '+36301234567',       // opcionális
  },
}, {
  redirectUrl: 'https://pelda.hu/fizetes/vissza', // opcionális, felülírja a SIMPLEPAY_REDIRECT_URL-t
})

// átirányítás
return Response.redirect(response.paymentUrl, 303)
```

### Paraméterek

| Mező | Típus | Kötelező | Leírás |
|---|---|---|---|
| `orderRef` | `string` | igen | A te rendelésazonosítód. Egyedinek kell lennie a kereskedői fiókon belül. |
| `total` | `number \| string` | igen | A fizetendő összeg. Az SDK szöveggé alakítja. |
| `customerEmail` | `string` | igen | A vásárló e-mail címe. |
| `currency` | `Currency` | nem | `HUF`, `HUF_SZEP`, `EUR` vagy `USD`. Alapértelmezett: `HUF`. |
| `language` | `Language` | nem | A fizetési oldal nyelve. Alapértelmezett: `HU`. |
| `method` | `'CARD' \| 'WIRE'` | nem | Kártya vagy átutalás. Alapértelmezett: `CARD`. |
| `invoice` | objektum | nem | Számlázási adatok, lásd [Típusok](../reference/types#paymentdata). |
| `items` | `PaymentItem[]` | nem | Tételek: `ref`, `title`, `desc`, `amount` (darab), `price` (egységár), `tax` (ÁFA %). Ha megadod, a SimplePay a `total`-t **figyelmen kívül hagyja**, és a tételekből számol. |
| `shippingCost` | `number` | nem | Szállítási költség. |
| `discount` | `number` | nem | Kedvezmény összege. |
| `delivery` | objektum | nem | Szállítási cím (`name`, `company`, `country`, `state`, `city`, `zip`, `address`, `address2`, `phone`). |
| `customer` | `string` | nem | A vásárló neve, ha eltér az `invoice.name`-től. |
| `extra` | objektum | nem | Saját kiegészítő adatok. |
| `maySelectEmail` | `boolean` | nem | A vásárló a fizetési oldalon módosíthatja az e-mail címét. |
| `maySelectInvoice` | `boolean` | nem | A vásárló a fizetési oldalon adhatja meg a számlázási adatokat. |
| `maySelectDelivery` | `string[]` | nem | Országkódok, ahova a vásárló a fizetési oldalon szállítási címet adhat meg, például `['HU', 'AT']`. |
| `timeout` | `Date \| string` | nem | Fizetési határidő (`Date` vagy ISO 8601). Alapértelmezett: most + 30 perc. |
| `threeDSReqAuthMethod` | `'01' \| '02' \| '05'` | nem | Hogyan azonosítottad a vásárlót: `01` vendég, `02` nálad regisztrált, `05` külső azonosítóval regisztrált. Egyszeri fizetésnél csak akkor megy el, ha megadod. |

Az `invoice` mezői: `name`, `company`, `fiscalCode` (adószám), `country`, `state`, `city`, `zip`, `address`, `address2`, `phone`. A `name` vagy a `company` közül legalább egyet adj meg.

Második paraméter (`StartPaymentConfig`, opcionális):

| Mező | Típus | Leírás |
|---|---|---|
| `redirectUrl` | `string` | Visszairányítási cím ehhez a fizetéshez. Élesben abszolút `https` URL kell. |
| `urls` | `{ success, fail, cancel, timeout }` | Külön visszairányítási cím kimenetenként. Ha megadod, a `url` helyett ez megy el, és nem kell `redirectUrl` vagy `SIMPLEPAY_REDIRECT_URL`. Élesben mind a négy abszolút `https` URL legyen. |

```ts
await startPayment(paymentData, {
  urls: {
    success: 'https://pelda.hu/fizetes/sikeres',
    fail: 'https://pelda.hu/fizetes/sikertelen',
    cancel: 'https://pelda.hu/fizetes/megszakitva',
    timeout: 'https://pelda.hu/fizetes/lejart',
  },
})
```

A vásárló mindegyik címre ugyanazzal az `r` és `s` paraméterrel érkezik, ezeket a [`getPaymentResponse`](./back-url) ellenőrzi.

Támogatott nyelvek: `AR`, `BG`, `CS`, `DE`, `EN`, `ES`, `FR`, `IT`, `HR`, `HU`, `PL`, `RO`, `RU`, `SK`, `TR`, `ZH`.

### Amit az SDK automatikusan kitölt

- `salt`: 16 véletlen bájt hexadecimálisan
- `merchant`: a deviza szerinti `SIMPLEPAY_MERCHANT_ID_*`
- `timeout`: a megadott `timeout`, vagy most + 30 perc, ISO 8601 formában
- `url`: a `redirectUrl` vagy a `SIMPLEPAY_REDIRECT_URL` (ha nincs `urls`)
- `sdkVersion`, `methods`
- `Signature` HTTP fejléc: HMAC-SHA384, Base64, a kérés törzsén számolva

## A válasz

A `startPayment` egy `SimplePayResponse` objektummal tér vissza:

```ts
{
  salt: '...',
  merchant: 'P123456',
  orderRef: 'order-12',
  currency: 'HUF',
  transactionId: '504233881',
  timeout: '2026-12-02T10:30:00+00:00',
  total: '1212',
  paymentUrl: 'https://sandbox.simplepay.hu/pay/pay/pspHU/...',
}
```

A `transactionId`-t érdemes eltárolni a rendeléshez: a SimplePay felületén és az IPN-ben is ezzel azonosítható a fizetés.

## SZÉP kártya

```ts
await startPayment({
  orderRef: 'order-13',
  total: 5000,
  currency: 'HUF_SZEP',
  customerEmail: 'vevo@example.com',
})
```

Ehhez a `SIMPLEPAY_MERCHANT_ID_HUF_SZEP` és `SIMPLEPAY_MERCHANT_KEY_HUF_SZEP` változó kell. A kérésben a deviza `HUF` lesz.

## Hibakezelés

A `startPayment` kivételt dob, ha:

- nincs beállítva a deviza kulcsa: `Missing SimplePay configuration for HUF`
- ismeretlen a deviza: `Unsupported currency: XYZ`
- élesben hiányzik vagy nem `https` a visszairányítási cím
- a SimplePay nem 2xx státusszal válaszol: `SimplePay API error: 500`
- hiányzik vagy hibás a válasz aláírása: `Missing response signature`, `Invalid response signature`
- a SimplePay hibakódot küld: `SimplePay API error: 5321` (több kód vesszővel elválasztva)
- 30 másodpercen belül nem jön válasz (`TimeoutError`)

```ts
try {
  const { paymentUrl } = await startPayment(data)
  return redirect(paymentUrl)
} catch (error) {
  console.error('SimplePay fizetés indítása sikertelen', error)
  // mutass hibaoldalt, a rendelés maradjon fizetetlen
}
```

A hibakódok jelentése: [Hibakódok](../reference/errors).

::: tip Mindig a szerveren számold az összeget
A `total` értéket a rendelésből olvasd a szerveren, ne a böngészőből kapott adatból.
:::

## Tovább

- [Visszairányítás feldolgozása](./back-url)
- [IPN fogadása](./ipn)

---
title: 'SimplePay visszairányítás (back URL) feldolgozása – r és s paraméter'
description: 'A SimplePay back URL r és s paraméterének ellenőrzése Node.js-ben a getPaymentResponse függvénnyel. SUCCESS, FAIL, TIMEOUT, CANCEL események kezelése.'
---

# Visszairányítás (back URL)

Fizetés után (vagy ha a vásárló megszakítja, illetve lejár az idő) a SimplePay visszairányítja a vásárlót a `redirectUrl` / `SIMPLEPAY_REDIRECT_URL` címre (vagy a megfelelő `urls` címre), két query paraméterrel:

```
https://pelda.hu/fizetes/vissza?r=eyJyIjowLCJ0Ijo1MDQy...&s=El%2Bq...
```

- `r`: Base64 kódolt JSON a fizetés eredményével
- `s`: a JSON aláírása

## Feldolgozás

```ts
import { getPaymentResponse } from 'simplepay-js-sdk'

const url = new URL(request.url)
const r = url.searchParams.get('r') ?? ''
const s = url.searchParams.get('s') ?? ''

const result = getPaymentResponse(r, s)
```

A `getPaymentResponse`:

1. dekódolja az `r` paramétert,
2. a benne lévő merchant ID alapján megkeresi a hozzá tartozó `SIMPLEPAY_MERCHANT_ID_*` változót és a deviza kulcsát,
3. ellenőrzi az `s` aláírást (időzítés-biztos összehasonlítással),
4. visszaadja az eredményt.

A függvény szinkron, nem hív hálózatot.

## Az eredmény

```ts
{
  responseCode: 0,
  transactionId: '504233881',
  event: 'SUCCESS',
  merchantId: 'P123456',
  orderRef: 'order-12',
  tokens: undefined, // ismétlődő fizetésnél a kártyaregisztráció tokenjei
}
```

| `event` | Jelentés | Mit mutass |
|---|---|---|
| `SUCCESS` | Sikeres fizetés (kártyánál az engedélyezés megtörtént) | „Köszönjük, a fizetés feldolgozás alatt / sikeres” |
| `FAIL` | Sikertelen fizetés | Hibaüzenet, újrapróbálási lehetőség, a `transactionId` megjelenítése |
| `TIMEOUT` | Lejárt a fizetési idő | „Lejárt az idő”, új fizetés indítása |
| `CANCEL` | A vásárló megszakította | „Megszakítottad a fizetést” |

Az `event` értékei **nagybetűsek**.

::: warning A rendelést az IPN zárja le
A visszairányítás csak a vásárlónak szóló visszajelzés. A vásárló bezárhatja a böngészőt, mielőtt visszaérne, vagy kézzel is megnyithat egy régi visszairányítási URL-t. A rendelés állapotát az [IPN](./ipn) alapján állítsd fizetettre. Ha az IPN még nem érkezett meg, a `SUCCESS` oldalon írd azt, hogy a fizetés feldolgozás alatt van.
:::

::: tip Sikertelen fizetésnél
A SimplePay elvárása, hogy sikertelen fizetésnél a vásárló lássa a SimplePay tranzakcióazonosítót, és tájékoztatást kapjon, hogy a bankjánál érdeklődhet. Pontos szöveg: [SimplePay dokumentáció](https://docs.simplepay.hu/).
:::

## Hibák

A `getPaymentResponse` kivételt dob, ha:

- az `r` nem érvényes Base64 / JSON (`SyntaxError`)
- a merchant ID nincs egyik `SIMPLEPAY_MERCHANT_ID_*` változóban sem: `Merchant id not found in the environment: P123456`
- a devizához nincs kulcs: `Missing SimplePay configuration for HUF`
- az aláírás hibás: `Invalid response signature`

Ezeket kezeld 400-as válasszal vagy egy általános hibaoldallal, és ne módosítsd a rendelést.

## Szóköz a `+` helyett

Ha a keretrendszered `application/x-www-form-urlencoded` szabályok szerint dekódolja a query stringet, az `s` aláírásban lévő `+` jelekből szóköz lesz. A `getPaymentResponse` ezt kezeli: minden szóközt visszaalakít `+` jellé ellenőrzés előtt.

## Ismétlődő fizetésnél

Kártyaregisztrációnál (`startRecurringPayment`) az eredmény `tokens` mezőjében is jöhetnek tokenek, ha a SimplePay elküldi őket. A tokeneket a fizetés indításakor kapott válaszból is elmentheted, lásd [Ismétlődő fizetés](./recurring-payments).

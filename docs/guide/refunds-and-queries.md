---
title: 'SimplePay visszatérítés és tranzakció-lekérdezés'
description: 'Teljes és részleges visszatérítés, tranzakció-állapot és lekérdezés a simplepay-js-sdk refund, getTransactionStatus és queryTransactions függvényével.'
---

# Visszatérítés és tranzakció-lekérdezés

## Visszatérítés

A `refund` egy `FINISHED` állapotú tranzakciót térít vissza teljesen vagy részben (`/refund` végpont). Pontosan egy azonosítót adj meg: `transactionId` vagy `orderRef`.

```ts
import { refund } from 'simplepay-js-sdk'

const { refundTransactionId, refundTotal, remainingTotal } = await refund({
  orderRef: 'ORDER-1001',
  refundTotal: 2500,
})
```

- A visszatérítés a tranzakció devizájában történik. A `currency` ennek a devizának kell lennie, és ez választja ki a kereskedői fiókot is (alapértelmezés: `HUF`). SZÉP kártyás tranzakciónál: `currency: 'HUF_SZEP'`.
- Részleges visszatérítés többször is indítható, amíg az eredeti összeg el nem fogy. A `remainingTotal` mutatja, mennyi téríthető még vissza.
- Minden visszatérítés külön tranzakció, ennek azonosítója a `refundTransactionId`.
- Teljes visszatérítéshez add meg a még visszatéríthető teljes összeget (a `queryTransactions` `remainingTotal` mezője).
- Nulla, negatív vagy nem szám `refundTotal` esetén a függvény a kérés elküldése előtt kivételt dob.

## Tranzakció állapota

A `getTransactionStatus` egyetlen tranzakció állapotát kérdezi le a SimplePay könnyűsúlyú `/status` végpontján. Pontosan egy azonosítót adj meg: vagy a SimplePay `transactionId`-t, vagy a saját `orderRef`-edet. Ha mindkettőt vagy egyiket sem adod meg, a függvény a kérés elküldése előtt kivételt dob.

```ts
import { getTransactionStatus } from 'simplepay-js-sdk'

const { status, endState } = await getTransactionStatus({ orderRef: 'ORDER-1001' })
// vagy: await getTransactionStatus({ transactionId: 501234567 })

if (endState) {
  // végleges állapot: FINISHED, CANCELLED, NOTAUTHORIZED, TIMEOUT vagy REVERSED
}
```

- A `currency` választja ki a kereskedői fiókot (alapértelmezés: `HUF`). SZÉP kártyás tranzakciónál add meg: `currency: 'HUF_SZEP'`.
- A `transactionId` lehet szám vagy számot tartalmazó szöveg.
- Lehetséges `status` értékek: `INIT`, `INPAYMENT`, `INFRAUD`, `AUTHORIZED`, `FINISHED`, `CANCELLED`, `NOTAUTHORIZED`, `TIMEOUT`, `REVERSED`.
- Az `endState` `true`, ha az állapot már nem változik.

A fizetés végeredményét az [IPN](./ipn) is közli. A státuszlekérdezés akkor hasznos, ha az IPN nem érkezett meg, vagy a vásárló visszatérésekor azonnal tudni akarod az állapotot.

## Tranzakciók lekérdezése

A `queryTransactions` egy vagy több tranzakciót kérdez le a `/query` végponton, `transactionIds` és/vagy `orderRefs` listával. Legalább egy azonosító kell.

```ts
import { queryTransactions } from 'simplepay-js-sdk'

const { transactions, totalCount } = await queryTransactions({
  orderRefs: ['ORDER-1001', 'ORDER-1002'],
  transactionIds: [501234567],
  detailed: true,   // rendelési adatok: vásárló, számlázási és szállítási cím, ...
  refunds: true,    // visszatérítési állapot és a visszatérítések listája
})

for (const t of transactions) {
  console.log(t.orderRef, t.status, t.remainingTotal, t.customerEmail, t.refundStatus, t.refunds)
}
```

- Alapból minden tranzakcióról jön: `orderRef`, `transactionId`, `status`, `total`, `remainingTotal`, `method`, `paymentDate`, `finishDate`.
- `detailed: true` mellett: `currency`, `customer`, `customerEmail`, `language`, `twoStep`, `shippingCost`, `discount`, `invoice`, `delivery`.
- `refunds: true` mellett: `refundStatus` és `refunds` (`transactionId`, `refundTotal`, `refundDate`, `status`).
- A válasz típusa követi a kapcsolókat: `detailed: true` esetén például a `customerEmail` nem opcionális. Ez csak akkor működik, ha a kapcsolót szó szerint `true`-ként írod; `boolean` típusú változóval a mezők opcionálisak maradnak.
- A `currency` itt is a kereskedői fiókot választja ki (alapértelmezés: `HUF`).

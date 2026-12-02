---
title: 'SimplePay visszatérítés és tranzakció-lekérdezés'
description: 'Tranzakció állapotának lekérdezése a simplepay-js-sdk getTransactionStatus függvényével. Visszatérítés és részletes lekérdezés még nem támogatott.'
---

# Visszatérítés és tranzakció-lekérdezés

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

## Még nem támogatott

::: warning Jelenleg nem támogatott
Az SDK még **nem exportál** visszatérítési (refund) és részletes tranzakció-lekérdezési (query) függvényt.
:::

- **Visszatérítés**: a SimplePay kereskedői felületén, kézzel indíthatod.
- **Saját implementáció**: a SimplePay API leírása a [hivatalos dokumentációban](https://docs.simplepay.hu/) található. Az aláíráshoz az SDK exportált `generateSignature` és `checkSignature` függvényét használhatod.

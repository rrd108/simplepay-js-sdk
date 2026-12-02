---
title: 'SimplePay visszatérítés és tranzakció-lekérdezés'
description: 'A simplepay-js-sdk jelenleg nem tartalmaz visszatérítési (refund) és tranzakció-lekérdezési (query) függvényt. Mit tehetsz addig.'
---

# Visszatérítés és tranzakció-lekérdezés

::: warning Jelenleg nem támogatott
Az SDK **nem exportál** visszatérítési (refund) és tranzakció-lekérdezési (query) függvényt. A SimplePay API-ja tud ilyet, de ez a csomag még nem valósítja meg.
:::

## Mit tehetsz addig

- **Visszatérítés**: a SimplePay kereskedői felületén, kézzel indíthatod.
- **Állapot**: a fizetés végeredményét az [IPN](./ipn) megbízhatóan közli. Tárold el a rendeléshez az IPN `status` és `transactionId` mezőjét, így később nem kell lekérdezni.
- **Saját implementáció**: a SimplePay API leírása a [hivatalos dokumentációban](https://docs.simplepay.hu/) található. Az aláíráshoz az SDK exportált `generateSignature` és `checkSignature` függvényét használhatod; a kérés törzsét és a végpontot a SimplePay dokumentációja szerint kell összeállítani.

## Szeretnéd, hogy bekerüljön?

Jelezd a [GitHub issue-k között](https://github.com/rrd108/simplepay-js-sdk/issues), vagy küldj pull requestet.

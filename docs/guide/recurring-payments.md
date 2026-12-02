---
title: 'SimplePay ismétlődő fizetés és kártyaregisztráció Node.js-ben'
description: 'SimplePay ismétlődő fizetés (recurring) Node.js-ben: kártyaregisztráció a startRecurringPayment függvénnyel, tokenek mentése, tokenes terhelés a startTokenPayment függvénnyel, kártya törlése a cancelCard függvénnyel.'
schema: howto
steps:
  - Indíts kártyaregisztrációt a startRecurringPayment függvénnyel
  - Mentsd el a válaszban kapott tokeneket
  - Az IPN-ben mentsd el a cardMask és expiry értékét
  - Terhelj a startTokenPayment függvénnyel, amikor esedékes
  - Kérésre töröld a kártyát a cancelCard függvénnyel
---

# Ismétlődő fizetés (kártyaregisztráció és tokenek)

Ismétlődő fizetésnél a vásárló az első fizetéskor regisztrálja a kártyáját. A SimplePay ekkor **tokeneket** ad: minden token egy későbbi, a vásárló közreműködése nélküli terhelésre használható (MIT – merchant initiated transaction).

::: info Előfeltétel
Az ismétlődő fizetést a SimplePay-nél külön engedélyeztetni kell a kereskedői fiókra. Enélkül a SimplePay hibakóddal válaszol (például `5044`, lásd [Hibakódok](../reference/errors)).
:::

## 1. Kártyaregisztráció

A `startRecurringPayment` ugyanúgy működik, mint a [`startPayment`](./one-time-payment), két plusz mezővel: `customer` és `recurring`.

```ts
import { startRecurringPayment, toISO8601DateString } from 'simplepay-js-sdk'

const sixMonths = new Date(Date.now() + 182 * 24 * 60 * 60 * 1000)

const response = await startRecurringPayment({
  orderRef: 'sub-2026-0001',
  total: 4990,
  currency: 'HUF',
  customerEmail: 'vevo@example.com',
  customer: 'Teszt Elek',            // a vásárló neve
  recurring: {
    times: 6,                        // ennyi token készül = ennyi későbbi terhelés
    until: toISO8601DateString(sixMonths), // eddig használhatók a tokenek
    maxAmount: 10000,                // egy terhelés legnagyobb összege
  },
  invoice: { name: 'Teszt Elek', country: 'HU', state: 'Budapest', city: 'Budapest', zip: '1111', address: 'Fő utca 1.' },
})

// response.paymentUrl – ide irányítsd a vásárlót
// response.tokens     – ezeket mentsd el a vásárlóhoz
await saveTokens(customerId, response.tokens, response.transactionId)
```

Különbségek a `startPayment`-hez képest:

- Csak kártyás (`CARD`) lehet, a `method` mezőt figyelmen kívül hagyja.
- A második (`config`) paraméter ugyanaz, mint a `startPayment`-nél: `redirectUrl` vagy `urls`. A `startTokenPayment` is elfogad `{ redirectUrl }` configot.
- A kérésben alapból `threeDSReqAuthMethod: '02'` megy (regisztrált felhasználó). A `threeDSReqAuthMethod` mezővel `'01'` (vendég) vagy `'05'` (külső azonosítóval regisztrált) is megadható.
- A `startPayment` többi rendelési mezője (`items`, `delivery`, `timeout`, `maySelect*` stb.) itt is használható.
- Ha a `recurring` valamelyik mezője hamis értékű (`0`, `''`), az SDK alapértéket használ: `times: 3`, `until`: kb. 180 nap múlva, `maxAmount: 12000`. A típus mindhárom mezőt kötelezőnek jelöli.

A válasz (`SimplePayRecurringResponse`) a szokásos mezők mellett egy `tokens: string[]` tömböt tartalmaz.

::: warning A tokenek a te felelősséged
A tokeneket neked kell biztonságosan eltárolnod (vásárlóhoz, a regisztrációs `transactionId`-val együtt). Az SDK nem tárol semmit.
:::

## 2. Visszairányítás és IPN

Ugyanazok a végpontok, mint az egyszeri fizetésnél: [back URL](./back-url) és [IPN](./ipn). A kártyaregisztráció IPN-jében két plusz mező van:

- `cardMask`: a regisztrált kártya maszkolt száma, például `xxxx-xxxx-xxxx-1234`
- `expiry`: a kártya lejárata, például `2028-12-31T00:00:00+01:00`

Ezeket érdemes elmenteni, hogy a vásárló lássa, melyik kártyája van regisztrálva.

## 3. Terhelés tokennel

Amikor esedékes a következő terhelés (például egy napi `cron` feladatban), a `startTokenPayment` függvényt hívd:

```ts
import { startTokenPayment } from 'simplepay-js-sdk'

const response = await startTokenPayment({
  orderRef: `sub-2026-0001-${Date.now()}`, // minden terhelés új orderRef
  token: nextUnusedToken,                   // egy még fel nem használt token
  total: 4990,                              // legfeljebb maxAmount
  currency: 'HUF',
  method: 'CARD',                           // kötelező, csak CARD lehet
  customer: 'Teszt Elek',
  customerEmail: 'vevo@example.com',
  language: 'HU',
})

// response.transactionId – ezzel azonosítod a terhelést
await markTokenUsed(nextUnusedToken)
```

- A hívás a SimplePay `/dorecurring` végpontjára megy, a kérésben `type: 'MIT'` és `threeDSReqAuthMethod` (alapból `'02'`, a `threeDSReqAuthMethod` mezővel felülírható) szerepel.
- A vásárlót **nem** kell átirányítani, a válasz (`SimplePayTokenResponse`) nem tartalmaz `paymentUrl`-t.
- A terhelés végeredményéről IPN érkezik, ugyanúgy, mint egyszeri fizetésnél.
- Egy tokent csak egyszer használj. Ha elfogytak a tokenek vagy lejárt az `until`, új kártyaregisztráció kell.

## 4. Kártya törlése

A vásárlónak lehetőséget kell adnod a regisztrált kártya törlésére. A `cardId` a **kártyaregisztráció SimplePay tranzakcióazonosítója** (a `startRecurringPayment` válaszának `transactionId` mezője).

```ts
import { cancelCard } from 'simplepay-js-sdk'

const response = await cancelCard(registrationTransactionId)

if (response.status === 'DISABLED') {
  await deleteTokensAndCard(customerId) // a megmaradt tokenek is törölhetők
}
```

::: tip Nem HUF fiók
A `cancelCard` alapértelmezésben a HUF kereskedői fiókot használja. Más devizás fiókon regisztrált kártyánál add meg a devizát is: `cancelCard(registrationTransactionId, 'EUR')`.
:::

A válasz (`SimplePayCancelCardResponse`): `salt`, `merchant`, `cardId`, `status: 'DISABLED'`, `expiry`.

## Sandbox tesztkártyák ismétlődő fizetéshez

| Kártyaszám | Eredmény |
|---|---|
| `4908 3660 9990 0425` | Sikeres fizetés |
| `5437 5884 9903 4193` | A regisztráció sikeres, a fizetés sikertelen |
| `6757 6192 9705 7001` | A regisztráció sikertelen, a fizetés sikeres |

Részletek: [Tesztelés](./testing).

---
title: 'SimplePay hibakódok – okok és megoldások'
description: 'SimplePay hibakódok jelentése és javítása (5100 érvénytelen aláírás, 5321 formátumhiba, 5013 létező tranzakció, 3004 3DS, 2063 elutasítás), valamint a simplepay-js-sdk saját hibaüzenetei.'
---

# Hibakódok

Két fajta hibával találkozhatsz:

1. **Az SDK hibaüzenetei**: az SDK dobja, mielőtt vagy miután a SimplePay-t hívja.
2. **SimplePay hibakódok**: a SimplePay válaszának `errorCodes` tömbjében jönnek. Az SDK ezekből `SimplePay API error: <kódok>` kivételt dob (több kód vesszővel elválasztva, például `SimplePay API error: 5100,5302`).

```ts
try {
  await startPayment(data)
} catch (error) {
  const match = /SimplePay API error: ([\d,]+)/.exec((error as Error).message)
  const codes = match ? match[1].split(',') : []
  if (codes.includes('5013')) {
    // ez az orderRef már létezik
  }
}
```

## Az SDK hibaüzenetei

| Üzenet | Ok | Megoldás |
|---|---|---|
| `Missing SimplePay configuration for HUF` | Nincs beállítva a deviza `SIMPLEPAY_MERCHANT_ID_*` vagy `SIMPLEPAY_MERCHANT_KEY_*` változója | Állítsd be mindkettőt ([Konfiguráció](../guide/configuration)) |
| `Unsupported currency: XYZ` | A `currency` nem `HUF`, `HUF_SZEP`, `EUR` vagy `USD` | Támogatott devizát használj |
| `Missing merchant key` | Üres titkos kulcs került aláíráshoz | Ellenőrizd a kulcs változóját, IPN-nél a `merchantKey` paramétert |
| `SimplePay return url must be absolute https in production` | Élesben hiányzik vagy nem `https` a visszairányítási cím | `SIMPLEPAY_REDIRECT_URL` vagy `redirectUrl` legyen `https://…` |
| `SimplePay return urls must be absolute https in production` | Élesben az `urls` valamelyik címe hiányzik vagy nem `https` | Mind a négy `urls` cím legyen `https://…` |
| `SimplePay API error: 401` (vagy más HTTP státusz) | A SimplePay nem 2xx választ adott | Nézd meg a kulcsokat és a sandbox/éles beállítást |
| `Missing response signature` | A SimplePay válaszában nincs `Signature` fejléc | Gyakran rossz végpont vagy proxy; kapcsold be a `SIMPLEPAY_LOGGER`-t |
| `Invalid response signature` | A válasz vagy a visszairányítás aláírása nem egyezik | Rossz kulcs (sandbox/éles keverése, más deviza), vagy módosított `r`/`s` |
| `Merchant id not found in the environment: …` | A visszairányítás merchant ID-ja nincs a `SIMPLEPAY_MERCHANT_ID_*` változók között | Állítsd be az adott fiók azonosítóját |
| `Invalid IPN request signature` | Az IPN aláírása nem egyezik | Nyers törzset olvass, jó kulcsot adj át ([IPN](../guide/ipn#gyakori-hibak)) |
| `Invalid IPN request body` | Az IPN törzse nem JSON objektum | A törzset ne alakítsd át |
| `Missing Google Pay token` | Üres `googlePayToken` | A böngészőből kapott tokent add át |
| `Google Pay does not support HUF_SZEP` / `Apple Pay does not support HUF_SZEP` | SZÉP kártyás devizával indított Google/Apple Pay | Más devizát használj |
| `Apple Pay domain must be the registered FQDN` | A `domain` nem érvényes domain név | A regisztrált FQDN-t add át, protokoll és útvonal nélkül |
| `Missing Apple Pay session` | A `startapplepay` válaszában nincs `applePaySession` | Ellenőrizd a domain regisztrációt a SimplePay felületén |
| `Invalid transaction id: …` | A `transactionId` nem pozitív egész szám (`doApplePay`, `getTransactionStatus`, `queryTransactions`, `refund`) | A SimplePay által adott azonosítót add át, Apple Pay-nél a `startApplePay` válaszából |
| `Invalid Apple Pay transaction id` | Böngészőben (`renderApplePayButton`): a te `startApplePay` végpontod válaszában nincs pozitív egész `transactionId` | A `startApplePay` válaszát változtatás nélkül add vissza a böngészőnek |
| `Missing Apple Pay token` | A token nem érvényes Base64 | A böngészőből kapott tokent változatlanul add át |
| `Apple Pay authorization failed` | Az `applePayStatus` nem `STATUS_SUCCESS` | A vásárló próbálja újra, vagy másik kártyával |
| `TimeoutError` | A SimplePay 30 másodpercen belül nem válaszolt | Próbáld újra később |

::: info 3004 Google Pay-nél
A Google Pay `3004` kód `redirectUrl`-lel **nem** hiba: a `startGooglePay` visszaadja a választ, a gomb átirányít a 3DS oldalra.
:::

## Gyakori SimplePay hibakódok

Forrás: [SimplePay – hibakódok](https://docs.simplepay.hu/hu/developer-tools/api/error-codes). Az alábbi leírások rövidített összefoglalók; a pontos, teljes lista a hivatalos oldalon van.

### Aláírás és formátum

| Kód | Jelentés | Tipikus ok az SDK-val |
|---|---|---|
| `5100` | Érvénytelen aláírás | Rossz kulcs (sandbox kulcs élesben vagy fordítva, másik deviza kulcsa) |
| `5302`, `5303` | Hibás aláírás a beérkező kérésben | Ugyanaz, mint fent |
| `5321` | Formátumhiba / érvénytelen JSON | Hibás formátumú mező a kérésben. Dátumokhoz (például `recurring.until`) használd a `toISO8601DateString` függvényt. |

### Kereskedő

| Kód | Jelentés | Teendő |
|---|---|---|
| `2006` | A kereskedő nem található | Ellenőrizd a merchant ID-t |
| `5010` | A kereskedői fiók nem található | Sandbox azonosító éles API-n vagy fordítva |
| `5201` | Hiányzik a merchant azonosító | Állítsd be a `SIMPLEPAY_MERCHANT_ID_*` változót |

### Rendelés

| Kód | Jelentés | Teendő |
|---|---|---|
| `5013` | A tranzakció már létezik | Minden fizetési kísérlethez új, egyedi `orderRef` kell |
| `5101`, `5213` | Hiányzik a rendelésazonosító | Adj meg `orderRef`-et |
| `5102` | Hiányzik az összeg | Adj meg `total`-t |
| `5065` | Érvénytelen összeg | Ellenőrizd a `total` értékét |
| `5066` | Érvénytelen pénznem | A fiókhoz tartozó devizát használd |
| `5011` | A tranzakció nem található | Ellenőrizd a `transactionId`-t (például `cancelCard`-nál) |
| `5333` | Hiányzó tranzakcióazonosító | |
| `5304` | Időtúllépés miatt sikertelen hívás | Próbáld újra |

### Kártya és 3DS

Ezek a vásárló kártyájával kapcsolatosak, a back URL-en `FAIL` eseményként, illetve tokenes terhelésnél kivételként jelennek meg.

| Kód | Jelentés | Mit mondj a vásárlónak |
|---|---|---|
| `2063`, `2066`, `2004` | A kibocsátó bank elutasította | Érdeklődjön a bankjánál, vagy fizessen másik kártyával |
| `2013` | Egyenleg vagy napi limit | Ellenőrizze az egyenlegét, limitjét |
| `2070` | A kártyatípus nem engedélyezett vagy nem ismerhető fel | Másik kártya |
| `2071` | Hibás kártyaszám | Ellenőrizze a kártyaszámot |
| `2072` | Hibás lejárati dátum | Ellenőrizze a lejáratot |
| `2073` | Hibás CVC | Ellenőrizze a hátoldali kódot |
| `3004` | A bank erős ügyfél-hitelesítést (3DS) kér | Próbálja újra, és kövesse a bankja hitelesítési lépéseit |

### Ismétlődő fizetés

| Kód | Jelentés | Teendő |
|---|---|---|
| `5044` | Az ismétlődő fizetés nincs engedélyezve | Kérd a SimplePay-től a fiókra |
| `5040` | A tárolt kártya nem található | A kártya törölve lett; új regisztráció kell |
| `5041` | A tárolt kártya lejárt | Új kártyaregisztráció kell |
| `5081` | A recurring token nem található | Rossz vagy már törölt token |

### Általános

| Kód | Jelentés |
|---|---|
| `0` | Sikeres művelet |
| `999`, `5000` | Általános hiba – próbáld újra, ha tartósan fennáll, keresd a SimplePay ügyfélszolgálatát |

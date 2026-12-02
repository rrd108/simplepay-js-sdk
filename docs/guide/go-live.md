---
title: 'SimplePay élesítési ellenőrzőlista'
description: 'Mit ellenőrizz, mielőtt élesre kapcsolod a SimplePay integrációt Node.js-ben: kulcsok, SIMPLEPAY_PRODUCTION, https visszairányítás, IPN URL, naplózás, Google Pay és Apple Pay.'
---

# Élesítési ellenőrzőlista

## Környezet

- [ ] `SIMPLEPAY_PRODUCTION=true` (pontosan ez a szöveg)
- [ ] Az **éles** `SIMPLEPAY_MERCHANT_ID_*` és `SIMPLEPAY_MERCHANT_KEY_*` értékek vannak beállítva, nem a sandboxé
- [ ] `SIMPLEPAY_REDIRECT_URL` abszolút `https` cím (élesben az SDK hibát dob, ha nem az)
- [ ] Minden fizetésenkénti `redirectUrl` és `urls` cím is `https`
- [ ] `SIMPLEPAY_LOGGER` ki van kapcsolva
- [ ] A titkos kulcsok nincsenek a repóban, a kliensoldali bundle-ben vagy a logokban

## IPN

- [ ] Az éles kereskedői felületen be van állítva az IPN URL
- [ ] Az IPN végpont nyers törzset olvas, és a `responseBody`-t változatlanul küldi vissza ([IPN](./ipn))
- [ ] Hibás aláírásra nem módosítja a rendelést
- [ ] A rendelés teljesítése idempotens
- [ ] Az IPN útvonalat nem védi bejelentkezés, CSRF token vagy olyan WAF szabály, ami blokkolja a SimplePay-t

## Fizetési folyamat

- [ ] A fizetendő összeget a szerver számolja a rendelésből
- [ ] Az `orderRef` egyedi (újrapróbálásnál új `orderRef` vagy a SimplePay szabályai szerinti újraindítás)
- [ ] A back URL oldal kezeli a `SUCCESS`, `FAIL`, `TIMEOUT`, `CANCEL` eseményt
- [ ] Sikertelen fizetésnél a vásárló látja a SimplePay tranzakcióazonosítót
- [ ] A rendelés állapotát az IPN állítja, nem a back URL

## SimplePay követelmények

A SimplePay élesítés előtt ellenőrzi az oldaladat (például logó, adattovábbítási nyilatkozat, ÁSZF). Ezek listája a [SimplePay dokumentációban](https://docs.simplepay.hu/) és a szerződésben van; ezeket az SDK nem kezeli.

## Ismétlődő fizetés

- [ ] A SimplePay engedélyezte az ismétlődő fizetést az éles fiókra
- [ ] A tokenek biztonságosan, vásárlóhoz kötve vannak tárolva
- [ ] Van kártyatörlés funkció (`cancelCard`), ami a tokeneket is törli

## Google Pay

- [ ] `environment: 'PRODUCTION'`
- [ ] A Google Pay & Wallet Console-ban jóváhagyott a domain, a SimplePay megkapta a Google merchant ID-t
- [ ] `gatewayMerchantId` az éles SimplePay merchant ID

## Apple Pay

- [ ] A domain regisztrálva van az éles SimplePay felület Apple Pay fülén
- [ ] Az association fájl elérhető: `https://<domain>/.well-known/apple-developer-merchantid-domain-association`
- [ ] A szerver a saját, regisztrált domainjét küldi a `startApplePay`-nek
- [ ] A `doApplePay` előtt ellenőrzöd, hogy a `transactionId` ehhez a rendeléshez tartozik

## Az első éles fizetés után

- [ ] Egy kis összegű valódi fizetés végigmegy, az IPN megérkezik, a rendelés fizetett
- [ ] A SimplePay felületén a tranzakció lezárt állapotú

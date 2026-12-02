---
title: 'API referencia – a simplepay-js-sdk függvényei'
description: 'A simplepay-js-sdk minden exportált függvénye paraméterekkel, visszatérési értékkel és hibákkal: startPayment, getPaymentResponse, handleIpnRequest, startRecurringPayment, startTokenPayment, cancelCard, getTransactionStatus, queryTransactions, refund, startGooglePay, startApplePay, doApplePay, renderGooglePayButton, renderApplePayButton.'
---

# Függvények

A csomag három belépési pontot ad:

| Import | Környezet | Tartalom |
|---|---|---|
| `simplepay-js-sdk` | szerver (Node.js) | fizetés, IPN, ismétlődő fizetés, Google Pay és Apple Pay szerveroldal, segédfüggvények |
| `simplepay-js-sdk/google-pay` | böngésző | `renderGooglePayButton` |
| `simplepay-js-sdk/apple-pay` | böngésző | `renderApplePayButton` |

A szerveroldali függvények a [környezeti változókból](./environment) olvassák a kulcsokat. Típusok: [Típusok](./types).

## Fizetés

### `startPayment`

```ts
startPayment(paymentData: PaymentData, config?: StartPaymentConfig): Promise<SimplePayResponse>
```

Egyszeri fizetést indít (`POST /start`). A visszakapott `paymentUrl`-re kell irányítani a vásárlót.

- `paymentData`: [`PaymentData`](./types#paymentdata)
- `config.redirectUrl`: visszairányítási cím ehhez a fizetéshez (alapértelmezett: `SIMPLEPAY_REDIRECT_URL`)
- `config.urls`: `{ success, fail, cancel, timeout }`, kimenetenként külön cím; ha megadod, `url` helyett ez megy el
- Alapértékek: `currency: 'HUF'`, `language: 'HU'`, `method: 'CARD'`, lejárat 30 perc (a `timeout` mezővel felülírható)
- Ha `items` is megy, a SimplePay a `total`-t figyelmen kívül hagyja.
- Útmutató: [Egyszeri fizetés](../guide/one-time-payment)

### `getPaymentResponse`

```ts
getPaymentResponse(r: string, s: string): SimplePayResult
```

A visszairányítás `r` és `s` paraméterét ellenőrzi és dekódolja. Szinkron.

- Az `s`-ben lévő szóközöket `+`-ra cseréli.
- A merchant ID alapján választja ki a devizát és a kulcsot.
- Hibák: `Merchant id not found in the environment: …`, `Missing SimplePay configuration for …`, `Invalid response signature`
- Útmutató: [Visszairányítás](../guide/back-url)

### `handleIpnRequest`

```ts
handleIpnRequest(ipnBody: string, incomingSignature: string, merchantKey: string): { responseBody: string, signature: string }
```

IPN feldolgozása: aláírás-ellenőrzés, `receiveDate` beszúrása, válasz aláírása. Szinkron.

- `ipnBody`: a kérés **nyers** törzse
- `incomingSignature`: a `Signature` fejléc
- `merchantKey`: a fiók titkos kulcsa
- Hibák: `Invalid IPN request signature`, `Invalid IPN request body`, `Missing merchant key`
- Útmutató: [IPN](../guide/ipn)

## Ismétlődő fizetés

### `startRecurringPayment`

```ts
startRecurringPayment(paymentData: RecurringPaymentData, config?: StartPaymentConfig): Promise<SimplePayRecurringResponse>
```

Fizetés kártyaregisztrációval (`POST /start`). A válasz `tokens` tömbje a későbbi terhelésekhez kell.

- `config`: `redirectUrl` vagy `urls`, mint a `startPayment`-nél.
- Mindig `CARD`; `threeDSReqAuthMethod` alapból `'02'`.
- `recurring` alapértékek hamis értékű mezőkre: `times: 3`, `until`: kb. 180 nap, `maxAmount: 12000`.

### `startTokenPayment`

```ts
startTokenPayment(paymentData: TokenPaymentData, config?: PaymentConfig): Promise<SimplePayTokenResponse>
```

Terhelés tárolt tokennel, a vásárló közreműködése nélkül (`POST /dorecurring`, `type: 'MIT'`). A `method` csak `'CARD'` lehet. A `config.redirectUrl` felülírja a `SIMPLEPAY_REDIRECT_URL`-t. Az opcionális `timeout` (fizetési határidő, alapértelmezett: most + 30 perc) itt is használható.

### `cancelCard`

```ts
cancelCard(cardId: string, currency?: Currency): Promise<SimplePayCancelCardResponse>
```

Regisztrált kártya törlése (`POST /cardcancel`). A `cardId` a kártyaregisztráció SimplePay `transactionId`-ja. A `currency` azt a kereskedői fiókot választja, amelyen a kártyát regisztrálták (alapértelmezés: `HUF`). Sikeres törlésnél `status: 'DISABLED'`.

Útmutató: [Ismétlődő fizetés](../guide/recurring-payments)

## Tranzakciók

### `getTransactionStatus`

```ts
getTransactionStatus(query: TransactionStatusQuery): Promise<SimplePayTransactionStatusResponse>
```

Egy tranzakció állapota (`POST /status`). Pontosan egy azonosító kell: `transactionId` vagy `orderRef`.

- `query.currency`: a kereskedői fiók devizája (alapértelmezés: `HUF`)
- A válasz `status` mezője `TransactionStatus` ([típusok](./types)), az `endState` `true`, ha az állapot végleges.
- Hibák: `Pass exactly one of transactionId or orderRef`, `Invalid transaction id: …`, `SimplePay API error: …`
- Útmutató: [Visszatérítés és lekérdezés](../guide/refunds-and-queries)

### `queryTransactions`

```ts
queryTransactions<Q extends TransactionQuery>(query: Q): Promise<SimplePayQueryResponse<Q>>
```

Egy vagy több tranzakció lekérdezése (`POST /query`) `transactionIds` és/vagy `orderRefs` alapján.

- `query.detailed`: a rendelési adatokat is visszaadja
- `query.refunds`: a visszatérítési állapotot és a visszatérítéseket is visszaadja
- `query.currency`: a kereskedői fiók devizája (alapértelmezés: `HUF`)
- A válasz típusa követi a `detailed` és `refunds` kapcsolót.
- Hibák: `Pass at least one transactionId or orderRef`, `Invalid transaction id: …`, `SimplePay API error: …`
- Útmutató: [Visszatérítés és lekérdezés](../guide/refunds-and-queries)

### `refund`

```ts
refund(refundData: RefundData): Promise<SimplePayRefundResponse>
```

Egy `FINISHED` tranzakció teljes vagy részleges visszatérítése (`POST /refund`), `transactionId` vagy `orderRef` alapján.

- `refundData.refundTotal`: a visszatérítendő összeg (a tranzakció devizájában)
- `refundData.currency`: a tranzakció devizája, ez választja ki a kereskedői fiókot (alapértelmezés: `HUF`)
- A válasz: `refundTransactionId`, `refundTotal`, `remainingTotal`
- Hibák: `Pass exactly one of transactionId or orderRef`, `Invalid transaction id: …`, `Invalid refund total: …`, `SimplePay API error: …`
- Útmutató: [Visszatérítés és lekérdezés](../guide/refunds-and-queries)

## Google Pay

### `startGooglePay`

```ts
startGooglePay(paymentData: GooglePayPaymentData, config?: PaymentConfig): Promise<SimplePayGooglePayResponse>
```

Google Pay terhelés (`POST /dogooglepay`, `type: 'CIT'`).

- Az opcionális `timeout` (`Date` vagy ISO 8601) a fizetési határidő, alapértelmezett: most + 30 perc.
- `HUF_SZEP` nem támogatott.
- `3004` hibakód `redirectUrl`-lel nem kivétel: a válasz visszajön, a böngésző átirányít a 3DS oldalra.
- Hibák: `Missing Google Pay token`, `Google Pay does not support HUF_SZEP`, `SimplePay API error: …`

### `renderGooglePayButton`

```ts
import { renderGooglePayButton } from 'simplepay-js-sdk/google-pay'

renderGooglePayButton(config: GooglePayButtonConfig): Promise<void>
```

Böngészőben megjeleníti a Google Pay gombot, ha a böngésző tud Google Pay-jel fizetni. Kattintásra `{ googlePayToken, orderRef }` törzzsel `POST`-ol az `authorizationEndpoint`-ra. Konfiguráció: [`GooglePayButtonConfig`](./types#googlepaybuttonconfig).

Útmutató: [Google Pay](../guide/google-pay)

## Apple Pay

### `startApplePay`

```ts
startApplePay(paymentData: ApplePayStartData): Promise<SimplePayApplePayStartResponse>
```

Apple Pay munkamenet a kereskedő validálásához (`POST /startapplepay`). A `domain` a regisztrált FQDN. A válaszban `transactionId` és `applePaySession` van. Az opcionális `timeout` a fizetési határidő (alapértelmezett: most + 30 perc).

### `doApplePay`

```ts
doApplePay(paymentData: ApplePayChargeData): Promise<SimplePayApplePayChargeResponse>
```

Apple Pay terhelés (`POST /doapplepay`). Kivételt dob, ha az `applePayStatus` nem `STATUS_SUCCESS`.

### `renderApplePayButton`

```ts
import { renderApplePayButton } from 'simplepay-js-sdk/apple-pay'

renderApplePayButton(config: ApplePayButtonConfig): Promise<void>
```

Böngészőben megjeleníti az Apple Pay gombot, ha elérhető. Konfiguráció: [`ApplePayButtonConfig`](./types#applepaybuttonconfig).

Útmutató: [Apple Pay](../guide/apple-pay)

## Segédfüggvények

### `generateSignature`

```ts
generateSignature(body: string, merchantKey: string): string
```

HMAC-SHA384 aláírás Base64 kódolással. Üres kulcsra `Missing merchant key` kivételt dob.

### `checkSignature`

```ts
checkSignature(responseText: string, signature: string, merchantKey: string): boolean
```

Aláírás ellenőrzése időzítés-biztos összehasonlítással (`crypto.timingSafeEqual`). Nem szöveg vagy eltérő hosszú aláírásra `false`.

### `toISO8601DateString`

```ts
toISO8601DateString(date: Date): string
```

A SimplePay által várt dátumformátum: `2026-12-31T18:00:00+00:00` (UTC, ezredmásodperc nélkül). A `recurring.until` mezőhöz hasznos.

## Nem exportált

A `getSimplePayConfig` és a `getCurrencyFromMerchantId` belső függvények, a csomagból nem importálhatók. A kulcsot a `process.env.SIMPLEPAY_MERCHANT_KEY_<DEVIZA>` változóból olvasd.

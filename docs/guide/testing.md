---
title: 'SimplePay sandbox tesztelés és tesztkártyák'
description: 'SimplePay sandbox tesztkártyák (sikeres, sikertelen, 3DS, SZÉP, kártyaregisztráció), IPN tesztelése helyben, és a simplepay-js-sdk használata unit tesztekben.'
---

# Tesztelés (sandbox)

Amíg a `SIMPLEPAY_PRODUCTION` nem `true`, az SDK a SimplePay sandboxot hívja (`https://sandbox.simplepay.hu/payment/v2`). A sandboxhoz külön kereskedői fiók és kulcs tartozik.

## Tesztkártyák

Forrás: [SimplePay – tesztkártyaszámok](https://docs.simplepay.hu/hu/developer-tools/testing/test-card-numbers). Mindegyik kártyánál a lejárat **12/28**, a CVC **123**, a kártyabirtokos neve tetszőleges.

| Kártyaszám | Típus | Eredmény |
|---|---|---|
| `4908 3660 9990 0425` | Visa | Sikeres fizetés |
| `5587 4020 0001 2011` | Mastercard | Sikeres fizetés |
| `4111 1111 1111 1111` | Visa | Sikertelen fizetés |
| `4000 0010 0000 0042` | Visa | 3DS hitelesítés |
| `6101 3242 9669 0851` | SZÉP | Sikeres SZÉP kártyás fizetés |
| `6101 3242 1723 7212` | SZÉP | Sikertelen SZÉP kártyás fizetés |
| `5437 5884 9903 4193` | Mastercard | A kártyaregisztráció sikeres, a fizetés sikertelen |
| `6757 6192 9705 7001` | Maestro | A kártyaregisztráció sikertelen, a fizetés sikeres |

A 3DS kártyánál egy szimulált hitelesítő oldal jelenik meg: a `000` kód sikeres, minden más sikertelen. Valódi SMS vagy push értesítés nincs.

::: tip Mindig a forrást nézd
A tesztkártyákat a SimplePay bármikor megváltoztathatja. Ha egy kártya nem működik, nézd meg a hivatalos oldalt.
:::

## Mit érdemes végigpróbálni

- [ ] Sikeres fizetés → `SUCCESS` a back URL-en, `FINISHED` IPN, a rendelés fizetett
- [ ] Sikertelen fizetés → `FAIL`, a vásárló látja a tranzakcióazonosítót
- [ ] Megszakítás a fizetési oldalon → `CANCEL`
- [ ] 3DS kártya `000` kóddal és hibás kóddal
- [ ] SZÉP kártya (ha használod)
- [ ] Ugyanaz az IPN kétszer → a rendelés egyszer teljesül
- [ ] Hibás `Signature` fejlécű IPN → 400, a rendelés nem változik
- [ ] Ismétlődő fizetésnél: regisztráció, tokenes terhelés, kártya törlése

## IPN helyben

A sandbox csak nyilvánosan elérhető címre küld IPN-t. Helyi fejlesztéshez tunnel kell (`cloudflared`, `ngrok` vagy hasonló), az így kapott `https` címet add meg IPN URL-ként a sandbox kereskedői felületén.

## Unit tesztek

Az SDK a globális `fetch`-et használja, ezért a tesztekben azt kell lecserélni. Az SDK saját tesztjei is így működnek (Vitest):

```ts
import { vi, it, expect } from 'vitest'
import { startPayment, generateSignature } from 'simplepay-js-sdk'

it('elindítja a fizetést', async () => {
  process.env.SIMPLEPAY_MERCHANT_ID_HUF = 'testId'
  process.env.SIMPLEPAY_MERCHANT_KEY_HUF = 'testKey'

  const body = JSON.stringify({ transactionId: '123', paymentUrl: 'https://sandbox.simplepay.hu/pay/x' })
  global.fetch = vi.fn().mockResolvedValue({
    ok: true,
    headers: { get: () => generateSignature(body, 'testKey') }, // érvényesen aláírt válasz
    text: async () => body,
  }) as unknown as typeof fetch

  const response = await startPayment({ orderRef: 'T1', total: 100, customerEmail: 'a@b.hu' })
  expect(response.paymentUrl).toContain('sandbox')
})
```

IPN végpont teszteléséhez a `generateSignature(ipnBody, kulcs)` eredményét tedd a `Signature` fejlécbe.

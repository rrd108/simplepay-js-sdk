---
title: 'Környezeti változók – simplepay-js-sdk'
description: 'A simplepay-js-sdk összes környezeti változója: SIMPLEPAY_MERCHANT_ID_*, SIMPLEPAY_MERCHANT_KEY_*, SIMPLEPAY_PRODUCTION, SIMPLEPAY_REDIRECT_URL, SIMPLEPAY_LOGGER.'
---

# Környezeti változók

Az SDK minden hívásnál a `process.env`-ből olvas. Más konfigurációs lehetőség nincs.

| Változó | Kötelező | Leírás |
|---|---|---|
| `SIMPLEPAY_MERCHANT_ID_HUF` | HUF fizetéshez | HUF kereskedői azonosító |
| `SIMPLEPAY_MERCHANT_KEY_HUF` | HUF fizetéshez | HUF titkos kulcs. A `cancelCard` alapértelmezésben ezt használja. |
| `SIMPLEPAY_MERCHANT_ID_HUF_SZEP` | SZÉP kártyához | SZÉP kártyás fiók azonosítója |
| `SIMPLEPAY_MERCHANT_KEY_HUF_SZEP` | SZÉP kártyához | SZÉP kártyás fiók titkos kulcsa |
| `SIMPLEPAY_MERCHANT_ID_EUR` | EUR fizetéshez | EUR kereskedői azonosító |
| `SIMPLEPAY_MERCHANT_KEY_EUR` | EUR fizetéshez | EUR titkos kulcs |
| `SIMPLEPAY_MERCHANT_ID_USD` | USD fizetéshez | USD kereskedői azonosító |
| `SIMPLEPAY_MERCHANT_KEY_USD` | USD fizetéshez | USD titkos kulcs |
| `SIMPLEPAY_PRODUCTION` | nem | Pontosan `true` értéknél az éles API-t hívja, minden más esetben a sandboxot. |
| `SIMPLEPAY_REDIRECT_URL` | élesben igen | Visszairányítási cím. Élesben abszolút `https` URL kell. Sandboxban hiányában `http://url.to.redirect`. |
| `SIMPLEPAY_LOGGER` | nem | `true` értéknél hibakereső napló a konzolra. Kulcsot és e-mail címet nem ír ki. |

## API címek

| Környezet | Alapcím |
|---|---|
| Sandbox | `https://sandbox.simplepay.hu/payment/v2` |
| Éles | `https://secure.simplepay.hu/payment/v2` |

Az SDK által hívott végpontok: `/start`, `/dorecurring`, `/cardcancel`, `/dogooglepay`, `/startapplepay`, `/doapplepay`.

Részletek: [Konfiguráció](../guide/configuration).

---
title: 'Konfiguráció – SimplePay kulcsok, sandbox és éles környezet'
description: 'SimplePay merchant ID és titkos kulcs beállítása környezeti változókban devizánként (HUF, HUF_SZEP, EUR, USD), sandbox és éles környezet, visszairányítási URL, naplózás.'
---

# Konfiguráció

Az SDK-nak nincs konfigurációs objektuma: minden beállítást **környezeti változóból** olvas, minden hívásnál újra. Így ugyanaz a kód fut sandboxban és élesben, csak a `.env` különbözik.

## Kulcsok devizánként

A SimplePay minden devizához külön kereskedői fiókot ad. A változó nevében a deviza kódja szerepel:

| Deviza | Azonosító | Titkos kulcs |
|---|---|---|
| `HUF` (alapértelmezett) | `SIMPLEPAY_MERCHANT_ID_HUF` | `SIMPLEPAY_MERCHANT_KEY_HUF` |
| `HUF_SZEP` (SZÉP kártya) | `SIMPLEPAY_MERCHANT_ID_HUF_SZEP` | `SIMPLEPAY_MERCHANT_KEY_HUF_SZEP` |
| `EUR` | `SIMPLEPAY_MERCHANT_ID_EUR` | `SIMPLEPAY_MERCHANT_KEY_EUR` |
| `USD` | `SIMPLEPAY_MERCHANT_ID_USD` | `SIMPLEPAY_MERCHANT_KEY_USD` |

Csak azokat a devizákat kell beállítanod, amelyeket használsz. Ha egy fizetés olyan devizával indul, amelynek nincs kulcsa, az SDK `Missing SimplePay configuration for <deviza>` hibát dob.

A `HUF_SZEP` külön fiók, de a SimplePay felé `HUF` devizaként megy ki: az SDK a kérésben levágja a `_SZEP` végződést, a SZÉP fiók kulcsával ír alá.

::: tip Visszairányításnál a merchant ID számít
A `getPaymentResponse` a visszakapott merchant ID alapján keresi meg, melyik `SIMPLEPAY_MERCHANT_ID_*` változóhoz tartozik, és annak a devizának a kulcsával ellenőriz. Ezért két devizához ne állíts be ugyanazt a merchant ID-t.
:::

## Sandbox és éles környezet

```bash
SIMPLEPAY_PRODUCTION=true
```

- Ha a változó értéke pontosan `true`, a hívások a `https://secure.simplepay.hu/payment/v2` címre mennek.
- Minden más esetben (nincs megadva, `false`, `1` …) a sandbox címre: `https://sandbox.simplepay.hu/payment/v2`.

A sandbox és az éles fiók kulcsai különböznek. Élesítéskor a kulcsokat is cserélni kell.

## Visszairányítási URL

```bash
SIMPLEPAY_REDIRECT_URL=https://pelda.hu/fizetes/vissza
```

Ide küldi vissza a SimplePay a vásárlót az `r` és `s` paraméterrel. Egyszeri és ismétlődő fizetésnél, tokenes terhelésnél és Google Pay-nél fizetésenként is megadható a `redirectUrl` opcióval, ami felülírja a környezeti változót. A `startPayment` és a `startRecurringPayment` `urls` opciójával kimenetenként külön cím adható meg; ilyenkor a változóra nincs szükség.

| Környezet | Ha nincs megadva | Ha nem `https` |
|---|---|---|
| Sandbox | `http://url.to.redirect` helyőrzőt használ | elfogadja |
| Éles (`SIMPLEPAY_PRODUCTION=true`) | hibát dob | hibát dob |

Élesben a hibaüzenet: `SimplePay return url must be absolute https in production`.

## Naplózás

```bash
SIMPLEPAY_LOGGER=true
```

Bekapcsolja az SDK hibakereső naplóját (`console.log`). A napló a függvény nevét, az API címet, a rendelésazonosítót, a HTTP státuszt és a hibakódokat írja ki. A titkos kulcsot és a vásárló e-mail címét nem naplózza. Élesben kapcsold ki.

## Időkorlátok

Ezek nem állíthatók, az SDK-ba vannak építve:

- Minden SimplePay hívás 30 másodperc után megszakad (`AbortSignal.timeout`).
- A fizetési oldal (`timeout` mező) a fizetés indításától számított 30 percig érvényes.

## Példa `.env`

```bash
# sandbox
SIMPLEPAY_MERCHANT_ID_HUF=P123456
SIMPLEPAY_MERCHANT_KEY_HUF=sandbox-titkos-kulcs
SIMPLEPAY_MERCHANT_ID_HUF_SZEP=P123457
SIMPLEPAY_MERCHANT_KEY_HUF_SZEP=sandbox-szep-kulcs
SIMPLEPAY_REDIRECT_URL=https://pelda.hu/fizetes/vissza
SIMPLEPAY_LOGGER=true
```

Az összes változó egy táblázatban: [Környezeti változók](../reference/environment).

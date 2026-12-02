---
title: 'SimplePay Express integráció Node.js-ben'
description: 'SimplePay integráció Express alkalmazásban: fizetés indítása, visszairányítás, IPN express.text() nyers body-val, teljes példakód.'
schema: howto
steps:
  - Állítsd be a SimplePay környezeti változókat
  - Hozd létre a fizetésindító útvonalat
  - Hozd létre a visszairányítás útvonalát
  - Hozd létre az IPN útvonalat express.text() middleware-rel
---

# Express

A csomag csak ES modulként érhető el, ezért a projektben `"type": "module"` (vagy `.mjs` fájlok) kell.

## Teljes példa

```ts [server.ts]
import express from 'express'
import { startPayment, getPaymentResponse, handleIpnRequest } from 'simplepay-js-sdk'

const app = express()

// Fizetés indítása – itt mehet a JSON parser
app.post('/api/simplepay/start', express.json(), async (req, res) => {
  const order = await getOrder(req.body.orderId)
  try {
    const { paymentUrl } = await startPayment({
      orderRef: order.ref,
      total: order.total,
      customerEmail: order.email,
    })
    res.json({ paymentUrl })
  } catch (error) {
    console.error('SimplePay start', error)
    res.status(502).json({ error: 'A fizetés indítása nem sikerült' })
  }
})

// Visszairányítás (SIMPLEPAY_REDIRECT_URL = https://pelda.hu/fizetes/vissza)
app.get('/fizetes/vissza', (req, res) => {
  try {
    const result = getPaymentResponse(String(req.query.r ?? ''), String(req.query.s ?? ''))
    res.render('payment-result', result) // event: SUCCESS | FAIL | TIMEOUT | CANCEL
  } catch {
    res.status(400).send('Érvénytelen visszairányítás')
  }
})

// IPN – NYERS szöveg kell, NEM express.json()
app.post('/api/simplepay/ipn', express.text({ type: 'application/json' }), async (req, res) => {
  const ipnBody = typeof req.body === 'string' ? req.body : ''
  const incomingSignature = req.get('Signature') ?? ''

  let result
  try {
    result = handleIpnRequest(ipnBody, incomingSignature, process.env.SIMPLEPAY_MERCHANT_KEY_HUF!)
  } catch (error) {
    console.error('SimplePay IPN', error)
    res.status(400).send('Invalid signature')
    return
  }

  const ipn = JSON.parse(ipnBody) as { orderRef: string, transactionId: number, status: string }
  if (ipn.status === 'FINISHED') {
    await markOrderPaid(ipn.orderRef, ipn.transactionId) // idempotens legyen
  }

  res
    .status(200)
    .set('Signature', result.signature)
    .type('application/json')
    .send(result.responseBody) // szövegként, változatlanul
})

app.listen(3000)
```

## IPN

::: danger Globális `app.use(express.json())`
Ha az alkalmazás elején globálisan `app.use(express.json())` van, az **elfogyasztja** az IPN törzsét, mielőtt az `express.text()` megkapná, és `req.body` már objektum lesz. Ilyenkor vagy az IPN útvonalat regisztráld a globális parser **előtt**, vagy zárd ki a parserből:

```ts
app.post('/api/simplepay/ipn', express.text({ type: 'application/json' }), ipnHandler)
app.use(express.json()) // ez már csak a többi útvonalra fut
```
:::

- `res.json(result.responseBody)` **hibás**: idézőjelek közé tenné a szöveget.
- `res.send(JSON.parse(...))` **hibás**: újraszerializálja.
- Helyes: `res.type('application/json').send(result.responseBody)`.

Több deviza esetén: [IPN – Több deviza](../guide/ipn#tobb-deviza).

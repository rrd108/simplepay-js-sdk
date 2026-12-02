---
title: 'SimplePay Nuxt integráció – Nitro szerver végpontok'
description: 'SimplePay integráció Nuxt 3 / Nuxt 4 alkalmazásban Nitro server route-okkal: fizetés indítása, visszairányítás, IPN readRawBody-val, teljes példakód.'
schema: howto
steps:
  - Állítsd be a SimplePay környezeti változókat a .env fájlban
  - Hozd létre a fizetésindító végpontot (server/api/simplepay/start.post.ts)
  - Hozd létre a visszairányítás ellenőrző végpontját és oldalát
  - Hozd létre az IPN végpontot readRawBody-val
---

# Nuxt / Nitro

Ez a recept Nuxt 3 és Nuxt 4 alatt működik, Nitro server route-okkal. Az SDK a Node.js `crypto` modulját és a `Buffer`-t használja, ezért Node.js futtatókörnyezet kell (a `node-server` preset, vagy Cloudflare-en `nodejs_compat`).

A h3 segédfüggvényei (`defineEventHandler`, `readBody`, `readRawBody`, `getHeader`, `setResponseHeader`, `createError`, `getQuery`) a Nuxt server könyvtárban automatikusan importálódnak.

## Környezeti változók

```bash [.env]
SIMPLEPAY_MERCHANT_ID_HUF=P123456
SIMPLEPAY_MERCHANT_KEY_HUF=titkos-kulcs
SIMPLEPAY_REDIRECT_URL=https://pelda.hu/fizetes/vissza
```

Az SDK közvetlenül a `process.env`-ből olvas, `runtimeConfig` nem kell hozzá. Élesben a változókat a szerver környezetében állítsd be (a `.env` fájlt a Nuxt csak fejlesztéskor tölti be).

## Fizetés indítása

```ts [server/api/simplepay/start.post.ts]
import { startPayment } from 'simplepay-js-sdk'

export default defineEventHandler(async (event) => {
  const { orderId } = await readBody<{ orderId: string }>(event)
  const order = await getOrder(orderId) // a saját adatbázisodból

  try {
    const response = await startPayment({
      orderRef: order.ref,
      total: order.total,
      customerEmail: order.email,
      invoice: order.invoice,
    })
    return { paymentUrl: response.paymentUrl }
  } catch (error) {
    console.error('SimplePay start', error)
    throw createError({ statusCode: 502, statusMessage: 'A fizetés indítása nem sikerült' })
  }
})
```

A kliensen:

```vue
<script setup lang="ts">
const pay = async (orderId: string) => {
  const { paymentUrl } = await $fetch('/api/simplepay/start', { method: 'POST', body: { orderId } })
  await navigateTo(paymentUrl, { external: true })
}
</script>
```

## Visszairányítás

A `SIMPLEPAY_REDIRECT_URL` egy Nuxt oldalra mutat (`/fizetes/vissza`). Az ellenőrzés a szerveren fut, mert ahhoz a titkos kulcs kell.

```ts [server/api/simplepay/result.get.ts]
import { getPaymentResponse } from 'simplepay-js-sdk'

export default defineEventHandler((event) => {
  const { r, s } = getQuery(event)
  if (typeof r !== 'string' || typeof s !== 'string') {
    throw createError({ statusCode: 400 })
  }

  try {
    const result = getPaymentResponse(r, s)
    return { event: result.event, orderRef: result.orderRef, transactionId: result.transactionId }
  } catch {
    throw createError({ statusCode: 400, statusMessage: 'Érvénytelen visszairányítás' })
  }
})
```

```vue [pages/fizetes/vissza.vue]
<script setup lang="ts">
const route = useRoute()
const { data, error } = await useFetch('/api/simplepay/result', {
  query: { r: route.query.r, s: route.query.s },
})
</script>

<template>
  <p v-if="error">Érvénytelen visszairányítás.</p>
  <p v-else-if="data?.event === 'SUCCESS'">Köszönjük! A fizetést feldolgozzuk. (SimplePay azonosító: {{ data.transactionId }})</p>
  <p v-else-if="data?.event === 'FAIL'">Sikertelen fizetés. SimplePay tranzakcióazonosító: {{ data.transactionId }}. Kérjük, ellenőrizd a kártyaadatokat, vagy érdeklődj a bankodnál.</p>
  <p v-else-if="data?.event === 'CANCEL'">Megszakítottad a fizetést.</p>
  <p v-else-if="data?.event === 'TIMEOUT'">Lejárt a fizetési idő.</p>
</template>
```

## IPN

A legfontosabb: **`readRawBody`**, nem `readBody`. A `readBody` parse-olja a JSON-t, és az aláírás nem fog egyezni.

```ts [server/api/simplepay/ipn.post.ts]
import { handleIpnRequest } from 'simplepay-js-sdk'

export default defineEventHandler(async (event) => {
  const ipnBody = (await readRawBody(event, 'utf8')) ?? ''
  const incomingSignature = getHeader(event, 'signature') ?? ''

  let result
  try {
    result = handleIpnRequest(ipnBody, incomingSignature, process.env.SIMPLEPAY_MERCHANT_KEY_HUF!)
  } catch (error) {
    console.error('SimplePay IPN', error)
    throw createError({ statusCode: 400, statusMessage: 'Invalid signature' })
  }

  const ipn = JSON.parse(ipnBody) as { orderRef: string, transactionId: number, status: string }
  if (ipn.status === 'FINISHED') {
    await markOrderPaid(ipn.orderRef, ipn.transactionId) // idempotens legyen
  }

  setResponseHeader(event, 'Content-Type', 'application/json')
  setResponseHeader(event, 'Signature', result.signature)
  return result.responseBody // szövegként, változatlanul
})
```

Az IPN URL a SimplePay felületén: `https://pelda.hu/api/simplepay/ipn`.

::: tip Miért működik a `return result.responseBody`?
Ha egy h3 handler szöveget ad vissza, a Nitro azt változtatás nélkül küldi el. Objektumot ne adj vissza, mert azt újra szerializálja.
:::

Több deviza esetén a kulcs kiválasztása: [IPN – Több deviza](../guide/ipn#tobb-deviza).

## Ismétlődő terhelés ütemezve

Nitro scheduled taskkal (kísérleti funkció, `nitro.experimental.tasks`) vagy külső cronnal hívhatod a `startTokenPayment`-et. Lásd [Ismétlődő fizetés](../guide/recurring-payments#_3-terheles-tokennel).

---
title: 'SimplePay Next.js integráció – App Router route handlerek'
description: 'SimplePay integráció Next.js App Routerrel: fizetés indítása route handlerben, visszairányítás server componentben, IPN request.text() nyers body-val.'
schema: howto
steps:
  - Állítsd be a SimplePay környezeti változókat a .env.local fájlban
  - Hozd létre a fizetésindító route handlert
  - Hozd létre a visszairányítás oldalát server componentként
  - Hozd létre az IPN route handlert request.text()-tel
---

# Next.js

App Router, route handlerek. Az SDK a Node.js `crypto` modulját használja, ezért a route handlerek **Node.js runtime**-on fussanak (ez az alapértelmezés; Edge runtime-on nem működik).

## Környezeti változók

```bash [.env.local]
SIMPLEPAY_MERCHANT_ID_HUF=P123456
SIMPLEPAY_MERCHANT_KEY_HUF=titkos-kulcs
SIMPLEPAY_REDIRECT_URL=https://pelda.hu/fizetes/vissza
```

Ne adj nekik `NEXT_PUBLIC_` előtagot, mert akkor a böngészőbe kerülnének.

## Fizetés indítása

```ts [app/api/simplepay/start/route.ts]
import { startPayment } from 'simplepay-js-sdk'

export const runtime = 'nodejs'

export async function POST(request: Request) {
  const { orderId } = await request.json()
  const order = await getOrder(orderId)

  try {
    const { paymentUrl } = await startPayment({
      orderRef: order.ref,
      total: order.total,
      customerEmail: order.email,
    })
    return Response.json({ paymentUrl })
  } catch (error) {
    console.error('SimplePay start', error)
    return Response.json({ error: 'A fizetés indítása nem sikerült' }, { status: 502 })
  }
}
```

## Visszairányítás

```tsx [app/fizetes/vissza/page.tsx]
import { getPaymentResponse } from 'simplepay-js-sdk'

export default async function PaymentReturn({ searchParams }: { searchParams: Promise<{ r?: string, s?: string }> }) {
  const { r = '', s = '' } = await searchParams

  let result
  try {
    result = getPaymentResponse(r, s)
  } catch {
    return <p>Érvénytelen visszairányítás.</p>
  }

  switch (result.event) {
    case 'SUCCESS':
      return <p>Köszönjük! A fizetést feldolgozzuk. (SimplePay azonosító: {result.transactionId})</p>
    case 'FAIL':
      return <p>Sikertelen fizetés. SimplePay tranzakcióazonosító: {result.transactionId}.</p>
    case 'CANCEL':
      return <p>Megszakítottad a fizetést.</p>
    case 'TIMEOUT':
      return <p>Lejárt a fizetési idő.</p>
  }
}
```

Next.js 14-ben a `searchParams` még nem Promise: ott `{ searchParams }: { searchParams: { r?: string, s?: string } }` és nincs `await`.

## IPN

```ts [app/api/simplepay/ipn/route.ts]
import { handleIpnRequest } from 'simplepay-js-sdk'

export const runtime = 'nodejs'

export async function POST(request: Request) {
  const ipnBody = await request.text() // NEM request.json()
  const incomingSignature = request.headers.get('Signature') ?? ''

  let result
  try {
    result = handleIpnRequest(ipnBody, incomingSignature, process.env.SIMPLEPAY_MERCHANT_KEY_HUF!)
  } catch (error) {
    console.error('SimplePay IPN', error)
    return new Response('Invalid signature', { status: 400 })
  }

  const ipn = JSON.parse(ipnBody) as { orderRef: string, transactionId: number, status: string }
  if (ipn.status === 'FINISHED') {
    await markOrderPaid(ipn.orderRef, ipn.transactionId) // idempotens legyen
  }

  return new Response(result.responseBody, {
    status: 200,
    headers: { 'Content-Type': 'application/json', 'Signature': result.signature },
  })
}
```

Ne használj `Response.json(...)`-t az IPN válaszhoz: újraszerializálná a szöveget.

Ha middleware-t használsz (például bejelentkezés ellenőrzésére), az IPN útvonalat zárd ki belőle.

Több deviza esetén: [IPN – Több deviza](../guide/ipn#tobb-deviza).

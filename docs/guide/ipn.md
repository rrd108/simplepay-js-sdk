---
title: 'SimplePay IPN fogadása és aláírás-ellenőrzés Node.js-ben'
description: 'SimplePay IPN végpont Node.js-ben a handleIpnRequest függvénnyel. Nyers body, Signature fejléc, receiveDate, válasz aláírása, gyakori hibák (5100 aláírási hiba), több deviza, idempotencia.'
schema: howto
steps:
  - Olvasd be az IPN kérés törzsét nyers szövegként
  - Olvasd ki a Signature fejlécet
  - Hívd meg a handleIpnRequest függvényt a deviza titkos kulcsával
  - Állítsd a rendelést fizetettre, ha a status FINISHED
  - Küldd vissza a responseBody-t változatlanul, a signature értéket a Signature fejlécben, HTTP 200 státusszal
---

# IPN és aláírás-ellenőrzés

Az **IPN** (Instant Payment Notification) a SimplePay szerver-szerver értesítése a fizetés végeredményéről. Ez az egyetlen megbízható jelzés arról, hogy egy rendelés ki van fizetve. Ezt a részt rontják el a legtöbben, ezért részletesen végigmegyünk rajta.

## Hogyan működik

1. A fizetés lezárulása után a SimplePay `POST` kérést küld az IPN URL-edre (ezt a SimplePay kereskedői felületén állítod be).
2. A törzs egy tömör JSON, a `Signature` fejlécben pedig a törzs HMAC-SHA384 aláírása, Base64 kódolással, a fiók titkos kulcsával.
3. Neked ellenőrizned kell az aláírást, a JSON-hoz hozzá kell adnod egy `receiveDate` mezőt, az új JSON-t alá kell írnod, és vissza kell küldened HTTP 200 státusszal, az új aláírással a `Signature` fejlécben.
4. Ha a válaszod nem megfelelő, a SimplePay újraküldi az IPN-t, és a tranzakció nem zárul le rendben a kereskedői felületen.

A `handleIpnRequest` a 3. lépést végzi el.

## Egy bejövő IPN

```http
POST /api/simplepay/ipn HTTP/1.1
Content-Type: application/json
Signature: 0mI0u6CmGhPsQ0dU3vQh2iX5...

{"salt":"223G0O8HqBUlXjZ0Ix9u4V4hnkJwPgDx","orderRef":"order-12","method":"CARD","merchant":"P123456","finishDate":"2026-12-02T10:12:43+01:00","paymentDate":"2026-12-02T10:12:16+01:00","transactionId":504233881,"status":"FINISHED"}
```

Ismétlődő fizetés kártyaregisztrációjánál a JSON-ban `cardMask` és `expiry` is van.

## A teljes végpont

Keretrendszer-független példa web-szabványos `Request` / `Response` objektumokkal (Next.js route handler, Nitro, Bun, Deno, Hono, Cloudflare Workers):

```ts
import { handleIpnRequest } from 'simplepay-js-sdk'

export async function POST(request: Request) {
  // 1. NYERS szöveg – nem request.json()!
  const ipnBody = await request.text()

  // 2. az aláírás a fejlécben jön
  const incomingSignature = request.headers.get('Signature') ?? ''

  let result
  try {
    // 3. ellenőrzés + receiveDate + új aláírás
    result = handleIpnRequest(ipnBody, incomingSignature, process.env.SIMPLEPAY_MERCHANT_KEY_HUF!)
  } catch (error) {
    // hibás aláírás vagy nem JSON objektum: ne nyúlj a rendeléshez
    console.error('Érvénytelen SimplePay IPN', error)
    return new Response('Invalid signature', { status: 400 })
  }

  // 4. a rendelés lezárása – csak érvényes aláírás után
  const ipn = JSON.parse(ipnBody) as { orderRef: string, transactionId: number, status: string }
  if (ipn.status === 'FINISHED') {
    await markOrderPaid(ipn.orderRef, ipn.transactionId) // a te függvényed, legyen idempotens
  }

  // 5. a választ VÁLTOZATLANUL küldd vissza
  return new Response(result.responseBody, {
    status: 200,
    headers: {
      'Content-Type': 'application/json',
      'Signature': result.signature,
    },
  })
}
```

Keretrendszer-specifikus változatok: [Nuxt / Nitro](../recipes/nuxt#ipn), [Express](../recipes/express#ipn), [Next.js](../recipes/nextjs#ipn).

## Mit csinál a `handleIpnRequest`

```ts
handleIpnRequest(ipnBody: string, incomingSignature: string, merchantKey: string)
  : { responseBody: string, signature: string }
```

1. `checkSignature(ipnBody, incomingSignature, merchantKey)` – ha hibás: `Invalid IPN request signature` kivétel.
2. Ellenőrzi, hogy a törzs JSON objektum – ha nem: `Invalid IPN request body` kivétel.
3. A `receiveDate` mezőt **szövegesen** szúrja be az eredeti törzs utolsó `}` jele elé. Nem parse-olja és stringify-olja újra, így a mezők sorrendje, a számok és szövegek típusa és a formázás bájtra megegyezik.
4. Az így kapott szöveget aláírja (HMAC-SHA384, Base64).

Az eredmény például:

```json
{"salt":"223G0O8HqBUlXjZ0Ix9u4V4hnkJwPgDx","orderRef":"order-12","method":"CARD","merchant":"P123456","finishDate":"2026-12-02T10:12:43+01:00","paymentDate":"2026-12-02T10:12:16+01:00","transactionId":504233881,"status":"FINISHED","receiveDate":"2026-12-02T09:12:44+00:00"}
```

## Gyakori hibák

### 1. A törzset JSON-ként olvasod

```ts
const body = await request.json()            // ❌
const ipnBody = JSON.stringify(body)        // ❌ már nem ugyanaz a szöveg
```

Az aláírás a **pontos bájtsorozatra** vonatkozik. Ha a keretrendszer parse-olja a törzset, és te újra szöveggé alakítod, a whitespace, a `\/` escape-ek, a számformátum vagy a mezősorrend eltérhet, és az aláírás nem fog egyezni. Mindig nyers szövegként olvasd:

| Keretrendszer | Helyes |
|---|---|
| Web `Request` (Next.js, Nitro web handler, Hono, Bun) | `await request.text()` |
| Nuxt / Nitro (h3) | `await readRawBody(event, 'utf8')` |
| Express | `express.text({ type: 'application/json' })` az IPN útvonalon, majd `req.body` |
| Fastify | `addContentTypeParser('application/json', { parseAs: 'string' }, …)` az IPN útvonalra |

### 2. A választ módosítod

```ts
return Response.json(JSON.parse(responseBody)) // ❌
res.json(responseBody)                          // ❌ idézőjelek közé teszi
```

A `responseBody` már kész, aláírt szöveg. Pontosan így küldd vissza: ne formázd, ne parse-old, ne tegyél hozzá semmit. Expressben `res.type('application/json').send(responseBody)`.

### 3. Az aláírást a törzsbe teszed

A válasz aláírása a **`Signature` HTTP fejlécbe** kerül, nem a JSON-ba.

### 4. Rossz kulcs

A kulcs annak a kereskedői fióknak a titkos kulcsa, amelyikhez az IPN tartozik. Több devizánál a JSON `merchant` mezője alapján válaszd ki (lásd lent). SZÉP kártyánál a `SIMPLEPAY_MERCHANT_KEY_HUF_SZEP` kell.

### 5. Hiányzó fejléc

A `request.headers.get('Signature')` `null`-t ad, ha nincs fejléc. TypeScriptben `?? ''`-vel adj át szöveget: üres aláírásra a `checkSignature` `false`-t ad, és a `handleIpnRequest` kivételt dob.

### 6. A rendelést kétszer dolgozod fel

A SimplePay ugyanazt az IPN-t többször is elküldheti (például ha a válaszod lassú volt). A `markOrderPaid` legyen **idempotens**: ha a rendelés már fizetett, ne küldj újra visszaigazoló e-mailt, ne foglalj újra készletet.

### 7. Proxy, ami átírja a törzset

Néhány reverse proxy, WAF vagy body-parser middleware tömöríti, újrakódolja vagy átalakítja a JSON-t. Ha a sandboxban minden aláírás hibás, logold ki a nyers törzset és a fejlécet, és nézd meg a `generateSignature(ipnBody, kulcs)` eredményét.

## Több deviza

A `handleIpnRequest` nem tudja, melyik devizához tartozik az IPN – a kulcsot neked kell átadnod. A törzs `merchant` mezőjéből derül ki, melyik fiók küldte. A parse-olt objektumot **csak kiolvasásra** használd, a `handleIpnRequest` a nyers szöveget kapja:

```ts
const CURRENCIES = ['HUF', 'HUF_SZEP', 'EUR', 'USD'] as const

const merchantKeyFor = (merchantId: string) => {
  const currency = CURRENCIES.find((c) => process.env[`SIMPLEPAY_MERCHANT_ID_${c}`] === merchantId)
  const key = currency && process.env[`SIMPLEPAY_MERCHANT_KEY_${currency}`]
  if (!key) {
    throw new Error(`Ismeretlen SimplePay merchant: ${merchantId}`)
  }
  return key
}

const ipnBody = await request.text()
const { merchant } = JSON.parse(ipnBody) as { merchant: string }
const { responseBody, signature } = handleIpnRequest(
  ipnBody,
  request.headers.get('Signature') ?? '',
  merchantKeyFor(merchant),
)
```

## Az IPN `status` értékei

| `status` | Jelentés |
|---|---|
| `FINISHED` | Sikeres, lezárt fizetés. Ekkor teljesítsd a rendelést. |
| `AUTHORIZED` | Engedélyezett, még nem terhelt összeg (kétlépcsős fizetésnél) |
| `NOTAUTHORIZED` | Sikertelen engedélyezés |
| `CANCELLED` | Megszakított |
| `TIMEOUT` | Lejárt |
| `REVERSED` | Visszafordított |

## Kézi megoldás

Ha nem a `handleIpnRequest`-et használod, a lépések az exportált segédfüggvényekkel:

```ts
import { checkSignature, generateSignature, toISO8601DateString } from 'simplepay-js-sdk'

if (!checkSignature(ipnBody, incomingSignature, merchantKey)) {
  throw new Error('Invalid signature')
}

// a receiveDate-et szövegként szúrd be, ne JSON.parse + JSON.stringify-jal
const body = ipnBody.trimEnd()
const responseBody = `${body.slice(0, -1)},"receiveDate":"${toISO8601DateString(new Date())}"}`
const signature = generateSignature(responseBody, merchantKey)
```

## Tesztelés helyben

A SimplePay sandbox csak nyilvános URL-re tud IPN-t küldeni. Helyi fejlesztéshez használj tunnelt (például `cloudflared tunnel` vagy `ngrok`), és az így kapott `https` címet add meg IPN URL-ként a sandbox kereskedői felületen.

Saját tesztkérést a `generateSignature(body, kulcs)` függvénnyel írhatsz alá, és `curl`-lel küldheted a helyi végpontodra a `Signature` fejléccel.

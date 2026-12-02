---
layout: home
title: 'SimplePay integráció Node.js-ben – nem hivatalos JS/TypeScript SDK'
description: 'SimplePay integráció Node.js, Nuxt, Next.js és Express alkalmazásokhoz. Nem hivatalos TypeScript SDK egyszeri és ismétlődő fizetéshez, IPN-hez, Google Pay-hez és Apple Pay-hez.'

hero:
  name: SimplePay JS SDK
  text: 'SimplePay integráció Node.js-ben'
  tagline: 'Nem hivatalos, nyílt forrású TypeScript SDK a magyar SimplePay fizetési rendszerhez. A SimplePay hivatalos mintái PHP-ban vannak – ez a csomag JavaScript fejlesztőknek készült.'
  image:
    src: /logo.png
    alt: SimplePay JS SDK
  actions:
    - theme: brand
      text: Első lépések
      link: /guide/getting-started
    - theme: alt
      text: IPN útmutató
      link: /guide/ipn
    - theme: alt
      text: GitHub
      link: https://github.com/rrd108/simplepay-js-sdk

features:
  - title: Egyszeri fizetés
    details: 'Kártyás és átutalásos fizetés indítása, SZÉP kártya, HUF / EUR / USD, aláírt visszairányítás feldolgozása.'
    link: /guide/one-time-payment
  - title: IPN aláírás-ellenőrzéssel
    details: 'A handleIpnRequest ellenőrzi a bejövő aláírást, hozzáadja a receiveDate mezőt és aláírja a választ – bájtra pontosan.'
    link: /guide/ipn
  - title: Ismétlődő fizetés
    details: 'Kártyaregisztráció, tokenes (MIT) terhelés felhasználói interakció nélkül, kártya törlése.'
    link: /guide/recurring-payments
  - title: Google Pay és Apple Pay
    details: 'Kereskedői oldalon megjelenő fizetőgombok böngészős klienssel és szerveroldali hívásokkal.'
    link: /guide/google-pay
  - title: Nuxt, Next.js, Express
    details: 'Kész végpont-receptek a népszerű Node.js keretrendszerekhez, a nyers IPN body helyes kezelésével.'
    link: /recipes/nuxt
  - title: AI ügynököknek
    details: 'llms.txt, Markdown oldalak, Context7 és telepíthető Agent Skill (npx skills add rrd108/simplepay-js-sdk).'
    link: /ai/agent-skill
---

<span id="morphBlur"></span>

::: warning Nem hivatalos SDK
A `simplepay-js-sdk` közösségi fejlesztés. Nem a SimplePay Zrt. (OTP Mobil) terméke, nem áll kapcsolatban vele, és a SimplePay nem támogatja hivatalosan. A SimplePay hivatalos dokumentációja: [docs.simplepay.hu](https://docs.simplepay.hu/).
:::

```bash
npm install simplepay-js-sdk
```

```ts
import { startPayment } from 'simplepay-js-sdk'

const { paymentUrl } = await startPayment({
  orderRef: 'order-12',
  total: 1212,
  customerEmail: 'vevo@example.com',
})
// irányítsd át a vásárlót a paymentUrl címre
```

---
title: 'Agent Skill – SimplePay integráció AI kódoló ügynökökkel'
description: 'A simplepay-js-sdk Agent Skill telepítése (npx skills add rrd108/simplepay-js-sdk) Claude Code, Cursor és más AI kódoló ügynökök számára.'
---

# Agent Skill

A repó tartalmaz egy [Agent Skill](https://skills.sh)-t (`skills/simplepay-js-sdk/SKILL.md`). Ez egy utasításcsomag AI kódoló ügynököknek (Claude Code, Cursor, Codex és mások): leírja, hogyan kell a csomaggal SimplePay fizetést, IPN-t, ismétlődő fizetést, Google Pay-t és Apple Pay-t bekötni.

## Telepítés

A projekted gyökerében:

```bash
npx skills add rrd108/simplepay-js-sdk
```

Ezután az ügynök magától betölti a skillt, ha SimplePay integráción dolgozik. Kérheted kifejezetten is, például: „Kösd be a SimplePay fizetést a simplepay-js-sdk skill alapján”.

## Mit tartalmaz

- telepítés és környezeti változók
- a három végpont (fizetés indítása, visszairányítás, IPN)
- Google Pay és Apple Pay gomb és szerveroldal
- ismétlődő fizetés, tokenes terhelés, kártya törlése
- biztonsági szabályok (titkos kulcs, nyers IPN body, idempotencia)

## Ha az ügynök téved

A dokumentáció a forráskódból készült, és mindig ez a mérvadó. Ha az ügynök olyan függvényt importál, ami nem létezik (például `getSimplePayConfig`), irányítsd erre az oldalra vagy az [API referenciára](../reference/api). Az ügynököknek szóló teljes dokumentáció: [llms.txt](./llms).

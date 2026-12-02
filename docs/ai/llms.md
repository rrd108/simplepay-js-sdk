---
title: 'llms.txt, Markdown oldalak és Context7'
description: 'A simplepay-js-sdk dokumentáció AI ügynököknek és LLM-eknek: llms.txt, llms-full.txt, oldalankénti Markdown és Context7.'
---

# llms.txt és Context7

A dokumentáció gépi olvasásra is elérhető, hogy az AI asszisztensek és kódoló ügynökök a valódi API-t használják, ne találjanak ki függvényeket.

| Fájl | Tartalom |
|---|---|
| [`/llms.txt`](https://simplepay.webmania.cc/llms.txt) | Az oldalak listája rövid leírással ([llmstxt.org](https://llmstxt.org/) formátum) |
| [`/llms-full.txt`](https://simplepay.webmania.cc/llms-full.txt) | A teljes dokumentáció egyetlen Markdown fájlban |
| `<oldal>.md` | Minden oldal nyers Markdown változata, például [`/guide/ipn.md`](https://simplepay.webmania.cc/guide/ipn.md) |

Az `llms.txt` és az `llms-full.txt` az angol oldalakból készül, hogy az ügynök ne kapjon meg minden tartalmat kétszer. A magyar oldalak Markdown változata is elérhető.

Minden oldal tetején van **Másolás Markdownként** gomb, amivel az oldalt egyből bemásolhatod egy chatbe.

## Context7

A csomag dokumentációja a [Context7](https://context7.com/rrd108/simplepay-js-sdk)-en is elérhető. Context7 MCP szerverrel az ügynök így kérheti le:

```
use context7 simplepay-js-sdk
```

## Agent Skill

Telepíthető utasításcsomag ügynököknek: [Agent Skill](./agent-skill).

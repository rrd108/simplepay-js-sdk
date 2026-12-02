---
title: 'llms.txt, Markdown pages and Context7'
description: 'simplepay-js-sdk documentation for AI agents and LLMs: llms.txt, llms-full.txt, Markdown per page and Context7.'
---

# llms.txt and Context7

The docs are also available in machine-readable form, so AI assistants and coding agents use the real API instead of inventing functions.

| File | Contents |
|---|---|
| [`/llms.txt`](https://simplepay.webmania.cc/llms.txt) | List of pages with short descriptions ([llmstxt.org](https://llmstxt.org/) format) |
| [`/llms-full.txt`](https://simplepay.webmania.cc/llms-full.txt) | The full documentation in one Markdown file |
| `<page>.md` | Raw Markdown of every page, for example [`/en/guide/ipn.md`](https://simplepay.webmania.cc/en/guide/ipn.md) |

`llms.txt` and `llms-full.txt` are built from the English pages, so agents don't get everything twice. The Hungarian pages have Markdown versions too.

Each page has a **Copy as Markdown** button at the top for pasting the page into a chat.

## Context7

The docs are also on [Context7](https://context7.com/rrd108/simplepay-js-sdk). With the Context7 MCP server an agent can fetch them like this:

```
use context7 simplepay-js-sdk
```

## Agent Skill

An installable instruction set for agents: [Agent Skill](./agent-skill).

<script setup lang="ts">
import { useData } from 'vitepress'

// The default theme hides the footer on pages with a sidebar, so every doc page gets this note instead.
const { lang } = useData()
</script>

<template>
  <p class="unofficial-notice">
    <template v-if="lang.startsWith('en')">
      Unofficial community SDK. Not affiliated with or endorsed by SimplePay Zrt.
      Official SimplePay documentation: <a href="https://docs.simplepay.hu/" target="_blank" rel="noopener">docs.simplepay.hu</a>
    </template>
    <template v-else>
      Nem hivatalos, közösségi SDK. Nem áll kapcsolatban a SimplePay Zrt.-vel, és a SimplePay nem támogatja hivatalosan.
      A SimplePay hivatalos dokumentációja: <a href="https://docs.simplepay.hu/" target="_blank" rel="noopener">docs.simplepay.hu</a>
    </template>
  </p>
</template>

<style scoped>
.unofficial-notice {
  margin-top: 32px;
  padding: 12px 16px;
  border-radius: 8px;
  background: var(--vp-c-default-soft);
  color: var(--vp-c-text-2);
  font-size: 13px;
  line-height: 1.6;
}
</style>

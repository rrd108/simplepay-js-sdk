import { defineConfig, type HeadConfig, type DefaultTheme } from 'vitepress'
import llmstxt from 'vitepress-plugin-llms'
import { copyOrDownloadAsMarkdownButtons } from 'vitepress-plugin-llms'

const HOSTNAME = 'https://simplepay.webmania.cc'
const REPO = 'https://github.com/rrd108/simplepay-js-sdk'
const OG_IMAGE = `${HOSTNAME}/og-image.png`
const HU_DIRS = ['index.md', 'guide/**', 'recipes/**', 'reference/**', 'ai/**']

// 'guide/ipn.md' -> '/guide/ipn.html', 'index.md' -> '/', 'en/index.md' -> '/en/'
const toPath = (relativePath: string) => {
  const path = '/' + relativePath.replace(/\.md$/, '')
  if (path.endsWith('/index')) {
    return path.slice(0, -'index'.length)
  }
  return path + '.html'
}

// the page path without the locale prefix, so hu and en pages pair up by slug
const toSlug = (relativePath: string) => relativePath.replace(/^en\//, '')

const huSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: 'Bevezetés',
    items: [
      { text: 'Első lépések', link: '/guide/getting-started' },
      { text: 'Konfiguráció', link: '/guide/configuration' },
    ],
  },
  {
    text: 'Útmutatók',
    items: [
      { text: 'Egyszeri fizetés', link: '/guide/one-time-payment' },
      { text: 'Visszairányítás (back URL)', link: '/guide/back-url' },
      { text: 'IPN és aláírás-ellenőrzés', link: '/guide/ipn' },
      { text: 'Ismétlődő fizetés (tokenek)', link: '/guide/recurring-payments' },
      { text: 'Google Pay', link: '/guide/google-pay' },
      { text: 'Apple Pay', link: '/guide/apple-pay' },
      { text: 'Visszatérítés és lekérdezés', link: '/guide/refunds-and-queries' },
    ],
  },
  {
    text: 'Keretrendszerek',
    items: [
      { text: 'Nuxt / Nitro', link: '/recipes/nuxt' },
      { text: 'Express', link: '/recipes/express' },
      { text: 'Next.js', link: '/recipes/nextjs' },
    ],
  },
  {
    text: 'Referencia',
    items: [
      { text: 'Függvények', link: '/reference/api' },
      { text: 'Típusok', link: '/reference/types' },
      { text: 'Környezeti változók', link: '/reference/environment' },
      { text: 'Hibakódok', link: '/reference/errors' },
    ],
  },
  {
    text: 'Élesítés',
    items: [
      { text: 'Tesztelés (sandbox)', link: '/guide/testing' },
      { text: 'Élesítési ellenőrzőlista', link: '/guide/go-live' },
    ],
  },
  {
    text: 'AI ügynököknek',
    items: [
      { text: 'Agent Skill', link: '/ai/agent-skill' },
      { text: 'llms.txt és Context7', link: '/ai/llms' },
    ],
  },
]

const enSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: 'Introduction',
    items: [
      { text: 'Getting started', link: '/en/guide/getting-started' },
      { text: 'Configuration', link: '/en/guide/configuration' },
    ],
  },
  {
    text: 'Guides',
    items: [
      { text: 'One-time payment', link: '/en/guide/one-time-payment' },
      { text: 'Back URL handling', link: '/en/guide/back-url' },
      { text: 'IPN and signatures', link: '/en/guide/ipn' },
      { text: 'Recurring payments (tokens)', link: '/en/guide/recurring-payments' },
      { text: 'Google Pay', link: '/en/guide/google-pay' },
      { text: 'Apple Pay', link: '/en/guide/apple-pay' },
      { text: 'Refunds and queries', link: '/en/guide/refunds-and-queries' },
    ],
  },
  {
    text: 'Framework recipes',
    items: [
      { text: 'Nuxt / Nitro', link: '/en/recipes/nuxt' },
      { text: 'Express', link: '/en/recipes/express' },
      { text: 'Next.js', link: '/en/recipes/nextjs' },
    ],
  },
  {
    text: 'Reference',
    items: [
      { text: 'Functions', link: '/en/reference/api' },
      { text: 'Types', link: '/en/reference/types' },
      { text: 'Environment variables', link: '/en/reference/environment' },
      { text: 'Error codes', link: '/en/reference/errors' },
    ],
  },
  {
    text: 'Going live',
    items: [
      { text: 'Testing (sandbox)', link: '/en/guide/testing' },
      { text: 'Go-live checklist', link: '/en/guide/go-live' },
    ],
  },
  {
    text: 'For AI agents',
    items: [
      { text: 'Agent Skill', link: '/en/ai/agent-skill' },
      { text: 'llms.txt and Context7', link: '/en/ai/llms' },
    ],
  },
]

const softwareSourceCode = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareSourceCode',
  name: 'simplepay-js-sdk',
  description: 'Unofficial Node.js / TypeScript SDK for the SimplePay payment gateway (Hungary): one-time and recurring payments, IPN, Google Pay and Apple Pay.',
  codeRepository: REPO,
  programmingLanguage: ['TypeScript', 'JavaScript'],
  runtimePlatform: 'Node.js',
  license: 'https://opensource.org/licenses/MIT',
  author: { '@type': 'Person', name: 'Radharadhya Dasa' },
  url: HOSTNAME,
}

export default defineConfig({
  title: 'SimplePay JS SDK',
  titleTemplate: ':title | SimplePay JS SDK',
  description: 'Nem hivatalos Node.js / TypeScript SDK a SimplePay fizetési rendszerhez.',
  lastUpdated: true,
  cleanUrls: false,
  sitemap: {
    hostname: HOSTNAME,
    transformItems: (items) => items.map((item) => {
      // item.url is relative: 'guide/ipn.html' or 'en/guide/ipn.html'
      const slug = item.url.replace(/^en\//, '').replace(/^en$/, '')
      return {
        ...item,
        links: [
          { lang: 'hu', url: `${HOSTNAME}/${slug}` },
          { lang: 'en', url: `${HOSTNAME}/en/${slug}` },
          { lang: 'x-default', url: `${HOSTNAME}/${slug}` },
        ],
      }
    }),
  },
  head: [
    ['link', { rel: 'icon', type: 'image/svg+xml', href: '/logo.svg' }],
    ['meta', { name: 'theme-color', content: '#0f766e' }],
    ['meta', { property: 'og:site_name', content: 'SimplePay JS SDK (unofficial)' }],
    ['meta', { property: 'og:type', content: 'website' }],
    ['meta', { property: 'og:image', content: OG_IMAGE }],
    ['meta', { name: 'twitter:card', content: 'summary_large_image' }],
    ['meta', { name: 'twitter:image', content: OG_IMAGE }],
  ],
  transformHead: ({ pageData, siteData }) => {
    if (pageData.isNotFound) {
      return []
    }

    const relativePath = pageData.relativePath
    const slug = toSlug(relativePath)
    const isEn = relativePath.startsWith('en/')
    const url = HOSTNAME + toPath(relativePath)
    const huUrl = HOSTNAME + toPath(slug)
    const enUrl = HOSTNAME + toPath('en/' + slug)
    const title = pageData.frontmatter.layout === 'home'
      ? (pageData.frontmatter.title || siteData.title)
      : `${pageData.title} | SimplePay JS SDK`
    const description = pageData.description || pageData.frontmatter.description || siteData.description

    const head: HeadConfig[] = [
      ['link', { rel: 'canonical', href: url }],
      ['link', { rel: 'alternate', hreflang: 'hu', href: huUrl }],
      ['link', { rel: 'alternate', hreflang: 'en', href: enUrl }],
      ['link', { rel: 'alternate', hreflang: 'x-default', href: huUrl }],
      ['meta', { property: 'og:url', content: url }],
      ['meta', { property: 'og:title', content: title }],
      ['meta', { property: 'og:description', content: description }],
      ['meta', { property: 'og:locale', content: isEn ? 'en_US' : 'hu_HU' }],
      ['meta', { property: 'og:locale:alternate', content: isEn ? 'hu_HU' : 'en_US' }],
      ['meta', { name: 'twitter:title', content: title }],
      ['meta', { name: 'twitter:description', content: description }],
    ]

    let jsonLd: Record<string, unknown> | undefined
    if (pageData.frontmatter.layout === 'home') {
      jsonLd = { ...softwareSourceCode, inLanguage: isEn ? 'en' : 'hu', url }
    } else {
      const schemaType = pageData.frontmatter.schema === 'howto' ? 'HowTo' : 'TechArticle'
      jsonLd = {
        '@context': 'https://schema.org',
        '@type': schemaType,
        headline: pageData.title,
        name: pageData.title,
        description,
        inLanguage: isEn ? 'en' : 'hu',
        url,
        ...(pageData.lastUpdated ? { dateModified: new Date(pageData.lastUpdated).toISOString() } : {}),
        author: { '@type': 'Person', name: 'Radharadhya Dasa' },
        about: { '@type': 'SoftwareSourceCode', name: 'simplepay-js-sdk', codeRepository: REPO },
      }
      if (schemaType === 'HowTo' && Array.isArray(pageData.frontmatter.steps)) {
        jsonLd.step = pageData.frontmatter.steps.map((text: string, i: number) => ({
          '@type': 'HowToStep',
          position: i + 1,
          name: text,
          text,
        }))
      }
    }

    head.push(['script', { type: 'application/ld+json' }, JSON.stringify(jsonLd)])
    return head
  },
  locales: {
    root: {
      label: 'Magyar',
      lang: 'hu-HU',
      description: 'Nem hivatalos Node.js / TypeScript SDK a SimplePay fizetési rendszerhez: egyszeri és ismétlődő fizetés, IPN, Google Pay, Apple Pay.',
      themeConfig: {
        nav: [
          { text: 'Első lépések', link: '/guide/getting-started' },
          { text: 'Útmutatók', link: '/guide/one-time-payment' },
          { text: 'Referencia', link: '/reference/api' },
          { text: 'npm', link: 'https://www.npmjs.com/package/simplepay-js-sdk' },
        ],
        sidebar: huSidebar,
        outline: { level: [2, 3], label: 'Ezen az oldalon' },
        docFooter: { prev: 'Előző', next: 'Következő' },
        lastUpdated: { text: 'Utoljára frissítve' },
        editLink: {
          pattern: `${REPO}/edit/main/docs/:path`,
          text: 'Oldal szerkesztése GitHubon',
        },
        footer: {
          message: 'Nem hivatalos, közösségi SDK. Nem áll kapcsolatban a SimplePay Zrt.-vel és nem az ő terméke. MIT licenc.',
          copyright: 'Copyright © 2024-present Radharadhya Dasa',
        },
        langMenuLabel: 'Nyelv',
        returnToTopLabel: 'Vissza a tetejére',
        sidebarMenuLabel: 'Menü',
        darkModeSwitchLabel: 'Megjelenés',
        notFound: {
          title: 'Az oldal nem található',
          quote: 'Lehet, hogy elírtad a címet, vagy az oldal már nem létezik.',
          linkText: 'Vissza a kezdőlapra',
        },
        llms: {
          copyText: 'Oldal másolása',
          copiedText: 'Kimásolva',
          viewMarkdownText: 'Megnyitás Markdownként',
          openInAIText: 'Megnyitás itt: {provider}',
        },
      },
    },
    en: {
      label: 'English',
      lang: 'en-US',
      link: '/en/',
      description: 'Unofficial Node.js / TypeScript SDK for the SimplePay payment gateway: one-time and recurring payments, IPN, Google Pay, Apple Pay.',
      themeConfig: {
        nav: [
          { text: 'Getting started', link: '/en/guide/getting-started' },
          { text: 'Guides', link: '/en/guide/one-time-payment' },
          { text: 'Reference', link: '/en/reference/api' },
          { text: 'npm', link: 'https://www.npmjs.com/package/simplepay-js-sdk' },
        ],
        sidebar: enSidebar,
        outline: { level: [2, 3] },
        editLink: {
          pattern: `${REPO}/edit/main/docs/:path`,
          text: 'Edit this page on GitHub',
        },
        footer: {
          message: 'Unofficial community SDK. Not affiliated with or endorsed by SimplePay Zrt. MIT License.',
          copyright: 'Copyright © 2024-present Radharadhya Dasa',
        },
      },
    },
  },
  themeConfig: {
    logo: '/logo.svg',
    search: {
      provider: 'local',
      options: {
        locales: {
          root: {
            translations: {
              button: { buttonText: 'Keresés', buttonAriaLabel: 'Keresés' },
              modal: {
                noResultsText: 'Nincs találat',
                resetButtonTitle: 'Törlés',
                footer: { selectText: 'kiválasztás', navigateText: 'navigálás', closeText: 'bezárás' },
              },
            },
          },
        },
      },
    },
    socialLinks: [{ icon: 'github', link: REPO }],
  },
  markdown: {
    theme: { light: 'vitesse-light', dark: 'vitesse-dark' },
    config(md) {
      md.use(copyOrDownloadAsMarkdownButtons)
    },
  },
  vite: {
    plugins: [
      llmstxt({
        domain: HOSTNAME,
        title: 'SimplePay JS SDK (unofficial)',
        description: 'Unofficial Node.js / TypeScript SDK for SimplePay, the Hungarian payment gateway. Not affiliated with SimplePay Zrt.',
        details: 'npm package: simplepay-js-sdk (ESM, Node.js 20+). Source: https://github.com/rrd108/simplepay-js-sdk. Every example here matches the exported API; functions not listed in the API reference do not exist. Hungarian versions of each page are at the same path without the /en prefix.',
        // llms.txt and llms-full.txt are built from the English pages only, so agents do not get every page twice.
        // Raw Markdown copies (*.md next to each .html) are still generated for both languages.
        ignoreFilesPerOutput: {
          llmsTxt: [...HU_DIRS, 'en/index.md', 'en.md'],
          llmsFullTxt: [...HU_DIRS, 'en/index.md', 'en.md'],
        },
      }),
    ],
  },
})

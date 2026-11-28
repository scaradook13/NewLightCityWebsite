import tailwindcss from '@tailwindcss/vite'

const siteUrl = (process.env.NUXT_PUBLIC_SITE_URL || '').replace(/\/+$/, '')

export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: false },

  css: [
    '@fontsource-variable/manrope',
    '~/assets/css/main.css',
  ],

  vite: {
    plugins: [
      tailwindcss(),
    ],
  },

  runtimeConfig: {
    databaseUrl: process.env.NUXT_DATABASE_URL || process.env.DATABASE_URL || '',
    sessionSecret: process.env.NUXT_SESSION_SECRET || process.env.SESSION_SECRET || '',
    uploadsDir: process.env.NUXT_UPLOADS_DIR || process.env.UPLOADS_DIR || '',
    public: {
      siteUrl,
    },
  },

  app: {
    head: {
      htmlAttrs: {
        lang: 'en',
      },
      title: 'New Light City Church | Welcome Home',
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        {
          name: 'description',
          content: 'New Light City Church — encounter God, find family, discover purpose, and make a difference in Bustos, Bulacan.',
        },
        { name: 'theme-color', content: '#0b0b0b' },
        { name: 'msapplication-TileColor', content: '#f7941d' },
        { name: 'msapplication-TileImage', content: '/favicon.png' },
        { name: 'application-name', content: 'New Light City Church' },
        { name: 'apple-mobile-web-app-title', content: 'New Light City Church' },
        { name: 'apple-mobile-web-app-capable', content: 'yes' },
        { name: 'apple-mobile-web-app-status-bar-style', content: 'default' },
        { property: 'og:title', content: 'New Light City Church | Welcome Home' },
        {
          property: 'og:description',
          content: 'A church where people encounter Jesus, find family, discover purpose, and become disciple-makers in Bustos, Bulacan.',
        },
        { property: 'og:type', content: 'website' },
        {
          property: 'og:image',
          content: siteUrl ? `${siteUrl}/images/hero-bg.jpg` : '/images/hero-bg.jpg',
        },
      ],
      link: [
        { rel: 'icon', href: '/favicon.ico', sizes: 'any' },
        { rel: 'icon', type: 'image/png', sizes: '48x48', href: '/favicon.png' },
        { rel: 'apple-touch-icon', sizes: '180x180', href: '/apple-touch-icon.png' },
        { rel: 'manifest', href: '/site.webmanifest' },
      ],
    },
  },
})

import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { useI18n } from '@/hooks/useI18n'
import type { TranslationKey } from '@/i18n'

const SITE_ORIGIN = 'https://vyrara.vercel.app'

interface SeoMeta {
  title: string
  description: string
  canonicalPath: string
  noindex?: boolean
}

function resolveRouteSeo(
  pathname: string,
  t: (key: TranslationKey) => string,
): SeoMeta {
  if (pathname === '/' || pathname === '') {
    return { title: t('seo.homeTitle'), description: t('seo.homeDesc'), canonicalPath: '/' }
  }
  if (pathname === '/changelog') {
    return {
      title: t('seo.changelogTitle'),
      description: t('seo.changelogDesc'),
      canonicalPath: '/changelog',
    }
  }
  if (pathname === '/rules') {
    return {
      title: t('seo.rulesTitle'),
      description: t('seo.rulesDesc'),
      canonicalPath: '/rules',
    }
  }
  if (pathname === '/gizlilik' || pathname === '/privacy-policy') {
    return {
      title: t('seo.privacyTitle'),
      description: t('seo.privacyDesc'),
      canonicalPath: '/privacy-policy',
    }
  }
  if (pathname === '/login') {
    return { title: t('seo.loginTitle'), description: t('seo.loginDesc'), canonicalPath: '/login' }
  }
  if (pathname === '/register') {
    return {
      title: t('seo.registerTitle'),
      description: t('seo.registerDesc'),
      canonicalPath: '/register',
    }
  }
  if (pathname === '/forgot-password') {
    return {
      title: t('seo.forgotTitle'),
      description: t('seo.forgotDesc'),
      canonicalPath: '/forgot-password',
      noindex: true,
    }
  }
  if (pathname.startsWith('/invite/')) {
    return {
      title: t('seo.inviteTitle'),
      description: t('seo.inviteDesc'),
      canonicalPath: pathname,
      noindex: true,
    }
  }
  return {
    title: t('seo.defaultTitle'),
    description: t('seo.defaultDesc'),
    canonicalPath: pathname,
    noindex: true,
  }
}

function setMetaContent(selector: string, content: string) {
  const el = document.head.querySelector<HTMLMetaElement>(selector)
  if (el) el.content = content
}

export function RouteSeo() {
  const { pathname } = useLocation()
  const { t } = useI18n()

  useEffect(() => {
    const seo = resolveRouteSeo(pathname, t)
    const canonicalUrl = `${SITE_ORIGIN}${seo.canonicalPath === '/' ? '/' : seo.canonicalPath}`

    document.title = seo.title
    setMetaContent('meta[name="description"]', seo.description)
    setMetaContent('meta[property="og:title"]', seo.title)
    setMetaContent('meta[property="og:description"]', seo.description)
    setMetaContent('meta[property="og:url"]', canonicalUrl)
    setMetaContent('meta[name="twitter:title"]', seo.title)
    setMetaContent('meta[name="twitter:description"]', seo.description)
    setMetaContent('meta[name="twitter:url"]', canonicalUrl)
    setMetaContent(
      'meta[name="robots"]',
      seo.noindex
        ? 'noindex, nofollow'
        : 'index, follow, max-image-preview:large, max-snippet:-1',
    )

    const canonicalEl = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')
    if (canonicalEl) canonicalEl.href = canonicalUrl
  }, [pathname, t])

  return null
}

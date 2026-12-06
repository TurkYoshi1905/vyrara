import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

const SITE_ORIGIN = 'https://vyrara.vercel.app'

interface SeoMeta {
  title: string
  description: string
  canonicalPath: string
  noindex?: boolean
}

function resolveRouteSeo(pathname: string): SeoMeta {
  if (pathname === '/' || pathname === '') {
    return {
      title: 'Vyrara — Gerçek Zamanlı Topluluk ve Sohbet Platformu',
      description:
        'Vyrara; arkadaş grupları, oyun toplulukları ve ekipler için hızlı, sade ve gerçek zamanlı sohbet platformudur. Ücretsiz sunucu kur, kanal aç, özel roller ver, GIF ve dosya paylaş.',
      canonicalPath: '/',
    }
  }
  if (pathname === '/changelog') {
    return {
      title: 'Sürüm Geçmişi ve Yenilikler — Vyrara',
      description:
        'Vyrara’nın tüm sürümlerini, yeni özelliklerini ve hata düzeltmelerini arayarak incele.',
      canonicalPath: '/changelog',
    }
  }
  if (pathname === '/rules') {
    return {
      title: 'Platform Kuralları — Vyrara',
      description:
        'Vyrara topluluk kuralları, 13+ yaş şartı, hesap güvenliği ve sunucu kullanım ilkeleri.',
      canonicalPath: '/rules',
    }
  }
  if (pathname === '/login') {
    return {
      title: 'Giriş Yap — Vyrara',
      description: 'Vyrara hesabına giriş yap ve topluluk sohbetlerine kaldığın yerden devam et.',
      canonicalPath: '/login',
    }
  }
  if (pathname === '/register') {
    return {
      title: 'Kayıt Ol — Vyrara',
      description: 'Ücretsiz Vyrara hesabını oluştur, kendi sunucunu kur ve arkadaşlarınla sohbet et.',
      canonicalPath: '/register',
    }
  }
  if (pathname === '/forgot-password') {
    return {
      title: 'Şifremi Unuttum — Vyrara',
      description: 'Vyrara hesabının şifresini sıfırlamak için bağlantı iste.',
      canonicalPath: '/forgot-password',
      noindex: true,
    }
  }
  if (pathname.startsWith('/invite/')) {
    return {
      title: 'Sunucu Daveti — Vyrara',
      description: 'Vyrara üzerinde bir topluluk sunucusuna davet edildin.',
      canonicalPath: pathname,
      noindex: true,
    }
  }
  return {
    title: 'Vyrara — Sohbet',
    description: 'Vyrara gerçek zamanlı topluluk ve sohbet uygulaması.',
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

  useEffect(() => {
    const seo = resolveRouteSeo(pathname)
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
  }, [pathname])

  return null
}

# fehmicitiloglu.com

Personal engineering portfolio and project catalog for **Fehmi Çitiloğlu**, built with [Astro](https://astro.build) and deployed automatically to GitHub Pages via GitHub Actions.

## Yeni Proje Ekleme / Adding a New Project

Yeni bir proje, mobil uygulama veya oyun eklemek için `src/content/projects/` klasörüne yeni bir `.md` dosyası eklemeniz yeterlidir. `main` dalına push yaptığınızda GitHub Actions otomatik olarak:

1. İngilizce (`/projects/<slug>/`) ve Türkçe (`/tr/projects/<slug>/`) detay sayfalarını üretir,
2. Projeyi ana sayfadaki filtrelenebilir kataloğa (ve App Store / Google Play linki varsa mağaza vitrinine) ekler,
3. `sitemap-index.xml` ve JSON-LD yapılandırılmış verilerini günceller,
4. `https://fehmicitiloglu.com` adresine yayınlar.

### Örnek Proje Dosyası (`src/content/projects/ornek-proje.md`)

```markdown
---
title: "My New App"
subtitle:
  en: "Short English tagline"
  tr: "Kısa Türkçe alt başlık"
summary:
  en: "One-sentence summary shown in catalog cards."
  tr: "Katalog kartlarında görünen tek cümlelik özet."
description:
  en: "Longer overview paragraph for the dedicated project page."
  tr: "Proje detay sayfasında yer alan açıklayıcı paragraf."
highlights:
  en:
    - "Key architectural or product highlight"
  tr:
    - "Öne çıkan teknik veya ürün detayı"
category: "mobile-app" # mobile-app | game | developer-tool | open-source | web
platforms: ["iOS", "Android"]
stack: ["Kotlin", "Swift", "Rust"]
year: "2026"
status: "live" # live | active | open-source
featured: true
order: 10
icon: "/images/apps/my-app.png" # optional (falls back to monogram)
monogram: "MA"
accent: "#245944"
schemaType: "MobileApplication" # MobileApplication | VideoGame | SoftwareApplication | SoftwareSourceCode
operatingSystem: "iOS, Android"
applicationCategory: "UtilitiesApplication"
links:
  appStore: "https://apps.apple.com/..."
  googlePlay: "https://play.google.com/store/apps/details?id=..."
  github: "https://github.com/FehmiCitiloglu/..."
  live: "https://..."
---
```

## Local Development

```bash
npm install
npm run dev      # http://localhost:4321
npm run build    # Static build in ./dist
npm run preview  # Preview production build locally
npm run og       # Regenerate public/og-image.png (1200x630)
```

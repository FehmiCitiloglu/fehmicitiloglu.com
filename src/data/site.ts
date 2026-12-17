export const STORE_PUBLISHERS = {
  appStore: {
    name: 'Fehmi Citilolu',
    url: 'https://apps.apple.com/us/developer/fehmi-citilolu/id1752098760',
  },
  googlePlay: {
    name: 'Fehmi Citiloglu',
    email: 'cccfehmi.fc2@gmail.com',
    supportEmail: 'fehmi@kaizokuoni.com',
    url: 'https://play.google.com/store/apps/developer?id=Fehmi+Citiloglu',
  },
} as const;

export const SITE = {
  domain: 'fehmicitiloglu.com',
  url: 'https://fehmicitiloglu.com',
  name: 'Fehmi Çitiloğlu',
  asciiName: 'Fehmi Citiloglu',
  handle: 'FehmiCitiloglu',
  email: 'fehmicitiloglu@gmail.com',
  supportEmail: STORE_PUBLISHERS.googlePlay.supportEmail,
  googlePlayEmail: STORE_PUBLISHERS.googlePlay.email,
  location: {
    en: 'Turkey',
    tr: 'Türkiye',
  },
  ogImage: '/og-image.png',
  avatar: '/images/avatar.png',
} as const;

export interface SocialLink {
  id: string;
  label: string;
  handle: string;
  href: string;
  category: 'social' | 'store' | 'ecosystem';
  description: {
    en: string;
    tr: string;
  };
}

export const SOCIAL_LINKS: SocialLink[] = [
  {
    id: 'github',
    label: 'GitHub',
    handle: '@FehmiCitiloglu',
    href: 'https://github.com/FehmiCitiloglu',
    category: 'social',
    description: {
      en: '86+ public repositories, open-source tools, Rust experiments, and mobile apps.',
      tr: '86+ açık kaynak depo, geliştirici araçları, Rust denemeleri ve mobil uygulamalar.',
    },
  },
  {
    id: 'linkedin',
    label: 'LinkedIn',
    handle: '/in/fehmicitiloglu',
    href: 'https://www.linkedin.com/in/fehmicitiloglu/',
    category: 'social',
    description: {
      en: 'Career background, engineering roles, and professional updates.',
      tr: 'Kariyer geçmişi, mühendislik deneyimi ve profesyonel güncellemeler.',
    },
  },
  {
    id: 'medium',
    label: 'Medium',
    handle: '@fehmicitiloglu',
    href: 'https://medium.com/@fehmicitiloglu',
    category: 'social',
    description: {
      en: 'Technical deep dives on Rust, memory lifetimes, LangGraph, and local AI systems.',
      tr: 'Rust, bellek yaşam döngüleri, LangGraph ve yerel yapay zekâ sistemleri üzerine teknik yazılar.',
    },
  },
  {
    id: 'app-store',
    label: 'App Store',
    handle: STORE_PUBLISHERS.appStore.name,
    href: STORE_PUBLISHERS.appStore.url,
    category: 'store',
    description: {
      en: 'Published iOS & iPadOS titles on the Apple App Store.',
      tr: 'Apple App Store üzerinde yayınlanan iOS ve iPadOS uygulamaları.',
    },
  },
  {
    id: 'google-play',
    label: 'Google Play',
    handle: STORE_PUBLISHERS.googlePlay.name,
    href: STORE_PUBLISHERS.googlePlay.url,
    category: 'store',
    description: {
      en: `Offline-first Android apps and ad-free puzzle games published under ${STORE_PUBLISHERS.googlePlay.name} (${STORE_PUBLISHERS.googlePlay.email}).`,
      tr: `${STORE_PUBLISHERS.googlePlay.name} (${STORE_PUBLISHERS.googlePlay.email}) yayıncı hesabı altında yayınlanan çevrimdışı Android uygulamaları ve reklamsız bulmaca oyunları.`,
    },
  },
  {
    id: 'vscode-marketplace',
    label: 'VS Code Marketplace',
    handle: 'FehmiCitiloglu',
    href: 'https://marketplace.visualstudio.com/items?itemName=FehmiCitiloglu.evren-provider',
    category: 'store',
    description: {
      en: 'Extensions for VS Code Chat and developer workflows.',
      tr: 'VS Code Chat ve geliştirici iş akışları için eklentiler.',
    },
  },
  {
    id: 'kaizokuoni',
    label: 'Kaizoku Oni',
    handle: 'kaizokuoni.com',
    href: 'https://kaizokuoni.com/',
    category: 'ecosystem',
    description: {
      en: 'Independent product workshop, developer tools, and interactive resume.',
      tr: 'Bağımsız ürün atölyesi, geliştirici araçları ve etkileşimli özgeçmiş.',
    },
  },
  {
    id: 'resume',
    label: 'Resume',
    handle: 'resume.kaizokuoni.com',
    href: 'https://resume.kaizokuoni.com/',
    category: 'ecosystem',
    description: {
      en: 'Dedicated engineering resume and language overview.',
      tr: 'Özel mühendislik özgeçmişi ve teknik özet.',
    },
  },
];

export interface MediumArticle {
  title: string;
  url: string;
  dateISO: string;
  dateLabel: {
    en: string;
    tr: string;
  };
  topic: string;
}

export const MEDIUM_ARTICLES: MediumArticle[] = [
  {
    title: 'Why Rust Blocks Are Expressions: Values, Ownership, and Scope',
    url: 'https://fehmicitiloglu.medium.com/why-rust-blocks-are-expressions-values-ownership-and-scope-f0e08573a665',
    dateISO: '2026-09-16',
    dateLabel: { en: 'Sep 2026', tr: 'Eyl 2026' },
    topic: 'Rust',
  },
  {
    title: 'LangGraph Deep Dive: Building Stateful, Durable, and Human-Governed AI Agents',
    url: 'https://fehmicitiloglu.medium.com/langgraph-deep-dive-building-stateful-durable-and-human-governed-ai-agents-7f4920a4aa3e',
    dateISO: '2026-07-21',
    dateLabel: { en: 'Jul 2026', tr: 'Tem 2026' },
    topic: 'AI Agents',
  },
  {
    title: 'Making Illegal States Unrepresentable in Rust: A Deep Dive into Typestate and Phantom Types',
    url: 'https://fehmicitiloglu.medium.com/making-illegal-states-unrepresentable-in-rust-a-deep-dive-into-typestate-and-phantom-types-63e409efa3b7',
    dateISO: '2026-07-16',
    dateLabel: { en: 'Jul 2026', tr: 'Tem 2026' },
    topic: 'Rust',
  },
  {
    title: 'AI Integration Is Not Just an API Call: A Practical Guide to Building AI Features That Survive',
    url: 'https://fehmicitiloglu.medium.com/ai-integration-is-not-just-an-api-call-a-practical-guide-to-building-ai-features-that-survive-e5a7c01ef15e',
    dateISO: '2026-07-14',
    dateLabel: { en: 'Jul 2026', tr: 'Tem 2026' },
    topic: 'Architecture',
  },
  {
    title: 'The Rust Rule Hiding Behind “Does Not Live Long Enough”: Understanding Drop Check',
    url: 'https://fehmicitiloglu.medium.com/the-rust-rule-hiding-behind-does-not-live-long-enough-understanding-drop-check-ab62f307d7db',
    dateISO: '2026-06-30',
    dateLabel: { en: 'Jun 2026', tr: 'Haz 2026' },
    topic: 'Rust',
  },
  {
    title: 'Deep Dive into Continue.dev: How to Build Your Own AI Coding Workflow Inside VS Code',
    url: 'https://fehmicitiloglu.medium.com/deep-dive-into-continue-dev-how-to-build-your-own-ai-coding-workflow-inside-vs-code-0f188bc18dc5',
    dateISO: '2026-07-04',
    dateLabel: { en: 'Jul 2026', tr: 'Tem 2026' },
    topic: 'Tooling',
  },
];

export const SAME_AS_URLS = [
  'https://github.com/FehmiCitiloglu',
  'https://www.linkedin.com/in/fehmicitiloglu/',
  'https://medium.com/@fehmicitiloglu',
  STORE_PUBLISHERS.appStore.url,
  STORE_PUBLISHERS.googlePlay.url,
  'https://marketplace.visualstudio.com/items?itemName=FehmiCitiloglu.evren-provider',
  'https://kaizokuoni.com/',
  'https://resume.kaizokuoni.com/',
];

export interface RecognitionItem {
  id: string;
  organizationShort: string;
  organization: {
    en: string;
    tr: string;
  };
  award: {
    en: string;
    tr: string;
  };
  badge: {
    en: string;
    tr: string;
  };
  title: {
    en: string;
    tr: string;
  };
  statement: {
    en: string;
    tr: string;
  };
  dateISO: string;
  dateLabel: {
    en: string;
    tr: string;
  };
  category: {
    en: string;
    tr: string;
  };
  presentedBy: {
    en: string;
    tr: string;
  };
  location: {
    en: string;
    tr: string;
  };
  image: string;
  imageWidth: number;
  imageHeight: number;
  imageAlt: {
    en: string;
    tr: string;
  };
  imageCaption: {
    en: string;
    tr: string;
  };
  sourceUrl: string;
  schemaAward: string;
}

export const RECOGNITIONS: RecognitionItem[] = [
  {
    id: 'tskgv-silver-medal-2025',
    organizationShort: 'TSKGV',
    organization: {
      en: 'Turkish Armed Forces Foundation (TSKGV)',
      tr: 'Türk Silahlı Kuvvetlerini Güçlendirme Vakfı (TSKGV)',
    },
    award: {
      en: 'Silver Medal & Certificate',
      tr: 'Gümüş Madalya ve Beratı',
    },
    badge: {
      en: 'Silver Medal',
      tr: 'Gümüş Madalya',
    },
    title: {
      en: 'Ankara Donor Fehmi Çitiloğlu',
      tr: 'Ankara Bağışçımız Fehmi Çitiloğlu',
    },
    statement: {
      en: 'Our Ankara donor Fehmi Çitiloğlu was presented with his Silver Medal on September 5, 2025 by the TSKGV Ankara Regional Representative.',
      tr: "Ankara Bağışçımız Fehmi Çitiloğlu'na Gümüş Madalyası 05 Eylül 2025 tarihinde Ankara Bölge Temsilcisi tarafından takdim edilmiştir.",
    },
    dateISO: '2025-09-05',
    dateLabel: {
      en: 'September 5, 2025',
      tr: '05 Eylül 2025',
    },
    category: {
      en: 'Ankara Donor Visits',
      tr: 'Ankara Bağışçı Ziyaretleri',
    },
    presentedBy: {
      en: 'Ankara Regional Representative',
      tr: 'Ankara Bölge Temsilcisi',
    },
    location: {
      en: 'Ankara, Turkey',
      tr: 'Ankara, Türkiye',
    },
    image: '/images/recognition/tskgv-silver-medal.jpg',
    imageWidth: 1600,
    imageHeight: 900,
    imageAlt: {
      en: 'Fehmi Çitiloğlu receiving the Turkish Armed Forces Foundation (TSKGV) Silver Medal and Certificate from the Ankara Regional Representative on September 5, 2025',
      tr: "Fehmi Çitiloğlu'na 05 Eylül 2025 tarihinde TSKGV Ankara Bölge Temsilcisi tarafından Gümüş Madalya ve Beratı'nın takdim edilmesi",
    },
    imageCaption: {
      en: 'September 5, 2025 — Presentation of the Silver Medal and Certificate by the TSKGV Ankara Regional Representative.',
      tr: "05 Eylül 2025 — TSKGV Ankara Bölge Temsilcisi tarafından Gümüş Madalya ve Beratı'nın takdimi.",
    },
    sourceUrl: 'https://tskgv.org.tr/ankara-bagiscimiz-fehmi-citiloglu',
    schemaAward: 'Turkish Armed Forces Foundation (TSKGV) Silver Medal (2025)',
  },
];

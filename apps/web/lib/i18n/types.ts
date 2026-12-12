import type { Icon } from "@/components/icons"

export const locales = ["vi", "ja"] as const
export type Locale = (typeof locales)[number]

export const hasLocale = (value: string): value is Locale =>
  (locales as readonly string[]).includes(value)

export type NavLink = { label: string; href: string }
export type NavItem = NavLink & {
  children?: NavLink[]
  /** Mega menu heading; defaults to `label` + `ui.overviewSuffix`. */
  menuTitle?: string
  /** Image shown on the left of the mega menu panel. */
  image?: string
  /** Shows an "opens elsewhere" icon. */
  external?: boolean
}

export type Service = {
  title: string
  description: string
  image: string
  icon: Icon
}

export type Content = {
  locale: Locale
  meta: { title: string; description: string }
  company: {
    legalName: string
    tagline: string
    address: string
    phone: string
    phoneHref: string
    hours: string
    email: string
  }
  ui: {
    mainNav: string
    siteMap: string
    quickLinks: string
    language: string
    openMenu: string
    closeMenu: string
    backToTop: string
    hotline: string
    /** Appended to a nav label for the mega menu overview link. */
    overviewSuffix: string
    viewAll: string
    viewDetails: string
    free: string
    requestProfile: string
    requestProfileSubject: string
    contactConsult: string
    callNow: string
    /** Heading of the slide-out contact panel. */
    contactPanelTitle: string
    close: string
    policies: string[]
  }
  nav: NavItem[]
  sideTabs: [string, string, string]
  hero: {
    ariaLabel: string
    eyebrow: string
    titleLines: string[]
    description: string
    images: { src: string; alt: string }[]
  }
  news: { title: string; items: { date: string; tag: string; title: string }[] }
  events: { title: string }
  eventsPage: {
    metaTitle: string
    metaDescription: string
    breadcrumbHome: string
    title: string
    listTitle: string
    updated: string
    /** "{n}" is replaced by the number of results. */
    resultCount: string
    fields: { date: string; venue: string; time: string }
    status: { upcoming: string; ongoing: string; ended: string }
    prev: string
    next: string
    last: string
  }
  eventDetail: {
    free: string
    reservation: string
    fields: { date: string; venue: string; time: string; access: string }
    mapLink: string
    buildingTitle: string
    programTitle: string
    ctaTitle: string
    ctaText: string
    ctaButton: string
    ctaEnded: string
    copyLink: string
    copied: string
    backToList: string
    otherTitle: string
  }
  consulting: {
    label: string
    titleLines: string[]
    description: string
    image: string
    imageAlt: string
  }
  services: { eyebrow: string; title: string; viewAll: string; items: Service[] }
  buildingTypes: {
    title: string
    sub: string
    viewAll: string
    /** Category page slug, /[lang]/danh-muc/[slug]. */
    items: { title: string; image: string; slug: string }[]
  }
  support: { title: string; description: string; icon: Icon }[]
  about: {
    label: string
    titleLines: string[]
    paragraphs: string[]
    cards: { title: string; image?: string }[]
    links: NavLink[]
  }
  pickup: {
    title: string
    items: {
      eyebrow: string
      title: string
      image: string
      tone: "brand" | "dark" | "light"
    }[]
  }
  contactCta: {
    lines: string[]
    note: string
    brochures: { label: string; title: string; image: string }[]
  }
  projectsPage: {
    metaTitle: string
    metaDescription: string
    breadcrumbHome: string
    title: string
    pickupTitle: string
    searchTitle: string
    filters: {
      category: string
      region: string
      tag: string
      keyword: string
      keywordPlaceholder: string
    }
    search: string
    reset: string
    listTitle: string
    location: string
    /** "{n}" is replaced by the number of results. */
    resultCount: string
    empty: string
    prev: string
    next: string
    last: string
  }
  projectDetail: {
    infoTitle: string
    fields: {
      category: string
      region: string
      location: string
      structure: string
      features: string
    }
    /** "{name}" is replaced by the project name. */
    overview: string
    relatedTitle: string
    backToList: string
    viewDetail: string
  }
  contactPage: {
    metaTitle: string
    metaDescription: string
    breadcrumbHome: string
    title: string
    /** Contact kinds (from "#form-<kind>" links), used in the email subject. */
    items: { key: ContactKind; title: string }[]
    owner: { titleLines: string[]; text: string; linkLabel: string; image: string }
    form: {
      title: string
      intro: string
      name: string
      company: string
      email: string
      phone: string
      address: string
      message: string
      messagePlaceholder: string
      agree: string
      submit: string
      note: string
      sent: string
      errRequired: string
      errEmail: string
    }
  }
}

export type ContactKind = "consult" | "plan" | "profile" | "partner"

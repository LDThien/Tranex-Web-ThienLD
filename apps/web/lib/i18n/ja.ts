import { buildingTypeLinks } from "@/lib/building-types"

import { img } from "./images"
import type { Content, NavLink } from "./types"
import { vi } from "./vi"

// Icons and images are shared with the Vietnamese content; only text differs.
const serviceText = [
  {
    title: "設計コンサルティング",
    description:
      "戸建住宅、ヴィラ、ホテル、マンション、工場、高齢者施設、保育園、クリニック、病院などの設計。",
  },
  {
    title: "BIMサービス",
    description:
      "BIMモデル作成、設計図・施工図のアウトソーシング、点群データからのモデル化。",
  },
  {
    title: "プレキャストコンクリート",
    description: "道路・橋梁および建築向けのプレキャストコンクリート製品。",
  },
  {
    title: "建設資材",
    description: "あらゆる工事に応える、高品質な建設資材。",
  },
  {
    title: "建設機械",
    description: "最新の建設機械の販売・レンタルで、効率的な施工を支援。",
  },
]
const services = vi.services.items.map((s, i) => ({ ...s, ...serviceText[i]! }))

const typeTitles = [
  "戸建住宅",
  "ヴィラ・邸宅",
  "ホテル・リゾート",
  "マンション",
  "工場・物流施設",
  "高齢者施設",
  "保育園・学校",
  "クリニック・病院",
]
const buildingTypes = vi.buildingTypes.items.map((b, i) => ({
  ...b,
  title: typeTitles[i]!,
}))

const companyLinks: NavLink[] = [
  { label: "トップメッセージ", href: "#cong-ty" },
  { label: "会社概要", href: "#cong-ty" },
  { label: "企業理念", href: "#cong-ty" },
  { label: "事業所一覧", href: "#cong-ty" },
  { label: "保有設備・機械", href: "#cong-ty" },
  { label: "認証・許認可", href: "#cong-ty" },
  { label: "戦略パートナー", href: "#cong-ty" },
  { label: "サステナビリティ", href: "#cong-ty" },
]

export const ja: Content = {
  locale: "ja",
  meta: {
    title: "TRANEX | テクノロジーでつなぎ、未来を創る",
    description:
      "TRANEXは、設計コンサルティング、BIM、プレキャストコンクリート、建設資材、建設機械まで、建設分野のトータルソリューションを提供します。",
  },
  company: {
    legalName: "TRANEX Co., Ltd.",
    tagline: "テクノロジーでつなぎ、未来を創る。",
    address: "ベトナム ホーチミン市 XYZ区 ABC通り123番地",
    phone: "(+84) 28 1234 5678",
    phoneHref: "tel:+842812345678",
    hours: "月～金 8:00～17:30（ベトナム時間）",
    email: "info@tranex.vn",
  },
  ui: {
    mainNav: "メインナビゲーション",
    siteMap: "サイトマップ",
    quickLinks: "クイックリンク",
    language: "言語",
    openMenu: "メニューを開く",
    closeMenu: "メニューを閉じる",
    backToTop: "ページの先頭へ",
    hotline: "お電話",
    overviewSuffix: "トップ",
    viewAll: "一覧へ",
    viewDetails: "詳しくはこちら",
    free: "無料",
    requestProfile: "会社案内資料のご請求",
    requestProfileSubject: "会社案内資料のご請求",
    contactConsult: "お問い合わせ・ご相談",
    callNow: "電話する",
    contactPanelTitle: "まずは、資料請求やご相談から",
    close: "閉じる",
    policies: ["サイトポリシー", "個人情報保護方針", "サイトマップ"],
  },
  nav: [
    { label: "ホーム", href: "/ja" },
    {
      label: "会社紹介",
      href: "#cong-ty",
      children: companyLinks,
      image: img.navCompany,
    },
    {
      label: "事業領域",
      href: "#giai-phap",
      children: services.map((s) => ({ label: s.title, href: "#giai-phap" })),
      image: img.navSolutions,
    },
    {
      label: "建築カテゴリー",
      href: "#cong-trinh",
      children: buildingTypeLinks("ja"),
      image: img.navTypes,
    },
    { label: "採用情報", href: "#noi-bat" },
    { label: "お問い合わせ", href: "/ja/lien-he" },
  ],
  sideTabs: ["資料請求・お問い合わせ", "イベント", "施工実績"],
  hero: {
    ariaLabel: "TRANEX – テクノロジーでつなぎ、未来を創る",
    eyebrow: "Nexus for a better future",
    titleLines: ["テクノロジーでつなぎ、", "未来を創る。"],
    description:
      "設計コンサルティング、BIM、プレキャストコンクリート、建設資材、建設機械――TRANEXは、持続可能な建物づくりのすべての工程に寄り添います。",
    images: [
      { src: img.heroCity, alt: "上空から見た近代的な都市の全景" },
      { src: img.heroTowers, alt: "空へ伸びる高層ビル群" },
      { src: img.heroFacade, alt: "多層のファサードを持つ現代建築" },
    ],
  },
  news: {
    title: "ニュース",
    items: [
      {
        date: "2026.11.05",
        tag: "ニュースリリース",
        title: "TRANEXのコーポレートサイトを公開しました",
      },
      {
        date: "2026.10.28",
        tag: "トピックス",
        title: "ベトナム建設業界におけるBIM活用の最新動向",
      },
      {
        date: "2026.10.15",
        tag: "採用",
        title: "BIMエンジニア募集 ― TRANEXで共に成長しませんか",
      },
      {
        date: "2026.09.20",
        tag: "ニュースリリース",
        title: "日本企業とのパートナーシップを拡大しました",
      },
    ],
  },
  events: { title: "イベント情報" },
  eventsPage: {
    metaTitle: "イベント情報 | TRANEX",
    metaDescription:
      "TRANEXの竣工見学会・構造見学会・建物博覧会・セミナーの開催情報をご案内します。",
    breadcrumbHome: "ホーム",
    title: "イベント情報",
    listTitle: "イベント一覧",
    updated: "更新日",
    resultCount: "{n}件",
    fields: { date: "開催日", venue: "場所", time: "開催時間" },
    status: { upcoming: "受付中", ongoing: "開催中", ended: "終了" },
    prev: "前へ",
    next: "次へ",
    last: "最後",
  },
  eventDetail: {
    free: "参加無料",
    reservation: "完全予約",
    fields: { date: "開催日", venue: "場所", time: "開催時間", access: "備考" },
    mapLink: "地図を見る",
    buildingTitle: "開催物件",
    programTitle: "プログラム",
    ctaTitle: "お問い合わせ・ご予約はこちらから",
    ctaText:
      "ご見学は事前予約制です。日時・人数をお知らせください。ご不明な点はお電話でもお気軽にどうぞ。",
    ctaButton: "見学を予約する",
    ctaEnded: "本イベントは終了しました。その他の物件のご見学はお問い合わせください。",
    copyLink: "このページのURLをコピー",
    copied: "URLをコピーしました",
    backToList: "一覧へ戻る",
    otherTitle: "その他のイベント",
  },
  consulting: {
    label: "設計コンサルティング・建設ソリューション",
    titleLines: ["建物ごとに、", "最適なソリューションを。"],
    description:
      "構想・設計からBIM、建設資材、建設機械まで。何十年先も価値を生み続ける建物のために、ワンストップでソリューションをご提供します。",
    image: img.consulting,
    imageAlt: "お客様と打ち合わせをするTRANEXのスタッフ",
  },
  services: {
    eyebrow: "事業領域",
    title: "建設のすべてを、ワンストップで。",
    viewAll: "すべての事業を見る",
    items: services,
  },
  buildingTypes: {
    title: "建築カテゴリー",
    sub: "住宅から産業施設、医療施設まで、幅広い用途の設計実績があります。",
    viewAll: "建築カテゴリー一覧",
    items: buildingTypes,
  },
  support: [
    {
      title: "積算・お見積り",
      description: "初期段階から透明性の高い積算で、コストを最適化します。",
      icon: vi.support[0]!.icon,
    },
    {
      title: "保証・技術サポート",
      description: "お引き渡し後も、運用・メンテナンスをサポートします。",
      icon: vi.support[1]!.icon,
    },
  ],
  about: {
    label: "会社案内",
    titleLines: ["ひとつの建物に、", "長く続く約束を。"],
    paragraphs: [
      "建物の向こうには、そこで暮らし、働き、長い時間を過ごす人々がいます。",
      "だからこそTRANEXは、図面やBIMモデルから部材・資材の一つひとつに至るまで細部にこだわり、時を経ても価値の続く建物を目指します。",
      "私たちがお引き渡しするのは、建物だけではありません。品質と安心という約束です。",
    ],
    cards: [
      { title: "TRANEXについて", image: img.aboutCompany },
      { title: "数字で見るTRANEX" },
      { title: "TRANEXの歩み", image: img.aboutHistory },
    ],
    links: companyLinks,
  },
  pickup: {
    title: "ピックアップ",
    items: [
      {
        eyebrow: "TRANEX Group",
        title: "企業紹介動画",
        image: img.pickupVideo,
        tone: "brand",
      },
      {
        eyebrow: "Recruit 2026",
        title: "採用情報 ― 共に未来を創る仲間へ",
        image: img.pickupRecruit,
        tone: "dark",
      },
      {
        eyebrow: "Company Profile",
        title: "TRANEX 会社案内資料",
        image: img.pickupProfile,
        tone: "light",
      },
    ],
  },
  contactCta: {
    lines: ["建設のご計画はありますか？", "まずはTRANEXにお気軽にご相談ください。"],
    note: "会社概要、BIMソリューション、施工実績などをご紹介しています。",
    brochures: vi.contactCta.brochures,
  },
  projectsPage: {
    metaTitle: "施工実績 | TRANEX",
    metaDescription:
      "TRANEXが設計・施工を手がけたタウンハウス、邸宅、リゾートヴィラ、庭付き住宅、平屋などの住宅実績をご紹介します。",
    breadcrumbHome: "ホーム",
    title: "施工実績",
    pickupTitle: "ピックアップ",
    searchTitle: "施工実績を探す",
    filters: {
      category: "施設用途",
      region: "地域",
      tag: "タグ",
      keyword: "フリーワード",
      keywordPlaceholder: "物件名・所在地など",
    },
    search: "検索する",
    reset: "条件をリセット",
    listTitle: "施工実績一覧",
    location: "所在地",
    resultCount: "{n}件",
    empty: "条件に該当する施工実績がありません。条件を変更して再度お試しください。",
    prev: "前へ",
    next: "次へ",
    last: "最後",
  },
  projectDetail: {
    infoTitle: "物件概要",
    fields: {
      category: "施設用途",
      region: "地域",
      location: "所在地",
      structure: "構造・規模",
      features: "特徴",
    },
    overview:
      "{name}は、TRANEXが建築コンセプト、BIMモデルから施工・仕上げまで一貫して手がけたプロジェクトです。品質・工期・コストを各工程で厳しく管理し、施主様の想いをかたちにした、長く快適に暮らせる住まいを実現しました。",
    relatedTitle: "その他の施工実績",
    backToList: "施工実績一覧へ戻る",
    viewDetail: "詳しく見る",
  },
  contactPage: {
    metaTitle: "お問い合わせ | TRANEX",
    metaDescription:
      "設計・BIM・施工のご相談、会社案内資料のご請求、協力会社のご応募はこちらから。",
    breadcrumbHome: "ホーム",
    title: "お問い合わせ",
    items: [
      {
        key: "consult",
        title: "ご相談・お問い合わせ",
      },
      {
        key: "plan",
        title: "無料プランのご依頼",
      },
      {
        key: "profile",
        title: "資料請求",
      },
      {
        key: "partner",
        title: "協力会社様のご応募",
      },
    ],
    owner: {
      titleLines: ["TRANEXで建築された", "オーナー様はこちら"],
      text: "お引き渡し後の保証・メンテナンス・技術サポートに関するご依頼は、カスタマーサポートまでお気軽にご連絡ください。",
      linkLabel: "保証・技術サポート",
      image: img.contactOwner,
    },
    form: {
      title: "お問い合わせフォーム",
      intro: "以下の項目をご入力ください。1〜2営業日以内に担当者よりご連絡いたします。",
      name: "お名前",
      company: "会社名・団体名",
      email: "メールアドレス",
      phone: "電話番号",
      address: "建設予定地",
      message: "お問い合わせ内容",
      messagePlaceholder: "ご要望、規模、ご予定の時期など",
      agree: "個人情報の取り扱いに同意する",
      submit: "送信する",
      note: "送信ボタンを押すと、入力内容が反映されたメールアプリが開きます。",
      sent: "メールアプリを開きました。メールアプリで送信を押して完了してください。",
      errRequired: "入力してください。",
      errEmail: "メールアドレスの形式が正しくありません。",
    },
  },
}

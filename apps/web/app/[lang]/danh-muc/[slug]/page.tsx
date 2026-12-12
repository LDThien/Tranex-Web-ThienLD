import type { Metadata } from "next"
import Image from "next/image"
import Link from "next/link"
import { notFound } from "next/navigation"

import { cn } from "@workspace/ui/lib/utils"

import { ArrowBox, container } from "@/components/brand"
import { ContactCta } from "@/components/home/contact-cta"
import { Reveal } from "@/components/reveal"
import { SideTabs } from "@/components/side-tabs"
import { SiteFooter } from "@/components/site-footer"
import { SiteHeader } from "@/components/site-header"
import {
  categoryText,
  getBuildingType,
  getBuildingTypes,
  getBuildingTypeSlugs,
} from "@/lib/building-types"
import { getContent, hasLocale } from "@/lib/i18n"
import { getProjects } from "@/lib/projects"

type Props = { params: Promise<{ lang: string; slug: string }> }

export const dynamicParams = false

export function generateStaticParams() {
  return getBuildingTypeSlugs().map((slug) => ({ slug }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, slug } = await params
  if (!hasLocale(lang)) return {}
  const b = getBuildingType(lang, slug)
  if (!b) return {}
  return {
    title: `${b.name} | TRANEX`,
    description: categoryText(lang).metaDescription(b.name, b.lead),
    openGraph: { images: [b.image] },
  }
}

/** Left inset that lines full-bleed content up with `container` on wide screens. */
const insetLeft = "px-4 sm:px-6 lg:pr-12 lg:pl-12 min-[1400px]:pl-[calc((100vw-1400px)/2+3rem)]"

/**
 * Architecture category page: split title/photo hero, example projects,
 * editorial sections (heading + intro, then text-beside-photo blocks),
 * a solutions banner, the category list and the contact CTA.
 */
export default async function CategoryPage({ params }: Props) {
  const { lang, slug } = await params
  if (!hasLocale(lang)) notFound()
  const b = getBuildingType(lang, slug)
  if (!b) notFound()

  const t = getContent(lang)
  const c = categoryText(lang)
  const href = `/${lang}/danh-muc/${slug}`
  const works = getProjects(lang)
    .filter((p) => (b.projects as string[]).includes(p.categoryId))
    .slice(0, 3)
  const moreHref = b.projects[0]
    ? `/${lang}/du-an?loai=${b.projects[0]}`
    : `/${lang}/du-an`
  const others = getBuildingTypes(lang)

  return (
    <>
      <div id="top" />
      <SiteHeader
        locale={t.locale}
        nav={t.nav}
        company={t.company}
        ui={t.ui}
        activeHref={href}
        solid
      />
      <SideTabs t={t} />

      <main className="pt-[76px] xl:pt-[96px]">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className={cn(container, "py-3.5")}>
          <ol className="flex flex-wrap items-center gap-2 text-[12px] text-neutral-500">
            <li>
              <Link href={`/${lang}`} className="hover:text-brand">
                {c.home}
              </Link>
            </li>
            <li aria-hidden="true">—</li>
            <li>
              <Link href={`/${lang}#cong-trinh`} className="hover:text-brand">
                {c.parent}
              </Link>
            </li>
            <li aria-hidden="true">—</li>
            <li aria-current="page" className="text-brand">
              {b.name}
            </li>
          </ol>
        </nav>

        {/* Split hero: title + lead on a green panel, photo on the right */}
        <section className="grid lg:grid-cols-[42fr_58fr]">
          <div
            className={cn(
              insetLeft,
              "flex flex-col justify-center bg-linear-to-br from-brand to-[#0b6a4d] py-12 text-white lg:py-16"
            )}
          >
            <p className="font-en text-[12px] font-semibold tracking-[0.3em] text-white/70 uppercase">
              {b.en}
            </p>
            <h1 className="mt-2 text-[28px] leading-[1.35] font-bold tracking-wide sm:text-[34px]">
              {b.name}
            </h1>
            <p className="mt-6 max-w-[520px] text-[14px] leading-[2] font-medium text-white/95 sm:text-[15px]">
              {b.lead}
            </p>
          </div>
          <div className="relative aspect-[4/3] bg-neutral-200 sm:aspect-[16/9] lg:aspect-auto lg:min-h-[480px]">
            <Image
              src={b.image}
              alt=""
              fill
              priority
              sizes="(min-width: 1024px) 58vw, 100vw"
              className="object-cover"
            />
          </div>
        </section>

        {/* Example projects */}
        <section aria-labelledby="works-title" className="bg-brand-soft py-14 lg:py-20">
          <div className={container}>
            <h2
              id="works-title"
              className="text-[22px] leading-snug font-bold text-neutral-900 sm:text-[26px]"
            >
              {c.works(b.name)}
            </h2>
            {works.length ? (
              <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:mt-10 lg:grid-cols-3 lg:gap-7">
                {works.map((p) => (
                  <li key={p.id}>
                    <Link
                      href={`/${lang}/du-an/${p.id}`}
                      className="group flex h-full flex-col rounded-[4px] bg-white p-4 shadow-[0_1px_0_rgba(0,0,0,0.04)] transition-shadow hover:shadow-[0_10px_30px_rgba(0,0,0,0.08)] sm:p-5"
                    >
                      <ul className="flex flex-wrap gap-1.5">
                        {[p.category, ...p.tags.slice(0, 2)].map((tag) => (
                          <li
                            key={tag}
                            className="rounded-[2px] border border-neutral-300 px-2 py-0.5 text-[11px] text-neutral-600"
                          >
                            {tag}
                          </li>
                        ))}
                      </ul>
                      <h3 className="mt-2.5 mb-4 text-[16px] leading-snug font-bold text-neutral-900 transition-colors group-hover:text-brand sm:text-[17px]">
                        {p.name}
                      </h3>
                      <div className="relative mt-auto aspect-[4/3] overflow-hidden bg-neutral-200">
                        <Image
                          src={p.image}
                          alt=""
                          fill
                          sizes="(min-width: 1024px) 30vw, (min-width: 640px) 50vw, 100vw"
                          className="object-cover transition-transform duration-700 group-hover:scale-105"
                        />
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-8 rounded-[4px] bg-white p-8 text-[15px] text-neutral-600">
                {c.noWorks}
              </p>
            )}
            <div className="mt-8 lg:mt-10">
              <MoreLink href={moreHref}>
                {works.length ? c.viewMore : c.allProjects}
              </MoreLink>
            </div>
          </div>
        </section>

        {/* Editorial sections: heading + intro, then text-beside-photo blocks */}
        {b.sections.map((s, i) => (
          <section
            key={s.title}
            className={cn("py-16 lg:py-24", i % 2 === 0 ? "bg-[#f4f2ef]" : "bg-white")}
          >
            <div className={container}>
              <Reveal>
                <h2 className="text-[22px] leading-snug font-bold text-neutral-900 sm:text-[26px]">
                  {s.title}
                </h2>
                <p className="mt-5 max-w-4xl text-[15px] leading-[1.9] text-neutral-700">
                  {s.intro}
                </p>
              </Reveal>
              <div className="mt-10 lg:mt-12">
                {s.points.map((pt) => (
                  <Reveal
                    key={pt.title}
                    className="grid gap-6 border-t border-neutral-300 py-10 lg:grid-cols-2 lg:gap-16 lg:py-12"
                  >
                    <div>
                      <h3 className="text-[18px] leading-snug font-bold text-neutral-900 sm:text-[20px]">
                        {pt.title}
                      </h3>
                      <p className="mt-4 text-[15px] leading-[1.9] text-neutral-700">{pt.text}</p>
                    </div>
                    <div className="relative aspect-[16/9] overflow-hidden rounded-[4px] bg-neutral-200">
                      <Image
                        src={pt.image}
                        alt=""
                        fill
                        sizes="(min-width: 1024px) 45vw, 100vw"
                        className="object-cover"
                      />
                    </div>
                  </Reveal>
                ))}
              </div>
            </div>
          </section>
        ))}

        {/* Solutions banner */}
        <section className="bg-[#f4f2ef] py-14 lg:py-20">
          <div className={container}>
            <Link
              href={`/${lang}#giai-phap`}
              className="group grid overflow-hidden rounded-[4px] bg-brand text-white md:grid-cols-[3fr_2fr]"
            >
              <div className="px-6 py-8 sm:px-10 lg:py-10">
                <p className="text-[19px] leading-snug font-bold sm:text-[22px]">{c.banner.title}</p>
                <span className="mt-4 block h-px bg-white/30" />
                <p className="mt-4 text-[13px] leading-[1.8] text-white/90 sm:text-[14px]">
                  {c.banner.text}
                </p>
              </div>
              <div className="relative aspect-[16/9] md:aspect-auto">
                <Image
                  src="https://images.unsplash.com/photo-1517048676732-d65bc937f952?auto=format&fit=crop&w=900&q=80"
                  alt=""
                  fill
                  sizes="(min-width: 768px) 40vw, 100vw"
                  className="object-cover transition-transform duration-700 group-hover:scale-105"
                />
                <ArrowBox tone="white" className="absolute right-3 bottom-3 size-7" />
              </div>
            </Link>
          </div>
        </section>

        {/* Category list */}
        <section aria-labelledby="others-title" className="bg-brand py-14 text-white lg:py-20">
          <div className={container}>
            <h2 id="others-title" className="text-[22px] font-bold sm:text-[24px]">
              {c.others}
            </h2>
            <ul className="mt-6 grid gap-x-8 sm:grid-cols-2 lg:mt-8 lg:grid-cols-3">
              {others.map((o) => {
                const current = o.slug === slug
                return (
                  <li key={o.slug}>
                    <Link
                      href={`/${lang}/danh-muc/${o.slug}`}
                      aria-current={current ? "page" : undefined}
                      className={cn(
                        "group flex items-center justify-between gap-4 border-b border-white/25 py-5 text-[15px] font-bold transition-colors",
                        current ? "pointer-events-none text-white/45" : "hover:text-brand-lime"
                      )}
                    >
                      {o.name}
                      <span
                        aria-hidden="true"
                        className="pr-1 text-[13px] transition-transform group-hover:translate-x-1"
                      >
                        →
                      </span>
                    </Link>
                  </li>
                )
              })}
            </ul>
          </div>
        </section>

        <div className="pt-16">
          <ContactCta t={t} />
        </div>
      </main>

      <SiteFooter t={t} />
    </>
  )
}

function MoreLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="group inline-flex min-w-[280px] items-center justify-between gap-10 rounded-[2px] border border-neutral-300 bg-white px-5 py-4 text-[15px] font-bold text-neutral-800 transition-colors hover:border-brand hover:text-brand"
    >
      {children}
      <ArrowBox className="size-6" />
    </Link>
  )
}

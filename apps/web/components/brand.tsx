import Link from "next/link"

import { cn } from "@workspace/ui/lib/utils"

/** Wordmark letters T R A N E X (A without crossbar), cap height 14 → 72. */
const WORDMARK_LETTERS =
  // T
  "M0 14H101V33H65V72H37V33H0Z" +
  // R (bowl counter cut out with evenodd)
  "M105 14H152C166 14 172 23 172 34C172 43 167 50 159 53L176 72H154L139 55H128V72H105Z" +
  "M128 29H149C153 29 155 31.5 155 35C155 38.5 153 41 149 41H128Z" +
  // A
  "M178 72L208 14H237L267 72H244L222.5 30.4L201 72Z" +
  // N
  "M271 72V14H294L313 44V14H335V72H312L293 42V72Z" +
  // E
  "M341 14H402V29H364V36H398V50H364V57H402V72H341Z" +
  // X
  "M409 14H434L452.5 37L471 14H496L466 43L496 72H471L452.5 49L434 72H409L439 43Z"

export function Logo({
  variant = "dark",
  href = "/",
  className,
}: {
  variant?: "dark" | "light"
  href?: string
  className?: string
}) {
  const light = variant === "light"
  const fill = light ? "tranex-word-light" : "tranex-word"
  return (
    <Link
      href={href}
      aria-label="TRANEX Company Limited"
      className={cn("flex shrink-0 items-center", className)}
    >
      <svg
        viewBox="0 0 508 98"
        aria-hidden="true"
        className="h-10 w-auto xl:h-12"
      >
        <defs>
          <linearGradient id={fill} x1="0" y1="0" x2="0" y2="1">
            {light ? (
              <>
                <stop offset="0" stopColor="#ffffff" />
                <stop offset="1" stopColor="#e3f3e7" />
              </>
            ) : (
              <>
                <stop offset="0" stopColor="#1c7a37" />
                <stop offset="0.45" stopColor="#23913f" />
                <stop offset="1" stopColor="#0f5c2b" />
              </>
            )}
          </linearGradient>
          <linearGradient id="tranex-leaf" x1="0" y1="1" x2="1" y2="0">
            <stop offset="0" stopColor="#3ea845" />
            <stop offset="1" stopColor="#8cd14a" />
          </linearGradient>
        </defs>
        <path d={WORDMARK_LETTERS} fill={`url(#${fill})`} fillRule="evenodd" />
        {/* Lime triangle in place of the A's crossbar */}
        <path d="M222.5 48 240 72H205Z" fill="#7cc843" />
        {/* Leaf sprouting from the top-right of the X */}
        <path
          d="M464 37C465 20 480 9 506 8C504 26 490 38 470 39Z"
          fill="url(#tranex-leaf)"
        />
        <path
          d="M468 35C478 25 489 17 500 12"
          fill="none"
          stroke="#eaf8d8"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <text
          x="78.5"
          y="94.5"
          textLength="339"
          lengthAdjust="spacing"
          fontSize="17.5"
          fontWeight="500"
          fill={light ? "rgba(255,255,255,0.85)" : "#1d6b36"}
        >
          COMPANY LIMITED
        </text>
      </svg>
    </Link>
  )
}

export function FlagVN({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true" className={className}>
      <circle cx="10" cy="10" r="10" fill="#da251d" />
      <path
        d="m10 4.6 1.3 3.9h4.1l-3.3 2.4 1.3 3.9L10 12.4l-3.4 2.4 1.3-3.9-3.3-2.4h4.1z"
        fill="#ffcd00"
      />
    </svg>
  )
}

export function FlagJP({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true" className={className}>
      <circle cx="10" cy="10" r="9.5" fill="#fff" stroke="#d4d4d4" />
      <circle cx="10" cy="10" r="4.2" fill="#bc002d" />
    </svg>
  )
}

const socialPaths = {
  facebook: (
    <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
  ),
  youtube: (
    <>
      <path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17" />
      <path d="m10 15 5-3-5-3z" />
    </>
  ),
  linkedin: (
    <>
      <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
      <rect width="4" height="12" x="2" y="9" />
      <circle cx="4" cy="4" r="2" />
    </>
  ),
}

export function SocialIcon({
  name,
  className,
}: {
  name: keyof typeof socialPaths
  className?: string
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      {socialPaths[name]}
    </svg>
  )
}

/** Small uppercase label with a leading dash, used above section titles. */
export function Eyebrow({
  children,
  className,
}: {
  children: React.ReactNode
  className?: string
}) {
  return (
    <p
      className={cn(
        "flex items-center gap-2 font-en text-sm font-bold tracking-wide text-brand uppercase",
        className
      )}
    >
      <span className="h-0.5 w-4 rounded-full bg-brand" aria-hidden="true" />
      {children}
    </p>
  )
}

export const container = "mx-auto w-full max-w-[1400px] px-4 sm:px-6 lg:px-12"

/** Small solid square with an arrow — the site's signature link affordance. */
export function ArrowBox({
  className,
  tone = "brand",
}: {
  className?: string
  tone?: "brand" | "white" | "dark"
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "grid size-[26px] shrink-0 place-items-center rounded-[3px] transition-transform group-hover:translate-x-0.5",
        tone === "brand" && "bg-brand text-white",
        tone === "white" && "bg-white text-brand",
        tone === "dark" && "bg-brand-deep text-white",
        className
      )}
    >
      <svg viewBox="0 0 16 16" className="size-3.5" fill="none">
        <path
          d="M3 8h9M8.5 4.5 12 8l-3.5 3.5"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  )
}

/** Section title with a short dark underline, as on Japanese corporate sites. */
export function SectionHeading({
  title,
  sub,
  id,
  className,
}: {
  title: string
  sub?: string
  id?: string
  className?: string
}) {
  return (
    <div className={className}>
      <h2
        id={id}
        className="inline-block border-b-2 border-brand-dark pb-2 text-[26px] leading-[1.4] font-bold tracking-wide text-brand-dark sm:text-[32px]"
      >
        {title}
      </h2>
      {sub && <p className="mt-3 text-base text-neutral-600">{sub}</p>}
    </div>
  )
}

/** Renders text lines separated by <br />. */
export function Lines({ lines }: { lines: string[] }) {
  return lines.map((line, i) => (
    <span key={line}>
      {i > 0 && <br />}
      {line}
    </span>
  ))
}

/** Small outlined tag used on news / story cards. */
export function Tag({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-block rounded-[2px] border border-brand/60 px-2 py-0.5 text-[12.5px] leading-tight font-medium text-brand">
      {children}
    </span>
  )
}

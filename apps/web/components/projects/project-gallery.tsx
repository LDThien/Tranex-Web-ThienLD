"use client"

import { ChevronLeft, ChevronRight } from "lucide-react"
import Image from "next/image"
import { useRef, useState } from "react"

import { cn } from "@workspace/ui/lib/utils"

/**
 * Project photos: a sideways-scrolling strip (swipe, trackpad, arrow buttons
 * or ←/→ keys), a counter and a row of thumbnails to jump to a photo.
 */
export function ProjectGallery({
  images,
  alt,
  labels,
  className,
}: {
  images: { src: string; thumb: string }[]
  /** Base alt text; photos after the first get "(2/5)" appended. */
  alt: string
  labels: { prev: string; next: string; photo: string }
  className?: string
}) {
  const trackRef = useRef<HTMLDivElement>(null)
  const thumbsRef = useRef<HTMLDivElement>(null)
  const [index, setIndex] = useState(0)
  const n = images.length

  const goTo = (i: number) => {
    const track = trackRef.current
    if (!track) return
    const next = Math.max(0, Math.min(n - 1, i))
    track.scrollTo({ left: next * track.clientWidth, behavior: "smooth" })
  }

  const onScroll = () => {
    const track = trackRef.current
    if (!track || !track.clientWidth) return
    const i = Math.round(track.scrollLeft / track.clientWidth)
    if (i !== index) {
      setIndex(i)
      // keep the active thumbnail in view
      const thumb = thumbsRef.current?.children[i] as HTMLElement | undefined
      thumb?.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "smooth" })
    }
  }

  return (
    <div className={cn("flex min-w-0 flex-col gap-3", className)}>
      <div className="group relative min-h-[260px] flex-1 overflow-hidden rounded-[10px] bg-neutral-100 max-lg:aspect-[4/3]">
        <div
          ref={trackRef}
          onScroll={onScroll}
          tabIndex={0}
          aria-roledescription="carousel"
          aria-label={alt}
          onKeyDown={(e) => {
            if (e.key === "ArrowRight") {
              e.preventDefault()
              goTo(index + 1)
            } else if (e.key === "ArrowLeft") {
              e.preventDefault()
              goTo(index - 1)
            }
          }}
          className="absolute inset-0 flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain outline-none [scrollbar-width:none] focus-visible:ring-3 focus-visible:ring-brand/60 [&::-webkit-scrollbar]:hidden"
        >
          {images.map((img, i) => (
            <div
              key={img.src}
              role="group"
              aria-roledescription="slide"
              aria-label={`${labels.photo} ${i + 1}/${n}`}
              className="relative h-full w-full shrink-0 snap-start"
            >
              <Image
                src={img.src}
                alt={i === 0 ? alt : `${alt} (${i + 1}/${n})`}
                fill
                sizes="(min-width: 1024px) 50vw, 100vw"
                className="object-cover"
              />
            </div>
          ))}
        </div>

        {n > 1 && (
          <>
            {(
              [
                { dir: -1, label: labels.prev, icon: ChevronLeft, side: "left-3", hidden: index === 0 },
                { dir: 1, label: labels.next, icon: ChevronRight, side: "right-3", hidden: index === n - 1 },
              ] as const
            ).map((b) => (
              <button
                key={b.dir}
                type="button"
                onClick={() => goTo(index + b.dir)}
                aria-label={b.label}
                disabled={b.hidden}
                className={cn(
                  "absolute top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-neutral-800 shadow-lg ring-1 ring-black/5 backdrop-blur transition hover:bg-white hover:text-brand disabled:pointer-events-none disabled:opacity-0",
                  b.side
                )}
              >
                <b.icon className="size-5" aria-hidden="true" />
              </button>
            ))}
            <span className="pointer-events-none absolute right-3 bottom-3 rounded-full bg-black/55 px-3 py-1 font-en text-[12px] font-semibold text-white tabular-nums backdrop-blur">
              {index + 1} / {n}
            </span>
          </>
        )}
      </div>

      {n > 1 && (
        <div
          ref={thumbsRef}
          className="flex shrink-0 gap-2.5 overflow-x-auto p-1 [scrollbar-width:thin]"
        >
          {images.map((img, i) => (
            <button
              key={img.thumb}
              type="button"
              onClick={() => goTo(i)}
              aria-label={`${labels.photo} ${i + 1}`}
              aria-current={i === index}
              className={cn(
                "relative h-16 w-24 shrink-0 overflow-hidden rounded-[6px] bg-neutral-100 transition sm:h-[72px] sm:w-[108px]",
                i === index
                  ? "ring-3 ring-brand ring-offset-2"
                  : "opacity-70 hover:opacity-100"
              )}
            >
              <Image src={img.thumb} alt="" fill sizes="108px" className="object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

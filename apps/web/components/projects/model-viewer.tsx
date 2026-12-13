"use client"

import {
  Box,
  ChevronDown,
  Footprints,
  Layers,
  Map as MapIcon,
  Minus,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  X,
} from "lucide-react"
import { useEffect, useRef, useState } from "react"

import { cn } from "@workspace/ui/lib/utils"

import type { Info, Layer, modelText } from "@/lib/house-model"

export type ModelText = ReturnType<typeof modelText>
export type Selected = { info: Info; layer: Layer } | null
export type ViewerApi = {
  setLayer: (layer: Layer, visible: boolean) => void
  setXray: (on: boolean) => void
  reset: () => void
  clear: () => void
  /** Floor plan of storey `i` (index into MountResult.storeys), or null for 3D. */
  setView?: (storey: number | null) => void
  /** Walk mode on storey `i`: shows its plan to pick where to stand. */
  setWalk?: (storey: number) => void
  /** Touch stick while walking, -1..1 (y forward). */
  setStick?: (x: number, y: number) => void
  /** Walk mode zoom: 1 = in, -1 = out. */
  zoom?: (dir: 1 | -1) => void
}
export type WalkState = { state: "place" | "walk"; storey: number }

/** Where the walk-mode minimap is drawn (CSS px from the bottom-left). */
export const MINIMAP = { left: 12, bottom: 52, width: 220, height: 150 }
/** The minimap needs room and a mouse; touch screens get the stick instead. */
export const minimapFits = (width: number) =>
  width >= 768 && window.matchMedia("(pointer: fine)").matches
export type ViewerStorey = { name: string; elevation: number }
export type MountResult = {
  dispose: () => void
  api: ViewerApi
  /** Components per layer, when only known once the model has loaded. */
  counts?: Record<Layer, number>
  /** Storeys, lowest first; when given, the viewer offers floor plans. */
  storeys?: ViewerStorey[]
}
/** Builds the three.js scene inside `host`. Must be stable (useCallback). */
export type Mount = (
  host: HTMLElement,
  onSelect: (s: Selected) => void,
  onProgress: (fraction: number) => void,
  onWalk: (w: WalkState) => void
) => Promise<MountResult>

export const LAYERS: Layer[] = ["arch", "struct", "mep"]
export const LAYER_COLOR: Record<Layer, string> = {
  arch: "#d99a2b",
  struct: "#7c8a96",
  mep: "#2b78e4",
}

const ZERO: Record<Layer, number> = { arch: 0, struct: 0, mep: 0 }

/**
 * Shared chrome of the 3D viewers: canvas host, loading/error state, the
 * control panel (layer toggles, x-ray, reset) and the component info card.
 * The scene itself comes from `mount`.
 */
export function ModelViewer({
  txt,
  mount,
  counts: knownCounts,
  errorText,
}: {
  txt: ModelText
  mount: Mount
  counts?: Record<Layer, number>
  errorText?: string
}) {
  const hostRef = useRef<HTMLDivElement>(null)
  const apiRef = useRef<ViewerApi | null>(null)
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading")
  const [progress, setProgress] = useState<number | null>(null)
  const [loadedCounts, setLoadedCounts] = useState<Record<Layer, number>>()
  const [visible, setVisible] = useState<Record<Layer, boolean>>({
    arch: true,
    struct: true,
    mep: true,
  })
  const [xray, setXray] = useState(false)
  const [selected, setSelected] = useState<Selected>(null)
  const [storeys, setStoreys] = useState<ViewerStorey[]>([])
  const [mode, setMode] = useState<"3d" | "plan" | "walk">("3d")
  /** Storey shown in plan / walk mode. */
  const [storey, setStorey] = useState(0)
  const [walkState, setWalkState] = useState<WalkState["state"]>("place")
  const [touch, setTouch] = useState(false)
  const [miniFits, setMiniFits] = useState(false)
  /** Walk mode: mouse captured (pointer lock), so moving it looks around. */
  const [locked, setLocked] = useState(false)
  useEffect(() => {
    const onLock = () =>
      setLocked(
        !!document.pointerLockElement &&
          !!hostRef.current?.contains(document.pointerLockElement)
      )
    document.addEventListener("pointerlockchange", onLock)
    return () => document.removeEventListener("pointerlockchange", onLock)
  }, [])
  useEffect(() => {
    setTouch(window.matchMedia("(pointer: coarse)").matches)
    const host = hostRef.current
    if (!host) return
    const check = () => setMiniFits(minimapFits(host.clientWidth))
    check()
    const ro = new ResizeObserver(check)
    ro.observe(host)
    return () => ro.disconnect()
  }, [])
  /** Control panel (layers + info) visibility, toggled by the tab bar. */
  const [panelOpen, setPanelOpen] = useState(true)
  // Phones: start collapsed so the model is not covered.
  useEffect(() => {
    if (window.matchMedia("(max-width: 767px)").matches) setPanelOpen(false)
  }, [])
  const counts = knownCounts ?? loadedCounts ?? ZERO

  useEffect(() => {
    const host = hostRef.current
    if (!host) return
    let disposed = false
    let cleanup = () => {}
    setStatus("loading")
    setProgress(null)
    setSelected(null)
    mount(
      host,
      (sel) => {
        setSelected(sel)
        // picking a component re-opens the panel so its info is visible
        if (sel) setPanelOpen(true)
      },
      (p) => {
        if (!disposed) setProgress(p)
      },
      (w) => {
        if (disposed) return
        setWalkState(w.state)
        setStorey(w.storey)
      }
    )
      .then((res) => {
        if (disposed) return res.dispose()
        cleanup = res.dispose
        apiRef.current = res.api
        setLoadedCounts(res.counts)
        setVisible({ arch: true, struct: true, mep: true })
        setXray(false)
        setStoreys(res.storeys ?? [])
        setMode("3d")
        setStatus("ready")
      })
      .catch((err) => {
        console.error(err)
        if (!disposed) setStatus("error")
      })
    return () => {
      disposed = true
      cleanup()
      apiRef.current = null
    }
  }, [mount])

  // Ground floor first: the lowest storey at or above ±0.00.
  const firstPlan = Math.max(
    0,
    storeys.findIndex((s) => s.elevation >= -0.2)
  )
  const go = (next: "3d" | "plan" | "walk", at = mode === "3d" ? firstPlan : storey) => {
    const api = apiRef.current
    if (!api?.setView) return
    if (next !== "3d" && xray) {
      setXray(false)
      api.setXray(false)
    }
    setMode(next)
    setStorey(at)
    if (next === "3d") api.setView(null)
    else if (next === "plan") api.setView(at)
    else {
      setWalkState("place")
      api.setWalk?.(at)
    }
  }
  const walking = mode === "walk" && walkState === "walk"

  const toggleLayer = (layer: Layer) => {
    const next = !visible[layer]
    setVisible((v) => ({ ...v, [layer]: next }))
    apiRef.current?.setLayer(layer, next)
    if (!next && selected?.layer === layer) {
      apiRef.current?.clear()
    }
  }

  return (
    <div className="relative h-[520px] overflow-hidden rounded-[8px] border border-neutral-200 bg-[linear-gradient(180deg,#cfe3f3_0%,#eef4f8_55%,#f4f6f3_100%)] md:h-[clamp(480px,calc(100svh-150px),720px)]">
      <div
        ref={hostRef}
        role="img"
        aria-label={txt.canvasLabel}
        className="absolute inset-0 [&>canvas]:block [&>canvas]:h-full [&>canvas]:w-full"
      />

      {status !== "ready" && (
        <div className="absolute inset-0 grid place-items-center px-6 text-center text-[15px] font-bold text-neutral-600">
          {status === "loading" ? (
            <span className="flex items-center gap-3">
              <span className="size-5 animate-spin rounded-full border-2 border-brand border-t-transparent" />
              {txt.loading}
              {progress !== null && (
                <span className="font-en tabular-nums">
                  {Math.round(progress * 100)}%
                </span>
              )}
            </span>
          ) : (
            (errorText ?? txt.error)
          )}
        </div>
      )}

      {/* View switcher (top-left): 3D model / floor plan / walk + storeys */}
      {status === "ready" && storeys.length > 0 && (
        <div className="absolute top-3 left-3 flex max-w-[calc(100%-260px)] flex-col items-start gap-2 sm:top-4 sm:left-4">
          <div
            role="group"
            aria-label={txt.views}
            className="flex flex-wrap rounded-[6px] bg-white/95 p-1 shadow-lg ring-1 ring-black/5 backdrop-blur"
          >
            {(
              [
                { key: "3d", label: txt.view3d, icon: Box },
                { key: "plan", label: txt.viewPlan, icon: MapIcon },
                { key: "walk", label: txt.viewWalk, icon: Footprints },
              ] as const
            ).map((b) => (
              <button
                key={b.key}
                type="button"
                aria-pressed={mode === b.key}
                onClick={() => go(b.key)}
                className={cn(
                  "flex items-center gap-1.5 rounded-[4px] px-3 py-1.5 text-[13px] font-bold transition-colors",
                  mode === b.key
                    ? "bg-brand-dark text-white"
                    : "text-neutral-700 hover:text-brand"
                )}
              >
                <b.icon className="size-3.5" aria-hidden="true" />
                {b.label}
              </button>
            ))}
          </div>
          {mode !== "3d" && (
            <div className="rounded-[6px] bg-white/95 p-1.5 shadow-lg ring-1 ring-black/5 backdrop-blur">
              <p className="px-2 pt-0.5 pb-1 text-[11px] font-bold tracking-wide text-neutral-500 uppercase">
                {txt.storeys}
              </p>
              <ul className="space-y-0.5">
                {storeys
                  .map((s, i) => ({ ...s, i }))
                  .reverse()
                  .map((s) => (
                    <li key={s.i}>
                      <button
                        type="button"
                        data-storey={s.i}
                        aria-current={storey === s.i}
                        onClick={() => go(mode, s.i)}
                        className={cn(
                          "flex w-full items-center justify-between gap-4 rounded-[4px] px-2 py-1 text-left text-[13px] font-bold transition-colors",
                          storey === s.i
                            ? "bg-brand/10 text-brand"
                            : "text-neutral-700 hover:bg-neutral-100"
                        )}
                      >
                        {s.name}
                        <span className="font-en text-[11px] font-semibold text-neutral-500 tabular-nums">
                          {(s.elevation >= 0 ? "+" : "") + s.elevation.toFixed(2)}
                        </span>
                      </button>
                    </li>
                  ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* Walk mode: minimap frame (the scene draws the map inside it) */}
      {walking && miniFits && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute rounded-[3px] shadow-lg ring-2 ring-white"
          style={{
            left: MINIMAP.left,
            bottom: MINIMAP.bottom,
            width: MINIMAP.width,
            height: MINIMAP.height,
          }}
        >
          <span className="absolute top-1.5 left-1.5 rounded-[2px] bg-brand-dark/85 px-1.5 py-0.5 text-[10px] font-bold text-white">
            {txt.minimap}
          </span>
        </div>
      )}
      {/* Walk mode: aiming cross while the mouse is captured */}
      {walking && locked && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-1/2 size-5 -translate-x-1/2 -translate-y-1/2 before:absolute before:top-1/2 before:left-0 before:h-0.5 before:w-full before:-translate-y-1/2 before:bg-white before:shadow-[0_0_2px_rgba(0,0,0,0.8)] after:absolute after:top-0 after:left-1/2 after:h-full after:w-0.5 after:-translate-x-1/2 after:bg-white after:shadow-[0_0_2px_rgba(0,0,0,0.8)]"
        />
      )}
      {walking && (
        <div className="absolute right-3 bottom-3 flex flex-col overflow-hidden rounded-[6px] bg-white/95 shadow-lg ring-1 ring-black/5 backdrop-blur sm:right-4 sm:bottom-4">
          {(
            [
              { dir: 1, label: txt.zoomIn, icon: Plus },
              { dir: -1, label: txt.zoomOut, icon: Minus },
            ] as const
          ).map((z) => (
            <button
              key={z.dir}
              type="button"
              onClick={() => apiRef.current?.zoom?.(z.dir)}
              aria-label={z.label}
              title={z.label}
              className="grid size-9 place-items-center text-neutral-700 transition-colors not-last:border-b not-last:border-neutral-200 hover:text-brand"
            >
              <z.icon className="size-4" aria-hidden="true" />
            </button>
          ))}
        </div>
      )}
      {walking && touch && (
        <Stick
          label={txt.stick}
          onChange={(x, y) => apiRef.current?.setStick?.(x, y)}
        />
      )}

      {/* Control column (top-right): a tab bar that shows/hides the layer
          panel and the component info card */}
      <div className="pointer-events-none absolute top-3 right-3 bottom-3 flex w-[230px] flex-col items-end gap-2.5 sm:top-4 sm:right-4 sm:bottom-4 sm:w-[270px] lg:w-[290px] [&>*]:pointer-events-auto">
        <button
          type="button"
          onClick={() => setPanelOpen((o) => !o)}
          aria-expanded={panelOpen}
          aria-controls="bim-panel"
          aria-label={panelOpen ? txt.hidePanel : txt.showPanel}
          className={cn(
            "flex shrink-0 items-center gap-2.5 rounded-[6px] px-4 py-2.5 text-[14px] font-bold shadow-lg ring-1 ring-black/5 transition-colors",
            panelOpen
              ? "w-full bg-brand-dark text-white hover:bg-brand"
              : "bg-white/95 text-neutral-800 backdrop-blur hover:text-brand"
          )}
        >
          <SlidersHorizontal
            className={cn(
              "size-4",
              panelOpen ? "text-brand-lime" : "text-brand"
            )}
            aria-hidden="true"
          />
          <span className="flex-1 text-left">{txt.panelToggle}</span>
          <ChevronDown
            className={cn(
              "size-4 transition-transform duration-300",
              panelOpen && "rotate-180"
            )}
            aria-hidden="true"
          />
        </button>

        <div
          id="bim-panel"
          hidden={!panelOpen}
          className="flex min-h-0 w-full flex-col gap-2.5 [&:not([hidden])]:animate-in [&:not([hidden])]:fade-in-0 [&:not([hidden])]:slide-in-from-top-1"
        >
          <div className="shrink-0 rounded-[6px] bg-white/95 p-4 shadow-lg ring-1 ring-black/5 backdrop-blur">
            <p className="flex items-center gap-2 text-[14px] font-bold text-neutral-800">
              <Layers className="size-4 text-brand" aria-hidden="true" />
              {txt.panelTitle}
            </p>
            <ul className="mt-2.5 space-y-0.5">
              {LAYERS.map((layer) => (
                <li key={layer}>
                  <label className="flex cursor-pointer items-center gap-3 rounded-[4px] px-2 py-1 hover:bg-neutral-100">
                    <input
                      type="checkbox"
                      checked={visible[layer]}
                      onChange={() => toggleLayer(layer)}
                      disabled={status !== "ready"}
                      className="size-4 accent-[#138a4c]"
                    />
                    <span
                      className="size-3 shrink-0 rounded-[2px]"
                      style={{ background: LAYER_COLOR[layer] }}
                      aria-hidden="true"
                    />
                    <span className="flex-1 text-[14px] font-bold text-neutral-800">
                      {txt.layers[layer]}
                    </span>
                    <span className="font-en text-[12px] text-neutral-500">
                      {counts[layer]}
                    </span>
                  </label>
                </li>
              ))}
            </ul>
            <div className="mt-2.5 space-y-2 border-t border-neutral-200 pt-2.5">
              <label
                className={cn(
                  "flex cursor-pointer items-center gap-3 px-2 text-[13px] font-bold text-neutral-700",
                  mode !== "3d" && "hidden"
                )}
              >
                <input
                  type="checkbox"
                  checked={xray}
                  disabled={status !== "ready"}
                  onChange={(e) => {
                    setXray(e.target.checked)
                    apiRef.current?.setXray(e.target.checked)
                  }}
                  className="size-4 accent-[#138a4c]"
                />
                {txt.xray}
              </label>
              <button
                type="button"
                onClick={() => apiRef.current?.reset()}
                disabled={status !== "ready"}
                className="flex w-full items-center justify-center gap-2 rounded-[4px] border border-neutral-300 py-2 text-[13px] font-bold text-neutral-700 transition-colors hover:border-brand hover:text-brand disabled:opacity-50"
              >
                <RotateCcw className="size-3.5" aria-hidden="true" />
                {txt.reset}
              </button>
            </div>
          </div>

          {/* Component info (only while a component is selected) */}
          <div
            className={cn(
              "min-h-0 w-full shrink overflow-y-auto overscroll-contain rounded-[6px] bg-white/95 p-4 shadow-lg ring-1 ring-black/5 backdrop-blur",
              !selected && "hidden"
            )}
            aria-live="polite"
          >
            {selected && (
              <>
                <div className="flex items-start justify-between gap-2">
                  <span
                    className="rounded-[3px] px-2 py-0.5 text-[11px] font-bold text-white"
                    style={{ background: LAYER_COLOR[selected.layer] }}
                  >
                    {txt.layers[selected.layer]}
                  </span>
                  <button
                    type="button"
                    onClick={() => apiRef.current?.clear()}
                    aria-label={txt.close}
                    className="-m-1 grid size-6 place-items-center rounded-full text-neutral-500 hover:bg-neutral-100 hover:text-neutral-800"
                  >
                    <X className="size-4" />
                  </button>
                </div>
                <p className="mt-2 text-[16px] leading-snug font-bold [overflow-wrap:anywhere] text-neutral-900">
                  {selected.info.name}
                </p>
                <dl className="mt-2 space-y-1 text-[13px] leading-snug">
                  <Row label={txt.fields.size} value={selected.info.size} />
                  <Row
                    label={txt.fields.material}
                    value={selected.info.material}
                  />
                  {selected.info.spec && (
                    <Row label={txt.fields.spec} value={selected.info.spec} />
                  )}
                  {selected.info.location && (
                    <Row
                      label={txt.fields.location}
                      value={selected.info.location}
                    />
                  )}
                </dl>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Hint */}
      <p
        className={cn(
          "pointer-events-none absolute bottom-3 left-3 rounded-full bg-black/55 px-4 py-1.5 text-[12px] font-bold text-white backdrop-blur",
          mode === "walk" && walkState === "place"
            ? "max-w-[calc(100%-24px)] bg-brand-dark/90 md:max-w-[calc(100%-310px)]"
            : "hidden max-w-[calc(100%-310px)] md:block",
          walking && touch && "md:hidden"
        )}
      >
        {mode === "3d"
          ? txt.hint
          : mode === "plan"
            ? txt.planHint
            : walkState === "place"
              ? txt.walkPlace
              : locked
                ? txt.walkLockedHint
                : txt.walkHint}
      </p>
    </div>
  )
}

/** Touch joystick for walk mode: drag the knob, release to stop. */
function Stick({
  label,
  onChange,
}: {
  label: string
  onChange: (x: number, y: number) => void
}) {
  const [knob, setKnob] = useState({ x: 0, y: 0 })
  const R = 40
  const move = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    let x = e.clientX - (r.left + r.width / 2)
    let y = e.clientY - (r.top + r.height / 2)
    const d = Math.hypot(x, y)
    if (d > R) {
      x = (x / d) * R
      y = (y / d) * R
    }
    setKnob({ x, y })
    onChange(x / R, -y / R)
  }
  const end = () => {
    setKnob({ x: 0, y: 0 })
    onChange(0, 0)
  }
  return (
    <div
      role="presentation"
      aria-label={label}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId)
        move(e)
      }}
      onPointerMove={(e) => e.buttons && move(e)}
      onPointerUp={end}
      onPointerCancel={end}
      className="absolute bottom-4 left-4 grid size-28 touch-none place-items-center rounded-full bg-black/25 ring-2 ring-white/70 backdrop-blur-sm select-none"
    >
      <span
        className="size-12 rounded-full bg-white/90 shadow-lg"
        style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}
      />
    </div>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid grid-cols-[76px_1fr] gap-2">
      <dt className="pt-px text-[11px] font-bold tracking-wide text-neutral-500 uppercase">
        {label}
      </dt>
      <dd className="text-neutral-800">{value}</dd>
    </div>
  )
}

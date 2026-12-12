"use client"

import {
  ChevronDown,
  Layers,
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
}
export type MountResult = {
  dispose: () => void
  api: ViewerApi
  /** Components per layer, when only known once the model has loaded. */
  counts?: Record<Layer, number>
}
/** Builds the three.js scene inside `host`. Must be stable (useCallback). */
export type Mount = (
  host: HTMLElement,
  onSelect: (s: Selected) => void,
  onProgress: (fraction: number) => void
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
      }
    )
      .then((res) => {
        if (disposed) return res.dispose()
        cleanup = res.dispose
        apiRef.current = res.api
        setLoadedCounts(res.counts)
        setVisible({ arch: true, struct: true, mep: true })
        setXray(false)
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
              <label className="flex cursor-pointer items-center gap-3 px-2 text-[13px] font-bold text-neutral-700">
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
                <p className="mt-2 text-[16px] leading-snug font-bold text-neutral-900">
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
      <p className="pointer-events-none absolute bottom-3 left-3 hidden max-w-[calc(100%-310px)] rounded-full bg-black/55 px-4 py-1.5 text-[12px] font-bold text-white backdrop-blur md:block">
        {txt.hint}
      </p>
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

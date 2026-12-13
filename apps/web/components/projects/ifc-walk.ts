/**
 * First-person "walk" through an IFC model: eye-level camera, keyboard and
 * drag-to-look controls, a virtual stick for touch, and simple collision —
 * rays at knee and chest height stop you at walls, a ray down keeps your
 * feet on the floor (small rises such as stair treads are climbed).
 */
import type * as THREE_NS from "three"

type Three = typeof THREE_NS

/** Eye height above the floor, metres. */
const EYE = 1.6
/** Distance kept from walls. */
const BODY = 0.28
/** Highest rise stepped onto (a stair tread is ~0.17). */
const STEP_UP = 0.45
const WALK_SPEED = 1.5
const RUN_SPEED = 3.6
/** Turn speed for the arrow keys, rad/s. */
const TURN_SPEED = 1.9
const LOOK_SPEED = 0.0035
/** Field of view: default and zoom limits, degrees. */
const FOV = 70
const FOV_MIN = 20
const FOV_MAX = 95

const KEYS = new Set([
  "w", "a", "s", "d", "q", "e", "shift",
  "arrowup", "arrowdown", "arrowleft", "arrowright",
])

export type Walker = {
  camera: THREE_NS.PerspectiveCamera
  /** Floor point under the viewer. */
  feet: THREE_NS.Vector3
  /** Heading: 0 looks towards -Z (north), positive turns left. */
  yaw: () => number
  enabled: boolean
  /** Stand on a floor point, facing `towards` or else the most open way. */
  place: (at: THREE_NS.Vector3, towards?: THREE_NS.Vector3) => void
  /** Advance one frame; returns true when the view changed. */
  step: (dt: number) => boolean
  /** Look around by a pointer drag of (dx, dy) pixels. */
  look: (dx: number, dy: number) => void
  /** Zoom by a wheel delta (positive = out); narrows / widens the view. */
  zoom: (delta: number) => void
  /** Virtual stick, -1..1 on each axis (y forward). */
  setStick: (x: number, y: number) => void
  dispose: () => void
}

export function createWalker(
  THREE: Three,
  canvas: HTMLElement,
  opts: {
    /** Meshes that block movement and carry the floor. */
    obstacles: THREE_NS.Object3D[]
    /** Whether an obstacle is currently drawn (hidden layers do not block). */
    isShown: (o: THREE_NS.Object3D) => boolean
    far: number
  }
): Walker {
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.05, opts.far)
  camera.rotation.order = "YXZ"
  const feet = new THREE.Vector3()
  let yaw = 0
  let pitch = 0
  const keys = new Set<string>()
  const stick = { x: 0, y: 0 }

  const ray = new THREE.Raycaster()
  const origin = new THREE.Vector3()
  const dir = new THREE.Vector3()
  const DOWN = new THREE.Vector3(0, -1, 0)
  const firstHit = (from: THREE_NS.Vector3, to: THREE_NS.Vector3, far: number) => {
    ray.set(from, to)
    ray.far = far
    return ray
      .intersectObjects(opts.obstacles, false)
      .find((h) => opts.isShown(h.object))
  }

  const blocked = (dx: number, dz: number) => {
    const len = Math.hypot(dx, dz)
    if (!len) return false
    dir.set(dx / len, 0, dz / len)
    for (const h of [STEP_UP + 0.05, 1.3]) {
      origin.copy(feet)
      origin.y += h
      if (firstHit(origin, dir, len + BODY)) return true
    }
    return false
  }

  /** Follow the floor: climb small rises at once, ease down drops. */
  const settle = (dt: number | null) => {
    origin.copy(feet)
    origin.y += STEP_UP
    const hit = firstHit(origin, DOWN, STEP_UP + 4)
    if (!hit) return
    const y = hit.point.y
    if (dt === null || y > feet.y) feet.y = y
    else feet.y += (y - feet.y) * Math.min(1, dt * 10)
  }

  const apply = () => {
    camera.position.set(feet.x, feet.y + EYE, feet.z)
    camera.rotation.set(pitch, yaw, 0)
  }

  const walker: Walker = {
    camera,
    feet,
    yaw: () => yaw,
    enabled: false,
    place(at, towards) {
      feet.copy(at)
      pitch = 0
      camera.fov = FOV
      camera.updateProjectionMatrix()
      settle(null)
      if (towards) {
        const dx = towards.x - at.x
        const dz = towards.z - at.z
        if (Math.hypot(dx, dz) > 0.5) yaw = Math.atan2(-dx, -dz)
      } else {
        // look down the longest clear line of sight (16 directions, chest height)
        let best = -1
        origin.copy(feet)
        origin.y += 1.3
        for (let i = 0; i < 16; i++) {
          const a = (i / 16) * Math.PI * 2
          dir.set(-Math.sin(a), 0, -Math.cos(a))
          const d = firstHit(origin, dir, 30)?.distance ?? 30
          if (d > best) {
            best = d
            yaw = a
          }
        }
      }
      apply()
    },
    step(dt) {
      if (!walker.enabled) {
        keys.clear()
        return false
      }
      const k = (key: string) => (keys.has(key) ? 1 : 0)
      const fwd = k("w") + k("arrowup") - k("s") - k("arrowdown") + stick.y
      const side = k("d") - k("a") + stick.x
      const turn = k("arrowleft") + k("q") - k("arrowright") - k("e")
      if (!fwd && !side && !turn) return false
      yaw += turn * TURN_SPEED * dt
      if (fwd || side) {
        // forward (-sin, -cos), right (cos, -sin)
        let mx = -Math.sin(yaw) * fwd + Math.cos(yaw) * side
        let mz = -Math.cos(yaw) * fwd - Math.sin(yaw) * side
        const m = Math.hypot(mx, mz)
        if (m > 1) {
          mx /= m
          mz /= m
        }
        const speed = (keys.has("shift") ? RUN_SPEED : WALK_SPEED) * dt
        mx *= speed
        mz *= speed
        // each axis on its own, so you slide along a wall instead of sticking
        if (!blocked(mx, 0)) feet.x += mx
        if (!blocked(0, mz)) feet.z += mz
        settle(dt)
      }
      apply()
      return true
    },
    look(dx, dy) {
      // finer when zoomed in, so aiming stays steady
      const k = LOOK_SPEED * (camera.fov / FOV)
      yaw -= dx * k
      pitch = Math.max(-1.3, Math.min(1.3, pitch - dy * k))
      apply()
    },
    zoom(delta) {
      camera.fov = Math.max(FOV_MIN, Math.min(FOV_MAX, camera.fov * Math.exp(delta * 0.0012)))
      camera.updateProjectionMatrix()
    },
    setStick(x, y) {
      stick.x = x
      stick.y = y
    },
    dispose() {
      canvas.removeEventListener("keydown", onKey)
      canvas.removeEventListener("keyup", onKey)
      canvas.removeEventListener("blur", onBlur)
    },
  }

  const onKey = (e: KeyboardEvent) => {
    if (!walker.enabled) return
    const key = e.key.toLowerCase()
    if (!KEYS.has(key)) return
    e.preventDefault()
    if (e.type === "keydown") keys.add(key)
    else keys.delete(key)
  }
  const onBlur = () => keys.clear()
  canvas.addEventListener("keydown", onKey)
  canvas.addEventListener("keyup", onKey)
  canvas.addEventListener("blur", onBlur)

  return walker
}

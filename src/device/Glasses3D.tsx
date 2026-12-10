/**
 * The 3D view.
 *
 * The scene is built once and never rebuilt. React state changes are pushed into a
 * ref that the render loop reads, so a battery tick at 60x does not tear down a
 * WebGL context sixty times a second.
 *
 * The LEDs are the point of this view. They are real emissive meshes with real
 * point lights, driven by ledIntensity() -- the same curves device.css uses for the
 * SVG -- so the light they throw onto the frame is the light the spec describes.
 */

import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { LED_RGB } from '../data/led'
import type { LedState } from '../data/led'
import { ledIntensity } from '../data/ledCurve'
import { resolveLed } from '../sim/ledResolver'
import { useSim } from '../sim/store'
import type { LedPair } from '../sim/ledResolver'
import type { GlassesModel, LedFixture } from './glassesModel'

type Tint = 'CLEAR' | 'MID' | 'DARK'
type Source = 'loading' | 'glb' | 'procedural'

/**
 * How hard a fully-on LED drives the render.
 *
 * Deliberately restrained. These are 3mm indicators on a pair of glasses, not
 * headlamps, and a blown-out emitter destroys the thing the view exists to show:
 * you stop being able to read the animation curve, because everything above about
 * 40% intensity clips to the same white. Keeping the ceiling low means Breathe
 * Slow and Breathe Fast stay distinguishable by eye.
 */
const LED_GAIN = { emissive: 1.6, light: 5.5, glow: 0.42, spill: 0.5 }

interface LedRuntime {
  state: LedState
  startedAt: number
}

export function Glasses3D() {
  const mountRef = useRef<HTMLDivElement>(null)
  const [autoRotate, setAutoRotate] = useState(true)
  const [tint, setTint] = useState<Tint>('CLEAR')
  const [source, setSource] = useState<Source>('loading')
  const autoRef = useRef(autoRotate)
  const tintRef = useRef(tint)
  const resetRef = useRef<() => void>(() => {})

  autoRef.current = autoRotate
  tintRef.current = tint

  useEffect(() => {
    const mount = mountRef.current
    if (!mount) return

    // preserveDrawingBuffer so the canvas can be read back after a frame -- needed
    // to grab a still, and the only way to check LED emission numerically rather
    // than by eyeballing a breathing cycle.
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true,
    })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.05
    mount.appendChild(renderer.domElement)
    renderer.domElement.style.display = 'block'
    renderer.domElement.style.width = '100%'
    renderer.domElement.style.height = '100%'

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 400)
    const HOME = new THREE.Vector3(2.6, 1.7, 21)
    camera.position.copy(HOME)

    // A room environment gives the black plastic something to reflect. Without it
    // near-black PBR reads as a flat silhouette.
    const pmrem = new THREE.PMREMGenerator(renderer)
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04)
    scene.environment = env.texture
    // Set per model once it loads -- see GlassesModel.envIntensity. Start low so a
    // slow load does not flash a bright frame.
    scene.environmentIntensity = 0.32

    const key = new THREE.DirectionalLight(0xffffff, 1.5)
    key.position.set(7, 10, 12)
    scene.add(key)
    const fill = new THREE.DirectionalLight(0x8ea6c4, 0.3)
    fill.position.set(-11, -3, 7)
    scene.add(fill)
    const rim = new THREE.DirectionalLight(0xcfe0ff, 1.9)
    rim.position.set(-5, 5, -13)
    scene.add(rim)

    let model: GlassesModel | null = null
    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true
    controls.dampingFactor = 0.08
    controls.enablePan = false
    // Close enough to read a single LED, which is the point of this view.
    controls.minDistance = 9
    controls.maxDistance = 60
    controls.target.set(0, 0, -2)

    resetRef.current = () => {
      camera.position.copy(HOME)
      controls.target.set(0, 0, -2)
      controls.update()
    }

    /**
     * The modelled asset is the device; the procedural frame is the parachute.
     * The GLB is 1.5MB served from public/, so a cold or offline load is a real
     * possibility -- and a workbench that renders nothing because an asset 404'd
     * is worse than one that renders a rougher frame.
     */
    async function loadModel(): Promise<{ model: GlassesModel; source: Source }> {
      try {
        const { loadGlassesGLB } = await import('./glassesGLB')
        return { model: await loadGlassesGLB(), source: 'glb' }
      } catch (err) {
        console.warn('[glasses] GLB unavailable, falling back to procedural frame', err)
        const { buildGlasses } = await import('./glassesModel')
        return { model: buildGlasses(), source: 'procedural' }
      }
    }

    let disposed = false
    let raf = 0
    const led: { bystander: LedRuntime; user: LedRuntime } = {
      bystander: { state: resolveLed(useSim.getState().world).bystander, startedAt: performance.now() },
      user: { state: resolveLed(useSim.getState().world).user, startedAt: performance.now() },
    }

    const sameState = (a: LedState, b: LedState) =>
      a.color === b.color && a.animation === b.animation && a.reason === b.reason

    const apply = (pair: LedPair) => {
      const now = performance.now()
      if (!sameState(pair.bystander, led.bystander.state)) {
        led.bystander = { state: pair.bystander, startedAt: now }
      }
      if (!sameState(pair.user, led.user.state)) {
        led.user = { state: pair.user, startedAt: now }
      }
    }

    const unsub = useSim.subscribe((s) => apply(resolveLed(s.world)))

    const resize = () => {
      const w = mount.clientWidth || 1
      const h = mount.clientHeight || 1
      renderer.setSize(w, h, false)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
    }
    const ro = new ResizeObserver(resize)
    ro.observe(mount)

    const paint = (rt: LedRuntime, target: LedFixture, now: number) => {
      const hex = rt.state.color === 'OFF' ? '#000000' : LED_RGB[rt.state.color]
      const intensity = rt.state.color === 'OFF' ? 0 : ledIntensity(rt.state.animation, now - rt.startedAt)
      const mat = target.mesh.material as THREE.MeshStandardMaterial
      mat.emissive.set(hex)
      mat.emissiveIntensity = intensity * LED_GAIN.emissive
      target.light.color.set(hex)
      target.light.intensity = intensity * LED_GAIN.light
      const gm = target.glow.material as THREE.SpriteMaterial
      gm.color.set(hex)
      gm.opacity = intensity * LED_GAIN.glow
      if (target.spill) {
        target.spill.uniforms.uColor.value.set(hex)
        target.spill.uniforms.uIntensity.value = intensity * LED_GAIN.spill
      }
    }

    void loadModel().then(({ model: m, source: s }) => {
      if (disposed) {
        m.dispose()
        return
      }
      model = m
      setSource(s)
      scene.environmentIntensity = m.lighting.env
      key.intensity = m.lighting.key
      fill.intensity = m.lighting.fill
      rim.intensity = m.lighting.rim
      scene.add(m.group)
      resize()
    })

    /**
     * One frame. `now` is a parameter rather than read from the clock so a single
     * frame can be rendered at a chosen point on the LED curve -- see the dev
     * handle below.
     */
    const frame = (now = performance.now()) => {
      if (model) {
        paint(led.bystander, model.bystander, now)
        paint(led.user, model.user, now)
        model.setLensTint(tintRef.current)
        if (autoRef.current) model.group.rotation.y = Math.sin(now / 4200) * 0.55
      }
      controls.update()
      renderer.render(scene, camera)
    }

    // Same reason as window.__jinju: the interesting views of this scene are the
    // ones you cannot reach by clicking. `frame` matters most -- requestAnimationFrame
    // is suspended whenever the document is hidden, so anything that samples the
    // canvas has to drive the render itself or it reads a stale buffer and reports
    // a frozen LED as a working one.
    if (import.meta.env.DEV) {
      ;(window as unknown as Record<string, unknown>).__glasses3d = {
        scene,
        camera,
        controls,
        renderer,
        frame,
        model: () => model,
      }
    }

    const tick = () => {
      raf = requestAnimationFrame(tick)
      frame()
    }
    tick()

    return () => {
      disposed = true
      cancelAnimationFrame(raf)
      unsub()
      ro.disconnect()
      controls.dispose()
      model?.dispose()
      env.texture.dispose()
      pmrem.dispose()
      renderer.dispose()
      if (renderer.domElement.parentNode === mount) mount.removeChild(renderer.domElement)
    }
  }, [])

  return (
    <div className="stage3d">
      <div className="stage3d-canvas" ref={mountRef} />
      <div className="stage3d-controls">
        <button className="btn" onClick={() => setAutoRotate((v) => !v)}>
          {autoRotate ? 'Auto-rotate on' : 'Auto-rotate off'}
        </button>
        <button className="btn" onClick={() => resetRef.current()}>
          Reset view
        </button>
        <div className="seg">
          {(['CLEAR', 'MID', 'DARK'] as Tint[]).map((t) => (
            <button key={t} aria-pressed={tint === t} onClick={() => setTint(t)}>
              {t}
            </button>
          ))}
        </div>
      </div>
      {source === 'procedural' && (
        <p className="stage3d-note">
          <strong>Asset unavailable &mdash; showing the procedural frame.</strong>
        </p>
      )}
    </div>
  )
}

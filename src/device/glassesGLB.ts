/**
 * The glasses, loaded.
 *
 * A real modelled asset -- 15 meshes, 43k triangles, embedded textures -- in place
 * of the procedural frame. It is a Ray-Ban Meta scan, which is the closest existing
 * hardware to what the spec describes, so it stands in as a proportion-accurate
 * body while every Jinju-specific behaviour stays ours.
 *
 * Three things have to happen before it can be driven:
 *
 *  1. NORMALISE. The asset was exported yawed ~11 deg off axis and sized in
 *     arbitrary Blender units. Everything downstream -- camera framing, LED
 *     positions, point-light falloff -- assumes centimetres with the front facing
 *     +Z, so we square it up and rescale to a real 145mm frame.
 *
 *  2. DE-BRAND. Two textured decals spell out RAY BAN and RB, and four SVG curves
 *     carry the maker's marks. This is a Jinju workbench built from a Google spec;
 *     shipping a competitor's wordmark on the device would be wrong in a demo and
 *     worse in a screenshot. They are separate meshes, so they simply go dark.
 *
 *  3. ADOPT THE LED WINDOWS. The model has capture-indicator windows moulded into
 *     both top corners. We light the one on the wearer's right as the bystander
 *     LED -- lighting real moulded geometry beats floating a disc over it. There is
 *     no inward-facing LED to adopt, because the reference hardware has none: that
 *     one is Jinju's own, so we add it.
 */

import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import type { GlassesModel, LedFixture } from './glassesModel'
import { glowTexture, makeLedFixture } from './glassesModel'

export const GLB_URL = `${import.meta.env.BASE_URL}models/glasses.glb`

/** Target width in centimetres -- a standard 145mm spectacle front. */
const TARGET_WIDTH = 14.5

/**
 * glTF node names survive as `frame.005`, but three sanitises the dots to
 * underscores, and re-exports vary the case. Compare on letters and digits only.
 */
const key = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '')

/** Wordmarks and maker's marks -- see (2) above. */
const BRANDED = new Set(['rbwhite002', 'raybanwhite002'])
const BRANDED_MATERIALS = /^svgmat/

const NAMES = {
  front: 'frame005',
  ledRight: 'frame004', // wearer's right, which is -X once squared up
  ledLeft: 'frame006',
  lens: 'insidelens002',
  temples: 'legs002',
}

const isMesh = (o: THREE.Object3D): o is THREE.Mesh => (o as THREE.Mesh).isMesh === true

/**
 * One lens, lifted out of the model and rebaked into the parent group's own
 * coordinates.
 *
 * Both lenses are a single mesh in this asset, so a light pool centred on the
 * wearer's right lens would bleed onto the left one too -- the two are only ~2.9cm
 * apart and the wash reaches further than that. Splitting by triangle centroid
 * gives the spill a surface it cannot escape, and lets the falloff be sized for
 * how the light looks rather than for how far it may travel.
 *
 * Baking the transform means the result can hang directly off the group, so it
 * turns with the model and the pool stays put on the glass.
 */
function halfLens(lens: THREE.Mesh, group: THREE.Object3D, side: 1 | -1): THREE.BufferGeometry {
  group.updateMatrixWorld(true)
  const toGroup = group.matrixWorld.clone().invert().multiply(lens.matrixWorld)

  const src = lens.geometry.index ? lens.geometry.toNonIndexed() : lens.geometry.clone()
  src.applyMatrix4(toGroup)
  const pos = src.attributes.position as THREE.BufferAttribute

  const kept: number[] = []
  for (let t = 0; t < pos.count; t += 3) {
    const cx = (pos.getX(t) + pos.getX(t + 1) + pos.getX(t + 2)) / 3
    if (Math.sign(cx) !== side) continue
    for (let k = 0; k < 3; k++) kept.push(pos.getX(t + k), pos.getY(t + k), pos.getZ(t + k))
  }
  src.dispose()

  const out = new THREE.BufferGeometry()
  out.setAttribute('position', new THREE.Float32BufferAttribute(kept, 3))
  return out
}

const materialsOf = (m: THREE.Mesh): THREE.Material[] =>
  Array.isArray(m.material) ? m.material : [m.material]

export async function loadGlassesGLB(url = GLB_URL): Promise<GlassesModel> {
  const gltf = await new GLTFLoader().loadAsync(url)
  const root = gltf.scene

  const byKey = new Map<string, THREE.Mesh>()
  root.traverse((o) => {
    if (isMesh(o)) byKey.set(key(o.name), o)
  })

  const owned: { dispose: () => void }[] = []
  const track = <T extends { dispose: () => void }>(x: T): T => {
    owned.push(x)
    return x
  }

  // ---- 1. normalise ------------------------------------------------------
  // Derive the yaw from the front panel itself rather than hardcoding it, so a
  // re-export at a different angle still lands square.
  const front = byKey.get(NAMES.front)
  if (front) {
    const q = front.getWorldQuaternion(new THREE.Quaternion())
    root.rotation.y = -new THREE.Euler().setFromQuaternion(q, 'YXZ').y
  }
  root.updateMatrixWorld(true)

  const whole = new THREE.Box3().setFromObject(root)
  const scale = TARGET_WIDTH / (whole.max.x - whole.min.x)

  // Centre on the FRONT panel, not on the whole model: centring the full bounding
  // box would count the temples and shove the face half a frame forward.
  const frontBox = front ? new THREE.Box3().setFromObject(front) : whole
  const origin = new THREE.Vector3(
    (whole.min.x + whole.max.x) / 2,
    (frontBox.min.y + frontBox.max.y) / 2,
    (frontBox.min.z + frontBox.max.z) / 2,
  )

  /** A point in the squared-up asset space, expressed in final centimetres. */
  const toCm = (v: THREE.Vector3) => v.clone().sub(origin).multiplyScalar(scale)

  root.position.sub(origin)
  const fit = new THREE.Group()
  fit.scale.setScalar(scale)
  fit.add(root)

  const group = new THREE.Group()
  group.add(fit)

  // ---- 2. de-brand, and fix the export's material artefacts --------------
  root.traverse((o) => {
    if (!isMesh(o)) return
    const k = key(o.name)
    const branded =
      BRANDED.has(k) || materialsOf(o).some((m) => BRANDED_MATERIALS.test(key(m.name)))
    if (branded) {
      o.visible = false
      return
    }

    for (const m of materialsOf(o)) {
      const phys = m as THREE.MeshPhysicalMaterial
      // Blender exported the opaque frame with a trace of transmission, which
      // costs a transmission pass and renders black plastic as murky glass.
      if (phys.transmission !== undefined && phys.transmission < 0.5) phys.transmission = 0
      // The frame is authored at roughness 0.045 -- mirror-wet. Real acetate has a
      // clearcoat over a matter body.
      if (phys.roughness !== undefined && phys.roughness < 0.2) phys.roughness = 0.28
      // Authored at pure black, which has no diffuse response whatsoever: the frame
      // returns only specular and the model reads as a silhouette. Real black
      // acetate is a very dark grey. Same correction the procedural frame needed.
      const c = phys.color
      if (c && c.r === 0 && c.g === 0 && c.b === 0) c.setHex(0x0d0f12)
      phys.clearcoat = 0.6
      phys.clearcoatRoughness = 0.25
    }
  })

  // Camera lenses: authored with full transmission, which makes a flat-ish surface
  // mirror the room and read as a chrome ball. Dark glass is what they look like.
  const cameraGlass = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x05070c,
      roughness: 0.06,
      metalness: 0.2,
      clearcoat: 1,
    }),
  )
  root.traverse((o) => {
    if (!isMesh(o)) return
    if (materialsOf(o).some((m) => key(m.name).startsWith('cameralens'))) {
      o.material = cameraGlass
    }
  })

  // ---- lenses ------------------------------------------------------------
  // Same finding as the procedural frame: a thin transmissive shell behaves as a
  // mirror. Clear glass is better served by a nearly invisible specular surface.
  const lensMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xdfe8f2,
      roughness: 0.08,
      metalness: 0,
      transparent: true,
      opacity: 0.07,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  )
  const lens = byKey.get(NAMES.lens)
  if (lens) {
    lens.material = lensMat
    lens.renderOrder = 2
  }
  const setLensTint = (tint: 'CLEAR' | 'MID' | 'DARK') => {
    lensMat.opacity = tint === 'CLEAR' ? 0.07 : tint === 'MID' ? 0.42 : 0.78
    lensMat.color.set(tint === 'CLEAR' ? 0xdfe8f2 : tint === 'MID' ? 0x6f7a86 : 0x14181e)
  }

  // ---- 3. the two LEDs ---------------------------------------------------
  const glowTex = track(glowTexture())

  const centreOf = (m: THREE.Mesh) =>
    toCm(new THREE.Box3().setFromObject(m).getCenter(new THREE.Vector3()))

  const attach = (fx: LedFixture, borrowed: boolean) => {
    // A borrowed emitter already sits in the model's own hierarchy; only the light
    // and the bloom need placing in centimetre space.
    group.add(fx.light, fx.glow)
    if (!borrowed) group.add(fx.mesh)
    return track(fx)
  }

  const window = byKey.get(NAMES.ledRight)
  const bystander = attach(
    makeLedFixture({
      position: window ? centreOf(window) : new THREE.Vector3(-6.6, 1.7, 0.24),
      facing: 1,
      glowTex,
      emitter: window,
      glowScale: 1.5,
    }),
    Boolean(window),
  )

  // The unused twin window on the other corner stays inert -- it is part of the
  // industrial design, not a second indicator. The spec specifies one.
  const twin = byKey.get(NAMES.ledLeft)
  if (twin) {
    for (const m of materialsOf(twin)) (m as THREE.MeshPhysicalMaterial).color?.set(0x0b0d10)
  }

  // Jinju's own -- the reference hardware has nothing here to adopt. It sits at the
  // wearer's right hinge, on the inside of the frame, which puts it in peripheral
  // vision rather than in the middle of the view. An indicator you cannot look away
  // from is one people learn to resent, and this one can be lit for a long time.
  //
  // What the wearer actually registers is not the emitter but the wash it throws
  // across the outer corner of the lens, so the fixture gets a spill surface cut
  // from that lens, centred where the light lands.
  const backZ = (frontBox.min.z - origin.z) * scale
  const ledPos = new THREE.Vector3(-6.35, 1.45, backZ - 0.06)
  const user = attach(
    makeLedFixture({
      position: ledPos,
      facing: -1,
      glowTex,
      radius: 0.11,
      glowScale: 1.0,
      spillSurface: lens
        ? {
            geometry: halfLens(lens, group, -1),
            center: new THREE.Vector3(-5.75, 1.3, 0.1),
            radius: 2.7,
          }
        : undefined,
    }),
    false,
  )
  if (user.spillMesh) group.add(user.spillMesh)

  return {
    group,
    bystander,
    user,
    setLensTint,
    lighting: { env: 0.85, key: 1.1, fill: 0.25, rim: 0.65 },
    dispose: () => {
      root.traverse((o) => {
        if (!isMesh(o)) return
        o.geometry.dispose()
        for (const m of materialsOf(o)) m.dispose()
      })
      for (const o of owned) o.dispose()
    },
  }
}

/**
 * The glasses, modelled.
 *
 * Built procedurally rather than loaded, because the only reference we have is a
 * single front-on photograph and a photograph carries no side geometry. Everything
 * here comes from the spec's description plus real spectacle proportions:
 * a 145mm front, 54mm lenses, a 7mm frame depth, 150mm temples.
 *
 * Units are centimetres, so the whole thing is about 14.5 wide. That keeps point
 * light intensities in a sane range, which they are not if you model in millimetres.
 *
 * Orientation matters and is easy to get backwards. The model faces +Z, toward the
 * camera. The wearer stands behind it at -Z looking out along +Z, so the WEARER'S
 * RIGHT is at -X -- the viewer's left. The spec places the bystander LED on the
 * right front and the user-facing LED on the right interior, so both sit at
 * negative X.
 */

import * as THREE from 'three'

/**
 * One LED: the surface that glows, the light it throws, and the bloom around it.
 *
 * Three parts because one is never convincing. The emissive mesh alone is a bright
 * sticker; the point light alone lights the frame from nowhere. Together they read
 * as a lamp.
 */
export interface LedFixture {
  mesh: THREE.Mesh
  light: THREE.PointLight
  glow: THREE.Sprite
  /**
   * The pool of light this LED casts onto a nearby surface, if it has one. The
   * wearer-facing LED sits a few millimetres behind the lens and its light lands
   * ON the glass -- that spreading green wash is what the wearer actually sees,
   * far more than the emitter itself. A point light cannot produce it, because
   * the lens is a near-invisible surface with almost nothing to catch light.
   */
  spill?: THREE.ShaderMaterial
  spillMesh?: THREE.Mesh
  dispose: () => void
}

export interface GlassesModel {
  group: THREE.Group
  bystander: LedFixture
  user: LedFixture
  setLensTint: (tint: 'CLEAR' | 'MID' | 'DARK') => void
  /**
   * How this body wants to be lit. The two models need genuinely different rigs:
   * the procedural frame is matte at 0.42 roughness, so it goes muddy grey on
   * ambient and needs a hard rim to find its edges. The modelled asset is glossy
   * and near-black, so it vanishes without ambient and clips to white under the
   * same rim.
   */
  lighting: { env: number; key: number; fill: number; rim: number }
  dispose: () => void
}

const FRAME_DEPTH = 0.7
const HALF_W = 7.1

function roundedRect(cx: number, cy: number, w: number, h: number, r: number): THREE.Path {
  const p = new THREE.Path()
  const x = cx - w / 2
  const y = cy - h / 2
  p.moveTo(x + r, y)
  p.lineTo(x + w - r, y)
  p.quadraticCurveTo(x + w, y, x + w, y + r)
  p.lineTo(x + w, y + h - r)
  p.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  p.lineTo(x + r, y + h)
  p.quadraticCurveTo(x, y + h, x, y + h - r)
  p.lineTo(x, y + r)
  p.quadraticCurveTo(x, y, x + r, y)
  return p
}

/**
 * The front silhouette: a wayfarer brow, a bridge, and a notch beneath it.
 *
 * The apertures are cut as holes, so the outer contour has to clear them on every
 * side or the triangulator produces nonsense where they cross. Clearances, with
 * the holes spanning y from -1.9 to +1.7 and |x| from 1.0 to 6.4:
 *   brow above    0.9    bottom below  1.05
 *   outer side    0.6    inner rim     0.45 (out to the notch wall at |x| = 0.55)
 */
const LENS = { cx: 3.7, cy: -0.1, w: 5.4, h: 3.6, r: 1.3 }

function frontShape(): THREE.Shape {
  const s = new THREE.Shape()
  s.moveTo(-HALF_W, 0.6)
  // brow, left to right
  s.quadraticCurveTo(-HALF_W, 2.6, -5.3, 2.7)
  s.lineTo(-1.5, 2.45)
  s.quadraticCurveTo(0, 2.35, 1.5, 2.45)
  s.lineTo(5.3, 2.7)
  s.quadraticCurveTo(HALF_W, 2.6, HALF_W, 0.6)
  // under the right lens, heading inward
  s.quadraticCurveTo(HALF_W, -2.2, 5.2, -2.6)
  s.quadraticCurveTo(3.0, -3.0, 1.2, -2.4)
  // up the right wall of the bridge notch, over the apex, down the left wall
  s.quadraticCurveTo(0.6, -2.0, 0.55, -0.6)
  s.quadraticCurveTo(0.55, 0.2, 0, 0.45)
  s.quadraticCurveTo(-0.55, 0.2, -0.55, -0.6)
  s.quadraticCurveTo(-0.6, -2.0, -1.2, -2.4)
  // under the left lens, back out to the corner
  s.quadraticCurveTo(-3.0, -3.0, -5.2, -2.6)
  s.quadraticCurveTo(-HALF_W, -2.2, -HALF_W, 0.6)

  s.holes.push(roundedRect(-LENS.cx, LENS.cy, LENS.w, LENS.h, LENS.r))
  s.holes.push(roundedRect(LENS.cx, LENS.cy, LENS.w, LENS.h, LENS.r))
  return s
}

/** One temple: a flat arm swept along a path that bends down behind the ear. */
function templeGeometry(side: 1 | -1): THREE.BufferGeometry {
  const pts = [
    new THREE.Vector3(side * 6.9, 1.4, 0.0),
    new THREE.Vector3(side * 7.0, 1.3, -1.2),
    new THREE.Vector3(side * 6.8, 1.2, -6.0),
    new THREE.Vector3(side * 6.4, 1.0, -10.5),
    new THREE.Vector3(side * 6.2, 0.2, -12.6),
    new THREE.Vector3(side * 6.0, -1.0, -13.5),
  ]
  const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.4)
  const section = new THREE.Shape()
  const w = 0.17
  const h = 0.36
  section.moveTo(-w, -h)
  section.lineTo(w, -h)
  section.quadraticCurveTo(w + 0.06, 0, w, h)
  section.lineTo(-w, h)
  section.quadraticCurveTo(-w - 0.06, 0, -w, -h)
  return new THREE.ExtrudeGeometry(section, {
    steps: 90,
    extrudePath: curve,
    bevelEnabled: false,
  })
}

export function glowTexture(): THREE.Texture {
  const size = 128
  const c = document.createElement('canvas')
  c.width = c.height = size
  const ctx = c.getContext('2d')!
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  g.addColorStop(0, 'rgba(255,255,255,1)')
  g.addColorStop(0.25, 'rgba(255,255,255,0.55)')
  g.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, size, size)
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

/**
 * The light-on-glass wash.
 *
 * Distance is measured in the geometry's own coordinates rather than in world
 * space, so the pool stays pinned to the same spot on the lens while the model
 * turns. Squaring the falloff keeps a hot core with a long, soft tail, which is
 * how a small emitter close to a surface actually reads.
 */
function spillMaterial(center: THREE.Vector3, radius: number): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(0xffffff) },
      uIntensity: { value: 0 },
      uCenter: { value: center.clone() },
      uRadius: { value: radius },
    },
    vertexShader: `
      varying vec3 vPos;
      void main() {
        vPos = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uIntensity;
      uniform vec3 uCenter;
      uniform float uRadius;
      varying vec3 vPos;
      void main() {
        float f = 1.0 - smoothstep(0.0, uRadius, distance(vPos, uCenter));
        f = pow(f, 2.2) * uIntensity;
        gl_FragColor = vec4(uColor * f, f);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  })
}

/**
 * Build one LED fixture.
 *
 * `emitter` lets a loaded model donate its own geometry -- the GLB has real LED
 * windows moulded into the frame, and lighting the actual window beats floating a
 * disc in front of it. Without one we make a small disc, which is what the
 * procedural frame needs.
 *
 * `facing` is +1 for outward (bystander) and -1 for inward (wearer); it decides
 * which way the disc points and which side of the frame the light sits on.
 */
export function makeLedFixture(opts: {
  position: THREE.Vector3
  facing: 1 | -1
  glowTex: THREE.Texture
  emitter?: THREE.Mesh
  radius?: number
  glowScale?: number
  /** Surface to wash with light, in the parent group's coordinates. */
  spillSurface?: { geometry: THREE.BufferGeometry; center: THREE.Vector3; radius: number }
}): LedFixture {
  const {
    position,
    facing,
    glowTex,
    emitter,
    radius = 0.16,
    glowScale = 1.6,
    spillSurface,
  } = opts
  const owned: { dispose: () => void }[] = []

  // A fresh standard material even when we borrow geometry: the GLB's LED windows
  // are cut from the same transmissive glass material as the lenses, so writing
  // emissive onto it would set both lenses alight.
  const mat = new THREE.MeshStandardMaterial({
    color: 0x0b0d10,
    emissive: 0xffffff,
    emissiveIntensity: 0,
    roughness: 0.25,
  })
  owned.push(mat)

  let mesh: THREE.Mesh
  if (emitter) {
    mesh = emitter
    mesh.material = mat
  } else {
    const geo = new THREE.CircleGeometry(radius, 24)
    owned.push(geo)
    mesh = new THREE.Mesh(geo, mat)
    mesh.position.copy(position)
    if (facing === -1) mesh.rotation.y = Math.PI
  }

  const light = new THREE.PointLight(0xffffff, 0, 9, 2)
  light.position.set(position.x, position.y, position.z + facing * 0.5)

  const glowMat = new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xffffff,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })
  owned.push(glowMat)
  const glow = new THREE.Sprite(glowMat)
  glow.position.set(position.x, position.y, position.z + facing * 0.08)
  glow.scale.setScalar(glowScale)

  let spill: THREE.ShaderMaterial | undefined
  let spillMesh: THREE.Mesh | undefined
  if (spillSurface) {
    spill = spillMaterial(spillSurface.center, spillSurface.radius)
    owned.push(spill, spillSurface.geometry)
    spillMesh = new THREE.Mesh(spillSurface.geometry, spill)
    spillMesh.renderOrder = 3
  }

  return {
    mesh,
    light,
    glow,
    spill,
    spillMesh,
    dispose: () => {
      for (const o of owned) o.dispose()
    },
  }
}

export function buildGlasses(): GlassesModel {
  const group = new THREE.Group()
  const owned: { dispose: () => void }[] = []
  const track = <T extends { dispose: () => void }>(x: T): T => {
    owned.push(x)
    return x
  }

  // Matte black plastic with a faint sheen. The reference tool's model colour is
  // #08090a, which is near-black but not black -- pure black kills every highlight.
  const frameMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x0a0b0d,
      roughness: 0.42,
      metalness: 0.0,
      clearcoat: 0.65,
      clearcoatRoughness: 0.28,
      reflectivity: 0.35,
    }),
  )

  const frontGeo = track(
    new THREE.ExtrudeGeometry(frontShape(), {
      depth: FRAME_DEPTH,
      bevelEnabled: true,
      bevelThickness: 0.1,
      bevelSize: 0.1,
      bevelOffset: 0,
      bevelSegments: 4,
      curveSegments: 32,
    }),
  )
  frontGeo.translate(0, 0, -FRAME_DEPTH / 2)
  const front = new THREE.Mesh(frontGeo, frameMat)
  front.castShadow = true
  group.add(front)

  for (const side of [1, -1] as const) {
    const g = track(templeGeometry(side))
    const temple = new THREE.Mesh(g, frameMat)
    temple.castShadow = true
    group.add(temple)

    // Hinge block where the arm meets the front.
    const hg = track(new THREE.BoxGeometry(0.5, 0.85, 0.5))
    const hinge = new THREE.Mesh(hg, frameMat)
    hinge.position.set(side * 6.75, 1.4, -0.05)
    group.add(hinge)
  }

  // ---- lenses -----------------------------------------------------------
  // Not `transmission`. A flat, single-surface lens with transmission and low
  // roughness behaves as a mirror for the room environment and renders as an
  // opaque grey card. Clear spectacle glass is better served by a nearly
  // invisible surface carrying only a specular sheen.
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
  for (const x of [-LENS.cx, LENS.cx]) {
    const shape = new THREE.Shape()
    shape.curves = roundedRect(x, LENS.cy, LENS.w - 0.12, LENS.h - 0.12, LENS.r).curves
    const lg = track(new THREE.ShapeGeometry(shape, 24))
    const lens = new THREE.Mesh(lg, lensMat)
    lens.position.z = 0.02
    lens.renderOrder = 2
    group.add(lens)
  }

  const setLensTint = (tint: 'CLEAR' | 'MID' | 'DARK') => {
    lensMat.opacity = tint === 'CLEAR' ? 0.07 : tint === 'MID' ? 0.42 : 0.78
    lensMat.color.set(tint === 'CLEAR' ? 0xdfe8f2 : tint === 'MID' ? 0x6f7a86 : 0x14181e)
  }

  // ---- camera bosses (both outer corners, as on the reference hardware) ----
  const bossMat = track(new THREE.MeshPhysicalMaterial({ color: 0x121417, roughness: 0.3, clearcoat: 1 }))
  const glassMat = track(new THREE.MeshPhysicalMaterial({ color: 0x05070c, roughness: 0.05, metalness: 0.2, clearcoat: 1 }))
  for (const side of [1, -1] as const) {
    const bg = track(new THREE.CylinderGeometry(0.46, 0.5, 0.26, 28))
    const boss = new THREE.Mesh(bg, bossMat)
    boss.rotation.x = Math.PI / 2
    boss.position.set(side * 6.15, 1.6, FRAME_DEPTH / 2 + 0.02)
    group.add(boss)

    const ig = track(new THREE.SphereGeometry(0.3, 24, 16))
    const inner = new THREE.Mesh(ig, glassMat)
    inner.position.set(side * 6.15, 1.6, FRAME_DEPTH / 2 + 0.06)
    group.add(inner)
  }

  // ---- the two LEDs -------------------------------------------------------
  const glowTex = track(glowTexture())

  const makeLed = (pos: THREE.Vector3, facing: 1 | -1) => {
    const led = track(makeLedFixture({ position: pos, facing, glowTex }))
    group.add(led.mesh, led.light, led.glow)
    return led
  }

  // Wearer's right is -X. Bystander LED on the front face; user-facing LED on the
  // back of the rim, on the inner edge of that same right lens, aimed at the eye.
  const bystander = makeLed(new THREE.Vector3(-6.15, 0.55, FRAME_DEPTH / 2 + 0.03), 1)
  const user = makeLed(new THREE.Vector3(-1.45, -0.85, -FRAME_DEPTH / 2 - 0.03), -1)

  return {
    group,
    bystander,
    user,
    setLensTint,
    lighting: { env: 0.32, key: 1.5, fill: 0.3, rim: 1.9 },
    dispose: () => {
      for (const o of owned) o.dispose()
    },
  }
}

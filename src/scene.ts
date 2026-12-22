import { fallPose } from './fall'
import { particles } from './dust'
import * as T from 'three'
import { Race, clamp, chassis, ground, items, slope } from './race'
import { course, laneZ, tilt } from './course'
import { racer } from './rider'
import bay from './textures/bay.jpg'
import { surface } from './pixels'

const vertical = Math.sqrt(1 - tilt * tilt)
const tag = document.getElementById('riderTag')!
const warning = document.getElementById('wallAlert')!

function contact(scene: T.Scene) {
  const ctx = surface(64, 64)
  const fade = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
  fade.addColorStop(0, '#100a06dd')
  fade.addColorStop(1, '#100a0600')
  ctx.fillStyle = fade
  ctx.fillRect(0, 0, 64, 64)
  const mat = new T.MeshBasicMaterial({
    map: new T.CanvasTexture(ctx.canvas),
    transparent: true,
    depthWrite: false,
  })
  const shadow = new T.Mesh(new T.PlaneGeometry(62, 26).rotateX(-Math.PI / 2), mat)
  scene.add(shadow)
  return shadow
}
export class RaceView {
  private scene = new T.Scene()
  private camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 2000)
  private renderer: T.WebGLRenderer
  private light = new T.DirectionalLight(0xfff1dd, 3.15)
  private track
  private plume = particles(this.scene)
  private riders
  private sky
  private w = 640
  private h = 340
  private lastFrame = -1
  private lastRace?: Race
  private dirty = true
  private loaded = false
  private quality = 1
  private sampleStart = 0
  private samples = 0
  constructor(canvas: HTMLCanvasElement, context: WebGL2RenderingContext) {
    const renderer = (this.renderer = new T.WebGLRenderer({ canvas, context, antialias: true }))
    canvas.dataset.renderer = 'webgl2'
    const loader = new T.TextureLoader(
      new T.LoadingManager(() => {
        this.loaded = true
        this.dirty = true
      }),
    )
    this.sky = loader.load(bay)
    this.sky.colorSpace = T.SRGBColorSpace
    this.sky.wrapS = T.MirroredRepeatWrapping
    this.scene.background = new T.Color(0x6bbcf5)
    const sun = this.light
    sun.castShadow = true
    sun.shadow.mapSize.set(1024, 1024)
    sun.shadow.normalBias = 0.27
    sun.shadow.bias = -0.00035
    Object.assign(sun.shadow.camera, { left: -340, right: 340, top: 280, bottom: -280, near: 20, far: 1400 })
    sun.shadow.camera.updateProjectionMatrix()
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = T.PCFShadowMap
    this.scene.add(sun, sun.target, new T.HemisphereLight(0xe4f0ff, 0xffd6ad, 1.58))
    const rim = new T.DirectionalLight(0xe6f2ff, 1.68)
    rim.position.set(0.6, 0.32, 1)
    this.scene.add(rim)
    this.track = course(this.scene, loader)
    this.riders = [0, 1, 2, 3].map((id) => ({ pose: racer(this.scene, id), shadow: contact(this.scene) }))
    canvas.addEventListener('webglcontextrestored', () => {
      this.dirty = true
    })
    this.resize()
  }
  resize() {
    const { domElement: canvas } = this.renderer
    const ratio = canvas.clientWidth / Math.max(1, canvas.clientHeight)
    this.w = Math.round(clamp(Math.max(284 * ratio, Math.min(380 * ratio, 640)), 428, 860))
    this.h = Math.round(clamp(this.w / ratio, 258, 790))
    const scale = Math.min(
      devicePixelRatio,
      2,
      Math.sqrt(2100000 / Math.max(1, canvas.clientWidth * canvas.clientHeight)),
    )
    this.renderer.setSize(
      Math.round(canvas.clientWidth * scale * this.quality),
      Math.round(canvas.clientHeight * scale * this.quality),
      false,
    )
    const bottom = -59
    Object.assign(this.camera, { left: -this.w / 2, right: this.w / 2, top: bottom + this.h, bottom })
    this.camera.updateProjectionMatrix()
    const skyHeight = Math.min(this.h - 104, this.w * 0.6)
    this.sky.repeat.set(0.935, this.h / skyHeight)
    this.sky.offset.y = -104 / skyHeight
    this.dirty = true
  }
  draw(race: Race, t: number, menu: boolean) {
    // The paused screen and starting grid are static; redraw them only on asset or viewport changes.
    const frame = menu ? -1 : t
    if (!this.dirty && this.lastRace === race && frame === this.lastFrame) return
    // Reduce the render buffer only on sustained slow frames. Keep world/physics coordinates fixed.
    if (menu || !this.lastRace || t <= this.lastFrame || t - this.lastFrame > 0.1) {
      this.samples = 0
    } else if (this.quality > 0.55) {
      const now = performance.now()
      if (!this.samples) this.sampleStart = now
      if (++this.samples === 24) {
        if (now - this.sampleStart > 760) {
          this.quality = Math.max(0.55, this.quality * 0.74)
          this.resize()
        }
        this.samples = 0
      }
    }
    this.lastFrame = frame
    this.lastRace = race
    this.dirty = false
    const p = race.player,
      playerX = Math.max(138, this.w * 0.278)
    const left = p.x - playerX,
      center = left + this.w / 2
    if (this.loaded) {
      this.scene.background = this.sky
      if (!this.renderer.domElement.dataset.ready) this.renderer.domElement.dataset.ready = 'true'
    }
    this.sky.offset.x = 0.055 + p.x * 0.00000068
    this.camera.position.set(center, 800 * tilt, 800 * vertical)
    this.camera.lookAt(center, 0, 0)
    this.light.position.set(p.x - 340, 570, -298)
    this.light.target.position.x = p.x + 75
    this.track(left, this.w)
    const falls = race.bikes.map(fallPose)
    for (const b of race.bikes) {
      const v = this.riders[b.id],
        fall = falls[b.id],
        x = fall?.x ?? b.x,
        z = laneZ(fall?.lane ?? b.lane)
      const visible = x > left - 110 && x < left + this.w + 110
      v.pose(b, z, t, visible, fall)
      const y = ground(x)
      v.shadow.visible = visible
      if (visible) {
        v.shadow.position.set(x, y + 0.38, z)
        v.shadow.rotation.z = slope(x)
        v.shadow.material.opacity = 0.72 / (1 + Math.max(0, (fall ? fall.height - 10 : b.y) - y) * 0.11)
      }
    }
    const f = falls[0]
    const high = f ? Math.max(f.ry + 32, f.height + 35) : chassis(p).height + 55
    tag.hidden = false
    tag.classList.toggle('event', !!p.flash)
    const label = p.flash ? p.event : '1P'
    if (tag.textContent !== label) tag.textContent = label
    tag.style.left = (((f ? (f.x + f.rx) / 2 : p.x) - left) / this.w) * 100 + '%'
    tag.style.top =
      clamp(((this.h - 59 - high * vertical + laneZ(f?.lane ?? p.lane) * tilt) / this.h) * 100, 13, 95) + '%'
    warning.hidden = !items.some(
      (a) => a.kind === 'wall' && p.target === a.lane && a.x > p.x + 24 && a.x - p.x < Math.max(230, p.speed),
    )
    this.plume(race, falls)
    this.renderer.render(this.scene, this.camera)
  }
}

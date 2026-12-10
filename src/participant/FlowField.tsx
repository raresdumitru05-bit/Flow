import { useEffect, useRef } from 'react'

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
const K = 21 // puncte ținute în fiecare dâră

/** Curentul din primul ecran: linii de lumină care pornesc strâns și repede și se răresc, ocolind cursorul.
 *  E decor: nu arată oameni și nu vine din simulare. De aceea sunt linii, nu puncte, în albastrul FLOW, și nu stau niciodată pe hartă.
 *  Se oprește când nu e pe ecran; cu „reduce motion” rămâne o imagine statică. */
export function FlowField() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const cv = ref.current!
    const c = cv.getContext('2d')!
    const host = cv.parentElement!
    const mq = matchMedia('(prefers-reduced-motion: reduce)')
    type P = { x: number; y: number; k: number; acc: number; h: Float32Array }
    let w = 0, h = 0, ps: P[] = [], raf = 0, vis = false, last = 0, T = 0, nx = 0.5, cone = 0.55, axis = 0
    const ob = { x: -999, y: -999, a: 0, tx: 0, ty: 0, ta: 0, t: -1e9 } // obstacolul: cursorul sau, fără el, un punct care se plimbă singur
    const v = [0, 0]

    const spawn = (p: P, warm = false) => {
      const ang = axis + (Math.random() * 2 - 1) * cone * (0.3 + 0.7 * Math.random())
      const r = 0.13 * h + (warm ? Math.random() * 1.3 * h : 0)
      p.x = nx * w + Math.sin(ang) * r
      p.y = -0.14 * h + Math.cos(ang) * r
      p.k = 0.75 + Math.random() * 0.5
      p.acc = 0
      for (let q = 0; q < K; q++) { p.h[q * 2] = p.x; p.h[q * 2 + 1] = p.y }
      return p
    }
    const vel = (x: number, y: number) => {
      const dx = x - nx * w, dy = y + 0.14 * h, r = Math.hypot(dx, dy) || 1
      const s = 2.3 * clamp((0.36 * h) / r, 0.38, 1.7) // repede și strâns sus, încet și larg jos
      let ux = dx / r, uy = dy / r
      const n = 0.16 * Math.sin(x * 0.006 + T * 0.00035) * Math.cos(y * 0.005 - T * 0.00028), cs = Math.cos(n), sn = Math.sin(n)
      ;[ux, uy] = [ux * cs - uy * sn, ux * sn + uy * cs]
      v[0] = ux * s
      v[1] = uy * s
      if (ob.a > 1) {
        // curgere în jurul unui cilindru, în reperul curentului local
        const ex = x - ob.x, ey = y - ob.y, a2 = ob.a * ob.a
        let rr = ex * ex + ey * ey
        if (rr < a2 * 40) {
          if (rr < a2) rr = a2
          const lx = ex * ux + ey * uy, ly = -ex * uy + ey * ux, f = (s * a2) / (rr * rr)
          const du = -f * (lx * lx - ly * ly), dv = -f * 2 * lx * ly
          v[0] += du * ux - dv * uy
          v[1] += du * uy + dv * ux
        }
      }
    }
    const trail = (j: number, alpha: number) => {
      // dâra în patru trepte, de la cap spre coadă
      const S = (K - 1) / 4, a = j * S
      c.beginPath()
      for (const p of ps) {
        const t = p.h
        if (j) c.moveTo(t[a * 2], t[a * 2 + 1])
        else { c.moveTo(p.x, p.y); c.lineTo(t[0], t[1]) }
        for (let q = a + 1; q <= a + S; q++) c.lineTo(t[q * 2], t[q * 2 + 1])
      }
      c.strokeStyle = `rgba(188,231,255,${alpha})`
      c.stroke()
    }
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame)
      const dt = clamp((now - last) / 16.7, 0.2, 2.5)
      last = now
      T = now
      if (now - ob.t > 2600) {
        const tt = now * 0.00022
        ob.tx = w * (0.5 + 0.3 * Math.sin(tt * 1.3))
        ob.ty = h * (0.48 + 0.2 * Math.sin(tt * 1.9 + 1))
        ob.ta = Math.min(w, h) * 0.09
      }
      ob.x += (ob.tx - ob.x) * 0.08 * dt
      ob.y += (ob.ty - ob.y) * 0.08 * dt
      ob.a += (ob.ta - ob.a) * 0.06 * dt
      for (const p of ps) {
        vel(p.x, p.y)
        p.x += v[0] * p.k * dt
        p.y += v[1] * p.k * dt
        p.acc += dt
        if (p.acc >= 5) { p.acc -= 5; p.h.copyWithin(2, 0, K * 2 - 2); p.h[0] = p.x; p.h[1] = p.y } // un punct nou în dâră, la pas fix: la fel la 60 și la 144 Hz
        if (p.h[K * 2 - 1] > h + 20 || p.x < -260 || p.x > w + 260) spawn(p) // iese abia când i-a ieșit și coada
      }
      c.clearRect(0, 0, w, h)
      c.globalCompositeOperation = 'lighter'
      c.lineWidth = 1.1
      ;[0.62, 0.4, 0.22, 0.09].forEach((a, j) => trail(j, a))
    }
    const still = () => {
      // fără mișcare: aceleași linii, ca o fotografie cu expunere lungă
      T = 0
      ob.x = w * 0.6; ob.y = h * 0.46; ob.a = Math.min(w, h) * 0.09
      c.globalCompositeOperation = 'source-over'
      c.clearRect(0, 0, w, h)
      c.globalCompositeOperation = 'lighter'
      c.strokeStyle = 'rgba(188,231,255,.17)'
      c.lineWidth = 1
      const p = { x: 0, y: 0, k: 1, acc: 0, h: new Float32Array(K * 2) }
      for (let i = 0; i < Math.min(ps.length, 240); i++) {
        spawn(p)
        c.beginPath()
        c.moveTo(p.x, p.y)
        for (let k = 0; k < 500 && p.y < h + 30 && p.x > -30 && p.x < w + 30; k++) { vel(p.x, p.y); p.x += v[0] * 3; p.y += v[1] * 3; c.lineTo(p.x, p.y) }
        c.stroke()
      }
    }
    const sync = () => {
      cancelAnimationFrame(raf)
      raf = 0
      if (!w) return
      still() // și ca prim cadru, până pornește animația
      if (vis && !mq.matches) { last = performance.now(); raf = requestAnimationFrame(frame) }
    }
    const ro = new ResizeObserver(() => {
      const r = cv.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1)
      w = r.width
      h = r.height
      if (!w || !h) return
      cv.width = w * dpr
      cv.height = h * dpr
      c.setTransform(dpr, 0, 0, dpr, 0, 0)
      const wide = w > h * 1.05
      nx = wide ? 0.7 : 0.5
      cone = wide ? 0.82 : 0.55
      axis = wide ? -0.2 : 0
      ps = Array.from({ length: Math.min(1400, Math.round((w * h) / 700)) }, () => spawn({ x: 0, y: 0, k: 1, acc: 0, h: new Float32Array(K * 2) }, true))
      sync()
    })
    ro.observe(cv)
    const io = new IntersectionObserver(([e]) => { vis = e.isIntersecting; sync() })
    io.observe(cv)
    const onMove = (e: PointerEvent) => {
      const r = cv.getBoundingClientRect()
      ob.tx = e.clientX - r.left
      ob.ty = e.clientY - r.top
      ob.ta = Math.min(w, h) * 0.11
      ob.t = performance.now()
    }
    host.addEventListener('pointermove', onMove)
    mq.addEventListener('change', sync)
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      io.disconnect()
      host.removeEventListener('pointermove', onMove)
      mq.removeEventListener('change', sync)
    }
  }, [])
  return <canvas ref={ref} className="flow-field" aria-hidden="true" />
}

import React, { useEffect, useRef, useState } from 'react'

/**
 * Real 3D Minecraft avatar built directly from Te_TTET's official skin & cape
 * textures (64x64 + 64x32), including the full second (outer armor / hat) layer.
 * Rendered with a tiny hand-written WebGL pipeline (same boxes, UV rects and
 * motion as before) so the hero never ships or parses the ~528KB Three.js runtime.
 */
const FACES = {
  head:     [[16,8,24,16], [0,8,8,16], [8,0,16,8], [16,0,24,8], [8,8,16,16], [24,8,32,16]],
  body:     [[16,20,20,32], [28,20,32,32], [20,16,28,20], [28,16,36,20], [20,20,28,32], [32,20,40,32]],
  rightArm: [[40,20,44,32], [48,20,52,32], [44,16,48,20], [48,16,52,20], [44,20,48,32], [48,20,52,32]],
  leftArm:  [[32,52,36,64], [40,52,44,64], [36,48,40,52], [40,48,44,52], [36,52,40,64], [40,52,44,64]],
  rightLeg: [[0,20,4,32], [8,20,12,32], [4,16,8,20], [8,16,12,20], [4,20,8,32], [8,20,12,32]],
  leftLeg:  [[16,52,20,64], [24,52,28,64], [20,48,24,52], [24,48,28,52], [20,52,24,64], [24,52,28,64]],
}

// Offset of the Minecraft second skin layer (hat / outer armor) relative to base
const OVERLAY_OFFSETS = {
  head:     [32, 0],
  body:     [0, 16],
  rightArm: [0, 16],
  leftArm:  [16, 0],
  rightLeg: [0, 16],
  leftLeg:  [-16, 0],
}

const TEX_W = 64, TEX_H = 64

// Box parts in draw order: base layer first, then inflated overlay layer.
const BOX_PARTS = [
  ['head', 8, 8, 8, [0, 12, 0], false],
  ['body', 8, 12, 4, [0, 2, 0], false],
  ['rightArm', 4, 12, 4, [-6, 2, 0], false],
  ['leftArm', 4, 12, 4, [6, 2, 0], false],
  ['rightLeg', 4, 12, 4, [-2, -10, 0], false],
  ['leftLeg', 4, 12, 4, [2, -10, 0], false],
  ['head', 9, 9, 9, [0, 12, 0], true],
  ['body', 8.5, 12.6, 4.5, [0, 2, 0], true],
  ['rightArm', 4.4, 12.6, 4.4, [-6, 2, 0], true],
  ['leftArm', 4.4, 12.6, 4.4, [6, 2, 0], true],
  ['rightLeg', 4.4, 12.6, 4.4, [-2, -10, 0], true],
  ['leftLeg', 4.4, 12.6, 4.4, [2, -10, 0], true],
]

/** Build interleaved [x,y,z,u,v] vertices + triangle indices for all boxes. */
function buildBoxGeometry() {
  const verts = []
  const indices = []
  for (const [key, w, h, d, pos, overlay] of BOX_PARTS) {
    const hx = w / 2, hy = h / 2, hz = d / 2
    // Face order: +X, -X, +Y, -Y, +Z, -Z; each face: [top-left, top-right, bottom-left, bottom-right]
    const corners = [
      [[hx, hy, hz], [hx, hy, -hz], [hx, -hy, hz], [hx, -hy, -hz]],
      [[-hx, hy, -hz], [-hx, hy, hz], [-hx, -hy, -hz], [-hx, -hy, hz]],
      [[-hx, hy, -hz], [hx, hy, -hz], [-hx, hy, hz], [hx, hy, hz]],
      [[-hx, -hy, hz], [hx, -hy, hz], [-hx, -hy, -hz], [hx, -hy, -hz]],
      [[-hx, hy, hz], [hx, hy, hz], [-hx, -hy, hz], [hx, -hy, hz]],
      [[hx, hy, -hz], [-hx, hy, -hz], [hx, -hy, -hz], [-hx, -hy, -hz]],
    ]
    const offset = overlay ? OVERLAY_OFFSETS[key] : [0, 0]
    FACES[key].forEach(([x0, y0, x1, y1], face) => {
      const u0 = (x0 + offset[0]) / TEX_W, u1 = (x1 + offset[0]) / TEX_W
      const v0 = 1 - (y0 + offset[1]) / TEX_H, v1 = 1 - (y1 + offset[1]) / TEX_H
      const base = verts.length / 5
      const uvs = [[u0, v0], [u1, v0], [u0, v1], [u1, v1]]
      corners[face].forEach((c, i) => {
        verts.push(c[0] + pos[0], c[1] + pos[1], c[2] + pos[2], uvs[i][0], uvs[i][1])
      })
      indices.push(base, base + 2, base + 1, base + 2, base + 3, base + 1)
    })
  }
  return { verts: new Float32Array(verts), indices: new Uint16Array(indices) }
}

/** Cape plane 10x16, texture region [0,0]-[10,16] on 64x32 sheet. */
function buildCapeGeometry() {
  const u0 = 0, u1 = 10 / 64, v0 = 1, v1 = 1 - 16 / 32
  const verts = new Float32Array([
    -5, 8, 0, u0, v0,
    5, 8, 0, u1, v0,
    -5, -8, 0, u0, v1,
    5, -8, 0, u1, v1,
  ])
  return { verts, indices: new Uint16Array([0, 2, 1, 2, 3, 1]) }
}

// ---------- tiny column-major mat4 helpers ----------
function mat4Multiply(a, b) {
  const o = new Float32Array(16)
  for (let c = 0; c < 4; c++) {
    for (let r = 0; r < 4; r++) {
      o[c * 4 + r] =
        a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] +
        a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]
    }
  }
  return o
}
function perspective(fovY, aspect, near, far) {
  const f = 1 / Math.tan(fovY / 2), nf = 1 / (near - far)
  return new Float32Array([
    f / aspect, 0, 0, 0,
    0, f, 0, 0,
    0, 0, (far + near) * nf, -1,
    0, 0, 2 * far * near * nf, 0,
  ])
}
function lookAt(eye, target, up) {
  let zx = eye[0] - target[0], zy = eye[1] - target[1], zz = eye[2] - target[2]
  let len = Math.hypot(zx, zy, zz) || 1
  zx /= len; zy /= len; zz /= len
  let xx = up[1] * zz - up[2] * zy, xy = up[2] * zx - up[0] * zz, xz = up[0] * zy - up[1] * zx
  len = Math.hypot(xx, xy, xz) || 1
  xx /= len; xy /= len; xz /= len
  const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx
  return new Float32Array([
    xx, yx, zx, 0,
    xy, yy, zy, 0,
    xz, yz, zz, 0,
    -(xx * eye[0] + xy * eye[1] + xz * eye[2]),
    -(yx * eye[0] + yy * eye[1] + yz * eye[2]),
    -(zx * eye[0] + zy * eye[1] + zz * eye[2]),
    1,
  ])
}
function translation(x, y, z) {
  return new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1])
}
function rotX(a) {
  const c = Math.cos(a), s = Math.sin(a)
  return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1])
}
function rotY(a) {
  const c = Math.cos(a), s = Math.sin(a)
  return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1])
}

const VERT_SRC = `
attribute vec3 aPos;
attribute vec2 aUv;
uniform mat4 uMvp;
varying vec2 vUv;
void main() {
  vUv = aUv;
  gl_Position = uMvp * vec4(aPos, 1.0);
}`

const FRAG_SRC = `
precision mediump float;
varying vec2 vUv;
uniform sampler2D uMap;
void main() {
  vec4 c = texture2D(uMap, vUv);
  if (c.a < 0.05) discard;
  gl_FragColor = c;
}`

function compileShader(gl, type, src) {
  const shader = gl.createShader(type)
  gl.shaderSource(shader, src)
  gl.compileShader(shader)
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(shader)
    gl.deleteShader(shader)
    throw new Error(log || 'shader compile failed')
  }
  return shader
}

export default function VoxelAvatar3D() {
  const hostRef = useRef(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const host = hostRef.current
    if (!host) return undefined
    let disposed = false
    let raf = 0
    let teardown = () => {}
    let gl = null
    const canvas = document.createElement('canvas')

    const fail = (err) => {
      if (import.meta.env.DEV) console.warn('[avatar] WebGL init failed:', err)
      if (disposed) return
      disposed = true
      teardown()
      if (canvas.parentNode === host) host.removeChild(canvas)
      setFailed(true)
    }

    try {
      gl = canvas.getContext('webgl', { alpha: true, antialias: false, powerPreference: 'low-power' })
        || canvas.getContext('experimental-webgl', { alpha: true, antialias: false, powerPreference: 'low-power' })
      if (!gl) throw new Error('webgl unavailable')
    } catch (err) {
      fail(err)
      return undefined
    }

    // Load the two pixel textures and only start rendering once both exist.
    const loadImage = (src) => new Promise((resolve, reject) => {
      const img = new Image()
      img.onload = () => resolve(img)
      img.onerror = () => reject(new Error('image failed: ' + src))
      img.src = src
    })

    const init = (skinImg, capeImg) => {
      const vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC)
      const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC)
      const program = gl.createProgram()
      gl.attachShader(program, vs)
      gl.attachShader(program, fs)
      gl.linkProgram(program)
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        throw new Error(gl.getProgramInfoLog(program) || 'link failed')
      }
      gl.useProgram(program)
      const aPos = gl.getAttribLocation(program, 'aPos')
      const aUv = gl.getAttribLocation(program, 'aUv')
      const uMvp = gl.getUniformLocation(program, 'uMvp')
      const uMap = gl.getUniformLocation(program, 'uMap')

      const makeTexture = (img) => {
        const tex = gl.createTexture()
        gl.bindTexture(gl.TEXTURE_2D, tex)
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true)
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
        return tex
      }
      const skinTex = makeTexture(skinImg)
      const capeTex = makeTexture(capeImg)

      const makeMesh = (data) => {
        const vbo = gl.createBuffer()
        gl.bindBuffer(gl.ARRAY_BUFFER, vbo)
        gl.bufferData(gl.ARRAY_BUFFER, data.verts, gl.STATIC_DRAW)
        const ibo = gl.createBuffer()
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo)
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, data.indices, gl.STATIC_DRAW)
        return { vbo, ibo, count: data.indices.length }
      }
      const boxes = makeMesh(buildBoxGeometry())
      const cape = makeMesh(buildCapeGeometry())

      gl.enable(gl.DEPTH_TEST)
      gl.depthFunc(gl.LEQUAL)
      gl.depthMask(true)
      gl.enable(gl.BLEND)
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
      gl.disable(gl.CULL_FACE)
      gl.uniform1i(uMap, 0)

      const view = lookAt([0, 2, 58], [0, 0, 0], [0, 1, 0])
      let projView = mat4Multiply(perspective((34 * Math.PI) / 180, 1, 0.1, 200), view)

      const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      let inView = true
      const start = performance.now()

      const drawMesh = (mesh, texture, mvp) => {
        gl.bindBuffer(gl.ARRAY_BUFFER, mesh.vbo)
        gl.enableVertexAttribArray(aPos)
        gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, 20, 0)
        gl.enableVertexAttribArray(aUv)
        gl.vertexAttribPointer(aUv, 2, gl.FLOAT, false, 20, 12)
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, mesh.ibo)
        gl.bindTexture(gl.TEXTURE_2D, texture)
        gl.uniformMatrix4fv(uMvp, false, mvp)
        gl.drawElements(gl.TRIANGLES, mesh.count, gl.UNSIGNED_SHORT, 0)
      }

      const render = (now) => {
        const t = (now - start) / 1000
        const ry = -0.262 + Math.sin(t * 0.42) * 0.262
        const rx = Math.sin(t * 0.3) * 0.04
        const py = Math.sin(t * 0.8) * 0.7
        const capeRot = -0.06 + Math.sin(t * 1.3) * 0.08

        const group = mat4Multiply(translation(0, py, 0), mat4Multiply(rotY(ry), rotX(rx)))
        const mvp = mat4Multiply(projView, group)
        const capeMvp = mat4Multiply(mvp, mat4Multiply(translation(0, 2, -2.45), rotX(capeRot)))

        gl.viewport(0, 0, canvas.width, canvas.height)
        gl.clearColor(0, 0, 0, 0)
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
        gl.useProgram(program)
        // renderOrder: cape (0) first, then base (1) + overlay (2) boxes.
        drawMesh(cape, capeTex, capeMvp)
        drawMesh(boxes, skinTex, mvp)
      }

      const tick = (now) => {
        if (!inView || document.hidden) { raf = 0; return }
        render(now)
        raf = requestAnimationFrame(tick)
      }
      const startLoop = () => {
        if (!raf && inView && !document.hidden) raf = requestAnimationFrame(tick)
      }

      const resize = () => {
        const w = host.clientWidth, h = host.clientHeight
        if (!w || !h) return
        const cw = Math.round(w * dpr), ch = Math.round(h * dpr)
        if (canvas.width !== cw || canvas.height !== ch) {
          canvas.width = cw
          canvas.height = ch
          projView = mat4Multiply(perspective((34 * Math.PI) / 180, cw / ch, 0.1, 200), view)
        }
        render(performance.now())
      }

      const ro = new ResizeObserver(resize)
      const io = new IntersectionObserver(([entry]) => {
        inView = entry.isIntersecting
        if (inView) startLoop()
        else if (raf) { cancelAnimationFrame(raf); raf = 0 }
      }, { threshold: 0 })
      const onVisibility = () => {
        if (document.hidden) {
          if (raf) { cancelAnimationFrame(raf); raf = 0 }
        } else startLoop()
      }

      teardown = () => {
        cancelAnimationFrame(raf)
        ro.disconnect()
        io.disconnect()
        document.removeEventListener('visibilitychange', onVisibility)
        gl.deleteBuffer(boxes.vbo); gl.deleteBuffer(boxes.ibo)
        gl.deleteBuffer(cape.vbo); gl.deleteBuffer(cape.ibo)
        gl.deleteTexture(skinTex); gl.deleteTexture(capeTex)
        gl.deleteProgram(program); gl.deleteShader(vs); gl.deleteShader(fs)
        if (canvas.parentNode === host) host.removeChild(canvas)
        gl.getExtension('WEBGL_lose_context')?.loseContext()
      }

      host.appendChild(canvas)
      resize()
      ro.observe(host)
      io.observe(host)
      document.addEventListener('visibilitychange', onVisibility)
      startLoop()
    }

    Promise.all([loadImage('./images/skin.png'), loadImage('./images/cape.png')])
      .then(([skinImg, capeImg]) => {
        if (disposed) return
        try {
          init(skinImg, capeImg)
        } catch (err) {
          fail(err)
        }
      })
      .catch(fail)

    return () => {
      disposed = true
      teardown()
    }
  }, [])

  return (
    <div className={`avatar-3d ${failed ? 'avatar-3d--fallback' : ''}`} ref={hostRef} aria-hidden="true">
      {failed && <img src="./images/portrait.png" alt="" />}
    </div>
  )
}

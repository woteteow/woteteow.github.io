import React, { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'

/**
 * Real 3D Minecraft avatar built directly from Te_TTET's official skin & cape
 * textures (64x64 + 64x32), including the full second (outer armor / hat) layer.
 * Rendered at 100% opacity as a foreground background figure.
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

function applyBoxUV(geometry, rects, texW, texH, offset = [0, 0]) {
  const uv = geometry.attributes.uv
  // BoxGeometry face order: +X, -X, +Y, -Y, +Z, -Z; 4 vertices per face
  rects.forEach(([x0, y0, x1, y1], faceIndex) => {
    const u0 = (x0 + offset[0]) / texW, u1 = (x1 + offset[0]) / texW
    const v0 = 1 - (y0 + offset[1]) / texH, v1 = 1 - (y1 + offset[1]) / texH
    const base = faceIndex * 4
    uv.setXY(base + 0, u0, v0)
    uv.setXY(base + 1, u1, v0)
    uv.setXY(base + 2, u0, v1)
    uv.setXY(base + 3, u1, v1)
  })
  uv.needsUpdate = true
}

function buildPart(skin, key, w, h, d, position, overlay = false) {
  const geo = new THREE.BoxGeometry(w, h, d)
  applyBoxUV(geo, FACES[key], 64, 64, overlay ? OVERLAY_OFFSETS[key] : [0, 0])
  const mat = new THREE.MeshBasicMaterial({
    map: skin,
    transparent: true,
    opacity: 1,
    alphaTest: 0.05,
    side: THREE.DoubleSide,
  })
  const mesh = new THREE.Mesh(geo, mat)
  mesh.position.set(...position)
  mesh.renderOrder = overlay ? 2 : 1
  return mesh
}

export default function VoxelAvatar3D() {
  const hostRef = useRef(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const host = hostRef.current
    if (!host) return
    let renderer
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: false, powerPreference: 'low-power' })
    } catch {
      setFailed(true)
      return
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5))
    renderer.setClearColor(0x000000, 0)
    host.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 200)
    camera.position.set(0, 2, 58)
    camera.lookAt(0, 0, 0)

    const loader = new THREE.TextureLoader()
    const skin = loader.load('./images/skin.png')
    const cape = loader.load('./images/cape.png')
    for (const tex of [skin, cape]) {
      tex.magFilter = THREE.NearestFilter
      tex.minFilter = THREE.NearestFilter
      tex.generateMipmaps = false
      tex.colorSpace = THREE.SRGBColorSpace
    }

    const avatar = new THREE.Group()
    // Base layer
    avatar.add(buildPart(skin, 'head', 8, 8, 8, [0, 12, 0]))
    avatar.add(buildPart(skin, 'body', 8, 12, 4, [0, 2, 0]))
    avatar.add(buildPart(skin, 'rightArm', 4, 12, 4, [-6, 2, 0]))
    avatar.add(buildPart(skin, 'leftArm', 4, 12, 4, [6, 2, 0]))
    avatar.add(buildPart(skin, 'rightLeg', 4, 12, 4, [-2, -10, 0]))
    avatar.add(buildPart(skin, 'leftLeg', 4, 12, 4, [2, -10, 0]))

    // Second (outer armor / hat) layer, slightly inflated like Minecraft 1.08+ models
    avatar.add(buildPart(skin, 'head', 9, 9, 9, [0, 12, 0], true))
    avatar.add(buildPart(skin, 'body', 8.5, 12.6, 4.5, [0, 2, 0], true))
    avatar.add(buildPart(skin, 'rightArm', 4.4, 12.6, 4.4, [-6, 2, 0], true))
    avatar.add(buildPart(skin, 'leftArm', 4.4, 12.6, 4.4, [6, 2, 0], true))
    avatar.add(buildPart(skin, 'rightLeg', 4.4, 12.6, 4.4, [-2, -10, 0], true))
    avatar.add(buildPart(skin, 'leftLeg', 4.4, 12.6, 4.4, [2, -10, 0], true))

    // Cape (10x16) attached behind the torso
    const capeGeo = new THREE.PlaneGeometry(10, 16)
    const capeUV = capeGeo.attributes.uv
    // texture region [0,0]-[10,16] on 64x32 cape sheet
    const u0 = 0, u1 = 10 / 64, v0 = 1, v1 = 1 - 16 / 32
    capeUV.setXY(0, u0, v0); capeUV.setXY(1, u1, v0)
    capeUV.setXY(2, u0, v1); capeUV.setXY(3, u1, v1)
    capeUV.needsUpdate = true
    const capeMat = new THREE.MeshBasicMaterial({
      map: cape, transparent: true, opacity: 1, alphaTest: 0.05, side: THREE.DoubleSide,
    })
    const capeMesh = new THREE.Mesh(capeGeo, capeMat)
    capeMesh.position.set(0, 2, -2.45)
    capeMesh.renderOrder = 0
    avatar.add(capeMesh)

    scene.add(avatar)

    let raf = 0
    let inView = true
    const start = performance.now()
    const tick = (now) => {
      if (!inView || document.hidden) { raf = 0; return }
      const t = (now - start) / 1000
      // Gentle yaw sway: -30deg .. 0deg (30deg peak-to-peak per swing, always within 45deg)
      avatar.rotation.y = -0.262 + Math.sin(t * 0.42) * 0.262
      avatar.rotation.x = Math.sin(t * 0.3) * 0.04
      avatar.position.y = Math.sin(t * 0.8) * 0.7
      capeMesh.rotation.x = -0.06 + Math.sin(t * 1.3) * 0.08
      renderer.render(scene, camera)
      raf = requestAnimationFrame(tick)
    }
    const startLoop = () => {
      if (!raf && inView && !document.hidden) raf = requestAnimationFrame(tick)
    }
    const resize = () => {
      const w = host.clientWidth, h = host.clientHeight
      if (!w || !h) return
      renderer.setSize(w, h, false)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      renderer.render(scene, camera)
    }
    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(host)
    const io = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting
      if (inView) startLoop()
      else if (raf) { cancelAnimationFrame(raf); raf = 0 }
    }, { threshold: 0 })
    io.observe(host)
    const onVisibility = () => {
      if (document.hidden) {
        if (raf) { cancelAnimationFrame(raf); raf = 0 }
      } else startLoop()
    }
    document.addEventListener('visibilitychange', onVisibility)
    startLoop()

    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      io.disconnect()
      document.removeEventListener('visibilitychange', onVisibility)
      scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose()
        if (obj.material) obj.material.dispose()
      })
      skin.dispose(); cape.dispose()
      renderer.dispose()
      renderer.forceContextLoss?.()
      if (renderer.domElement.parentNode === host) host.removeChild(renderer.domElement)
    }
  }, [])

  return (
    <div className={`avatar-3d ${failed ? 'avatar-3d--fallback' : ''}`} ref={hostRef} aria-hidden="true">
      {failed && <img src="./images/portrait.png" alt="" />}
    </div>
  )
}

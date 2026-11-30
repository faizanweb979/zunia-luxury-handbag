import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { ContactShadows, MeshReflectorMaterial } from '@react-three/drei'
import * as THREE from 'three'
import { makeGlowTexture, makeBackdropTexture } from './textures.js'

/**
 * Environment — futuristic architectural setting, never a black void.
 * Warm lit floor + champagne-gold arches / columns / rings around the
 * bag, atmospheric light shafts (translucent cones + glow sprites,
 * NO bloom/postprocessing), gold dust (120 points, capped per budget).
 */

const DUST_COUNT = 120

export default function Environment({ filmRef }) {
  const glowTex = useMemo(() => makeGlowTexture(), [])
  const backdropTex = useMemo(() => makeBackdropTexture(), [])

  const goldMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: 0xc6a15b,
        metalness: 1.0,
        roughness: 0.22,
        envMapIntensity: 1.45,
      }),
    []
  )
  const goldDarkMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: 0x8a6d3b,
        metalness: 1.0,
        roughness: 0.3,
        envMapIntensity: 1.2,
      }),
    []
  )

  // Gold dust — deterministic-ish seeded spread (fixed seed via mulberry).
  const dustGeo = useMemo(() => {
    const pos = new Float32Array(DUST_COUNT * 3)
    let seed = 42
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0
      return seed / 4294967296
    }
    for (let i = 0; i < DUST_COUNT; i++) {
      // Resample any point that would sit on the bag silhouette
      // (|x|<1.6, |y-0.3|<1.2, |z|<1.0) so dust never reads as
      // dirt specks on the product.
      let x
      let y
      let z
      do {
        x = (rand() - 0.5) * 13
        y = -1.4 + rand() * 6.5
        z = (rand() - 0.5) * 5 - 0.5
      } while (Math.abs(x) < 1.6 && Math.abs(y - 0.3) < 1.2 && Math.abs(z) < 1.0)
      pos[i * 3] = x
      pos[i * 3 + 1] = y
      pos[i * 3 + 2] = z
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    return g
  }, [])

  const dustRef = useRef()
  const ringRef = useRef()
  const ring2Ref = useRef()
  // S4: the architecture closes in around the bag — the arches group
  // (arches + columns) slides toward the camera and the halo glow
  // deepens as filmRef.current.envClose goes 0→1. Damped here so the
  // move stays smooth even if t jumps.
  const archRef = useRef()
  const glowRef = useRef()
  const envCloseDamped = useRef(0)

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime
    if (dustRef.current) {
      dustRef.current.rotation.y = t * 0.02
      dustRef.current.position.y = Math.sin(t * 0.25) * 0.12
    }
    if (ringRef.current) ringRef.current.rotation.z = t * 0.08
    if (ring2Ref.current) ring2Ref.current.rotation.z = -t * 0.05
    const target = filmRef ? filmRef.current?.envClose ?? 0 : 0
    const e = THREE.MathUtils.damp(envCloseDamped.current, target, 3, Math.min(dt, 0.1))
    envCloseDamped.current = e
    if (archRef.current) {
      // Arches + columns move ~1.0 toward the camera and grow
      // slightly — the room closes in, the bag stays put.
      archRef.current.position.z = e * 1.0
      archRef.current.scale.setScalar(1 + e * 0.05)
    }
    if (glowRef.current) {
      glowRef.current.material.opacity = 0.55 + e * 0.25
    }
  })

  return (
    <group>
      {/* ---- Backdrop: warm gradient wall, never pure black ---- */}
      <mesh position={[0, 2.4, -6.5]}>
        <planeGeometry args={[34, 18]} />
        <meshBasicMaterial map={backdropTex} toneMapped={false} />
      </mesh>

      {/* ---- Gold glow halo behind the bag ---- */}
      <mesh ref={glowRef} position={[0, 0.4, -3.4]}>
        <planeGeometry args={[9, 9]} />
        <meshBasicMaterial
          map={glowTex}
          transparent
          opacity={0.55}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </mesh>

      {/* ---- Champagne-gold arches, receding into the dark ----
          Grouped with the columns so S4 can close the whole
          architecture in around the bag as one move. ---- */}
      <group ref={archRef}>
      {[
        { r: 3.3, tube: 0.07, z: -2.2 },
        { r: 4.3, tube: 0.09, z: -3.2 },
        { r: 5.4, tube: 0.11, z: -4.3 },
      ].map((a, i) => (
        <mesh key={i} material={i === 2 ? goldDarkMat : goldMat} position={[0, -1.6, a.z]}>
          <torusGeometry args={[a.r, a.tube, 12, 72, Math.PI]} />
        </mesh>
      ))}

      {/* ---- Columns flanking the stage ---- */}
      {[-1, 1].map((side) => (
        <group key={side} position={[side * 3.6, 0, -2.8]}>
          <mesh material={goldDarkMat} position={[0, 1.4, 0]}>
            <cylinderGeometry args={[0.13, 0.16, 6.4, 20]} />
          </mesh>
          <mesh material={goldMat} position={[0, 3.9, 0]}>
            <torusGeometry args={[0.17, 0.035, 10, 28]} />
          </mesh>
          <mesh material={goldMat} position={[0, -1.1, 0]}>
            <torusGeometry args={[0.18, 0.035, 10, 28]} />
          </mesh>
        </group>
      ))}
      </group>

      {/* ---- Floating gold rings around the bag — BEHIND the product
          plane so they frame the bag instead of slicing across it
          and the headline. A torus rotated about X by θ has z-extent
          ±r·sinθ, so the centre must sit far enough back that the
          NEAR arc stays behind the flap front (~0.625):
          ring 1: -2.5 + 2.35·sin75° ≈ -0.23; ring 2: -2.8 +
          2.7·sin100° ≈ -0.14. The bag occludes the ring where they
          overlap on screen. ---- */}
      <mesh ref={ringRef} material={goldMat} position={[0, 0.2, -2.5]} rotation={[Math.PI / 2.4, 0.2, 0]}>
        <torusGeometry args={[2.35, 0.016, 8, 96]} />
      </mesh>
      <mesh ref={ring2Ref} material={goldDarkMat} position={[0, 0.2, -2.8]} rotation={[Math.PI / 1.8, -0.3, 0]}>
        <torusGeometry args={[2.7, 0.012, 8, 96]} />
      </mesh>

      {/* ---- Light shafts: translucent cones, additive, no bloom ---- */}
      <mesh position={[-2.2, 3.4, -1.2]} rotation={[0.15, 0, 0.35]}>
        <coneGeometry args={[1.5, 8.5, 32, 1, true]} />
        <meshBasicMaterial
          color={0xe3c98f}
          transparent
          opacity={0.045}
          side={THREE.DoubleSide}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </mesh>
      <mesh position={[2.4, 3.4, -1.6]} rotation={[0.1, 0, -0.3]}>
        <coneGeometry args={[1.1, 8.5, 32, 1, true]} />
        <meshBasicMaterial
          color={0xc6a15b}
          transparent
          opacity={0.035}
          side={THREE.DoubleSide}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </mesh>

      {/* ---- Reflective polished floor ---- */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.6, 0]} receiveShadow>
        <circleGeometry args={[30, 64]} />
        <MeshReflectorMaterial
          blur={[280, 60]}
          resolution={1024}
          mixBlur={1}
          mixStrength={14}
          roughness={0.42}
          depthScale={1.1}
          minDepthThreshold={0.4}
          maxDepthThreshold={1.4}
          color="#17100b"
          metalness={0.45}
          mirror={0.55}
        />
      </mesh>
      <ContactShadows position={[0, -1.59, 0]} opacity={0.65} scale={12} blur={2.4} far={3.2} resolution={512} color="#000000" />

      {/* ---- Gold dust (120 points) — round soft glow sprite
          (makeGlowTexture), never hard squares; kept off the bag. ---- */}
      <points ref={dustRef} geometry={dustGeo}>
        <pointsMaterial
          map={glowTex}
          color={0xe3c98f}
          size={0.035}
          transparent
          opacity={0.35}
          alphaTest={0.01}
          sizeAttenuation
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>
    </group>
  )
}

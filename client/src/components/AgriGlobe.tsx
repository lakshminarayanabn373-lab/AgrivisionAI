import { Canvas, useFrame } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { useMemo, useRef, useState, useEffect } from 'react'
import * as THREE from 'three'
import './agri-globe.css'

function GlobeModel() {
  const group = useRef<THREE.Group>(null)
  const landPoints = useMemo(() => {
    const regions = [
      [-1.7, 0.55, 0.48, 0.34], [-1.0, 0.2, 0.28, 0.52], [-0.2, 0.85, 0.3, 0.28],
      [0.35, 0.5, 0.78, 0.48], [1.2, 0.3, 0.43, 0.32], [2.35, 0.65, 0.38, 0.24],
      [2.4, -0.04, 0.22, 0.45], [-2.85, -0.12, 0.25, 0.22], [0.4, -0.95, 0.3, 0.24],
    ]
    const points: number[] = []
    let seed = 19
    const random = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646 }
    for (let i = 0; i < 1000; i++) {
      const longitude = random() * Math.PI * 2 - Math.PI
      const latitude = (random() - .5) * Math.PI
      const land = regions.some(([lon, lat, width, height]) => ((longitude - lon) / width) ** 2 + ((latitude - lat) / height) ** 2 < .72)
      if (!land) continue
      const radius = 1.006
      points.push(radius * Math.cos(latitude) * Math.sin(longitude), radius * Math.sin(latitude), radius * Math.cos(latitude) * Math.cos(longitude))
    }
    return new Float32Array(points)
  }, [])
  useFrame((_, delta) => { if (group.current) group.current.rotation.y += delta * .12 })
  return <group ref={group}>
    <mesh><sphereGeometry args={[1, 48, 48]} /><meshPhysicalMaterial color="#173f37" roughness={.72} metalness={.12} clearcoat={.35} /></mesh>
    <mesh scale={1.008}><sphereGeometry args={[1, 32, 32]} /><meshBasicMaterial color="#a7d08b" wireframe transparent opacity={.13} /></mesh>
    <points><bufferGeometry><bufferAttribute attach="attributes-position" args={[landPoints, 3]} /></bufferGeometry><pointsMaterial color="#a6d987" size={.026} sizeAttenuation transparent opacity={.88} /></points>
    <mesh position={[.63, .18, .76]}><sphereGeometry args={[.035, 12, 12]} /><meshBasicMaterial color="#e7d58e" /></mesh>
    <mesh rotation={[Math.PI / 2.5, .08, -.2]}><torusGeometry args={[1.24, .006, 4, 100]} /><meshBasicMaterial color="#c9dc9a" transparent opacity={.42} /></mesh>
  </group>
}

export function AgriGlobe({ size = 'hero' }: { size?: 'hero' | 'small' }) {
  const [lightweight, setLightweight] = useState(false)
  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce), (max-width: 720px)')
    const update = () => {
      let webgl = false
      try { const canvas = document.createElement('canvas'); webgl = !!(window.WebGLRenderingContext && (canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))) } catch { webgl = false }
      setLightweight(media.matches || !webgl)
    }
    update(); media.addEventListener?.('change', update)
    return () => media.removeEventListener?.('change', update)
  }, [])
  return <div className={`agri-globe agri-globe-${size}${lightweight ? ' lightweight' : ''}`} role="img" aria-label="AgriVision interactive globe representing agriculture across growing regions">
    {lightweight ? <div className="static-globe"><span /><i /><b /></div> : <Canvas dpr={[1, 1.4]} camera={{ position: [0, 0, 3.25], fov: 40 }} gl={{ antialias: false, alpha: true, powerPreference: 'low-power' }}><ambientLight intensity={1.05} /><directionalLight position={[3, 2, 4]} intensity={2.1} color="#e7f2c9" /><pointLight position={[-3, -2, -2]} intensity={1.2} color="#50a987" /><GlobeModel /><OrbitControls enablePan={false} enableZoom={false} autoRotate autoRotateSpeed={.22} /></Canvas>}
  </div>
}

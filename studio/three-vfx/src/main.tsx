import React, { useEffect, useMemo, useRef } from "react"
import { createRoot } from "react-dom/client"
import * as THREE from "three"
import { Canvas, useFrame } from "@react-three/fiber"
import { OrbitControls } from "@react-three/drei"
import { EffectComposer, Bloom, Vignette } from "@react-three/postprocessing"
import {
  BatchedRenderer,
  ConstantValue,
  IntervalValue,
  ParticleSystem,
  PointEmitter,
  RenderMode,
  ConstantColor,
  Vector4,
} from "three.quarks"
import { Pane } from "tweakpane"

const params = {
  bloomIntensity: 1.25,
  rotationSpeed: 0.45,
  particleSpeed: 1.0,
}

function QuarksRig() {
  const batchRenderer = useMemo(() => new BatchedRenderer(), [])
  const groupRef = useRef<THREE.Group>(null)

  useEffect(() => {
    const ps = new ParticleSystem({
      duration: 5,
      looping: true,
      startLife: new IntervalValue(1.0, 2.2),
      startSpeed: new IntervalValue(0.8, 2.4),
      startSize: new IntervalValue(0.06, 0.16),
      startColor: new ConstantColor(new Vector4(1.0, 0.55, 0.18, 1.0)),
      worldSpace: true,
      emissionOverTime: new ConstantValue(60),
      shape: new PointEmitter(),
      material: new THREE.MeshBasicMaterial({
        color: 0xff944d,
        blending: THREE.AdditiveBlending,
        transparent: true,
        depthWrite: false,
      }),
      renderMode: RenderMode.BillBoard,
      renderOrder: 2,
    })
    batchRenderer.addSystem(ps)
    const g = groupRef.current
    if (g) {
      g.add(ps.emitter)
      g.add(batchRenderer)
    }
    return () => {
      ps.dispose()
      if (g) {
        g.remove(ps.emitter)
        g.remove(batchRenderer)
      }
    }
  }, [batchRenderer])

  useFrame((_, delta) => {
    const step = Math.min(delta, 1 / 24) * params.particleSpeed
    batchRenderer.update(step)
    if (groupRef.current) {
      groupRef.current.rotation.y += step * params.rotationSpeed
    }
  })

  return <group ref={groupRef} />
}

function App() {
  useEffect(() => {
    const hideUi = new URLSearchParams(window.location.search).has("render")
    if (hideUi) return
    const pane = new Pane({ title: "Motion Studio VFX" })
    pane.addBinding(params, "bloomIntensity", { min: 0, max: 3, step: 0.05 })
    pane.addBinding(params, "rotationSpeed", { min: 0, max: 3, step: 0.05 })
    pane.addBinding(params, "particleSpeed", { min: 0, max: 3, step: 0.05 })
    return () => pane.dispose()
  }, [])

  return (
    <Canvas camera={{ position: [0, 0, 6], fov: 45 }}>
      <color attach="background" args={["#05060a"]} />
      <ambientLight intensity={0.4} />
      <mesh>
        <icosahedronGeometry args={[1.1, 1]} />
        <meshStandardMaterial color="#f97316" wireframe emissive="#ea580c" emissiveIntensity={0.8} />
      </mesh>
      <QuarksRig />
      <OrbitControls enableDamping />
      <EffectComposer>
        <Bloom mipmapBlur luminanceThreshold={0.2} intensity={params.bloomIntensity} />
        <Vignette eskil={false} offset={0.15} darkness={0.75} />
      </EffectComposer>
    </Canvas>
  )
}

createRoot(document.getElementById("root")!).render(<App />)

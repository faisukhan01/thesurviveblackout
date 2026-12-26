import * as THREE from 'three'
import { useMemo } from 'react'
import { EffectComposer, Bloom, Vignette, ChromaticAberration, SMAA } from '@react-three/postprocessing'
import { useStore } from '../state/store'

/** Post stack by quality preset: low = none (CSS grain/vignette carry the mood). */
export default function Effects() {
  const quality = useStore((s) => s.settings.quality)
  const caOffset = useMemo(() => new THREE.Vector2(0.00045, 0.00055), [])
  if (quality === 0) return null
  return (
    <EffectComposer multisampling={quality === 1 ? 4 : 0}>
      <Bloom intensity={0.55} luminanceThreshold={0.22} luminanceSmoothing={0.25} mipmapBlur />
      <Vignette offset={0.24} darkness={0.78} />
      {quality === 2 && <ChromaticAberration offset={caOffset} radialModulation={false} modulationOffset={0} />}
      {quality === 2 && <SMAA />}
    </EffectComposer>
  )
}

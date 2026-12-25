import { useEffect, useMemo } from 'react';
import { useTexture } from '@react-three/drei';
import * as THREE from 'three';

export interface PBRSet {
  map: THREE.Texture;
  normalMap: THREE.Texture;
  roughnessMap: THREE.Texture;
}

function configureTexture(tex: THREE.Texture, repeatX: number, repeatY: number, isColor: boolean) {
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function usePBRSet(prefix: string, repeatX: number, repeatY: number): PBRSet {
  const [map, normalMap, roughnessMap] = useTexture([
    `/world/textures/${prefix}_diff.jpg`,
    `/world/textures/${prefix}_nor.jpg`,
    `/world/textures/${prefix}_rough.jpg`,
  ]);

  const set = useMemo(() => {
    const m = map.clone();
    const n = normalMap.clone();
    const r = roughnessMap.clone();
    configureTexture(m, repeatX, repeatY, true);
    configureTexture(n, repeatX, repeatY, false);
    configureTexture(r, repeatX, repeatY, false);
    return { map: m, normalMap: n, roughnessMap: r };
  }, [map, normalMap, roughnessMap, repeatX, repeatY]);

  useEffect(() => {
    return () => {
      set.map.dispose();
      set.normalMap.dispose();
      set.roughnessMap.dispose();
    };
  }, [set]);

  return set;
}

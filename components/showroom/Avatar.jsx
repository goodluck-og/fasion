'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import manifest from '../../public/models/manifest.json';
import { BASE_BODY } from '../../lib/store';
import { morphWeights, ZONE_COLORS } from '../../lib/showroom';

const SKIN = '#7A4A32';
const PLAIN = { trousers: '#1A1C26', shoes: '#3A2F28', shirt: '#D8D0BF', jacket: '#D8D0BF', dress: '#D8D0BF', body: SKIN };
const FEATHER = 0.035;

// Paints chest / waist / hip bands onto a garment from its own vertex heights.
function paintZones(geometry, zones, colors) {
  const position = geometry.attributes.position;
  let attribute = geometry.attributes.color;
  if (!attribute) {
    attribute = new THREE.BufferAttribute(new Float32Array(position.count * 3), 3);
    geometry.setAttribute('color', attribute);
  }
  const neutral = new THREE.Color(ZONE_COLORS.neutral);
  const bands = Object.entries(zones).map(([name, range]) => [new THREE.Color(colors[name]), range]);
  const out = new THREE.Color();
  for (let i = 0; i < position.count; i++) {
    const y = position.getY(i);
    out.copy(neutral);
    for (const [color, [low, high]] of bands) {
      const inside = THREE.MathUtils.smoothstep(y, low - FEATHER, low + FEATHER) * (1 - THREE.MathUtils.smoothstep(y, high - FEATHER, high + FEATHER));
      out.lerp(color, inside);
    }
    attribute.setXYZ(i, out.r, out.g, out.b);
  }
  attribute.needsUpdate = true;
}

export default function Avatar({ profile, pieces, color, colorTarget, zones }) {
  const gender = profile.gender === 'female' ? 'female' : 'male';
  const { scene } = useGLTF(`/models/${gender}.glb`, false);
  const group = useRef();

  // Own copy of geometry and materials, so painting never touches the cache.
  const { model, meshes } = useMemo(() => {
    const copy = scene.clone(true);
    const found = [];
    copy.traverse((object) => {
      if (!object.isMesh) return;
      const name = object.name.split(/[._]/)[0];
      object.geometry = object.geometry.clone();
      object.material = new THREE.MeshStandardMaterial({
        color: PLAIN[name] || '#888888',
        roughness: name === 'body' ? 0.55 : 0.72,
        side: THREE.DoubleSide,
      });
      object.frustumCulled = false;
      found.push({ name, mesh: object });
    });
    return { model: copy, meshes: found };
  }, [scene]);

  useEffect(() => () => meshes.forEach(({ mesh }) => { mesh.geometry.dispose(); mesh.material.dispose(); }), [meshes]);

  const zoneKey = zones ? Object.values(zones).join() : '';
  useEffect(() => {
    meshes.forEach(({ name, mesh }) => {
      mesh.visible = name === 'body' || pieces.includes(name);
      const painted = Boolean(zones) && name === colorTarget;
      if (painted) paintZones(mesh.geometry, manifest[gender].zones, zones);
      if (mesh.material.vertexColors !== painted) {
        mesh.material.vertexColors = painted;
        mesh.material.needsUpdate = true;
      }
      if (painted) mesh.material.color.set('#ffffff');
    });
  }, [meshes, gender, pieces.join(), colorTarget, zoneKey]);

  const weights = morphWeights(profile, BASE_BODY, manifest.step);
  const height = (profile.height || BASE_BODY.height) / 100 / manifest[gender].height;
  const target = useMemo(() => new THREE.Color(), []);

  useFrame((_, delta) => {
    const ease = 1 - Math.exp(-7 * Math.min(delta, 0.05));
    meshes.forEach(({ name, mesh }) => {
      for (const [key, index] of Object.entries(mesh.morphTargetDictionary || {})) {
        mesh.morphTargetInfluences[index] += ((weights[key] || 0) - mesh.morphTargetInfluences[index]) * ease;
      }
      if (mesh.material.vertexColors) return;
      target.set(name === colorTarget && color ? color : PLAIN[name]);
      mesh.material.color.lerp(target, ease);
    });
    const next = group.current.scale.x + (height - group.current.scale.x) * ease;
    group.current.scale.setScalar(next);
  });

  return (
    <group ref={group}>
      <primitive object={model} />
    </group>
  );
}

useGLTF.preload('/models/male.glb', false);

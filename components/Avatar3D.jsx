'use client';

import { useRef, useEffect } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { measurementsToScale } from '../lib/fitLogic';
import { BASE_BODY } from '../lib/store';

// ─── REAL .GLB MODEL PATHS ───────────────────────────────────────────────────
// EDIT HERE: each gender can offer more than one body-model variant. Add a
// new key here (and a matching label in MODEL_LABELS) once you drop another
// .glb into public/models/ — the signup page's variant picker reads both
// of these automatically, no other wiring needed.
const MODEL_PATH = {
  male: {
    base: '/models/male-base.glb',
    v2: '/models/male-base-v2.glb',
  },
  female: {
    base: '/models/female-base.glb',
    body1: '/models/body1.glb',
  },
};

// EDIT HERE: friendly names shown in the model-variant picker on the signup page.
export const MODEL_LABELS = {
  male: { base: 'Classic', v2: 'Athletic' },
  female: { base: 'Classic', body1: 'Alternate' },
};

// ─── BONE NAME MAP ────────────────────────────────────────────────────────────
// EDIT HERE: Open your .glb in https://gltf-viewer.donmccurdy.com → Scene graph
// → find the Armature → copy the exact bone names and paste them here. Only
// used if the model actually has an armature — see BODY_BANDS below for the
// fallback that makes a plain, unrigged base mesh respond to sliders too.
const BONE_NAME_MAP = {
  chest: 'Chest',
  waist: 'Spine1',
  hip: 'Hips',
  shoulder: 'Shoulders',
};

// ─── BODY BANDS (for unrigged / no-armature meshes) ──────────────────────────
// EDIT HERE: A plain base mesh (like the free3d.com "Final Base Mesh") has no
// bones, so BONE_NAME_MAP has nothing to grab and the model would otherwise
// never react to the chest/waist/hip/shoulder sliders. Instead we push/pull
// the mesh's own vertices directly: every vertex is bucketed by how far up
// the body it sits (0 = feet, 1 = head).
//   center — vertical position (0–1) of this body part on THIS mesh; if the
//            imported model bulges in the wrong place, nudge these numbers
//            until it lines up with reality.
// Bands are blended with straight-line interpolation between them (and down
// to a fixed multiplier of 1 at the feet/head), so there are never any hard
// edges — that's what caused the ring-shaped seams and the pinched neck.
const BODY_BANDS = [
  { measurement: 'hip', center: 0.30 },
  { measurement: 'waist', center: 0.46 },
  { measurement: 'chest', center: 0.62 },
  { measurement: 'shoulder', center: 0.76 },
];

// NOTE: bust is NOT a radial band like the others above. Scaling the whole
// x/z ring at a chest-ish height reads as the torso/stomach swelling on
// meshes whose real chest sits at a different height than assumed here —
// which is exactly the bug reported ("bust slider grows the stomach").
// Bust is instead applied as an independent, front-only push in the morph
// loop below (see BUST_BAND) so it only pushes the front of the chest
// outward, never the sides/back/belly.
function getBodyBands() {
  return BODY_BANDS;
}

// EDIT HERE: where (0–1 of body height) and how tall the front-only bust
// bulge sits. If it still lines up with the wrong area on a given female
// mesh, nudge `center` up (toward the head) or down (toward the feet).
const BUST_BAND = { center: 0.70, span: 0.10 };

// Smoothly interpolates the width multiplier for a given height fraction `t`
// by walking the sorted control points (feet=1 → each band → head=1) and
// linearly blending between whichever two points `t` falls between.
function bandMultiplierAt(t, controlPoints) {
  for (let i = 0; i < controlPoints.length - 1; i++) {
    const a = controlPoints[i];
    const b = controlPoints[i + 1];
    if (t >= a.t && t <= b.t) {
      const span = b.t - a.t || 1;
      return a.m + (b.m - a.m) * ((t - a.t) / span);
    }
  }
  return 1;
}

// ─── PLACEHOLDER BODY PROPORTIONS BY GENDER ──────────────────────────────────
// EDIT HERE: Tune these numbers to change how the placeholder mannequin looks
// for each gender without touching the real-model code.
//   shoulderW  — extra width multiplier applied to the shoulder/torso segment
//   hipW       — extra width multiplier applied to the hip segment
//   waistW     — extra width multiplier applied to the waist segment
//   bustRadius — radius of the bust spheres (female only; 0 = none)
const GENDER_SHAPE = {
  male:   { shoulderW: 1.06, hipW: 0.90, waistW: 1.02, bustRadius: 0    },
  female: { shoulderW: 0.90, hipW: 1.08, waistW: 0.92, bustRadius: 0.09 },
};

// ─── REAL MODEL COMPONENT ─────────────────────────────────────────────────────
// Used only when useRealModel={true} AND the .glb file is in /public/models/.
function RealAvatar({ scale, fitColor, gender, variant }) {
  const genderPaths = MODEL_PATH[gender] || MODEL_PATH.male;
  const modelPath = genderPaths[variant] || genderPaths.base;
  const { scene } = useGLTF(modelPath);
  const bones = useRef({});
  const targetScales = useRef({});
  // Normalization info + per-mesh vertex backups, computed once per model.
  const baseNormScale = useRef(1);
  const centerOffset = useRef({ x: 0, z: 0 });
  const groundOffset = useRef(0);
  const meshEntries = useRef([]); // [{ mesh, basePositions, minY, maxY }]

  useEffect(() => {
    bones.current = {};
    meshEntries.current = [];
    scene.traverse((obj) => {
      if (obj.isBone) bones.current[obj.name] = obj;
      if (obj.isMesh) {
        obj.material = obj.material.clone();
        // EDIT HERE: some FBX → glTF conversions flip triangle winding order,
        // which makes three.js's default back-face culling hide the entire
        // mesh from every angle (looks like "nothing rendered" even though
        // the geometry loaded fine). Rendering both sides is a small cost
        // but makes every converted model robust to that quirk.
        obj.material.side = THREE.DoubleSide;
        // Keep an untouched copy of the original vertex positions so we can
        // re-morph from the true base shape every time a slider changes,
        // instead of compounding distortions on top of the previous morph.
        obj.geometry = obj.geometry.clone();
        meshEntries.current.push({
          mesh: obj,
          basePositions: obj.geometry.attributes.position.array.slice(),
        });
      }
    });

    // ─── AUTO-NORMALIZE UNRIGGED MESHES ─────────────────────────────────
    // EDIT HERE: Plain base meshes exported straight from a modelling app
    // (no armature/bones — like a raw .obj converted to .glb) have no
    // bones for BONE_NAME_MAP to grab, so per-bone scaling below is a
    // no-op for them. Instead, measure the model's real bounding box once
    // and rescale/re-centre it to ~1.7 scene units tall with its feet on
    // the ground, so it matches the placeholder mannequin's proportions
    // regardless of what units it was originally modelled in. This runs
    // harmlessly even once a properly rigged model is swapped in later.
    const box = new THREE.Box3().setFromObject(scene);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);
    baseNormScale.current = size.y > 0 ? 1.7 / size.y : 1;
    centerOffset.current = { x: center.x, z: center.z };
    groundOffset.current = box.min.y;

    meshEntries.current.forEach((entry) => {
      entry.minY = box.min.y;
      entry.maxY = box.max.y;

      // Sample vertices in the chest/shoulder height range to estimate how
      // far the torso's surface normally sits from the centre axis, so the
      // arm-exclusion fade below has a sensible baseline for THIS mesh.
      const heightSpan = box.max.y - box.min.y || 1;
      const radii = [];
      for (let i = 0; i < entry.basePositions.length; i += 3) {
        const t = (entry.basePositions[i + 1] - box.min.y) / heightSpan;
        if (t < 0.5 || t > 0.8) continue;
        const x = entry.basePositions[i];
        const z = entry.basePositions[i + 2];
        radii.push(Math.sqrt(x * x + z * z));
      }
      radii.sort((a, b) => a - b);
      // EDIT HERE: guard against a contaminated sample — e.g. a T-pose
      // model's outstretched arms partly overlapping this height window
      // can otherwise drag the whole percentile up. A handful of vertices
      // sitting far outside the bulk of the sample get discarded before
      // picking the percentile, so arm-exclusion stays accurate for THIS
      // mesh instead of failing open (which used to make every slider drag
      // distort the entire body, not just the intended area).
      const roughMedian = radii.length ? radii[Math.floor(radii.length * 0.5)] : 1;
      const cleaned = radii.filter((r) => r <= roughMedian * 2.5);
      const source = cleaned.length ? cleaned : radii;
      entry.torsoRadius = source.length ? source[Math.floor(source.length * 0.35)] : 1;
    });
  }, [scene]);

  useEffect(() => {
    Object.entries(BONE_NAME_MAP).forEach(([measurement, boneName]) => {
      const value = scale[measurement];
      if (value) targetScales.current[boneName] = value;
    });

    // ─── MORPH UNRIGGED MESHES BY DIRECTLY MOVING VERTICES ────────────────
    // If bones.current stayed empty (no armature was found above), fall
    // back to nudging each vertex's X/Z position outward or inward based on
    // which BODY_BANDS region it falls in — this is what actually makes the
    // waist/chest/hip/shoulder sliders visibly change a plain base mesh.
    if (Object.keys(bones.current).length === 0) {
      const controlPoints = [
        { t: 0, m: 1 },
        ...getBodyBands().map((band) => ({ t: band.center, m: scale[band.measurement] || 1 })),
        { t: 1, m: 1 },
      ];
      // EDIT HERE: how strongly the bust value pushes the chest forward.
      // scale.bust of 1 = no change; > 1 pushes forward, < 1 pulls back in.
      const bustPushAmount = gender === 'female' ? (scale.bust || 1) - 1 : 0;

      meshEntries.current.forEach(({ mesh, basePositions, minY, maxY, torsoRadius }) => {
        const live = mesh.geometry.attributes.position.array;
        const heightSpan = maxY - minY || 1;
        // EDIT HERE: how far out (relative to the torso's own radius) a limb
        // vertex can sit before it's fully excluded from the width morph.
        const armStart = torsoRadius * 1.4;
        const armEnd = torsoRadius * 2.4;

        for (let i = 0; i < basePositions.length; i += 3) {
          const origX = basePositions[i];
          const origY = basePositions[i + 1];
          const origZ = basePositions[i + 2];
          const t = Math.min(1, Math.max(0, (origY - minY) / heightSpan));

          const multiplier = bandMultiplierAt(t, controlPoints);

          // Fade the morph out for vertices far from the centre axis (arms,
          // hands) so growing the chest/shoulders doesn't stretch limbs too.
          const radial = Math.sqrt(origX * origX + origZ * origZ);
          let armFactor = 1;
          if (radial > armStart) {
            armFactor = Math.max(0, 1 - (radial - armStart) / (armEnd - armStart));
          }
          const effectiveMultiplier = 1 + (multiplier - 1) * armFactor;

          live[i] = origX * effectiveMultiplier;
          live[i + 1] = origY;

          // EDIT HERE: front-only bust push — only affects vertices on the
          // front half (origZ > 0, matching the placeholder mannequin's bust
          // spheres) within the torso (armFactor keeps arms/hands excluded)
          // and within BUST_BAND's height window. Pushes depth only, so it
          // never widens the shoulders or waist the way a radial band would.
          let z = origZ * effectiveMultiplier;
          if (bustPushAmount !== 0 && origZ > 0) {
            const bustFade = Math.max(0, 1 - Math.abs(t - BUST_BAND.center) / BUST_BAND.span);
            if (bustFade > 0) {
              z += origZ * bustPushAmount * bustFade * armFactor;
            }
          }
          live[i + 2] = z;
        }
        mesh.geometry.attributes.position.needsUpdate = true;
        mesh.geometry.computeVertexNormals();
        mesh.geometry.computeBoundingSphere();
      });
    }
  }, [scale, gender]);

  // Smoothly animate bone scale toward target each frame instead of snapping,
  // so changing a measurement slider makes the avatar visibly grow/shrink.
  useFrame((_, delta) => {
    Object.entries(targetScales.current).forEach(([boneName, target]) => {
      const bone = bones.current[boneName];
      if (!bone) return;
      bone.scale.x = THREE.MathUtils.damp(bone.scale.x, target, 4, delta);
      bone.scale.z = THREE.MathUtils.damp(bone.scale.z, target, 4, delta);
    });

    // Overall height, on top of the one-time normalization scale computed
    // above. Width/depth stay tied to the fixed normalization scale — actual
    // width/depth changes come from the per-band vertex morph or bones
    // above, not from stretching the whole model sideways.
    const targetHeightScale = baseNormScale.current * (scale.height || 1);
    scene.scale.x = baseNormScale.current;
    scene.scale.z = baseNormScale.current;
    scene.scale.y = THREE.MathUtils.damp(scene.scale.y, targetHeightScale, 4, delta);
    scene.position.x = -centerOffset.current.x * scene.scale.x;
    scene.position.z = -centerOffset.current.z * scene.scale.z;
    scene.position.y = -groundOffset.current * scene.scale.y;
  });

  useEffect(() => {
    if (!fitColor) return;
    scene.traverse((obj) => {
      if (obj.isMesh) obj.material.color = new THREE.Color(fitColor);
    });
  }, [fitColor, scene]);

  return <primitive object={scene} />;
}

// ─── PLACEHOLDER MANNEQUIN ────────────────────────────────────────────────────
// Built from Three.js primitives — no external files needed.
// Once you add the real .glb files, pass useRealModel={true} to <Avatar3D>
// and this component is no longer used.
function PlaceholderAvatar({ scale, fitColor, gender }) {
  const color = fitColor || '#2B3A67';
  const mannequin = useRef();
  // Pick the proportion set for this gender (falls back to male)
  const g = GENDER_SHAPE[gender] || GENDER_SHAPE.male;

  // Subtle idle float animation
  useFrame((state) => {
    if (mannequin.current)
      mannequin.current.position.y = Math.sin(state.clock.elapsedTime * 1.25) * 0.025;
  });

  return (
    <group ref={mannequin}>
      {/* Head */}
      <mesh position={[0, 1.55, 0]}>
        <sphereGeometry args={[0.14, 24, 24]} />
        <meshStandardMaterial color={color} />
      </mesh>

      {/* Upper torso — shoulder width + gender offset control X scale */}
      <mesh position={[0, 1.15, 0]} scale={[scale.shoulder * g.shoulderW, 1, scale.chest]}>
        <capsuleGeometry args={[0.22, 0.4, 8, 16]} />
        <meshStandardMaterial color={color} />
      </mesh>

      {/* Female bust — two spheres, hidden for male (bustRadius = 0) */}
      {/* EDIT HERE: adjust the sphere positions [x, y, z] or radius below */}
      {g.bustRadius > 0 && (
        <>
          <mesh position={[-0.11, 1.1, 0.2]}>
            <sphereGeometry args={[g.bustRadius * scale.chest, 16, 12]} />
            <meshStandardMaterial color={color} />
          </mesh>
          <mesh position={[0.11, 1.1, 0.2]}>
            <sphereGeometry args={[g.bustRadius * scale.chest, 16, 12]} />
            <meshStandardMaterial color={color} />
          </mesh>
        </>
      )}

      {/* Waist */}
      <mesh position={[0, 0.72, 0]} scale={[scale.waist * g.waistW, 1, scale.waist * g.waistW]}>
        <capsuleGeometry args={[0.19, 0.28, 8, 16]} />
        <meshStandardMaterial color={color} />
      </mesh>

      {/* Hips — gender offset makes female hips wider than male at same measurement */}
      <mesh position={[0, 0.28, 0]} scale={[scale.hip * g.hipW, 1, scale.hip]}>
        <capsuleGeometry args={[0.22, 0.22, 8, 16]} />
        <meshStandardMaterial color={color} />
      </mesh>

      {/* Invisible height reference that drives overall vertical scale */}
      <mesh position={[0, -0.5, 0]} scale={[1, scale.height, 1]}>
        <boxGeometry args={[0.01, 0.01, 0.01]} />
      </mesh>
    </group>
  );
}

// ─── MAIN EXPORT ─────────────────────────────────────────────────────────────
// Props:
//   profile      — the active body profile object from lib/store.js
//   fitColor     — hex colour to tint the avatar based on verdict (optional)
//   useRealModel — set to true once your .glb files are in public/models/
//   variant      — which .glb variant to load for this gender (see MODEL_PATH above)
export default function Avatar3D({ profile, fitColor, useRealModel = false }) {
  const gender = profile?.gender || 'male';
  const variant = profile?.modelVariant || 'base';
  const scale = measurementsToScale(profile, BASE_BODY);

  return (
    <div className="w-full h-[420px] rounded-seam overflow-hidden bg-indigo/5 avatar-stage">
      <Canvas camera={{ position: [0, 1.2, 2.6], fov: 40 }}>
        <ambientLight intensity={0.7} />
        <directionalLight position={[2, 4, 3]} intensity={1} />
        {useRealModel ? (
          <RealAvatar scale={scale} fitColor={fitColor} gender={gender} variant={variant} />
        ) : (
          <PlaceholderAvatar scale={scale} fitColor={fitColor} gender={gender} />
        )}
        <OrbitControls
          enablePan={false}
          minDistance={1.5}
          maxDistance={4}
          target={[0, 1, 0]}
        />
      </Canvas>
    </div>
  );
}

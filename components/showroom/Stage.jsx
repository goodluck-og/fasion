'use client';

import { Component, Suspense, useEffect, useRef, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { CameraControls, CameraControlsImpl, ContactShadows, Environment, Lightformer, MeshReflectorMaterial, useProgress } from '@react-three/drei';
import Avatar from './Avatar';

// Height (metres) each view looks at, and how far the camera stands.
const VIEWS = {
  full: [0.87, 4.3],
  shoulder: [1.42, 2.1],
  chest: [1.26, 2.0],
  waist: [1.07, 2.0],
  hip: [0.9, 2.1],
};

function Rig({ view, shift, zoom, narrow }) {
  const controls = useRef();
  const canvas = useThree((state) => state.gl.domElement);
  const size = useThree((state) => state.size);

  useEffect(() => {
    // Let phones scroll the page with a vertical swipe over the model.
    canvas.style.touchAction = 'pan-y';
  }, [canvas]);

  useEffect(() => {
    const c = controls.current;
    if (!c) return;
    const animate = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const [y, distance] = VIEWS[view] || VIEWS.full;
    const d = distance * (narrow ? Math.max(1, 0.62 / (size.width / size.height)) : 1);
    c.setLookAt(0, y + 0.22, d, 0, y, 0, animate);
    // shift is a share of the screen width: positive moves the figure left.
    const visibleWidth = 2 * d * Math.tan((15 * Math.PI) / 180) * (size.width / size.height);
    c.setFocalOffset(narrow ? 0 : shift * visibleWidth, 0, 0, animate);
  }, [view, shift, narrow, size.width, size.height]);

  const { ACTION } = CameraControlsImpl;
  return (
    <CameraControls
      ref={controls}
      makeDefault
      minDistance={1.4}
      maxDistance={7}
      minPolarAngle={Math.PI * 0.32}
      maxPolarAngle={Math.PI * 0.52}
      mouseButtons={{ left: ACTION.ROTATE, middle: ACTION.NONE, right: ACTION.NONE, wheel: zoom ? ACTION.DOLLY : ACTION.NONE }}
      touches={{ one: ACTION.TOUCH_ROTATE, two: zoom ? ACTION.TOUCH_DOLLY : ACTION.NONE, three: ACTION.NONE }}
    />
  );
}

function ShowroomSet({ accent, narrow }) {
  return (
    <>
      <ambientLight intensity={0.25} />
      <directionalLight position={[-2.5, 3, 3]} intensity={1.7} color="#FFF0E0" />
      <directionalLight position={[3, 2, -1.5]} intensity={2.4} color={accent} />
      <directionalLight position={[-3, 1.5, -2]} intensity={1.2} color={accent} />
      {/* Local light panels for soft reflections: nothing is downloaded. */}
      <Environment resolution={128} frames={1}>
        <Lightformer intensity={1.4} position={[0, 4, 2]} scale={[6, 2, 1]} />
        <Lightformer intensity={0.7} position={[-4, 1, 1]} rotation-y={Math.PI / 2} scale={[4, 2, 1]} />
      </Environment>
      <mesh rotation-x={-Math.PI / 2} position-y={-0.004}>
        <circleGeometry args={[1.35, 72]} />
        {narrow ? (
          <meshStandardMaterial color="#0C0B10" roughness={0.35} metalness={0.4} />
        ) : (
          <MeshReflectorMaterial color="#141218" resolution={1024} blur={[300, 90]} mixBlur={1} mixStrength={6} roughness={0.8} metalness={0.5} mirror={0.6} />
        )}
      </mesh>
      <mesh rotation-x={-Math.PI / 2}>
        <ringGeometry args={[0.62, 0.632, 96]} />
        <meshBasicMaterial color={accent} toneMapped={false} />
      </mesh>
      <ContactShadows position={[0, 0.002, 0]} opacity={0.7} scale={2.4} blur={2.2} far={1.2} resolution={narrow ? 256 : 512} />
    </>
  );
}

// Lives outside the canvas: DOM inside it breaks React's clean-up.
function Loading() {
  const active = useProgress((state) => state.active);
  if (!active) return null;
  return <p role="status" className="absolute inset-0 grid place-items-center font-mono text-xs text-canvas/70">measuring…</p>;
}

class LoadBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

function Fallback() {
  return (
    <div className="absolute inset-0 grid place-items-center p-8 text-center font-body text-sm text-canvas/70">
      The 3D preview could not load on this device. Your measurements and fit results still work.
    </div>
  );
}

export default function Stage({ profile, pieces, color, colorTarget, zones, accent = '#FF6A2A', word, view = 'full', shift = 0, zoom = false }) {
  const [state, setState] = useState(null); // { webgl, narrow }

  useEffect(() => {
    const media = window.matchMedia('(max-width: 1023px)');
    const probe = document.createElement('canvas');
    const webgl = Boolean(probe.getContext('webgl2'));
    const update = () => setState({ webgl, narrow: media.matches });
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);

  return (
    <div className="absolute inset-0 overflow-hidden" style={{ background: `radial-gradient(ellipse at 50% 30%, ${accent}24, #0B0A0D 62%)` }}>
      {word && (
        <p key={word} aria-hidden="true" className="showroom-word" style={{ color: accent }}>
          {word}
        </p>
      )}
      {state && !state.webgl && <Fallback />}
      {state?.webgl && (
        <LoadBoundary fallback={<Fallback />}>
          <Canvas
            className="!absolute inset-0"
            aria-label="3D preview of your body wearing the garment. Drag to turn."
            camera={{ position: [0, 1.1, 4.3], fov: 30 }}
            dpr={[1, state.narrow ? 1.5 : 1.75]}
            gl={{ alpha: true, antialias: true }}
          >
            <ShowroomSet accent={accent} narrow={state.narrow} />
            <Suspense fallback={null}>
              <Avatar profile={profile} pieces={pieces} color={color} colorTarget={colorTarget} zones={zones} />
            </Suspense>
            <Rig view={view} shift={shift} zoom={zoom} narrow={state.narrow} />
          </Canvas>
          <Loading />
        </LoadBoundary>
      )}
    </div>
  );
}

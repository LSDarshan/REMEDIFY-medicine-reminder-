import { Canvas, useFrame } from '@react-three/fiber';
import { Environment, Float, ContactShadows } from '@react-three/drei';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';

function SoftGrid() {
  const meshRef = useRef(null);

  const material = useMemo(() => {
    return new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec2 vUv;
        uniform float uTime;

        float gridLine(float v, float w) {
          float gv = abs(fract(v) - 0.5);
          return smoothstep(w, 0.0, gv);
        }

        float plusMark(vec2 uv, vec2 c, float s) {
          vec2 p = (uv - c) / s;
          float a = smoothstep(0.10, 0.0, abs(p.x)) * smoothstep(0.50, 0.35, abs(p.y));
          float b = smoothstep(0.10, 0.0, abs(p.y)) * smoothstep(0.50, 0.35, abs(p.x));
          return max(a, b);
        }

        void main() {
          vec2 uv = vUv;
          float t = uTime * 0.08;

          vec2 p = (uv - 0.5) * vec2(1.8, 1.0);
          float g1 = gridLine(uv.x * 18.0 + t, 0.02);
          float g2 = gridLine(uv.y * 12.0 - t * 0.7, 0.02);
          float grid = (g1 + g2) * 0.12;

          // sprinkle a few "medical +" marks
          float pluses = 0.0;
          pluses += plusMark(uv, vec2(0.18, 0.28), 0.06);
          pluses += plusMark(uv, vec2(0.78, 0.22), 0.05);
          pluses += plusMark(uv, vec2(0.62, 0.68), 0.07);
          pluses += plusMark(uv, vec2(0.28, 0.72), 0.05);
          pluses *= 0.18;

          float vignette = smoothstep(1.25, 0.35, length(p));
          vec3 col = vec3(0.25, 0.95, 1.0) * (grid + pluses);
          gl_FragColor = vec4(col, (grid + pluses) * vignette);
        }
      `,
    });
  }, []);

  useFrame((_, delta) => {
    if (!meshRef.current) return;
    meshRef.current.material.uniforms.uTime.value += delta;
  });

  return (
    <mesh ref={meshRef} position={[0, 0, -2.4]}>
      <planeGeometry args={[100, 100, 1, 1]} />
      <primitive object={material} attach="material" />
    </mesh>
  );
}

function MistParticles() {
  const pointsRef = useRef(null);

  const { geom, mat } = useMemo(() => {
    const count = 420;
    const positions = new Float32Array(count * 3);
    const sizes = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const x = (Math.random() - 0.5) * 9.0;
      const y = Math.random() * 2.2 + 0.2;
      const z = (Math.random() - 0.5) * 6.5 - 1.0;
      positions[i * 3 + 0] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;
      sizes[i] = Math.random() * 1.2 + 0.3;
    }

    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    g.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));

    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
      },
      vertexShader: `
        uniform float uTime;
        attribute float aSize;
        varying float vFade;
        void main() {
          vec3 p = position;
          float t = uTime * 0.15;
          p.x += sin(p.z * 0.9 + t) * 0.18;
          p.z += cos(p.x * 0.9 + t) * 0.18;
          vFade = smoothstep(0.0, 0.7, p.y);
          vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
          gl_PointSize = (aSize * 9.0) / max(0.8, -mvPosition.z);
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        varying float vFade;
        void main() {
          vec2 uv = gl_PointCoord - 0.5;
          float d = length(uv);
          float a = smoothstep(0.5, 0.0, d);
          vec3 col = mix(vec3(0.06, 0.18, 0.30), vec3(0.22, 0.78, 0.74), a);
          gl_FragColor = vec4(col, a * 0.10 * vFade);
        }
      `,
    });

    return { geom: g, mat: m };
  }, []);

  useFrame((_, delta) => {
    if (!pointsRef.current) return;
    pointsRef.current.material.uniforms.uTime.value += delta;
    pointsRef.current.rotation.y += delta * 0.03;
  });

  return <points ref={pointsRef} geometry={geom} material={mat} position={[0, 0.0, -0.6]} />;
}

function HeartbeatLine() {
  const groupRef = useRef(null);
  const matRef = useRef(null);

  const geometry = useMemo(() => {
    // polyline in x-z plane (we'll tilt it)
    const pts = [];
    const N = 160;
    for (let i = 0; i < N; i++) {
      const x = (i / (N - 1) - 0.5) * 7.5;
      // periodic ECG-ish spikes
      const phase = (i / (N - 1)) * 6.0 * Math.PI;
      const base = Math.sin(phase) * 0.06;
      const spike = Math.exp(-Math.pow((Math.sin(phase * 0.5) - 0.85) * 6.0, 2.0)) * 0.55;
      const y = base + spike * 0.6;
      pts.push(new THREE.Vector3(x, y, 0));
    }
    return new THREE.BufferGeometry().setFromPoints(pts);
  }, []);

  useFrame((_, delta) => {
    if (matRef.current) matRef.current.opacity = 0.35 + Math.sin(Date.now() * 0.002) * 0.08;
    if (groupRef.current) groupRef.current.position.x = Math.sin(Date.now() * 0.00035) * 0.08;
    if (matRef.current) matRef.current.userData.t = (matRef.current.userData.t || 0) + delta;
  });

  return (
    <group ref={groupRef} position={[0, 1.15, -0.6]} rotation={[-0.35, 0, 0]}>
      <line geometry={geometry}>
        <lineBasicMaterial
          ref={matRef}
          color="#4fffe1"
          transparent
          opacity={0.36}
        />
      </line>
      <line geometry={geometry}>
        <lineBasicMaterial color="#bafcff" transparent opacity={0.12} />
      </line>
    </group>
  );
}

function PillField() {
  const instRef = useRef(null);

  const { offsets, axes, colors } = useMemo(() => {
    const count = 38;
    const offs = [];
    const ax = [];
    const cols = [];
    const palette = ['#f7fbff', '#e9f1ff', '#b8f7ee', '#a8c8ff', '#e4f0ff'];

    for (let i = 0; i < count; i++) {
      offs.push([
        (Math.random() - 0.5) * 8.2,
        Math.random() * 2.1 + 0.35,
        (Math.random() - 0.5) * 6.4 - 0.6,
      ]);
      ax.push([
        (Math.random() - 0.5) * 1.2,
        (Math.random() - 0.5) * 1.2,
        (Math.random() - 0.5) * 1.2,
      ]);
      cols.push(palette[Math.floor(Math.random() * palette.length)]);
    }
    return { offsets: offs, axes: ax, colors: cols };
  }, []);

  const capsuleGeo = useMemo(() => new THREE.CapsuleGeometry(0.09, 0.24, 8, 14), []);
  const tabletGeo = useMemo(() => new THREE.CylinderGeometry(0.11, 0.11, 0.06, 18), []);
  const mat = useMemo(() => {
    return new THREE.MeshPhysicalMaterial({
      metalness: 0.1,
      roughness: 0.2,
      clearcoat: 1.0,
      clearcoatRoughness: 0.14,
      sheen: 0.35,
      sheenRoughness: 0.6,
      transparent: true,
      opacity: 0.72,
      transmission: 0.06,
      thickness: 0.4,
      ior: 1.5,
      emissive: new THREE.Color('#102030'),
      emissiveIntensity: 0.5,
    });
  }, []);

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    if (!instRef.current) return;

    const dummy = new THREE.Object3D();
    const c = new THREE.Color();

    for (let i = 0; i < offsets.length; i++) {
      const [ox, oy, oz] = offsets[i];
      const [ax, ay, az] = axes[i];

      dummy.position.set(
        ox + Math.sin(t * 0.18 + i) * 0.08,
        oy + Math.sin(t * 0.22 + i * 1.7) * 0.07,
        oz + Math.cos(t * 0.16 + i * 1.3) * 0.08
      );
      dummy.rotation.set(t * 0.25 * ax + i * 0.02, t * 0.28 * ay + i * 0.03, t * 0.22 * az);

      const s = 0.95 + Math.sin(t * 0.22 + i) * 0.08;
      dummy.scale.setScalar(s);
      dummy.updateMatrix();
      instRef.current.setMatrixAt(i, dummy.matrix);

      c.set(colors[i]);
      instRef.current.setColorAt(i, c);
    }

    instRef.current.instanceMatrix.needsUpdate = true;
    if (instRef.current.instanceColor) instRef.current.instanceColor.needsUpdate = true;
  });

  return (
    <group>
      <instancedMesh ref={instRef} args={[capsuleGeo, mat, offsets.length]} />
    </group>
  );
}

function BackGlow() {
  const meshRef = useRef(null);

  const material = useMemo(() => {
    return new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { uTime: { value: 0 } },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec2 vUv;
        uniform float uTime;
        void main() {
          vec2 uv = vUv;
          float t = uTime * 0.08;
          vec2 p = (uv - 0.5) * vec2(1.6, 1.0);

          float a = 0.0;
          a += exp(-dot(p - vec2(-0.55, 0.25 + sin(t)*0.02), p - vec2(-0.55, 0.25 + sin(t)*0.02)) * 2.2) * 0.55;
          a += exp(-dot(p - vec2(0.55, -0.15 + cos(t)*0.02), p - vec2(0.55, -0.15 + cos(t)*0.02)) * 2.0) * 0.50;
          a += exp(-dot(p - vec2(0.08, 0.05), p - vec2(0.08, 0.05)) * 1.8) * 0.35;

          vec3 col = vec3(0.04, 0.08, 0.14);
          col += vec3(0.10, 0.95, 0.86) * a * 0.38;
          col += vec3(0.52, 0.55, 1.0) * a * 0.20;

          float v = smoothstep(1.25, 0.35, length(p));
          gl_FragColor = vec4(col, v * 0.86);
        }
      `,
    });
  }, []);

  useFrame((_, delta) => {
    if (!meshRef.current) return;
    meshRef.current.material.uniforms.uTime.value += delta;
  });

  return (
    <mesh ref={meshRef} position={[0, 1.0, -2.8]}>
      <planeGeometry args={[100, 100, 1, 1]} />
      <primitive object={material} attach="material" />
    </mesh>
  );
}

export default function WaterBackground() {
  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 0,
        pointerEvents: 'none',
      }}
      aria-hidden="true"
    >
      <Canvas
        dpr={[1, 2]}
        gl={{ antialias: true, alpha: true }}
        camera={{ position: [0, 1.9, 3.2], fov: 50, near: 0.1, far: 50 }}
      >
        <color attach="background" args={['#050505']} />
        <fog attach="fog" args={['#050505', 4.0, 18.0]} />
        <ambientLight intensity={0.4} color="#ffffff" />
        <directionalLight position={[2.5, 3.4, 1.2]} intensity={0.8} color="#ffffff" />
        <directionalLight position={[-2.8, 2.0, 2.4]} intensity={0.4} color="#4fa8ff" />
        <pointLight position={[0, 1.6, 1.2]} intensity={0.5} color="#ffffff" distance={10} />

        <Environment preset="night" />
        <BackGlow />
        <SoftGrid />
        <Float speed={1.2} rotationIntensity={0.25} floatIntensity={0.25}>
          <PillField />
        </Float>

        <ContactShadows
          opacity={0.10}
          scale={12}
          blur={2.8}
          far={6.5}
          resolution={512}
          color="#000000"
          position={[0, 0.08, 0]}
        />
      </Canvas>
    </div>
  );
}


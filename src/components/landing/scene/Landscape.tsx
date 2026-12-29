/** Céu de fim de tarde (a mesma hora do vídeo da abertura) com nuvens, serra ao fundo, lavoura, árvores, pátio, estrada e silos vizinhos. */
import { useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { blades, cards, leaves, random, ribs, sheet, speckle, tiled, yardEdge } from "./textures";

export const HORIZON = "#e9b48c";
type V = [number, number, number];

/** o céu é pintado por ponto, com nuvens que andam devagar */
const Sky = () => {
  const material = useRef<THREE.ShaderMaterial>(null);
  const uniforms = useMemo(
    () => ({
      top: { value: new THREE.Color("#454a78") },
      middle: { value: new THREE.Color("#b9849a") },
      bottom: { value: new THREE.Color(HORIZON) },
      time: { value: 0 },
    }),
    [],
  );
  useFrame(({ clock }) => {
    material.current!.uniforms.time.value = clock.elapsedTime;
  });
  return (
    <mesh userData={{ noShadow: true }}>
      <sphereGeometry args={[90, 48, 24]} />
      <shaderMaterial
        ref={material}
        side={THREE.BackSide}
        depthWrite={false}
        uniforms={uniforms}
        vertexShader={`
          varying vec3 dir;
          void main() {
            dir = position;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }`}
        fragmentShader={`
          uniform vec3 top;
          uniform vec3 middle;
          uniform vec3 bottom;
          uniform float time;
          varying vec3 dir;
          float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
          float noise(vec2 p) {
            vec2 i = floor(p), f = fract(p);
            f = f * f * (3.0 - 2.0 * f);
            return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
          }
          float fbm(vec2 p) {
            float v = 0.0, a = 0.5;
            for (int i = 0; i < 5; i++) { v += a * noise(p); p = p * 2.03 + 11.7; a *= 0.5; }
            return v;
          }
          void main() {
            vec3 d = normalize(dir);
            float h = max(d.y, 0.0);
            vec3 sky = mix(bottom, middle, smoothstep(0.0, 0.16, h));
            sky = mix(sky, top, smoothstep(0.12, 0.4, h));
            // sol baixo, à esquerda, como no vídeo
            float sun = max(dot(d, normalize(vec3(-0.5, 0.075, -1.0))), 0.0);
            sky += vec3(1.0, 0.36, 0.08) * pow(sun, 30.0) * 0.45 + vec3(1.0, 0.55, 0.18) * pow(sun, 420.0) * 0.45;
            vec2 p = d.xz / (h + 0.12);
            float n = fbm(p * vec2(0.9, 1.6) + vec2(time * 0.012, 0.0));
            float cloud = smoothstep(0.46, 0.78, n) * smoothstep(0.02, 0.14, h);
            vec3 lit = mix(vec3(0.24, 0.17, 0.27), vec3(1.0, 0.55, 0.34), smoothstep(0.5, 0.82, n));
            vec3 color = mix(sky, lit, cloud * 0.75);
            color = mix(color, vec3(1.0, 0.8, 0.42), smoothstep(0.99930, 0.99975, sun));
            gl_FragColor = vec4(color, 1.0);
            #include <colorspace_fragment>
          }`}
      />
    </mesh>
  );
};

/** faixa de serra em volta: quanto mais longe, mais azulada */
const Ridge = ({ radius, height, color, seed }: { radius: number; height: number; color: string; seed: number }) => {
  const geometry = useMemo(() => {
    const rnd = random(seed);
    const waves = [3, 7, 13, 29, 61].map((f, i) => ({ f, a: 1 / (i + 1.4), phase: rnd() * 6.28 }));
    const low = new THREE.Color(HORIZON);
    const high = new THREE.Color(color);
    const position: number[] = [];
    const colors: number[] = [];
    const index: number[] = [];
    for (let i = 0; i <= 360; i++) {
      const a = (i / 360) * Math.PI * 2;
      const wave = waves.reduce((sum, w) => sum + Math.sin(a * w.f + w.phase) * w.a, 0);
      const top = height * Math.max(0.25, 0.65 + wave * 0.35);
      const x = Math.sin(a) * radius;
      const z = Math.cos(a) * radius;
      position.push(x, -0.5, z, x, top, z);
      const base = low.clone().lerp(high, 0.35);
      colors.push(base.r, base.g, base.b, high.r, high.g, high.b);
      if (i < 360) index.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    g.setIndex(index);
    return g;
  }, [radius, height, color, seed]);
  return (
    <mesh geometry={geometry} userData={{ noShadow: true }}>
      <meshBasicMaterial vertexColors side={THREE.DoubleSide} fog={false} />
    </mesh>
  );
};

/** terreno com manchas de palha e de verde, para não ficar de uma cor só */
const Ground = () => {
  const geometry = useMemo(() => {
    const g = new THREE.PlaneGeometry(160, 160, 120, 120);
    const at = g.attributes.position;
    const green = new THREE.Color("#5f5a36");
    const straw = new THREE.Color("#9c8650");
    const c = new THREE.Color();
    const colors: number[] = [];
    for (let i = 0; i < at.count; i++) {
      const x = at.getX(i);
      const y = at.getY(i);
      const n = Math.sin(x * 0.21 + Math.sin(y * 0.13) * 2) + Math.sin(y * 0.33 + x * 0.07) + Math.sin((x - y) * 0.71) * 0.4;
      c.copy(green).lerp(straw, THREE.MathUtils.clamp(0.45 + n * 0.32, 0, 1));
      colors.push(c.r, c.g, c.b);
    }
    g.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    return g;
  }, []);
  const map = useMemo(() => {
    const t = speckle().clone();
    t.repeat.set(48, 48);
    return t;
  }, []);
  return (
    <mesh geometry={geometry} rotation-x={-Math.PI / 2} position-y={-0.03}>
      <meshStandardMaterial vertexColors map={map} roughness={1} />
    </mesh>
  );
};

/** pátio de cascalho e estrada de terra, com o rastro dos pneus */
const Yard = () => {
  const [yard, road] = useMemo(() => {
    const a = speckle().clone();
    a.repeat.set(9, 9);
    const b = speckle().clone();
    b.repeat.set(22, 1.4);
    return [a, b];
  }, []);
  const edge = useMemo(yardEdge, []);
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position-y={-0.012}>
        <circleGeometry args={[8.6, 72]} />
        <meshStandardMaterial color="#8f7c63" map={yard} alphaMap={edge} transparent roughness={1} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[26, -0.006, 2.6]}>
        <planeGeometry args={[40, 2.3]} />
        <meshStandardMaterial color="#86704f" map={road} roughness={1} />
      </mesh>
      {[2.05, 3.15].map((z) => (
        <mesh key={z} rotation-x={-Math.PI / 2} position={[26, -0.002, z]}>
          <planeGeometry args={[40, 0.34]} />
          <meshStandardMaterial color="#6b573c" map={road} roughness={1} />
        </mesh>
      ))}
    </group>
  );
};

/** lavoura em linhas, deixando livres o pátio e a estrada */
const Crops = () => {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const geometry = useMemo(() => cards(0.62, 0.46, 0.23, [0, Math.PI / 3, (Math.PI * 2) / 3], [0, 1, 0]), []);
  const map = useMemo(blades, []);
  const plants = useMemo(() => {
    const rnd = random(23);
    const list: { x: number; z: number; s: number; turn: number; c: THREE.Color }[] = [];
    for (let z = -20; z <= 13; z += 0.62) {
      for (let x = -30; x <= 30; x += 0.36) {
        const road = x > 4 && z > 1.2 && z < 4;
        const gap = Math.hypot(x, z * 1.05);
        if (gap < 7.9 || road) continue;
        list.push({
          x: x + rnd() * 0.2,
          z: z + rnd() * 0.18,
          // perto do pátio o capim vai baixando
          s: (0.6 + rnd() * 0.6) * (gap < 9.4 ? 0.65 : 1),
          turn: rnd() * Math.PI,
          c: new THREE.Color().setHSL(0.1 + rnd() * 0.06, 0.32 + rnd() * 0.18, 0.3 + rnd() * 0.2),
        });
      }
    }
    return list;
  }, []);
  useLayoutEffect(() => {
    const dummy = new THREE.Object3D();
    plants.forEach((p, i) => {
      dummy.position.set(p.x, -0.03, p.z);
      dummy.scale.setScalar(p.s);
      dummy.rotation.y = p.turn;
      dummy.updateMatrix();
      mesh.current!.setMatrixAt(i, dummy.matrix);
      mesh.current!.setColorAt(i, p.c);
    });
    mesh.current!.instanceMatrix.needsUpdate = true;
    mesh.current!.computeBoundingSphere();
  }, [plants]);
  return (
    <instancedMesh ref={mesh} args={[geometry, undefined, plants.length]}>
      <meshLambertMaterial map={map} alphaTest={0.4} />
    </instancedMesh>
  );
};

const LEAVES_PER_TREE = 90;

/** mata ao fundo: cada copa é um monte de punhados de folhas virados para fora */
const Trees = () => {
  const crown = useRef<THREE.InstancedMesh>(null);
  const trunk = useRef<THREE.InstancedMesh>(null);
  const geometry = useMemo(() => cards(0.62, 0.62, 0, [0], [0, 0, 1]), []);
  const map = useMemo(leaves, []);
  // o vento entra no shader das folhas: cada cartão balança conforme onde a árvore está e a altura da folha
  const wind = useMemo(() => ({ value: 0 }), []);
  const breeze = useMemo(
    () => (shader: { uniforms: Record<string, { value: number }>; vertexShader: string }) => {
      shader.uniforms.uWind = wind;
      shader.vertexShader = `uniform float uWind;\n${shader.vertexShader}`.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        vec4 wp = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        float sway = sin(uWind * 0.9 + wp.x * 0.35 + wp.z * 0.2) * 0.07 + sin(uWind * 1.9 + wp.x * 0.8 + wp.y) * 0.025;
        transformed.x += sway * clamp(wp.y * 0.3, 0.0, 1.6);`,
      );
    },
    [wind],
  );
  useFrame(({ clock }) => {
    wind.value = clock.elapsedTime;
  });
  const trees = useMemo(() => {
    const rnd = random(5);
    return Array.from({ length: 64 }, (_, i) => {
      // algumas altas e finas, como eucalipto
      const tall = rnd() > 0.72;
      return {
        x: -46 + i * 1.45 + rnd() * 1.6,
        z: -21 - rnd() * 8,
        s: 0.75 + rnd() * 0.75,
        wide: tall ? 0.55 : 0.8 + rnd() * 0.35,
        high: tall ? 1.6 : 0.8 + rnd() * 0.3,
        hue: 0.16 + rnd() * 0.09,
        light: 0.14 + rnd() * 0.08,
      };
    });
  }, []);
  useLayoutEffect(() => {
    const rnd = random(17);
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    const out = new THREE.Vector3();
    trees.forEach((t, i) => {
      const center = new THREE.Vector3(t.x, (0.65 + t.high) * t.s, t.z);
      for (let n = 0; n < LEAVES_PER_TREE; n++) {
        out.set(rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1).normalize();
        const r = 0.45 + Math.cbrt(rnd()) * 0.55;
        dummy.position.set(out.x * t.wide, out.y * t.high, out.z * t.wide).multiplyScalar(r * t.s).add(center);
        dummy.lookAt(dummy.position.x + out.x, dummy.position.y + out.y + 0.35, dummy.position.z + out.z);
        dummy.rotateZ(rnd() * 6.28);
        dummy.scale.setScalar(t.s * (0.75 + rnd() * 0.5));
        dummy.updateMatrix();
        const at = i * LEAVES_PER_TREE + n;
        crown.current!.setMatrixAt(at, dummy.matrix);
        // parte de baixo da copa mais escura
        crown.current!.setColorAt(at, color.setHSL(t.hue, 0.32, t.light + out.y * 0.05 + rnd() * 0.05));
      }
      dummy.position.set(t.x, 0.55 * t.s, t.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(t.s, t.s * 1.1, t.s);
      dummy.updateMatrix();
      trunk.current!.setMatrixAt(i, dummy.matrix);
    });
    [crown, trunk].forEach(({ current }) => {
      current!.instanceMatrix.needsUpdate = true;
      current!.computeBoundingSphere();
    });
  }, [trees]);
  return (
    <group>
      <instancedMesh ref={trunk} args={[undefined, undefined, trees.length]}>
        <cylinderGeometry args={[0.07, 0.13, 1.1, 6]} />
        <meshStandardMaterial color="#5d4a36" roughness={1} />
      </instancedMesh>
      <instancedMesh ref={crown} args={[geometry, undefined, trees.length * LEAVES_PER_TREE]}>
        <meshLambertMaterial map={map} alphaTest={0.35} onBeforeCompile={breeze} />
      </instancedMesh>
    </group>
  );
};

/** silo vizinho, ao fundo */
const Neighbor = ({ position, scale = 1 }: { position: V; scale?: number }) => {
  const wall = useMemo(
    () => Array.from({ length: 161 }, (_, i) => new THREE.Vector2(1.4 + Math.sin((i * Math.PI) / 2.5) * 0.018, (3.2 * i) / 160)),
    [],
  );
  const map = useMemo(sheet, []);
  const bump = useMemo(() => tiled(ribs, 96, 1), []);
  return (
    <group position={position} scale={scale}>
      <mesh position-y={0.06}>
        <cylinderGeometry args={[1.56, 1.62, 0.16, 48]} />
        <meshStandardMaterial color="#7b776e" roughness={0.95} />
      </mesh>
      <mesh>
        <latheGeometry args={[wall, 64]} />
        <meshStandardMaterial color="#c4ccd0" map={map} roughnessMap={map} bumpMap={bump} bumpScale={0.02} metalness={0.92} roughness={0.34} envMapIntensity={1.15} side={THREE.DoubleSide} />
      </mesh>
      {Array.from({ length: 24 }, (_, i) => (i * Math.PI) / 12).map((t) => (
        <mesh key={t} position={[Math.sin(t) * 1.43, 1.6, Math.cos(t) * 1.43]} rotation-y={t}>
          <boxGeometry args={[0.035, 3.2, 0.04]} />
          <meshStandardMaterial color="#5f6b70" metalness={0.85} roughness={0.42} />
        </mesh>
      ))}
      <mesh position-y={3.19}>
        <cylinderGeometry args={[1.5, 1.5, 0.07, 48, 1, true]} />
        <meshStandardMaterial color="#8c999e" metalness={0.8} roughness={0.35} side={THREE.DoubleSide} />
      </mesh>
      <mesh position-y={3.6}>
        <coneGeometry args={[1.5, 0.8, 24]} />
        <meshStandardMaterial color="#a7b1b6" metalness={0.85} roughness={0.38} flatShading />
      </mesh>
      <mesh position-y={4.08}>
        <cylinderGeometry args={[0.16, 0.22, 0.2, 16]} />
        <meshStandardMaterial color="#66757a" metalness={0.8} />
      </mesh>
    </group>
  );
};

const Landscape = () => (
  <group>
    <Sky />
    <Ridge radius={80} height={7.5} color="#80667f" seed={41} />
    <Ridge radius={62} height={3.6} color="#4d453f" seed={97} />
    <Ground />
    <Yard />
    <Crops />
    <Trees />
    <Neighbor position={[-6.4, 0, -10]} />
    <Neighbor position={[-2.4, 0, -13]} scale={1.15} />
    <Neighbor position={[6.8, 0, -9]} scale={1.1} />
  </group>
);

export default Landscape;

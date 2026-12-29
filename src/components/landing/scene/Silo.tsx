import { useLayoutEffect, useMemo, useRef, type MutableRefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { BASE, EAVE, GAP, HOT, RADIUS, WALL, explodeAt, heatField, heatLevel, hotPoint, polar, type SceneState } from "./shared";
import { kernels as grainMap, ribs, sheet, tiled } from "./textures";

const OPEN = { start: GAP / 2, length: Math.PI * 2 - GAP };
const PEAK = 3.2;
const SHOULDER = 2.7;

/** chapa ondulada: o raio oscila com a altura */
const wallProfile = (r: number) =>
  Array.from({ length: 171 }, (_, i) => new THREE.Vector2(r + Math.sin((i * Math.PI) / 2.5) * 0.022, BASE + (WALL * i) / 170));

const inOpen = (theta: number) => {
  const t = Math.atan2(Math.sin(theta), Math.cos(theta));
  return Math.abs(t) < GAP / 2 + 0.05;
};

const steel = { color: "#aeb8bd", metalness: 0.92, roughness: 0.34, envMapIntensity: 1.15, side: THREE.DoubleSide };
const darkSteel = { color: "#5f6b70", metalness: 0.85, roughness: 0.42 };

/** Gerador determinístico, para o grão ficar igual em toda visita. */
const random = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};

const Grain = ({ state }: { state: MutableRefObject<SceneState> }) => {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const shownHeat = useRef(-1);
  const shownKey = useRef(-1);

  const kernels = useMemo(() => {
    const rnd = random(7);
    const list: { pos: THREE.Vector3; rot: THREE.Euler; size: number; color: THREE.Color }[] = [];
    const push = (pos: THREE.Vector3) =>
      list.push({
        pos,
        rot: new THREE.Euler(rnd() * 3, rnd() * 3, rnd() * 3),
        size: 0.8 + rnd() * 0.5,
        color: new THREE.Color().setHSL(0.112 + rnd() * 0.025, 0.55 + rnd() * 0.15, 0.42 + rnd() * 0.14),
      });
    const top = (r: number) => THREE.MathUtils.lerp(PEAK, SHOULDER, r / RADIUS);

    // as duas faces do corte
    for (const side of [1, -1]) {
      const theta = (side * GAP) / 2;
      const out = new THREE.Vector3(-side * Math.cos(theta), 0, side * Math.sin(theta));
      for (let i = 0; i < 1500; i++) {
        const r = rnd() * (RADIUS - 0.08);
        const y = BASE + 0.05 + rnd() * (top(r) - BASE - 0.08);
        const [x, , z] = polar(theta, r);
        push(new THREE.Vector3(x, y, z).addScaledVector(out, rnd() * 0.035));
      }
    }
    // o monte no topo
    for (let i = 0; i < 1700; i++) {
      const r = Math.sqrt(rnd()) * (RADIUS - 0.08);
      const theta = OPEN.start + rnd() * OPEN.length;
      const [x, , z] = polar(theta, r);
      push(new THREE.Vector3(x, top(r) + rnd() * 0.04, z));
    }
    return list;
  }, []);

  useLayoutEffect(() => {
    const dummy = new THREE.Object3D();
    kernels.forEach((k, i) => {
      dummy.position.copy(k.pos);
      dummy.rotation.copy(k.rot);
      dummy.scale.set(k.size, k.size * 0.62, k.size * 0.78);
      dummy.updateMatrix();
      mesh.current!.setMatrixAt(i, dummy.matrix);
      mesh.current!.setColorAt(i, k.color);
    });
    mesh.current!.instanceMatrix.needsUpdate = true;
    mesh.current!.computeBoundingSphere();
  }, [kernels]);

  useFrame(() => {
    const s = state.current;
    const heat = heatLevel(s);
    const same = s.sim.key === shownKey.current;
    if (same && ((Math.abs(heat - shownHeat.current) < 0.015 && heat !== 0) || heat === shownHeat.current)) return;
    shownHeat.current = heat;
    shownKey.current = s.sim.key;
    const red = new THREE.Color("#ff3b1f");
    const c = new THREE.Color();
    kernels.forEach((k, i) => mesh.current!.setColorAt(i, c.copy(k.color).lerp(red, Math.min(1, heatField(s, k.pos) * 1.25))));
    mesh.current!.instanceColor!.needsUpdate = true;
  });

  const face = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(0, BASE);
    s.lineTo(RADIUS - 0.05, BASE);
    s.lineTo(RADIUS - 0.05, SHOULDER);
    s.lineTo(0, PEAK);
    return new THREE.ShapeGeometry(s);
  }, []);

  const heap = useMemo(() => [new THREE.Vector2(0.001, PEAK - 0.02), new THREE.Vector2(RADIUS - 0.05, SHOULDER - 0.02)], []);

  // a face do corte usa as próprias coordenadas como UV: 2,4 grãos por unidade de cena
  const faceMap = useMemo(() => tiled(grainMap, 1.3, 1.3), []);
  const heapMap = useMemo(() => tiled(grainMap, 9, 2), []);

  return (
    <group>
      {[1, -1].map((side) => (
        <mesh key={side} geometry={face} rotation-y={(side * GAP) / 2 - Math.PI / 2}>
          <meshStandardMaterial map={faceMap} bumpMap={faceMap} bumpScale={1.6} roughness={0.62} side={THREE.DoubleSide} />
        </mesh>
      ))}
      <mesh>
        <latheGeometry args={[heap, 64, OPEN.start, OPEN.length]} />
        <meshStandardMaterial map={heapMap} bumpMap={heapMap} bumpScale={1.6} roughness={0.62} side={THREE.DoubleSide} />
      </mesh>
      <instancedMesh ref={mesh} args={[undefined, undefined, kernels.length]}>
        <sphereGeometry args={[0.048, 8, 6]} />
        <meshStandardMaterial roughness={0.55} />
      </instancedMesh>
    </group>
  );
};

const CABLES: { theta: number; r: number }[] = [
  { theta: GAP / 2, r: 0.55 },
  { theta: GAP / 2, r: 1.18 },
  { theta: -GAP / 2, r: 0.55 },
  { theta: -GAP / 2, r: 1.18 },
  { theta: 0, r: 0 },
];
const LEVELS = [0.6, 1.02, 1.44, 1.86, 2.28, 2.7];

const Cables = ({ state }: { state: MutableRefObject<SceneState> }) => {
  const group = useRef<THREE.Group>(null);
  const sensors = useRef<(THREE.Mesh | null)[]>([]);

  const points = useMemo(
    () =>
      CABLES.map(({ theta, r }) => {
        const side = Math.sign(theta);
        const [x, , z] = polar(theta, r);
        // afasta o cabo da face do corte, para ele ficar à vista
        const off = side ? new THREE.Vector3(-side * Math.cos(theta), 0, side * Math.sin(theta)).multiplyScalar(0.09) : new THREE.Vector3(0, 0, 0.09);
        return new THREE.Vector3(x, 0, z).add(off);
      }),
    [],
  );

  useFrame(({ clock }) => {
    const { progress } = state.current;
    const explode = explodeAt(progress);
    group.current!.position.set(0, explode * 2.5, explode * 1.5);
    const ok = new THREE.Color("#35f0a0");
    const bad = new THREE.Color("#ff4a2b");
    const bright = new THREE.Color("#e9fff4");
    const v = new THREE.Vector3();
    sensors.current.forEach((m, i) => {
      if (!m) return;
      const c = Math.floor(i / LEVELS.length);
      const l = i % LEVELS.length;
      const p = points[c];
      const w = Math.min(1, heatField(state.current, v.set(p.x, LEVELS[l], p.z)) * 1.6);
      // uma leitura desce por cada cabo de tempos em tempos: um brilho que corre de sensor em sensor
      const read = Math.pow(Math.max(0, Math.sin(clock.elapsedTime * 1.3 - l * 0.55 - c * 1.1)), 6) * (1 - w);
      (m.material as THREE.MeshBasicMaterial).color.copy(ok).lerp(bad, w).lerp(bright, read * 0.8);
      m.scale.setScalar(1 + w * (0.45 + Math.sin(clock.elapsedTime * 6) * 0.25) + read * 0.35 + explode * 0.25);
    });
  });

  return (
    <group ref={group}>
      {points.map((p, c) => (
        <group key={c} position={[p.x, 0, p.z]}>
          <mesh position-y={2.05}>
            <cylinderGeometry args={[0.014, 0.014, 3.15, 8]} />
            <meshStandardMaterial color="#e8eef0" metalness={0.6} roughness={0.3} />
          </mesh>
          {LEVELS.map((y, l) => (
            <mesh key={y} position-y={y} ref={(m) => (sensors.current[c * LEVELS.length + l] = m)}>
              <sphereGeometry args={[0.058, 16, 12]} />
              <meshBasicMaterial color="#35f0a0" toneMapped={false} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
};

/** halo do ponto quente */
const Glow = ({ state }: { state: MutableRefObject<SceneState> }) => {
  const spot = useMemo(() => new THREE.Vector3(), []);
  const sprite = useRef<THREE.Sprite>(null);
  const light = useRef<THREE.PointLight>(null);
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 128;
    const ctx = canvas.getContext("2d")!;
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "rgba(255,120,60,0.95)");
    g.addColorStop(0.35, "rgba(255,60,20,0.45)");
    g.addColorStop(1, "rgba(255,40,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(canvas);
  }, []);

  useFrame(({ clock }) => {
    const heat = heatLevel(state.current);
    hotPoint(state.current, spot);
    sprite.current!.position.set(spot.x - 0.12, spot.y, spot.z + 0.22);
    light.current!.position.copy(sprite.current!.position);
    const pulse = 1 + Math.sin(clock.elapsedTime * 3) * 0.08;
    sprite.current!.scale.setScalar(1.7 * pulse * (0.4 + heat * 0.6));
    sprite.current!.material.opacity = heat * 0.9;
    light.current!.intensity = heat * 5 * pulse;
  });

  return (
    <>
      <sprite ref={sprite}>
        <spriteMaterial map={texture} transparent depthWrite={false} blending={THREE.AdditiveBlending} opacity={0} />
      </sprite>
      <pointLight ref={light} color="#ff5a2a" distance={3.5} intensity={0} />
    </>
  );
};

const Roof = ({ state }: { state: MutableRefObject<SceneState> }) => {
  const group = useRef<THREE.Group>(null);
  const cone = useMemo(() => [new THREE.Vector2(RADIUS + 0.11, EAVE), new THREE.Vector2(0.24, EAVE + 0.9)], []);
  const eave = useMemo(() => [new THREE.Vector2(RADIUS + 0.12, EAVE - 0.07), new THREE.Vector2(RADIUS + 0.14, EAVE + 0.02)], []);
  const seam = useMemo(() => {
    const from = new THREE.Vector3(0, EAVE + 0.015, RADIUS + 0.11);
    const to = new THREE.Vector3(0, EAVE + 0.915, 0.24);
    return { mid: from.clone().add(to).multiplyScalar(0.5), length: from.distanceTo(to), tilt: Math.atan2(to.z - from.z, to.y - from.y) };
  }, []);

  useFrame(() => {
    group.current!.position.y = explodeAt(state.current.progress) * 2.3;
  });

  return (
    <group ref={group}>
      <mesh>
        <latheGeometry args={[cone, 72, OPEN.start, OPEN.length]} />
        <meshStandardMaterial {...steel} color="#aebbbf" />
      </mesh>
      <mesh>
        <latheGeometry args={[eave, 72, OPEN.start, OPEN.length]} />
        <meshStandardMaterial {...steel} />
      </mesh>
      {Array.from({ length: 18 }, (_, i) => (i * Math.PI) / 9)
        .filter((t) => !inOpen(t))
        .map((t) => (
          <group key={t} rotation-y={t}>
            <mesh position={[0, seam.mid.y, seam.mid.z]} rotation-x={seam.tilt}>
              <boxGeometry args={[0.035, seam.length, 0.03]} />
              <meshStandardMaterial {...darkSteel} />
            </mesh>
          </group>
        ))}
      <mesh position-y={EAVE + 0.98}>
        <cylinderGeometry args={[0.17, 0.26, 0.2, 24]} />
        <meshStandardMaterial {...darkSteel} />
      </mesh>
      <mesh position-y={EAVE + 1.13}>
        <coneGeometry args={[0.28, 0.14, 24]} />
        <meshStandardMaterial {...darkSteel} />
      </mesh>
    </group>
  );
};

const Silo = ({ state }: { state: MutableRefObject<SceneState> }) => {
  const wall = useMemo(() => wallProfile(RADIUS), []);
  const map = useMemo(sheet, []);
  const bump = useMemo(() => tiled(ribs, 110, 1), []);
  return (
    <group>
      <mesh position-y={BASE / 2} receiveShadow>
        <cylinderGeometry args={[RADIUS + 0.22, RADIUS + 0.32, BASE, 64]} />
        <meshStandardMaterial color="#7b776e" roughness={0.95} />
      </mesh>
      <mesh>
        <latheGeometry args={[wall, 96, OPEN.start, OPEN.length]} />
        <meshStandardMaterial {...steel} color="#c4ccd0" map={map} roughnessMap={map} bumpMap={bump} bumpScale={0.02} envMapIntensity={1.3} />
      </mesh>
      {/* montantes externos */}
      {Array.from({ length: 24 }, (_, i) => (i * Math.PI) / 12)
        .filter((t) => !inOpen(t))
        .map((t) => (
          <mesh key={t} position={polar(t, RADIUS + 0.04, BASE + WALL / 2)} rotation-y={t}>
            <boxGeometry args={[0.04, WALL, 0.05]} />
            <meshStandardMaterial {...darkSteel} />
          </mesh>
        ))}
      {/* bordas do corte: a chapa com espessura e um fio claro na quina, como corte de desenho técnico */}
      {[GAP / 2, -GAP / 2].map((t) => (
        <group key={t} position={polar(t, RADIUS, BASE + WALL / 2)} rotation-y={t}>
          <mesh>
            <boxGeometry args={[0.09, WALL, 0.11]} />
            <meshStandardMaterial {...darkSteel} color="#3f4a4e" />
          </mesh>
          <mesh position-z={0.045}>
            <boxGeometry args={[0.1, WALL, 0.022]} />
            <meshStandardMaterial color="#eef3f4" metalness={0.6} roughness={0.3} />
          </mesh>
        </group>
      ))}
      {/* escada */}
      <group rotation-y={1.9}>
        {[-0.16, 0.16].map((x) => (
          <mesh key={x} position={[x, BASE + WALL / 2, RADIUS + 0.14]}>
            <boxGeometry args={[0.025, WALL, 0.025]} />
            <meshStandardMaterial color="#c9992f" metalness={0.45} roughness={0.55} />
          </mesh>
        ))}
        {Array.from({ length: 17 }, (_, i) => (
          <mesh key={i} position={[0, BASE + 0.15 + i * 0.2, RADIUS + 0.14]}>
            <boxGeometry args={[0.32, 0.02, 0.02]} />
            <meshStandardMaterial color="#c9992f" metalness={0.45} roughness={0.55} />
          </mesh>
        ))}
      </group>
      {/* duto de aeração */}
      <group rotation-y={-1.75}>
        <mesh position={[0, 0.55, RADIUS + 0.35]} rotation-x={Math.PI / 2}>
          <cylinderGeometry args={[0.24, 0.24, 0.7, 24]} />
          <meshStandardMaterial {...darkSteel} />
        </mesh>
        <mesh position={[0, 0.55, RADIUS + 0.72]}>
          <torusGeometry args={[0.24, 0.035, 10, 28]} />
          <meshStandardMaterial {...steel} />
        </mesh>
      </group>
      <Grain state={state} />
      <Cables state={state} />
      <Glow state={state} />
      <Roof state={state} />
    </group>
  );
};

export default Silo;

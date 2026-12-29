/** Acabamento do silo, elevador de grãos, grão caindo, calor, insetos e o caminhão do kit. */
import { useLayoutEffect, useMemo, useRef, type MutableRefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import Truck from "./Truck";
import { BASE, EAVE, GAP, HOT, RADIUS, WALL, at, explodeAt, heatLevel, hotPoint, polar, type SceneState } from "./shared";

interface Props { state: MutableRefObject<SceneState> }
type V = [number, number, number];

const OPEN = { start: GAP / 2, length: Math.PI * 2 - GAP };
const inOpen = (theta: number) => Math.abs(Math.atan2(Math.sin(theta), Math.cos(theta))) < GAP / 2 + 0.04;
const RINGS = [0.06, 0.9, 1.75, 2.6, WALL - 0.05].map((y) => BASE + y);
const steel = { color: "#aab8bc", metalness: 0.85, roughness: 0.32, side: THREE.DoubleSide };

/** cilindro fino ligando dois pontos */
export const Beam = ({ from, to, radius = 0.025, color = "#8b9a9f" }: { from: V; to: V; radius?: number; color?: string }) => {
  const { mid, length, quaternion } = useMemo(() => {
    const a = new THREE.Vector3(...from);
    const b = new THREE.Vector3(...to);
    const dir = b.clone().sub(a);
    return {
      mid: a.clone().add(b).multiplyScalar(0.5),
      length: dir.length(),
      quaternion: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize()),
    };
  }, [from, to]);
  return (
    <mesh position={mid} quaternion={quaternion}>
      <cylinderGeometry args={[radius, radius, length, 8]} />
      <meshStandardMaterial color={color} metalness={0.75} roughness={0.35} />
    </mesh>
  );
};

/** cintas de reforço com parafusos */
const Rings = () => {
  const bolts = useRef<THREE.InstancedMesh>(null);
  const places = useMemo(
    () =>
      RINGS.flatMap((y) =>
        Array.from({ length: 72 }, (_, i) => (i * Math.PI) / 36)
          .filter((t) => !inOpen(t))
          .map((t) => polar(t, RADIUS + 0.05, y)),
      ),
    [],
  );
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    places.forEach(([x, y, z], i) => bolts.current!.setMatrixAt(i, m.makeTranslation(x, y, z)));
    bolts.current!.instanceMatrix.needsUpdate = true;
    bolts.current!.computeBoundingSphere();
  }, [places]);
  return (
    <group>
      {RINGS.map((y) => (
        <mesh key={y}>
          <latheGeometry args={[[new THREE.Vector2(RADIUS + 0.04, y - 0.035), new THREE.Vector2(RADIUS + 0.04, y + 0.035)], 72, OPEN.start, OPEN.length]} />
          <meshStandardMaterial {...steel} />
        </mesh>
      ))}
      <instancedMesh ref={bolts} args={[undefined, undefined, places.length]}>
        <sphereGeometry args={[0.016, 8, 6]} />
        <meshStandardMaterial color="#4d5c60" metalness={0.9} roughness={0.3} />
      </instancedMesh>
    </group>
  );
};

/** porta de inspeção */
const Door = () => (
  <group rotation-y={1.35}>
    <group position={[0, BASE + 0.55, RADIUS + 0.05]}>
      <mesh>
        <boxGeometry args={[0.58, 0.82, 0.05]} />
        <meshStandardMaterial color="#56666a" metalness={0.8} roughness={0.4} />
      </mesh>
      <mesh position-z={0.03}>
        <boxGeometry args={[0.46, 0.7, 0.03]} />
        <meshStandardMaterial color="#c3ced1" metalness={0.75} roughness={0.35} />
      </mesh>
      <mesh position={[0.15, 0, 0.065]}>
        <boxGeometry args={[0.05, 0.16, 0.03]} />
        <meshStandardMaterial color="#e0a526" metalness={0.5} roughness={0.4} />
      </mesh>
    </group>
  </group>
);

/** guarda-corpo do telhado, sobe junto com ele */
const Rail = ({ state }: Props) => {
  const group = useRef<THREE.Group>(null);
  useFrame(() => {
    group.current!.position.y = explodeAt(state.current.progress) * 2.3;
  });
  return (
    <group ref={group}>
      {Array.from({ length: 24 }, (_, i) => (i * Math.PI) / 12)
        .filter((t) => !inOpen(t))
        .map((t) => (
          <mesh key={t} position={polar(t, RADIUS + 0.17, EAVE + 0.15)}>
            <cylinderGeometry args={[0.014, 0.014, 0.3, 6]} />
            <meshStandardMaterial color="#e0a526" metalness={0.5} roughness={0.45} />
          </mesh>
        ))}
      <mesh position-y={EAVE + 0.3} rotation={[-Math.PI / 2, 0, GAP / 2 - Math.PI / 2]}>
        <torusGeometry args={[RADIUS + 0.17, 0.018, 8, 96, Math.PI * 2 - GAP]} />
        <meshStandardMaterial color="#e0a526" metalness={0.5} roughness={0.45} />
      </mesh>
    </group>
  );
};

/** torre do elevador de grãos, com o tubo que abastece o silo */
const Elevator = ({ state }: Props) => {
  const spout = useRef<THREE.Group>(null);
  useFrame(() => {
    spout.current!.visible = explodeAt(state.current.progress) < 0.06;
  });
  const [x, z, h, s] = [-2.5, -2.3, 5.9, 0.28];
  const corners: [number, number][] = [[-s, -s], [s, -s], [s, s], [-s, s]];
  return (
    <group>
      {corners.map(([dx, dz]) => (
        <Beam key={`${dx}${dz}`} from={[x + dx, 0, z + dz]} to={[x + dx, h, z + dz]} radius={0.032} />
      ))}
      {Array.from({ length: 8 }, (_, level) =>
        corners.map(([dx, dz], i) => {
          const [ex, ez] = corners[(i + 1) % 4];
          const y = (h / 8) * level;
          return (
            <group key={`${level}-${i}`}>
              <Beam from={[x + dx, y, z + dz]} to={[x + ex, y + h / 8, z + ez]} radius={0.012} />
              <Beam from={[x + dx, y + h / 8, z + dz]} to={[x + ex, y + h / 8, z + ez]} radius={0.012} />
            </group>
          );
        }),
      )}
      <mesh position={[x, h + 0.22, z]}>
        <boxGeometry args={[0.78, 0.5, 0.6]} />
        <meshStandardMaterial color="#e0a526" metalness={0.45} roughness={0.45} />
      </mesh>
      <mesh position={[x, 0.3, z]}>
        <boxGeometry args={[0.8, 0.6, 0.7]} />
        <meshStandardMaterial color="#56666a" metalness={0.7} roughness={0.4} />
      </mesh>
      <group ref={spout}>
        <Beam from={[x, h + 0.2, z]} to={[0, EAVE + 1.18, 0]} radius={0.11} color="#c3ced1" />
      </group>
    </group>
  );
};

/** grão caindo dentro do silo, visto pelo corte */
const Pour = ({ state }: Props) => {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const seeds = useMemo(() => Array.from({ length: 110 }, (_, i) => ({ t: i / 110, a: i * 2.4, r: 0.03 + (i % 7) * 0.016 })), []);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  useFrame(({ clock }) => {
    const p = state.current.progress;
    mesh.current!.visible = explodeAt(p) < 0.06 && heatLevel(state.current) < 0.6;
    seeds.forEach((s, i) => {
      const t = (s.t + clock.elapsedTime * 0.75) % 1;
      const spread = s.r * (0.4 + t * 2.2);
      dummy.position.set(Math.cos(s.a) * spread, EAVE + 0.85 - t * t * 1.35, Math.sin(s.a) * spread + 0.12);
      dummy.rotation.set(s.a, t * 9, 0);
      dummy.updateMatrix();
      mesh.current!.setMatrixAt(i, dummy.matrix);
    });
    mesh.current!.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, seeds.length]} frustumCulled={false}>
      <sphereGeometry args={[0.035, 6, 5]} />
      <meshStandardMaterial color="#b9801f" roughness={0.6} />
    </instancedMesh>
  );
};

/** ondas de calor subindo do ponto quente e insetos andando em volta */
const Infestation = ({ state }: Props) => {
  const wisps = useRef<THREE.Group>(null);
  const bugs = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  // normal da face do corte onde fica o foco
  const out = useMemo(() => new THREE.Vector3(-Math.cos(GAP / 2), 0, Math.sin(GAP / 2)), []);
  const along = useMemo(() => new THREE.Vector3(Math.sin(GAP / 2), 0, Math.cos(GAP / 2)), []);
  const spotTmp = useMemo(() => new THREE.Vector3(), []);
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 64;
    const ctx = canvas.getContext("2d")!;
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "rgba(255,140,60,0.8)");
    g.addColorStop(1, "rgba(255,90,20,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(canvas);
  }, []);

  useFrame(({ clock }) => {
    const p = state.current.progress;
    const heat = heatLevel(state.current);
    const time = clock.elapsedTime;
    // tudo gira em volta do foco de agora: o da simulação no passo 2, o do aviso no passo 5
    const spot = hotPoint(state.current, spotTmp);
    wisps.current!.visible = heat > 0.02;
    wisps.current!.children.forEach((child, i) => {
      const sprite = child as THREE.Sprite;
      const t = (i / wisps.current!.children.length + time * 0.22) % 1;
      sprite.position.copy(spot).addScaledVector(out, 0.16).addScaledVector(along, Math.sin(i * 7 + time) * 0.22 * t);
      sprite.position.y += t * 1.5;
      sprite.scale.setScalar(0.16 + t * 0.3);
      sprite.material.opacity = heat * Math.sin(t * Math.PI) * 0.65;
    });

    // os bichos só aparecem com o foco aceso; grão tranquilo não tem bicho
    const swarm = at(p, 1) * Math.min(1, heat * 1.6);
    bugs.current!.visible = swarm > 0.02;
    for (let i = 0; i < bugs.current!.count; i++) {
      const a = i * 2.39 + time * (0.25 + (i % 5) * 0.08) * (i % 2 ? 1 : -1);
      const r = 0.12 + ((i * 37) % 100) / 190;
      dummy.position.copy(spot).addScaledVector(out, 0.1).addScaledVector(along, Math.cos(a) * r);
      dummy.position.y += Math.sin(a) * r * 0.85;
      dummy.lookAt(dummy.position.clone().add(out));
      dummy.rotateZ(a + (i % 2 ? Math.PI : 0));
      dummy.scale.set(0.55 * swarm, swarm, 0.45 * swarm);
      dummy.updateMatrix();
      bugs.current!.setMatrixAt(i, dummy.matrix);
    }
    bugs.current!.instanceMatrix.needsUpdate = true;
  });

  return (
    <group>
      <group ref={wisps}>
        {Array.from({ length: 22 }, (_, i) => (
          <sprite key={i}>
            <spriteMaterial map={texture} transparent depthWrite={false} opacity={0} />
          </sprite>
        ))}
      </group>
      <instancedMesh ref={bugs} args={[undefined, undefined, 34]} frustumCulled={false}>
        <sphereGeometry args={[0.05, 8, 6]} />
        <meshStandardMaterial color="#2b1b10" roughness={0.5} />
      </instancedMesh>
    </group>
  );
};

const Details = ({ state }: Props) => (
  <group>
    <Rings />
    <Door />
    <Rail state={state} />
    <Elevator state={state} />
    <Pour state={state} />
    <Infestation state={state} />
    <Truck state={state} />
  </group>
);

export default Details;

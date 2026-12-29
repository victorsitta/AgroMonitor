import { useMemo, useRef, type MutableRefObject, type ReactNode } from "react";
import { useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import { BellRing, Cloud } from "lucide-react";
import * as THREE from "three";
import Label from "./Label";
import { Co2, Gateway, Weather } from "./Models";
import { EAVE, HOT, at, explodeAt, smooth, type PartId, type SceneState } from "./shared";

type V = [number, number, number];
interface Props { state: MutableRefObject<SceneState> }

/** peça que sai do lugar instalado quando o kit é desmontado */
const Part = ({ state, home, away, children }: Props & { home: V; away: V; children: ReactNode }) => {
  const ref = useRef<THREE.Group>(null);
  const from = useMemo(() => new THREE.Vector3(...home), [home]);
  const to = useMemo(() => new THREE.Vector3(...away), [away]);
  useFrame(({ clock }) => {
    const e = explodeAt(state.current.progress);
    ref.current!.position.lerpVectors(from, to, e);
    ref.current!.position.y += Math.sin(clock.elapsedTime * 1.6 + from.x) * 0.06 * e;
    ref.current!.scale.setScalar(1 + e * 0.35);
  });
  return <group ref={ref}>{children}</group>;
};

const Post = ({ x, z, height }: { x: number; z: number; height: number }) => (
  <group position={[x, 0, z]}>
    <mesh position-y={height / 2}>
      <cylinderGeometry args={[0.045, 0.055, height, 16]} />
      <meshStandardMaterial color="#8b9a9f" metalness={0.8} roughness={0.35} />
    </mesh>
    <mesh position-y={0.04}>
      <cylinderGeometry args={[0.2, 0.22, 0.08, 24]} />
      <meshStandardMaterial color="#8d9690" roughness={0.9} />
    </mesh>
  </group>
);

/** conchas que giram no topo do sensor do ar: o vento visível */
const Anemometer = () => {
  const cups = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    cups.current!.rotation.y += dt * 3.2;
  });
  return (
    <group position={[0, 0.69, 0]}>
      <mesh position-y={0.08}>
        <cylinderGeometry args={[0.012, 0.012, 0.16, 8]} />
        <meshStandardMaterial color="#8b9a9f" metalness={0.9} roughness={0.3} />
      </mesh>
      <group ref={cups} position-y={0.16}>
        {[0, 1, 2].map((i) => {
          const a = (i * Math.PI * 2) / 3;
          return (
            <group key={i} rotation-y={a}>
              <mesh position={[0.07, 0, 0]} rotation-z={Math.PI / 2}>
                <cylinderGeometry args={[0.006, 0.006, 0.14, 6]} />
                <meshStandardMaterial color="#8b9a9f" metalness={0.9} roughness={0.3} />
              </mesh>
              <mesh position={[0.14, 0, 0]} rotation-y={Math.PI / 2}>
                <sphereGeometry args={[0.03, 10, 8, 0, Math.PI]} />
                <meshStandardMaterial color="#eceeec" roughness={0.5} side={THREE.DoubleSide} />
              </mesh>
            </group>
          );
        })}
      </group>
    </group>
  );
};

/** led da central piscando devagar: ela está ligada e lendo */
const Blink = ({ position }: { position: V }) => {
  const mat = useRef<THREE.MeshBasicMaterial>(null);
  useFrame(({ clock }) => {
    mat.current!.opacity = 0.35 + 0.65 * Math.max(0, Math.sin(clock.elapsedTime * 2.2));
  });
  return (
    <mesh position={position}>
      <sphereGeometry args={[0.034, 12, 10]} />
      <meshBasicMaterial ref={mat} color="#35f0a0" transparent toneMapped={false} />
    </mesh>
  );
};

const ANTENNA = new THREE.Vector3(3.17, 2.35, 0.8);
/** onde o celular da pessoa aparece, recebendo o aviso */
const PHONE = new THREE.Vector3(4.35, 3.45, 2.2);
const CLOUD = new THREE.Vector3(2.8, 5.3, 0.8);
/** quantos brilhos correm em cada trecho e o tamanho de cada ponto da cauda */
const PULSES = 2;
const TAIL = [1, 0.72, 0.5, 0.32];

/** o sinal que vai do silo à central e da central para a internet */
const Signals = ({ state }: Props) => {
  const group = useRef<THREE.Group>(null);
  const dots = useRef<(THREE.Group | null)[]>([]);
  const rings = useRef<(THREE.Mesh | null)[]>([]);
  const cloud = useRef<HTMLDivElement>(null);
  const phone = useRef<HTMLDivElement>(null);
  const phoneIn = useRef(false);
  const curves = useMemo(
    () => [
      new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, EAVE + 1.2, 0), new THREE.Vector3(2.2, EAVE + 1.6, 0.8), ANTENNA),
      new THREE.QuadraticBezierCurve3(ANTENNA, new THREE.Vector3(3.9, 3.9, 0.8), CLOUD),
      new THREE.QuadraticBezierCurve3(CLOUD, new THREE.Vector3(4.3, 5.0, 1.6), PHONE),
    ],
    [],
  );
  // fio verde escuro com um contorno branco, para aparecer no céu e no campo
  const wires = useMemo(
    () =>
      curves.map((c) => ({
        core: new THREE.TubeGeometry(c, 64, 0.017, 8),
        halo: new THREE.TubeGeometry(c, 64, 0.042, 8),
        mesh: [] as THREE.Mesh[],
      })),
    [curves],
  );
  const materials = useMemo(
    () => ({
      core: new THREE.MeshBasicMaterial({ color: "#0b7a52", transparent: true, toneMapped: false }),
      halo: new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, side: THREE.BackSide, depthWrite: false, toneMapped: false }),
    }),
    [],
  );

  useFrame(({ clock, camera }) => {
    const o = smooth(2.6, 3.1, state.current.progress);
    group.current!.visible = o > 0.02;
    if (cloud.current) {
      cloud.current.style.opacity = String(o);
      cloud.current.style.visibility = o < 0.05 ? "hidden" : "visible";
    }
    // o trecho até o celular só existe no passo do aviso; a mensagem "chega" quando o passo assenta
    const warn = at(state.current.progress, 4);
    if (phone.current) {
      phone.current.style.opacity = String(warn);
      phone.current.style.visibility = warn < 0.05 ? "hidden" : "visible";
      const on = warn > 0.9;
      if (on !== phoneIn.current) {
        phoneIn.current = on;
        phone.current.classList.toggle("in", on);
      }
    }
    if (o <= 0.02) return;
    materials.core.opacity = o;
    materials.halo.opacity = o * 0.9;
    wires[2].mesh.forEach((m) => (m.visible = warn > 0.05));
    dots.current.forEach((dot, i) => {
      if (!dot) return;
      const pulse = Math.floor(i / TAIL.length);
      const k = i % TAIL.length;
      const curve = Math.floor(pulse / PULSES);
      const t = (clock.elapsedTime * 0.38 + (pulse % PULSES) / PULSES) % 1;
      const at = t - k * 0.035;
      dot.visible = at > 0 && (curve < 2 || warn > 0.5);
      if (at > 0) curves[curve].getPoint(at, dot.position);
      dot.scale.setScalar(o * TAIL[k]);
    });
    // ondas que saem da antena e do ponto de chegada
    rings.current.forEach((ring, i) => {
      if (!ring) return;
      const t = (clock.elapsedTime * 0.55 + (i % 2) / 2) % 1;
      ring.quaternion.copy(camera.quaternion);
      ring.scale.setScalar(0.35 + t * 1.1);
      (ring.material as THREE.MeshBasicMaterial).opacity = o * (1 - t) * 0.85;
    });
  });

  return (
    <group ref={group}>
      {wires.map((w, i) => (
        <group key={i}>
          <mesh geometry={w.halo} material={materials.halo} ref={(m) => m && (w.mesh[0] = m)} />
          <mesh geometry={w.core} material={materials.core} ref={(m) => m && (w.mesh[1] = m)} />
        </group>
      ))}
      {Array.from({ length: curves.length * PULSES * TAIL.length }, (_, i) => (
        <group key={i} ref={(d) => (dots.current[i] = d)}>
          <mesh>
            <sphereGeometry args={[0.075, 14, 10]} />
            <meshBasicMaterial color="#14c27c" toneMapped={false} />
          </mesh>
          <mesh>
            <sphereGeometry args={[0.115, 14, 10]} />
            <meshBasicMaterial color="#ffffff" side={THREE.BackSide} toneMapped={false} />
          </mesh>
        </group>
      ))}
      {[ANTENNA, ANTENNA].map((p, i) => (
        <mesh key={i} position={p} ref={(r) => (rings.current[i] = r)}>
          <ringGeometry args={[0.3, 0.345, 48]} />
          <meshBasicMaterial color="#0b7a52" transparent depthWrite={false} side={THREE.DoubleSide} toneMapped={false} />
        </mesh>
      ))}
      <Html position={PHONE} center zIndexRange={[6, 0]} style={{ pointerEvents: "none" }}>
        <div ref={phone} className="lp-phone" style={{ opacity: 0, visibility: "hidden" }} aria-hidden="true">
          <header>
            <i><BellRing size={11} /></i>
            <b>AgroMonitor</b>
            <small>agora</small>
          </header>
          <p>Silo D passou do limite: <b>32,1°</b></p>
          <span>Seu celular</span>
        </div>
      </Html>
      <Html position={CLOUD} center zIndexRange={[5, 0]} style={{ pointerEvents: "none" }}>
        <div ref={cloud} className="lp-cloud" style={{ opacity: 0, visibility: "hidden" }}>
          <i>
            <Cloud size={15} aria-hidden="true" />
          </i>
          <span>
            Servidor<em> AgroMonitor</em>
          </span>
        </div>
      </Html>
    </group>
  );
};

const GATEWAY_HOME: V = [2.95, 1.4, 0.8];
const GATEWAY_AWAY: V = [3.0, 2.7, 2.1];
const WEATHER_HOME: V = [-3.05, 1.55, 0.7];
const WEATHER_AWAY: V = [-3.0, 3.0, 1.7];
const CO2_HOME: V = [-2.05, 0.95, 1.55];
const CO2_AWAY: V = [-1.9, 1.5, 3.0];

const Equipment = ({ state, onPick }: Props & { onPick: (part: PartId) => void }) => (
  <group>
    <Post x={GATEWAY_HOME[0]} z={GATEWAY_HOME[2] - 0.22} height={1.5} />
    <Post x={WEATHER_HOME[0]} z={WEATHER_HOME[2]} height={1.48} />
    <Post x={CO2_HOME[0]} z={CO2_HOME[2] - 0.15} height={0.95} />
    <Part state={state} home={GATEWAY_HOME} away={GATEWAY_AWAY}>
      <Gateway />
      <Blink position={[0, -0.14, 0.152]} />
      <Label state={state} position={[0, -0.78, 0]} show={(p) => at(p, 2)} onClick={() => onPick("central")}>Central</Label>
      <Label state={state} position={[0, -0.78, 0]} show={(p) => at(p, 3)} tone="you">Você instala</Label>
    </Part>
    <Part state={state} home={WEATHER_HOME} away={WEATHER_AWAY}>
      <Weather />
      <Anemometer />
      <Label state={state} position={[0, -0.4, 0]} show={(p) => at(p, 2)} onClick={() => onPick("ar")}>Ar de fora</Label>
      <Label state={state} position={[0, -0.4, 0]} show={(p) => at(p, 3)} tone="you">Você instala</Label>
    </Part>
    <Part state={state} home={CO2_HOME} away={CO2_AWAY}>
      <Co2 />
      <Label state={state} position={[0, -0.45, 0]} show={(p) => at(p, 2)} onClick={() => onPick("co2")}>CO₂, em breve</Label>
    </Part>
    <Label state={state} position={[0.2, 5.6, 1.6]} show={(p) => at(p, 2)} onClick={() => onPick("cabo")}>Cabos de temperatura</Label>
    <Label state={state} position={[0.2, 3.35, 1.3]} show={(p) => at(p, 3)} tone="tech">Técnico instala os cabos</Label>
    <Label state={state} position={[HOT.x + 0.1, HOT.y + 0.6, HOT.z + 0.4]} show={(p) => at(p, 4)} tone="hot">Alerta: silo D, 32,1°</Label>
    <Signals state={state} />
  </group>
);

export default Equipment;
